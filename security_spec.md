# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants & Master Source of Truth

1. **Master Identity Source (`/users/{userId}` + `/appUids/{appUid}`):**
   - `{userId}` MUST strictly equal `request.auth.uid`.
   - Every write operation mandates `isVerifiedUser()`:
     - **Google (`google.com`):** `request.auth.token.firebase.sign_in_provider == 'google.com' && request.auth.token.email_verified == true`
     - **Mobile Number OTP (`phone`):** `request.auth.token.firebase.sign_in_provider == 'phone'` with a verified E.164 `request.auth.token.phone_number` (`^\+[1-9][0-9]{6,15}$`)
     - **Facebook (`facebook.com`):** `request.auth.token.firebase.sign_in_provider == 'facebook.com'` (supporting both Facebook mobile-number accounts and verified-email Facebook accounts; any non-empty email stored in PII MUST still satisfy `request.auth.token.email_verified == true` and match `request.auth.token.email`).
   - A user's 8-digit numeric `appUid` (`^[1-9][0-9]{7}$`) is allocated **once** in an atomic `writeBatch` creating `/users/{userId}`, `/users/{userId}/private/info`, and `/appUids/{appUid}`.
   - `/appUids/{appUid}` is strictly immutable (`allow update, delete: if false`), and `/users/{userId}` locks `authUid`, `appUid`, `gender`, and `createdAt` forever (`allow delete: if false`, `incoming().appUid == existing().appUid`). Even if a user logs back in 100 years later on a new device via Google, Facebook, or Mobile Number OTP, their `appUid` can never be regenerated or overwritten.
   - Optional Medal Kit arrays on `/users/{userId}` (`grantedMedalIds` max 250, `equippedMedalIds` max 10, `unequippedManualMedalIds` max 250) enforce Total Array Guarding (`list`, bounded `.size()`, element `[0]` string `1..64` matching `^[a-zA-Z0-9_\-]+$`). Non-admins cannot self-grant `grantedMedalIds` on `create` or modify `grantedMedalIds` on `update`; only `isAdmin()` can grant medals, while verified owners can sync `equippedMedalIds` and `unequippedManualMedalIds`.
2. **PII Split-Collection Isolation (`/users/{userId}/private/{docId}`):**
   - Email addresses and phone numbers are strictly prohibited from `/users/{userId}`, `/rooms/{roomId}`, and `/giftEvents/{giftId}`.
   - `/users/{userId}/private/info` is readable ONLY via `get` by `request.auth.uid == userId` when parent `/users/{userId}` exists and belongs to `request.auth.uid`. `allow list` is `false`.
   - `loginProvider` MUST match `request.auth.token.firebase.sign_in_provider` and is immutable after creation.
3. **Multi-User Live Rooms (`/rooms/{roomId}`):**
   - A room can only be created if `/users/{request.auth.uid}` exists and `incoming().hostUid == get(/databases/$(database)/documents/users/$(request.auth.uid)).data.appUid`, with `roomId == 'room-user-' + incoming().hostUid`.
   - `ownerAuthUid`, `roomId`, `hostUid`, `roomIdCode`, `createdAtMs`, and `createdAt` are immutable on update.
   - Optional `roomThemeId` (`8..32` chars in `['disco_default', 'royal_gold', 'emerald_palace', 'cosmic_velvet']`) and `isBossMode` (`bool`) are strictly validated on create and update alongside `seatCount` (`8..18`).
   - `allow list` enforces `existing().isPublic == true` without `get()`/`exists()` calls.
4. **Immutable Gift Ledger (`/giftEvents/{giftId}`):**
   - Only verified users with a registered `/users/{request.auth.uid}` matching `senderAppUid` can create a `GiftEvent`. `allow update, delete: if false`.
5. **Admin Store Catalog (`/admins/{adminUid}` & `/shopItems/{itemId}`):**
   - `isAdmin()` requires `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` OR verified Google login (`sign_in_provider == 'google.com' && email_verified == true && email == 'alishahban898@gmail.com'`). `/admins/{adminUid}` forbids client writes (`allow create, update, delete: if false`) so no user can self-assign admin privileges.
   - Only `isAdmin()` can `create`, `update`, or `delete` `/shopItems/{itemId}`. Published items persist permanently until an Admin explicitly deletes them.
   - `shopCategory` is strictly constrained to `['car', 'profile_photo_frame', 'lucky_account', 'ring', 'keepsake', 'profile_card_bg', 'entrance_show', 'bubble']` and is immutable on update.
   - `allow list` on `/shopItems` enforces `existing().isActive == true` with zero `get()`/`exists()` calls.
6. **Per-User Real Backpack (`/users/{userId}/backpack/{backpackId}`) & Transfers (`/backpackTransfers/{transferId}`):**
   - Master Gate: `get`, `create`, and `update` on `/users/{userId}/backpack/{backpackId}` verify parent `/users/{userId}` exists and `authUid == request.auth.uid`.
   - `allow list` enforces `userId == request.auth.uid && existing().ownerAuthUid == request.auth.uid` with zero `get()`/`exists()` calls.
   - `shopCategory`, `itemId`, `ownerAuthUid`, `ownerAppUid`, `acquiredAtMs`, and `createdAt` are immutable after creation; `allow delete` is restricted strictly to `isAdmin()`.
   - Cross-user `Send` gifts and Admin Direct Assigns write immutable records to `/backpackTransfers/{transferId}` verifying `recipientAuthUid == get(/databases/$(database)/documents/appUids/$(incoming().recipientAppUid)).data.ownerAuthUid`, with `allow list` scoped strictly to `existing().recipientAuthUid == request.auth.uid`.

