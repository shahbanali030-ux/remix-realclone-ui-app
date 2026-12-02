-- ============================================================================
-- PRODUCTION POSTGRESQL / CLOUD SQL SCHEMA FOR VIP NOBLE SYSTEM
-- Voice Party App - Master Database DDL
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. VIP TIERS TABLE (VIP 1 TO VIP 7)
CREATE TABLE IF NOT EXISTS vip_tiers (
    tier_level INT PRIMARY KEY CHECK (tier_level BETWEEN 1 AND 7),
    code VARCHAR(16) NOT NULL UNIQUE,              -- 'VIP 1' .. 'VIP 7'
    name VARCHAR(64) NOT NULL,                     -- Mascot title
    badge_emoji VARCHAR(16) NOT NULL,
    crest_image_url TEXT,
    price_coins BIGINT NOT NULL DEFAULT 200000 CHECK (price_coins >= 0),
    price_usd NUMERIC(10, 2) NOT NULL DEFAULT 19.99,
    daily_coin_reward INT NOT NULL DEFAULT 25000 CHECK (daily_coin_reward >= 0),
    exp_required BIGINT NOT NULL DEFAULT 0,
    renewal_discount_percent INT NOT NULL DEFAULT 10,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. DYNAMIC VISUAL ASSETS TABLE
CREATE TABLE IF NOT EXISTS vip_tier_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier_level INT NOT NULL REFERENCES vip_tiers(tier_level) ON DELETE CASCADE,
    asset_type VARCHAR(32) NOT NULL,               -- 'svga_frame','chat_bubble','rare_car','profile_bg','entrance_effect'
    file_format VARCHAR(16) NOT NULL,              -- 'SVGA','MP4','GIF','PNG','JPG','WEBP'
    name VARCHAR(128) NOT NULL,
    file_url TEXT NOT NULL,
    preview_url TEXT,
    has_audio BOOLEAN NOT NULL DEFAULT FALSE,
    animation_duration_ms INT DEFAULT 3500,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vip_assets_tier ON vip_tier_assets(tier_level, asset_type);

-- 3. EXCLUSIVE PRIVILEGES MATRIX TABLE
CREATE TABLE IF NOT EXISTS vip_tier_privileges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier_level INT NOT NULL REFERENCES vip_tiers(tier_level) ON DELETE CASCADE,
    privilege_key VARCHAR(64) NOT NULL,            -- 'invisibility', 'anti_blocking', 'free_family_creation', etc.
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    config JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tier_privilege UNIQUE (tier_level, privilege_key)
);

CREATE INDEX IF NOT EXISTS idx_vip_privileges_tier ON vip_tier_privileges(tier_level, is_enabled);

-- 4. USER VIP SUBSCRIPTIONS & GRANTS TABLE
CREATE TABLE IF NOT EXISTS user_vip_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_uid VARCHAR(32) NOT NULL,
    tier_level INT NOT NULL REFERENCES vip_tiers(tier_level),
    status VARCHAR(16) NOT NULL DEFAULT 'active',  -- 'active', 'expired', 'revoked'
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_lifetime BOOLEAN NOT NULL DEFAULT FALSE,
    granted_by_admin VARCHAR(64),
    admin_grant_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_vip_subs ON user_vip_subscriptions(user_uid, status);

-- 5. VIP ADMINISTRATIVE AUDIT GOVERNANCE LOGS
CREATE TABLE IF NOT EXISTS vip_admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_name VARCHAR(64) NOT NULL DEFAULT 'Super Admin',
    action VARCHAR(64) NOT NULL,
    target_user_uid VARCHAR(32),
    details TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SEED INITIAL 7 VIP TIERS
INSERT INTO vip_tiers (tier_level, code, name, badge_emoji, crest_image_url, price_coins, price_usd, daily_coin_reward, exp_required)
VALUES
(1, 'VIP 1', 'Silver-Cyan Winged Pegasus', '🦄', '/src/assets/images/vip1_pegasus_crest_1791791824817.jpg', 200000, 19.99, 25000, 200000),
(2, 'VIP 2', 'Silver-Gold Winged Wolf', '🐺', '/src/assets/images/vip2_wolf_crest_1791791843804.jpg', 500000, 49.99, 60000, 500000),
(3, 'VIP 3', 'Royal Amber Winged Leopard', '🐆', '/src/assets/images/vip3_leopard_crest_1791791863377.jpg', 1000000, 99.99, 130000, 1000000),
(4, 'VIP 4', 'Amethyst-Gold Sovereign Beast', '🦁', '/src/assets/images/vip4_purple_beast_crest_1791791874386.jpg', 5000000, 299.99, 350000, 5000000),
(5, 'VIP 5', 'Sapphire-Gold Imperial Eagle', '🦅', '/src/assets/images/vip5_blue_eagle_crest_1791791884762.jpg', 10000000, 599.99, 800000, 10000000),
(6, 'VIP 6', 'Magenta-Gold Imperial Lion', '🦁', '/src/assets/images/vip6_magenta_lion_crest_1791791899100.jpg', 50000000, 1499.99, 2500000, 50000000),
(7, 'VIP 7', 'Supreme Crimson-Gold Lion King', '👑', '/src/assets/images/vip7_crimson_gold_lion_crest_1791791922283.jpg', 100000000, 2999.99, 6000000, 100000000)
ON CONFLICT (tier_level) DO NOTHING;