---

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads below MUST return `PERMISSION_DENIED`:

1. **Payload 1 — Shadow Field Injection on User Create (`isAdmin: true`):**
   ```json
   {
     "collection": "/users/auth_alice",
     "op": "create",
     "auth": { "uid": "auth_alice", "provider": "google.com", "email_verified": true },
     "data": { "authUid": "auth_alice", "appUid": "28491053", "isAdmin": true }
   }
   ```
2. **Payload 2 — Immutable Permanent `appUid` Mutation on Update (100-Year ID Permanence Violation):**
   ```json
   {
     "collection": "/users/auth_alice",
     "op": "update",
     "auth": { "uid": "auth_alice", "provider": "phone", "phone_number": "+919876543210" },
     "data": { "appUid": "99999999", "updatedAt": "SERVER_TIMESTAMP" }
   }
   ```
3. **Payload 3 — Unverified Email Spoof Attack (`email_verified: false`):**
   ```json
   {
     "collection": "/users/auth_spoof/private/info",
     "op": "create",
     "auth": { "uid": "auth_spoof", "provider": "facebook.com", "email": "alishahban898@gmail.com", "email_verified": false },
     "data": { "authUid": "auth_spoof", "email": "alishahban898@gmail.com", "phoneNumber": "", "loginProvider": "facebook.com" }
   }
   ```
4. **Payload 4 — PII Cross-User Snooping (`get` another user's `/users/{userId}/private/info`):**
   ```json
   {
     "collection": "/users/auth_alice/private/info",
     "op": "get",
     "auth": { "uid": "auth_mallory", "provider": "google.com", "email_verified": true }
   }
   ```
5. **Payload 5 — Identity Spoofing on Room Creation (`ownerAuthUid` != `request.auth.uid`):**
   ```json
   {
     "collection": "/rooms/room-user-28491053",
     "op": "create",
     "auth": { "uid": "auth_mallory", "provider": "phone", "phone_number": "+919988776655" },
     "data": { "roomId": "room-user-28491053", "ownerAuthUid": "auth_alice", "hostUid": "28491053" }
   }
   ```
6. **Payload 6 — ID Poisoning Attack (`{roomId}` with junk characters & symbols):**
   ```json
   {
     "collection": "/rooms/room$invalid!@#%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%",
     "op": "create",
     "auth": { "uid": "auth_alice", "provider": "google.com", "email_verified": true },
     "data": {}
   }
   ```
7. **Payload 7 — Denial-of-Wallet Nickname String Overflow (> 40 chars):**
   ```json
   {
     "collection": "/users/auth_alice",
     "op": "update",
     "auth": { "uid": "auth_alice", "provider": "google.com", "email_verified": true },
     "data": { "nickname": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "updatedAt": "SERVER_TIMESTAMP" }
   }
   ```
8. **Payload 8 — Orphaned User Creation Without Atomic `/appUids/{appUid}` Reservation:**
   ```json
   {
     "collection": "/users/auth_bob",
     "op": "create_without_batch_appUid",
     "auth": { "uid": "auth_bob", "provider": "phone", "phone_number": "+919123456789" },
     "data": { "authUid": "auth_bob", "appUid": "48491055" }
   }
   ```
9. **Payload 9 — Hijacking Existing `/appUids/{appUid}` Reservation via Update/Overwrite:**
   ```json
   {
     "collection": "/appUids/28491053",
     "op": "update",
     "auth": { "uid": "auth_mallory", "provider": "google.com", "email_verified": true },
     "data": { "appUid": "28491053", "ownerAuthUid": "auth_mallory" }
   }
   ```
10. **Payload 10 — Query Scraping Private Rooms via Unfiltered `list` Query:**
    ```json
    {
      "collection": "/rooms",
      "op": "list_unfiltered_including_private",
      "auth": { "uid": "auth_mallory", "provider": "facebook.com" }
    }
    ```
11. **Payload 11 — Forged Past/Future Client Timestamp (`createdAt != request.time`):**
    ```json
    {
      "collection": "/rooms/room-user-28491053",
      "op": "create",
      "auth": { "uid": "auth_alice", "provider": "google.com", "email_verified": true },
      "data": { "createdAt": "1999-01-01T00:00:00Z" }
    }
    ```
12. **Payload 12 — Phone Number / Provider Mismatch Spoofing in Private Info (`loginProvider: 'phone'` with wrong `phoneNumber`):**
    ```json
    {
      "collection": "/users/auth_phone/private/info",
      "op": "create",
      "auth": { "uid": "auth_phone", "provider": "phone", "phone_number": "+919876543210" },
      "data": { "authUid": "auth_phone", "email": "", "phoneNumber": "+919999999999", "loginProvider": "phone" }
    }
    ```
