import React, { useState, useMemo, useEffect } from 'react';
import { UserProfileData, loadGlobalCurrentUser } from './AuthLoginFlow';
import {
  ShopCatalogItem,
  ONE_TAP_SHOP_POPULATOR_ITEMS,
  EXACT_SIDEBAR_CATEGORIES,
  SHOP_CATEGORY_3D_ICON_MAP,
  resolveExactCategoryFromAsset,
  renderStoreItems,
  removePublishedStoreAsset,
  triggerEntryEffect,
} from './ShopAdminSystem';
import {
  type ExactShopCategoryId,
  type RealShopCatalogItem,
  subscribeToRealShopCatalog,
  publishRealShopCatalogItem,
  sendOrAssignBackpackItemToUid,
  formatDurationLabel,
} from '../lib/firebase';
import { playUIClick } from '../utils/uiSound';
import { VipNobleAdminPanel } from './VipNobleAdminPanel';

// ============================================================================
// TYPES & INTERFACES FOR YAMI STAR SUPER ADMIN PANEL
// ============================================================================

export type GiftCategoryType = 'Normal' | 'VIP' | 'Luxury' | 'Combo' | 'Lucky';

export interface YamiGiftItem {
  id: string;
  name: string;
  price: number;
  category: GiftCategoryType;
  svgaUrl: string;
  soundFxUrl: string;
  iconEmoji: string;
  thumbnailUrl?: string;
  rebatePercent: number;
  isActive: boolean;
  updatedAt: string;
}

export type AdminRoleHierarchy =
  | 'Super Admin'
  | 'Official Admin'
  | 'Moderator'
  | 'Agency Manager';

export interface AdminPermissionSet {
  onlyCoinRecharge: boolean;
  onlyUserBan: boolean;
  onlyStoreControl: boolean;
  roomModeration: boolean;
  resellerTransfer: boolean;
  vipFrameAssign: boolean;
  auditLogView: boolean;
}

export interface AdminAccountRecord {
  id: string;
  name: string;
  email: string;
  role: AdminRoleHierarchy;
  region: string;
  status: 'Active' | 'Suspended';
  lastLoginIp: string;
  permissions: AdminPermissionSet;
}

export interface ResellerAgencyRecord {
  id: string;
  agencyName: string;
  ownerUid: string;
  country: string;
  coinBalance: number;
  totalSoldToday: number;
  discountRate: string;
  status: 'Verified' | 'Frozen';
}

export interface CoinAuditLedgerEntry {
  txId: string;
  timestamp: string;
  type: 'Reseller Transfer' | 'Direct User Recharge' | 'System Deduction';
  operator: string;
  targetId: string;
  targetName: string;
  amount: number;
  status: 'Completed' | 'Flagged';
}

export interface VipFrameEntryAsset {
  id: string;
  name: string;
  shopCategory: ExactShopCategoryId;
  durationDays: number;
  durationLabel: string;
  specialNumber?: string;
  category?: 'entry_effect' | 'avatar_frame' | 'custom_gift' | 'vip_badge' | string;
  assetType: 'Avatar Frame' | 'Entry Effect' | 'Custom Gift' | 'VIP Badge';
  format: 'SVGA' | 'PNG' | 'GIF' | 'JPG' | 'MP4';
  previewIcon: string;
  thumbnailDataUrl?: string;
  uploadedFileName?: string;
  uploadedFileSize?: string;
  svgaUrl: string;
  priceCoins: number;
  vipRequirement: string;
}

export interface AssignedUserPropRecord {
  id: string;
  userId: string;
  assetName: string;
  shopCategoryLabel: string;
  assetType: 'Avatar Frame' | 'Entry Effect' | 'Custom Gift' | 'VIP Badge';
  expiryLabel: string;
  assignedAt: string;
  thumbnailDataUrl?: string;
}

export interface LiveManagedRoom {
  roomId: string;
  roomName: string;
  hostUid: string;
  hostName: string;
  seatsCount: 4 | 8 | 9 | 12 | 15;
  onlineCount: number;
  isLocked: boolean;
  wallpaper: 'Royal Purple' | 'Golden Palace' | 'Cyber Neon' | 'Emerald Oasis' | 'Midnight Star';
  status: 'Live' | 'Closed';
}

export interface ManagedUserSecurityRecord {
  uid: string;
  nickname: string;
  deviceId: string;
  ipAddress: string;
  vipLevel: string;
  coins: number;
  deviceBanned: boolean;
  ipBanned: boolean;
  idMuted: boolean;
}

interface YamiStarSuperAdminModalProps {
  userCoins: number;
  userProfile: UserProfileData;
  isShopPopulated: boolean;
  lastPopulatedTimestamp: string | null;
  initialTab?:
    | 'dashboard'
    | 'vip_noble'
    | 'gifts'
    | 'admins'
    | 'resellers'
    | 'rooms'
    | 'store'
    | 'settings'
    | 'code';
  initialShopCategory?: ExactShopCategoryId;
  onAddCoins: (amount: number) => void;
  onUpdateProfile?: (next: UserProfileData) => void;
  onPopulateEntireShop: () => void;
  onEquipShopItem: (item: ShopCatalogItem) => void;
  onOpenShopModal: () => void;
  onClose: () => void;
}

// ============================================================================
// GENERATORS FOR 210+ GIFTS & 108+ ADMIN ACCOUNTS
// ============================================================================

const CORE_GIFTS_SEED: Array<{
  name: string;
  price: number;
  category: GiftCategoryType;
  icon: string;
}> = [
  { name: 'Fire Sports Car', price: 300000, category: 'Luxury', icon: '🏎️' },
  { name: 'Crystal Bloom', price: 300000, category: 'Luxury', icon: '🌺' },
  { name: 'Speed Motorbike', price: 300000, category: 'Luxury', icon: '🏍️' },
  { name: 'Purple Rose', price: 200000, category: 'VIP', icon: '🌹' },
  { name: 'Lucky Clover', price: 200000, category: 'Lucky', icon: '🍀' },
  { name: 'Star Book', price: 200000, category: 'VIP', icon: '📖' },
  { name: 'Pink Carousel', price: 2000, category: 'Combo', icon: '🎠' },
  { name: 'Jewelry Box', price: 3000, category: 'VIP', icon: '💎' },
  { name: 'Pink Helicopter', price: 2000, category: 'Combo', icon: '🚁' },
  { name: 'Colorful Crown', price: 3000, category: 'VIP', icon: '👑' },
  { name: 'Fairy Carriage', price: 2000, category: 'Combo', icon: '🎃' },
  { name: 'Cannon', price: 3000, category: 'Combo', icon: '💣' },
  { name: 'Robot', price: 2000, category: 'Normal', icon: '🤖' },
  { name: "Aladdin's Lamp", price: 2000, category: 'Lucky', icon: '🪔' },
  { name: 'Premium Champagne', price: 5000, category: 'VIP', icon: '🍾' },
  { name: 'Royal Pet', price: 5000, category: 'Normal', icon: '🐶' },
  { name: 'Prom Mask', price: 10000, category: 'VIP', icon: '🎭' },
  { name: 'Unicorn', price: 10000, category: 'VIP', icon: '🦄' },
  { name: 'Pumpkin Carriage', price: 20000, category: 'Luxury', icon: '👑' },
  { name: 'Fresh Flowers', price: 50000, category: 'VIP', icon: '💐' },
  { name: 'Jewel Box', price: 50000, category: 'Luxury', icon: '🧰' },
  { name: 'Windmill Manor', price: 100000, category: 'Luxury', icon: '🏰' },
  { name: 'Lamborghini', price: 100000, category: 'Luxury', icon: '🚗' },
  { name: 'Trojan Horse', price: 20000, category: 'Combo', icon: '🐎' },
  { name: 'Obsidian Dragon', price: 48000000, category: 'Luxury', icon: '🐉' },
  { name: 'Blazing Phoenix', price: 21000000, category: 'Luxury', icon: '🦅' },
  { name: 'Sapphire Dome', price: 12000000, category: 'Luxury', icon: '🕌' },
  { name: 'Stellar Armada', price: 7200000, category: 'Luxury', icon: '🚀' },
  { name: 'Golden Wing Overlord', price: 27000000, category: 'Luxury', icon: '👼' },
  { name: 'Eagle Throne', price: 18000000, category: 'VIP', icon: '🪑' },
];

const EXTRA_GIFT_PREFIXES = [
  'Yami',
  'StarChat',
  'Royal',
  'Mystic',
  'Golden',
  'Diamond',
  'Crystal',
  'Imperial',
  'Celestial',
  'Neon',
  'Sultan',
  'Emperor',
  'Galaxy',
  'Velvet',
  'Phantom',
];

const EXTRA_GIFT_NOUNS = [
  { noun: 'Super Yacht', icon: '🛥️', cat: 'Luxury' as GiftCategoryType, basePrice: 250000 },
  { noun: 'Private Jet', icon: '✈️', cat: 'Luxury' as GiftCategoryType, basePrice: 500000 },
  { noun: 'Love Balloon', icon: '🎈', cat: 'Combo' as GiftCategoryType, basePrice: 1800 },
  { noun: 'Lucky Coin Chest', icon: '🪙', cat: 'Lucky' as GiftCategoryType, basePrice: 5000 },
  { noun: 'Diamond Ring', icon: '💍', cat: 'VIP' as GiftCategoryType, basePrice: 52000 },
  { noun: 'Rose Fountain', icon: '⛲', cat: 'Combo' as GiftCategoryType, basePrice: 216000 },
  { noun: 'Magic Wand', icon: '🪄', cat: 'Normal' as GiftCategoryType, basePrice: 500 },
  { noun: 'Golden Mic', icon: '🎤', cat: 'Normal' as GiftCategoryType, basePrice: 1000 },
  { noun: 'Perfume Bottle', icon: '🧴', cat: 'VIP' as GiftCategoryType, basePrice: 8800 },
  { noun: 'Fireworks Castle', icon: '🎆', cat: 'Luxury' as GiftCategoryType, basePrice: 888000 },
  { noun: 'Lucky Clover Box', icon: '🎁', cat: 'Lucky' as GiftCategoryType, basePrice: 1500 },
  { noun: 'Heart Chocolate', icon: '🍫', cat: 'Normal' as GiftCategoryType, basePrice: 200 },
];

function generateInitial210Gifts(): YamiGiftItem[] {
  const list: YamiGiftItem[] = [];
  CORE_GIFTS_SEED.forEach((g, idx) => {
    list.push({
      id: `GIFT-${1001 + idx}`,
      name: g.name,
      price: g.price,
      category: g.category,
      svgaUrl: `https://cdn.yamistar.live/svga/gift_${1001 + idx}.svga`,
      soundFxUrl: `https://cdn.yamistar.live/sfx/gift_${1001 + idx}.mp3`,
      iconEmoji: g.icon,
      rebatePercent: g.category === 'Lucky' ? 60 : 50,
      isActive: true,
      updatedAt: '2026-10-10',
    });
  });

  let counter = list.length;
  for (let p = 0; p < EXTRA_GIFT_PREFIXES.length; p++) {
    for (let n = 0; n < EXTRA_GIFT_NOUNS.length; n++) {
      counter++;
      const item = EXTRA_GIFT_NOUNS[n];
      const prefix = EXTRA_GIFT_PREFIXES[p];
      list.push({
        id: `GIFT-${1000 + counter}`,
        name: `${prefix} ${item.noun}`,
        price: item.basePrice + (p * 1500),
        category: item.cat,
        svgaUrl: `https://cdn.yamistar.live/svga/${prefix.toLowerCase()}_${n + 1}.svga`,
        soundFxUrl: `https://cdn.yamistar.live/sfx/${prefix.toLowerCase()}_${n + 1}.mp3`,
        iconEmoji: item.icon,
        rebatePercent: item.cat === 'Lucky' ? 70 : 50,
        isActive: counter % 17 !== 0,
        updatedAt: '2026-10-10',
      });
    }
  }
  return list; // 30 + (15 * 12) = 210 dynamic gifts!
}

function generateInitial108Admins(): AdminAccountRecord[] {
  const roles: AdminRoleHierarchy[] = [
    'Super Admin',
    'Official Admin',
    'Moderator',
    'Agency Manager',
  ];
  const regions = ['India (IN)', 'Pakistan (PK)', 'UAE / MENA', 'Bangladesh (BD)', 'Global HQ', 'Indonesia (ID)'];
  const firstNames = [
    'Sahban', 'Ayan', 'Zoya', 'Shehzada', 'Arman', 'Farhan', 'Nadia', 'Kabir',
    'Riya', 'Tariq', 'Zain', 'Sana', 'Imran', 'Alizeh', 'Rehan', 'Mehak',
    'Danish', 'Hina', 'Salman', 'Ayesha', 'Vikram', 'Neha', 'Bilal', 'Kiran',
    'Faizan', 'mahira', 'Saad',
  ];

  const list: AdminAccountRecord[] = [];
  for (let i = 1; i <= 108; i++) {
    const role: AdminRoleHierarchy =
      i <= 4
        ? 'Super Admin'
        : i <= 24
        ? 'Official Admin'
        : i <= 68
        ? 'Moderator'
        : 'Agency Manager';
    const name = `${firstNames[(i - 1) % firstNames.length]} #${i}`;
    list.push({
      id: `ADM-${1000 + i}`,
      name,
      email: `admin${i}@yamistar.live`,
      role,
      region: regions[i % regions.length],
      status: i % 11 === 0 ? 'Suspended' : 'Active',
      lastLoginIp: `103.${42 + (i % 90)}.${10 + (i % 140)}.${12 + i}`,
      permissions: {
        onlyCoinRecharge: role === 'Super Admin' || role === 'Agency Manager',
        onlyUserBan: role === 'Super Admin' || role === 'Official Admin' || role === 'Moderator',
        onlyStoreControl: role === 'Super Admin' || role === 'Official Admin',
        roomModeration: role !== 'Agency Manager',
        resellerTransfer: role === 'Super Admin',
        vipFrameAssign: role === 'Super Admin' || role === 'Official Admin',
        auditLogView: role === 'Super Admin' || role === 'Official Admin',
      },
    });
  }
  return list;
}

// ============================================================================
// STANDALONE HTML5 + CSS3 + VANILLA JS SOURCE CODE GENERATOR
// ============================================================================

export const STANDALONE_YAMI_STAR_ADMIN_CODE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Yami Star & StarChat - Super Admin Panel</title>
  <style>
    :root {
      --bg-deep: #0b0616;
      --bg-panel: #140b29;
      --bg-card: #1e113a;
      --border-gold: rgba(250, 204, 21, 0.35);
      --gold-primary: #facc15;
      --gold-bright: #fef08a;
      --gold-dark: #ca8a04;
      --purple-accent: #9333ea;
      --text-main: #f8fafc;
      --text-muted: #a1a1aa;
      --danger: #ef4444;
      --success: #10b981;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Inter', system-ui, sans-serif; }
    body {
      background: radial-gradient(circle at top right, #2e1065 0%, var(--bg-deep) 65%);
      color: var(--text-main);
      display: flex;
      min-height: 100vh;
      overflow-x: hidden;
    }
    /* Sidebar */
    .sidebar {
      width: 260px;
      background: linear-gradient(180deg, #170b30 0%, #090412 100%);
      border-right: 1px solid var(--border-gold);
      display: flex;
      flex-direction: column;
      padding: 20px 14px;
      flex-shrink: 0;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px 22px;
      border-bottom: 1px solid rgba(250, 204, 21, 0.2);
      margin-bottom: 16px;
    }
    .brand-logo {
      width: 42px; height: 42px; border-radius: 12px;
      background: linear-gradient(135deg, var(--gold-bright), var(--gold-dark));
      color: #1e113a; font-weight: 900; font-size: 20px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 15px rgba(250, 204, 21, 0.45);
    }
    .nav-btn {
      display: flex; align-items: center; gap: 10px;
      width: 100%; padding: 12px 14px; margin-bottom: 6px;
      border-radius: 10px; border: 1px solid transparent;
      background: transparent; color: var(--text-muted);
      font-size: 14px; font-weight: 600; cursor: pointer; text-align: left;
      transition: all 0.2s;
    }
    .nav-btn:hover, .nav-btn.active {
      background: linear-gradient(90deg, rgba(250, 204, 21, 0.18), rgba(147, 51, 234, 0.22));
      color: var(--gold-bright);
      border-color: var(--border-gold);
    }
    /* Main Content */
    .main { flex: 1; padding: 24px; overflow-y: auto; }
    .topbar {
      display: flex; justify-content: space-between; align-items: center;
      background: var(--bg-panel); border: 1px solid var(--border-gold);
      padding: 16px 22px; border-radius: 14px; margin-bottom: 24px;
    }
    .kpi-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 16px; margin-bottom: 24px;
    }
    .card {
      background: var(--bg-card); border: 1px solid var(--border-gold);
      border-radius: 14px; padding: 18px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.45);
    }
    .gold-title { color: var(--gold-primary); font-weight: 800; }
    .btn-gold {
      background: linear-gradient(90deg, #fde047, #f59e0b);
      color: #1a0b2e; border: none; padding: 9px 16px;
      border-radius: 8px; font-weight: 800; cursor: pointer;
    }
    .btn-outline {
      background: rgba(255,255,255,0.06); color: #fff;
      border: 1px solid var(--border-gold); padding: 8px 14px;
      border-radius: 8px; cursor: pointer;
    }
    input, select {
      background: #0d071c; color: #fff; border: 1px solid var(--border-gold);
      padding: 9px 12px; border-radius: 8px; outline: none;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th, td {
      padding: 12px 10px; border-bottom: 1px solid rgba(255,255,255,0.08);
      text-align: left; font-size: 13px;
    }
    th { color: var(--gold-bright); font-weight: 700; }
    .badge {
      padding: 3px 8px; border-radius: 99px; font-size: 11px; font-weight: 700;
    }
    .badge-active { background: rgba(16, 185, 129, 0.2); color: #34d399; }
    .badge-suspended { background: rgba(239, 68, 68, 0.2); color: #f87171; }
    .gift-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
      gap: 12px; margin-top: 16px;
    }
    .gift-item {
      background: #130926; border: 1px solid rgba(250,204,21,0.22);
      border-radius: 12px; padding: 12px; text-align: center; position: relative;
    }
  </style>
</head>
<body>
  <aside class="sidebar">
    <div class="brand">
      <div class="brand-logo">👑</div>
      <div>
        <div style="font-weight:900;color:#fef08a;font-size:16px;">YAMI STAR</div>
        <div style="font-size:11px;color:#c084fc;">Super Admin Engine v4.5</div>
      </div>
    </div>
    <button class="nav-btn active" onclick="switchTab('dashboard', this)">📊 Dashboard</button>
    <button class="nav-btn" onclick="switchTab('gifts', this)">🎁 200+ Gifts Store</button>
    <button class="nav-btn" onclick="switchTab('admins', this)">🛡️ Super Admin (100+)</button>
    <button class="nav-btn" onclick="switchTab('resellers', this)">🪙 Resellers & Coins</button>
    <button class="nav-btn" onclick="switchTab('rooms', this)">🎙️ User & Rooms</button>
    <button class="nav-btn" onclick="switchTab('store', this)">✨ VIP, Frames & Entry</button>
    <button class="nav-btn" onclick="switchTab('settings', this)">⚙️ API & Settings</button>
  </aside>

  <main class="main">
    <header class="topbar">
      <div>
        <h2 class="gold-title" id="pageTitle">Yami Star Super Admin Control Center</h2>
        <p style="font-size:12px;color:var(--text-muted);">Connected to Real-Time Node.js / Firebase Cluster</p>
      </div>
      <div style="display:flex;gap:12px;align-items:center;">
        <span class="badge badge-active">● Master Treasury: 999,850,000 Coins</span>
        <button class="btn-gold" onclick="openGiftModal()">+ Add SVGA Gift</button>
      </div>
    </header>

    <div id="tabContent"></div>
  </main>

  <script>
    // 1. Dynamic 210+ Gifts Generator
    const gifts = Array.from({ length: 210 }, (_, i) => ({
      id: 'GIFT-' + (1001 + i),
      name: ['Fire Sports Car','Crystal Bloom','Speed Motorbike','Purple Rose','Lucky Clover','Star Book','Pink Carousel','Jewelry Box','Lamborghini','Obsidian Dragon'][i % 10] + ' #' + (i + 1),
      price: [2000, 3000, 10000, 50000, 100000, 200000, 300000][i % 7],
      category: ['Normal', 'VIP', 'Luxury', 'Combo', 'Lucky'][i % 5],
      svgaUrl: 'https://cdn.yamistar.live/svga/gift_' + (i + 1) + '.svga',
      soundUrl: 'https://cdn.yamistar.live/sfx/gift_' + (i + 1) + '.mp3'
    }));

    // 2. Dynamic 108+ Admins Generator
    const admins = Array.from({ length: 108 }, (_, i) => ({
      id: 'ADM-' + (1001 + i),
      name: 'Official Admin #' + (i + 1),
      role: ['Super Admin', 'Official Admin', 'Moderator', 'Agency Manager'][i % 4],
      powers: 'Coin Recharge, User Ban, Store Control',
      status: i % 9 === 0 ? 'Suspended' : 'Active'
    }));

    let currentTab = 'dashboard';
    let giftPage = 1;
    const perPage = 24;

    function switchTab(tab, btn) {
      currentTab = tab;
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      render();
    }

    function render() {
      const root = document.getElementById('tabContent');
      if (currentTab === 'dashboard') {
        root.innerHTML = \`
          <div class="kpi-grid">
            <div class="card"><div style="color:#a1a1aa;font-size:12px;">Total Store Gifts</div><div style="font-size:28px;font-weight:900;color:#fef08a;">\${gifts.length} SVGA</div></div>
            <div class="card"><div style="color:#a1a1aa;font-size:12px;">Active Admin Staff</div><div style="font-size:28px;font-weight:900;color:#c084fc;">\${admins.length} Admins</div></div>
            <div class="card"><div style="color:#a1a1aa;font-size:12px;">Daily Coin Sales</div><div style="font-size:28px;font-weight:900;color:#34d399;">48,250,000 🪙</div></div>
            <div class="card"><div style="color:#a1a1aa;font-size:12px;">Active Voice Rooms</div><div style="font-size:28px;font-weight:900;color:#38bdf8;">142 Live Rooms</div></div>
          </div>
        \`;
      } else if (currentTab === 'gifts') {
        const slice = gifts.slice((giftPage - 1) * perPage, giftPage * perPage);
        root.innerHTML = \`
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <h3 class="gold-title">Dynamic 200+ Gift Store Manager (Page \${giftPage})</h3>
              <div>
                <button class="btn-outline" onclick="giftPage=Math.max(1,giftPage-1);render()">Prev</button>
                <button class="btn-outline" onclick="giftPage++;render()">Next</button>
              </div>
            </div>
            <div class="gift-grid">
              \${slice.map(g => \`
                <div class="gift-item">
                  <div style="font-size:28px;">🎁</div>
                  <div style="font-weight:700;margin-top:6px;">\${g.name}</div>
                  <div style="color:#facc15;font-size:12px;">\${g.price.toLocaleString()} Coins • \${g.category}</div>
                </div>
              \`).join('')}
            </div>
          </div>
        \`;
      } else if (currentTab === 'admins') {
        root.innerHTML = \`
          <div class="card">
            <h3 class="gold-title">Super Admin & 100+ Admin Role Matrix (\${admins.length} Accounts)</h3>
            <table>
              <thead><tr><th>ID</th><th>Name</th><th>Hierarchy Role</th><th>Permissions</th><th>Status</th></tr></thead>
              <tbody>
                \${admins.slice(0, 30).map(a => \`
                  <tr>
                    <td>\${a.id}</td><td>\${a.name}</td><td>\${a.role}</td><td>\${a.powers}</td>
                    <td><span class="badge \${a.status==='Active'?'badge-active':'badge-suspended'}">\${a.status}</span></td>
                  </tr>
                \`).join('')}
              </tbody>
            </table>
          </div>
        \`;
      } else {
        root.innerHTML = '<div class="card"><h3 class="gold-title">Module Loaded: ' + currentTab.toUpperCase() + '</h3><p style="margin-top:8px;color:#a1a1aa;">Ready for REST / Firebase Admin SDK binding.</p></div>';
      }
    }
    render();
  </script>
</body>
</html>`;

// ============================================================================
// MAIN YAMI STAR SUPER ADMIN PANEL COMPONENT
// ============================================================================

export const YamiStarSuperAdminModal: React.FC<YamiStarSuperAdminModalProps> = ({
  userCoins,
  userProfile,
  isShopPopulated,
  lastPopulatedTimestamp,
  initialTab = 'dashboard',
  initialShopCategory = 'profile_photo_frame',
  onAddCoins,
  onUpdateProfile,
  onPopulateEntireShop,
  onEquipShopItem,
  onOpenShopModal,
  onClose,
}) => {
  const [sidebarTab, setSidebarTab] = useState<
    'dashboard' | 'vip_noble' | 'gifts' | 'admins' | 'resellers' | 'rooms' | 'store' | 'settings' | 'code'
  >(initialTab);

  useEffect(() => {
    setSidebarTab(initialTab);
  }, [initialTab]);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  // --------------------------------------------------------------------------
  // 1. STATE: 200+ DYNAMIC GIFT STORE MANAGER (210 GIFTS)
  // --------------------------------------------------------------------------
  const [giftsList, setGiftsList] = useState<YamiGiftItem[]>(() => generateInitial210Gifts());
  const [giftSearch, setGiftSearch] = useState<string>('');
  const [giftCategoryFilter, setGiftCategoryFilter] = useState<'All' | GiftCategoryType>('All');
  const [selectedGiftIds, setSelectedGiftIds] = useState<string[]>([]);
  const [giftPage, setGiftPage] = useState<number>(1);
  const GIFTS_PER_PAGE = 20;

  // Add / Edit Gift Modal State
  const [editingGift, setEditingGift] = useState<YamiGiftItem | null>(null);
  const [isGiftModalOpen, setIsGiftModalOpen] = useState<boolean>(false);
  const [giftForm, setGiftForm] = useState<{
    name: string;
    price: string;
    category: GiftCategoryType;
    svgaUrl: string;
    soundFxUrl: string;
    iconEmoji: string;
    rebatePercent: string;
  }>({
    name: '',
    price: '50000',
    category: 'Luxury',
    svgaUrl: 'https://cdn.yamistar.live/svga/custom_gift.svga',
    soundFxUrl: 'https://cdn.yamistar.live/sfx/custom_gift.mp3',
    iconEmoji: '👑',
    rebatePercent: '50',
  });

  const filteredGifts = useMemo(() => {
    return giftsList.filter((g) => {
      const matchesCat = giftCategoryFilter === 'All' || g.category === giftCategoryFilter;
      const matchesQuery =
        !giftSearch.trim() ||
        g.name.toLowerCase().includes(giftSearch.toLowerCase()) ||
        g.id.toLowerCase().includes(giftSearch.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [giftsList, giftCategoryFilter, giftSearch]);

  const totalGiftPages = Math.max(1, Math.ceil(filteredGifts.length / GIFTS_PER_PAGE));
  const paginatedGifts = useMemo(() => {
    const start = (giftPage - 1) * GIFTS_PER_PAGE;
    return filteredGifts.slice(start, start + GIFTS_PER_PAGE);
  }, [filteredGifts, giftPage]);

  // --------------------------------------------------------------------------
  // 2. STATE: SUPER ADMIN & 100+ ADMIN ROLE SYSTEM (108 ADMINS)
  // --------------------------------------------------------------------------
  const [adminsList, setAdminsList] = useState<AdminAccountRecord[]>(() =>
    generateInitial108Admins()
  );
  const [adminSearch, setAdminSearch] = useState<string>('');
  const [adminRoleFilter, setAdminRoleFilter] = useState<'All' | AdminRoleHierarchy>('All');
  const [adminPage, setAdminPage] = useState<number>(1);
  const ADMINS_PER_PAGE = 15;

  // Permission Matrix Editor state
  const [selectedRoleForMatrix, setSelectedRoleForMatrix] =
    useState<AdminRoleHierarchy>('Official Admin');
  const [roleMatrixConfig, setRoleMatrixConfig] = useState<
    Record<AdminRoleHierarchy, AdminPermissionSet>
  >({
    'Super Admin': {
      onlyCoinRecharge: true,
      onlyUserBan: true,
      onlyStoreControl: true,
      roomModeration: true,
      resellerTransfer: true,
      vipFrameAssign: true,
      auditLogView: true,
    },
    'Official Admin': {
      onlyCoinRecharge: false,
      onlyUserBan: true,
      onlyStoreControl: true,
      roomModeration: true,
      resellerTransfer: false,
      vipFrameAssign: true,
      auditLogView: true,
    },
    Moderator: {
      onlyCoinRecharge: false,
      onlyUserBan: true,
      onlyStoreControl: false,
      roomModeration: true,
      resellerTransfer: false,
      vipFrameAssign: false,
      auditLogView: false,
    },
    'Agency Manager': {
      onlyCoinRecharge: true,
      onlyUserBan: false,
      onlyStoreControl: false,
      roomModeration: false,
      resellerTransfer: true,
      vipFrameAssign: false,
      auditLogView: false,
    },
  });

  // New Admin Modal State
  const [newAdminName, setNewAdminName] = useState<string>('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRoleHierarchy>('Official Admin');
  const [newAdminRegion, setNewAdminRegion] = useState<string>('India (IN)');

  const filteredAdmins = useMemo(() => {
    return adminsList.filter((a) => {
      const matchesRole = adminRoleFilter === 'All' || a.role === adminRoleFilter;
      const matchesSearch =
        !adminSearch.trim() ||
        a.name.toLowerCase().includes(adminSearch.toLowerCase()) ||
        a.id.toLowerCase().includes(adminSearch.toLowerCase()) ||
        a.region.toLowerCase().includes(adminSearch.toLowerCase());
      return matchesRole && matchesSearch;
    });
  }, [adminsList, adminRoleFilter, adminSearch]);

  const totalAdminPages = Math.max(1, Math.ceil(filteredAdmins.length / ADMINS_PER_PAGE));
  const paginatedAdmins = useMemo(() => {
    const start = (adminPage - 1) * ADMINS_PER_PAGE;
    return filteredAdmins.slice(start, start + ADMINS_PER_PAGE);
  }, [filteredAdmins, adminPage]);

  // --------------------------------------------------------------------------
  // 3. STATE: COIN SELLER & MERCHANT AGENCY MODULE
  // --------------------------------------------------------------------------
  const [masterTreasuryCoins, setMasterTreasuryCoins] = useState<number>(985000000);
  const [resellers, setResellers] = useState<ResellerAgencyRecord[]>([
    {
      id: 'MER-101',
      agencyName: 'Shehzada Official Coin Agency',
      ownerUid: '999999',
      country: '🇮🇳 India',
      coinBalance: 85000000,
      totalSoldToday: 14500000,
      discountRate: '12% Bonus',
      status: 'Verified',
    },
    {
      id: 'MER-102',
      agencyName: 'Yami Star Royal Traders',
      ownerUid: '10176759',
      country: '🇵🇰 Pakistan',
      coinBalance: 62000000,
      totalSoldToday: 9800000,
      discountRate: '10% Bonus',
      status: 'Verified',
    },
    {
      id: 'MER-103',
      agencyName: 'Gulf VIP Gold Reseller',
      ownerUid: '77889900',
      country: '🇦🇪 UAE',
      coinBalance: 120000000,
      totalSoldToday: 22400000,
      discountRate: '15% Bonus',
      status: 'Verified',
    },
    {
      id: 'MER-104',
      agencyName: 'StarChat Express Recharge',
      ownerUid: '55443322',
      country: '🇧🇩 Bangladesh',
      coinBalance: 34000000,
      totalSoldToday: 5100000,
      discountRate: '10% Bonus',
      status: 'Verified',
    },
  ]);

  const [selectedResellerId, setSelectedResellerId] = useState<string>('MER-101');
  const [resellerTransferAmount, setResellerTransferAmount] = useState<string>('5000000');
  const [directRechargeUid, setDirectRechargeUid] = useState<string>(
    userProfile.uid || '10176759'
  );
  const [directRechargeAmount, setDirectRechargeAmount] = useState<string>('500000');

  const [auditLedger, setAuditLedger] = useState<CoinAuditLedgerEntry[]>([
    {
      txId: 'TX-994821',
      timestamp: '11:20 AM',
      type: 'Reseller Transfer',
      operator: 'Super Admin (ADM-1001)',
      targetId: 'MER-101',
      targetName: 'Shehzada Official Coin Agency',
      amount: 10000000,
      status: 'Completed',
    },
    {
      txId: 'TX-994820',
      timestamp: '11:05 AM',
      type: 'Direct User Recharge',
      operator: 'Agency Manager (ADM-1072)',
      targetId: '10176759',
      targetName: userProfile.nickname || '👑 Z O Y A 🕊️',
      amount: 1500000,
      status: 'Completed',
    },
    {
      txId: 'TX-994819',
      timestamp: '10:48 AM',
      type: 'Reseller Transfer',
      operator: 'Super Admin (ADM-1001)',
      targetId: 'MER-103',
      targetName: 'Gulf VIP Gold Reseller',
      amount: 25000000,
      status: 'Completed',
    },
  ]);

  // --------------------------------------------------------------------------
  // 4. STATE: REAL 8-CATEGORY SHOP & PERMANENT ITEM PUBLISHER (ZERO FAKE ITEMS)
  // --------------------------------------------------------------------------
  const mapRealItemToVipAsset = (item: RealShopCatalogItem): VipFrameEntryAsset => {
    const iconByCat: Record<ExactShopCategoryId, string> = {
      car: '🏎️',
      profile_photo_frame: '🖼️',
      lucky_account: '🔢',
      ring: '💍',
      keepsake: '🏆',
      profile_card_bg: '🎴',
      entrance_show: '✨',
      bubble: '💬',
    };
    const assetType: VipFrameEntryAsset['assetType'] =
      item.shopCategory === 'profile_photo_frame'
        ? 'Avatar Frame'
        : item.shopCategory === 'car' || item.shopCategory === 'entrance_show'
        ? 'Entry Effect'
        : item.shopCategory === 'ring' || item.shopCategory === 'keepsake'
        ? 'VIP Badge'
        : 'Custom Gift';
    return {
      id: item.itemId,
      name: item.name,
      shopCategory: item.shopCategory,
      durationDays: item.durationDays,
      durationLabel: item.durationLabel,
      specialNumber: item.specialNumber,
      category: item.shopCategory,
      assetType,
      format: item.mediaFormat,
      previewIcon: iconByCat[item.shopCategory],
      thumbnailDataUrl: item.mediaUrl,
      svgaUrl: item.mediaUrl,
      priceCoins: item.priceCoins,
      vipRequirement: item.durationLabel,
    };
  };

  const [storeAssets, setStoreAssets] = useState<VipFrameEntryAsset[]>([]);
  const [catalogFilterCategory, setCatalogFilterCategory] = useState<
    'all' | ExactShopCategoryId
  >('all');

  useEffect(() => {
    const unsub = subscribeToRealShopCatalog((items) => {
      setStoreAssets(items.filter((i) => i.isActive).map(mapRealItemToVipAsset));
    });
    return unsub;
  }, []);

  const [assignTargetUid, setAssignTargetUid] = useState<string>(userProfile.uid || '');
  const [assignSelectedAssetId, setAssignSelectedAssetId] = useState<string>('');
  const [assignExpiry, setAssignExpiry] = useState<string>('Permanent');
  const [assignedHistory, setAssignedHistory] = useState<AssignedUserPropRecord[]>([]);

  useEffect(() => {
    if (storeAssets.length === 0) {
      setAssignSelectedAssetId('');
      return;
    }
    if (!assignSelectedAssetId || !storeAssets.some((a) => a.id === assignSelectedAssetId)) {
      setAssignSelectedAssetId(storeAssets[0].id);
    }
  }, [storeAssets, assignSelectedAssetId]);

  const [newShopCategory, setNewShopCategory] =
    useState<ExactShopCategoryId>(initialShopCategory);
  const [newDurationDays, setNewDurationDays] = useState<number>(30);
  const [newSpecialNumber, setNewSpecialNumber] = useState<string>('');
  const [newAssetName, setNewAssetName] = useState<string>('');
  const [newAssetFormat, setNewAssetFormat] = useState<VipFrameEntryAsset['format']>('PNG');
  const [newAssetUrl, setNewAssetUrl] = useState<string>('');
  const [newAssetPrice, setNewAssetPrice] = useState<string>('50000');
  const [newAssetPreviewUrl, setNewAssetPreviewUrl] = useState<string>('');
  const [newAssetFileName, setNewAssetFileName] = useState<string>('');
  const [newAssetFileSize, setNewAssetFileSize] = useState<string>('');
  const [isPublishingAsset, setIsPublishingAsset] = useState<boolean>(false);

  useEffect(() => {
    setNewShopCategory(initialShopCategory);
  }, [initialShopCategory]);

  const handleGalleryFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    playUIClick('toggle');
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    let detectedFormat: VipFrameEntryAsset['format'] = 'PNG';
    if (ext === 'gif' || file.type === 'image/gif') detectedFormat = 'GIF';
    else if (ext === 'svga') detectedFormat = 'SVGA';
    else if (ext === 'mp4' || file.type.startsWith('video/')) detectedFormat = 'MP4';
    else if (ext === 'jpg' || ext === 'jpeg' || file.type === 'image/jpeg') detectedFormat = 'JPG';
    else if (ext === 'png' || file.type === 'image/png') detectedFormat = 'PNG';

    setNewAssetFormat(detectedFormat);
    // Keep newShopCategory strictly as selected by Admin (never override Car vs Entrance Show vs Frame vs Ring!)
    setNewAssetFileName(file.name);
    const kb = (file.size / 1024).toFixed(1);
    setNewAssetFileSize(`${kb} KB`);

    if (!newAssetName.trim()) {
      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      setNewAssetName(cleanTitle);
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewAssetPreviewUrl(reader.result);
        setNewAssetUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    triggerToast(`📱 Selected "${file.name}" (${detectedFormat}) for ${newShopCategory}!`);
  };

  // --------------------------------------------------------------------------
  // 5. STATE: REAL-TIME ROOM & USER SECURITY MANAGEMENT
  // --------------------------------------------------------------------------
  const [managedRooms, setManagedRooms] = useState<LiveManagedRoom[]>([
    {
      roomId: 'RM-9650',
      roomName: '👑 Z O Y A Royal Voice Party',
      hostUid: '10176759',
      hostName: '👑 Z O Y A 🕊️',
      seatsCount: 8,
      onlineCount: 428,
      isLocked: false,
      wallpaper: 'Royal Purple',
      status: 'Live',
    },
    {
      roomId: 'RM-8801',
      roomName: '🪙 Official Coin Seller Hub 24/7',
      hostUid: '999999',
      hostName: 'Shehzada Official',
      seatsCount: 15,
      onlineCount: 892,
      isLocked: false,
      wallpaper: 'Golden Palace',
      status: 'Live',
    },
    {
      roomId: 'RM-7742',
      roomName: '🍉 Fruit Party High Rollers Club',
      hostUid: '7742001',
      hostName: '🦋 A YAN 🕊️',
      seatsCount: 9,
      onlineCount: 315,
      isLocked: true,
      wallpaper: 'Cyber Neon',
      status: 'Live',
    },
    {
      roomId: 'RM-6610',
      roomName: '💑 PopoParty CP Romantic Lounge',
      hostUid: '6610992',
      hostName: 'Alizeh Queen',
      seatsCount: 4,
      onlineCount: 164,
      isLocked: false,
      wallpaper: 'Emerald Oasis',
      status: 'Live',
    },
  ]);

  const [managedUsers, setManagedUsers] = useState<ManagedUserSecurityRecord[]>([
    {
      uid: userProfile.uid || '10176759',
      nickname: userProfile.nickname || '👑 Z O Y A 🕊️',
      deviceId: 'DEV-A98F-9921-XM',
      ipAddress: '103.48.192.14',
      vipLevel: 'SVIP 8',
      coins: userCoins,
      deviceBanned: false,
      ipBanned: false,
      idMuted: false,
    },
    {
      uid: '999999',
      nickname: '👑 Shehzada Official',
      deviceId: 'DEV-B77C-1042-PRO',
      ipAddress: '182.176.88.21',
      vipLevel: 'SVIP 8',
      coins: 85000000,
      deviceBanned: false,
      ipBanned: false,
      idMuted: false,
    },
    {
      uid: '44556677',
      nickname: 'ToxicSpammer_99',
      deviceId: 'DEV-X009-BAD-441',
      ipAddress: '45.133.19.88',
      vipLevel: 'VIP 1',
      coins: 250,
      deviceBanned: true,
      ipBanned: true,
      idMuted: true,
    },
    {
      uid: '88332211',
      nickname: '🦋 A YAN 🕊️',
      deviceId: 'DEV-C22D-7741-MAX',
      ipAddress: '110.224.51.19',
      vipLevel: 'VIP 6',
      coins: 4200000,
      deviceBanned: false,
      ipBanned: false,
      idMuted: false,
    },
  ]);

  // --------------------------------------------------------------------------
  // HANDLERS
  // --------------------------------------------------------------------------

  const handleSaveGiftModal = () => {
    const parsedPrice = Math.max(1, parseInt(giftForm.price, 10) || 1000);
    const parsedRebate = Math.min(90, Math.max(0, parseInt(giftForm.rebatePercent, 10) || 50));

    if (!giftForm.name.trim()) {
      triggerToast('⚠️ Please enter a valid Gift Name!');
      return;
    }

    if (editingGift) {
      setGiftsList((prev) =>
        prev.map((item) =>
          item.id === editingGift.id
            ? {
                ...item,
                name: giftForm.name.trim(),
                price: parsedPrice,
                category: giftForm.category,
                svgaUrl: giftForm.svgaUrl.trim(),
                soundFxUrl: giftForm.soundFxUrl.trim(),
                iconEmoji: giftForm.iconEmoji || '🎁',
                rebatePercent: parsedRebate,
              }
            : item
        )
      );
      triggerToast(`✅ Updated Gift "${giftForm.name}"!`);
    } else {
      const nextId = `GIFT-${1001 + giftsList.length}`;
      const created: YamiGiftItem = {
        id: nextId,
        name: giftForm.name.trim(),
        price: parsedPrice,
        category: giftForm.category,
        svgaUrl: giftForm.svgaUrl.trim(),
        soundFxUrl: giftForm.soundFxUrl.trim(),
        iconEmoji: giftForm.iconEmoji || '🎁',
        rebatePercent: parsedRebate,
        isActive: true,
        updatedAt: 'Just Now',
      };
      setGiftsList((prev) => [created, ...prev]);
      triggerToast(`🎁 Added New SVGA Gift "${created.name}" (${created.id})!`);
    }
    setIsGiftModalOpen(false);
    setEditingGift(null);
  };

  const handleBulkDeleteGifts = () => {
    if (selectedGiftIds.length === 0) return;
    const count = selectedGiftIds.length;
    setGiftsList((prev) => prev.filter((g) => !selectedGiftIds.includes(g.id)));
    setSelectedGiftIds([]);
    triggerToast(`🗑️ Deleted ${count} selected gifts from Store!`);
  };

  const handleTransferToReseller = () => {
    const amount = parseInt(resellerTransferAmount, 10) || 0;
    if (amount <= 0 || amount > masterTreasuryCoins) {
      triggerToast('⚠️ Invalid coin transfer amount!');
      return;
    }
    const target = resellers.find((r) => r.id === selectedResellerId);
    if (!target) return;

    setMasterTreasuryCoins((prev) => prev - amount);
    setResellers((prev) =>
      prev.map((r) =>
        r.id === selectedResellerId
          ? { ...r, coinBalance: r.coinBalance + amount, totalSoldToday: r.totalSoldToday + amount }
          : r
      )
    );
    const tx: CoinAuditLedgerEntry = {
      txId: `TX-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'Reseller Transfer',
      operator: 'Super Admin (ADM-1001)',
      targetId: target.id,
      targetName: target.agencyName,
      amount,
      status: 'Completed',
    };
    setAuditLedger((prev) => [tx, ...prev]);
    triggerToast(`🪙 Transferred ${amount.toLocaleString()} Coins to ${target.agencyName}!`);
  };

  const handleDirectUserRecharge = () => {
    const amount = parseInt(directRechargeAmount, 10) || 0;
    if (!directRechargeUid.trim() || amount <= 0) {
      triggerToast('⚠️ Enter valid User ID & Coin Amount!');
      return;
    }
    setMasterTreasuryCoins((prev) => Math.max(0, prev - amount));
    // Also credit live app userCoins!
    onAddCoins(amount);

    const tx: CoinAuditLedgerEntry = {
      txId: `TX-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'Direct User Recharge',
      operator: 'Super Admin (ADM-1001)',
      targetId: directRechargeUid.trim(),
      targetName:
        directRechargeUid.trim() === (userProfile.uid || '10176759')
          ? userProfile.nickname
          : `User #${directRechargeUid.trim()}`,
      amount,
      status: 'Completed',
    };
    setAuditLedger((prev) => [tx, ...prev]);
    triggerToast(
      `⚡ Instant Recharged +${amount.toLocaleString()} Coins to UID ${directRechargeUid}!`
    );
  };

  const handleDirectAssignAsset = async () => {
    const asset = storeAssets.find((a) => a.id === assignSelectedAssetId);
    const targetUid = assignTargetUid.trim();
    if (!asset) {
      triggerToast('⚠️ Pehle Shop me ek item publish karein phir assign karein!');
      return;
    }
    if (!/^[1-9][0-9]{7}$/.test(targetUid)) {
      triggerToast('⚠️ Valid 8-digit User UID enter karein (e.g. 41062499)!');
      return;
    }

    const exactCat = resolveExactCategoryFromAsset(asset);
    const catMeta =
      EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === exactCat) || EXACT_SIDEBAR_CATEGORIES[0];
    const durationDays =
      assignExpiry === '7 Days'
        ? 7
        : assignExpiry === '15 Days'
        ? 15
        : assignExpiry === '30 Days'
        ? 30
        : assignExpiry === '90 Days'
        ? 90
        : 0;
    const durationLabel = formatDurationLabel(durationDays);
    const mediaUrl = asset.thumbnailDataUrl || asset.svgaUrl;

    const sendRes = await sendOrAssignBackpackItemToUid({
      senderAppUid: userProfile.uid || '10000000',
      recipientAppUid: targetUid,
      item: {
        itemId: asset.id,
        name: asset.name,
        shopCategory: exactCat,
        priceCoins: asset.priceCoins,
        durationDays,
        durationLabel,
        mediaUrl,
        mediaFormat: asset.format,
        specialNumber: asset.specialNumber,
      },
    });

    if (!sendRes.ok) {
      triggerToast(sendRes.errorMessage || '⚠️ Could not assign item.');
      return;
    }

    const record: AssignedUserPropRecord = {
      id: `ASN-${Math.floor(100 + Math.random() * 900)}`,
      userId: targetUid,
      assetName: asset.name,
      shopCategoryLabel: catMeta.fullLabel,
      assetType: asset.assetType,
      expiryLabel: durationLabel,
      assignedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      thumbnailDataUrl: mediaUrl,
    };
    setAssignedHistory((prev) => [record, ...prev]);

    triggerToast(
      `✅ "${asset.name}" sent to UID ${targetUid} -> My backpack (${catMeta.backpackSidebarLabel})!`
    );
  };

  const handleCopyStandaloneCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(STANDALONE_YAMI_STAR_ADMIN_CODE);
      triggerToast('📋 Complete HTML5 + CSS3 + JS Super Admin Code Copied to Clipboard!');
    }
  };

  const handleDownloadStandaloneHtml = () => {
    const blob = new Blob([STANDALONE_YAMI_STAR_ADMIN_CODE], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yami-star-super-admin-panel.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerToast('⬇️ Downloaded yami-star-super-admin-panel.html!');
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-md flex items-center justify-center p-0 sm:p-3 select-none"
      onClick={onClose}
    >
      {/* MAIN RESPONSIVE SUPER ADMIN SHELL (LUXURY DARK PURPLE & GOLD THEME) */}
      <div
        className="w-full max-w-[1180px] h-full sm:h-[92vh] sm:rounded-[22px] bg-[#0B0616] border border-[#FACC15]/40 shadow-[0_20px_70px_rgba(0,0,0,0.95),0_0_40px_rgba(147,51,234,0.3)] flex flex-col md:flex-row overflow-hidden text-white relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOAST NOTIFICATION */}
        {toastMsg && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-full bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#D97706] text-[#140B29] font-black text-xs shadow-[0_6px_25px_rgba(250,204,21,0.65)] border border-[#FEF08A]">
            {toastMsg}
          </div>
        )}

        {/* ================= LEFT / TOP LUXURY PURPLE & GOLD SIDEBAR ================= */}
        <aside className="w-full md:w-[240px] bg-gradient-to-b from-[#170B30] via-[#120826] to-[#080311] border-b md:border-b-0 md:border-r border-[#FACC15]/25 flex flex-col shrink-0">
          {/* Brand Header */}
          <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#FACC15]/20">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FEF08A] via-[#FACC15] to-[#B45309] flex items-center justify-center text-lg shadow-[0_0_15px_rgba(250,204,21,0.5)]">
                👑
              </div>
              <div>
                <div className="text-[14px] font-black tracking-wider text-[#FEF08A] leading-none">
                  YAMI STAR
                </div>
                <div className="text-[10px] font-bold text-[#C084FC] mt-0.5">
                  Super Admin Engine
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playUIClick('close');
                onClose();
              }}
              className="md:hidden w-7 h-7 rounded-full bg-white/10 text-white/80 flex items-center justify-center text-xs font-bold"
            >
              ✕
            </button>
          </div>

          {/* Navigation Items (Horizontal scroll on mobile, vertical stack on desktop) */}
          <nav className="flex md:flex-col gap-1.5 p-2.5 overflow-x-auto no-scrollbar md:flex-1">
            {(
              [
                { id: 'dashboard', icon: '📊', label: 'Dashboard', badge: 'Live' },
                { id: 'vip_noble', icon: '👑', label: 'VIP Noble System', badge: 'VIP 1-7' },
                { id: 'gifts', icon: '🎁', label: '200+ Gifts', badge: `${giftsList.length}` },
                { id: 'admins', icon: '🛡️', label: 'Super Admin', badge: `${adminsList.length}` },
                { id: 'resellers', icon: '🪙', label: 'Resellers', badge: 'Coins' },
                { id: 'rooms', icon: '🎙️', label: 'User/Rooms', badge: `${managedRooms.length}` },
                { id: 'store', icon: '✨', label: 'Store & VIP', badge: 'SVGA' },
                { id: 'settings', icon: '⚙️', label: 'Settings', badge: 'API' },
                { id: 'code', icon: '💻', label: 'HTML/CSS/JS Code', badge: 'Full' },
              ] as const
            ).map((item) => {
              const active = sidebarTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setSidebarTab(item.id);
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#FACC15]/25 via-[#9333EA]/30 to-[#FACC15]/10 text-[#FEF08A] border border-[#FACC15]/60 shadow-[0_0_14px_rgba(250,204,21,0.2)]'
                      : 'text-white/65 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-sm">{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-black ${
                      active
                        ? 'bg-[#FACC15] text-[#140B29]'
                        : 'bg-white/10 text-white/65'
                    }`}
                  >
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Bottom Master Treasury Status */}
          <div className="hidden md:block p-3 m-2.5 rounded-xl bg-[#1E113A]/90 border border-[#FACC15]/30">
            <div className="text-[10px] font-bold text-[#C084FC] uppercase tracking-wider">
              Master Coin Treasury
            </div>
            <div className="text-sm font-black text-[#FEF08A] tabular-nums mt-0.5">
              🪙 {masterTreasuryCoins.toLocaleString()}
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <button
                type="button"
                onClick={onPopulateEntireShop}
                className="flex-1 py-1.5 rounded-lg bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-[10.5px] shadow"
              >
                ⚡ 1-Tap Sync Shop
              </button>
              <button
                type="button"
                onClick={onOpenShopModal}
                className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[10.5px] font-bold"
              >
                🏪
              </button>
            </div>
          </div>
        </aside>

        {/* ================= MAIN CONTENT AREA ================= */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-gradient-to-br from-[#120924] via-[#0B0616] to-[#160B2E]">
          {/* Top Header Bar */}
          <header className="px-4 py-3 bg-[#150B2A]/90 border-b border-[#FACC15]/25 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              <h1 className="text-sm sm:text-base font-black text-[#FEF08A] tracking-wide flex items-center gap-2">
                <span>
                  {sidebarTab === 'dashboard' && '📊 Yami Star & StarChat Executive Dashboard'}
                  {sidebarTab === 'gifts' && `🎁 Dynamic 200+ Gift Store Manager (${giftsList.length} Gifts)`}
                  {sidebarTab === 'admins' && `🛡️ Super Admin & 100+ Admin Role System (${adminsList.length} Staff)`}
                  {sidebarTab === 'resellers' && '🪙 Coin Seller & Merchant Agency Treasury'}
                  {sidebarTab === 'rooms' && '🎙️ Real-Time Voice Room & User Security Monitor'}
                  {sidebarTab === 'store' && '✨ VIP, Avatar Frame & Entry Effect Engine'}
                  {sidebarTab === 'settings' && '⚙️ Backend API (Node.js / Firebase) & System Settings'}
                  {sidebarTab === 'code' && '💻 Complete HTML5, CSS3 & JS Source Code'}
                </span>
              </h1>
              <p className="text-[11px] text-white/60">
                UID: <strong className="text-[#FACC15]">{userProfile.uid || '10176759'}</strong> •
                Live Wallet: <strong className="text-[#4ADE80]">{userCoins.toLocaleString()} Coins</strong> •
                Shop Status: <strong className="text-[#C084FC]">{isShopPopulated ? `Synced (${lastPopulatedTimestamp})` : 'Pending'}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSidebarTab('code')}
                className="px-3 py-1.5 rounded-lg bg-[#9333EA]/30 hover:bg-[#9333EA]/50 border border-[#C084FC]/50 text-[#F5D0FE] text-xs font-extrabold transition-colors"
              >
                &lt;/&gt; Get HTML/CSS/JS
              </button>
              <button
                type="button"
                onClick={onClose}
                className="hidden md:flex w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 items-center justify-center text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
          </header>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-5">
            {/* =================================================================
                VIP NOBLE SYSTEM & DASHBOARD TABS
               ================================================================= */}
            {sidebarTab === 'vip_noble' && (
              <div className="h-[76vh] rounded-2xl overflow-hidden border border-[#FACC15]/40 shadow-2xl">
                <VipNobleAdminPanel
                  currentUserProfile={userProfile}
                  onRefreshProfile={() => {
                    if (onUpdateProfile) {
                      onUpdateProfile(loadGlobalCurrentUser());
                    }
                  }}
                />
              </div>
            )}

            {sidebarTab === 'dashboard' && (
              <div className="space-y-4">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#1A0E33] border border-[#FACC15]/35 shadow-lg">
                    <div className="text-[11px] text-white/60 font-semibold">Dynamic Store Gifts</div>
                    <div className="text-2xl font-black text-[#FEF08A] mt-1 tabular-nums">
                      {giftsList.length} SVGA
                    </div>
                    <div className="text-[10.5px] text-[#4ADE80] mt-1">
                      5 Categories • Lazy Paginated
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#1A0E33] border border-[#C084FC]/35 shadow-lg">
                    <div className="text-[11px] text-white/60 font-semibold">Admin Role Hierarchy</div>
                    <div className="text-2xl font-black text-[#E9D5FF] mt-1 tabular-nums">
                      {adminsList.length} Admins
                    </div>
                    <div className="text-[10.5px] text-[#C084FC] mt-1">
                      Super • Official • Mod • Agency
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#1A0E33] border border-[#34D399]/35 shadow-lg">
                    <div className="text-[11px] text-white/60 font-semibold">Master Coin Treasury</div>
                    <div className="text-2xl font-black text-[#34D399] mt-1 tabular-nums">
                      {(masterTreasuryCoins / 1000000).toFixed(1)}M 🪙
                    </div>
                    <div className="text-[10.5px] text-white/60 mt-1">
                      {resellers.length} Official Coin Agencies
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#1A0E33] border border-[#38BDF8]/35 shadow-lg">
                    <div className="text-[11px] text-white/60 font-semibold">Active Voice Rooms</div>
                    <div className="text-2xl font-black text-[#38BDF8] mt-1 tabular-nums">
                      {managedRooms.filter((r) => r.status === 'Live').length} Rooms
                    </div>
                    <div className="text-[10.5px] text-[#BAE6FD] mt-1">
                      4 to 15 Seats Real-Time Control
                    </div>
                  </div>
                </div>

                {/* Quick Launch Cards for All 5 Modules */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/30 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#FEF08A] uppercase">
                          1. 200+ Gift Store Manager
                        </span>
                        <span className="text-lg">🎁</span>
                      </div>
                      <p className="text-xs text-white/65 mt-1.5">
                        Search, filter, bulk-select, and manage {giftsList.length}+ Normal, VIP, Luxury, Combo &amp; Lucky gifts with SVGA &amp; Sound FX links.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('gifts')}
                      className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs"
                    >
                      Open 200+ Gift Manager →
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/30 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#FEF08A] uppercase">
                          2. 100+ Admin Role Matrix
                        </span>
                        <span className="text-lg">🛡️</span>
                      </div>
                      <p className="text-xs text-white/65 mt-1.5">
                        Configure hierarchy permissions (Only Coin Recharge, Only User Ban, Only Store Control) across {adminsList.length} admin accounts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('admins')}
                      className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#9333EA] to-[#6B21A8] text-white border border-[#FACC15]/40 font-black text-xs"
                    >
                      Manage 108 Admins →
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/30 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#FEF08A] uppercase">
                          3. Coin Seller &amp; Recharge
                        </span>
                        <span className="text-lg">🪙</span>
                      </div>
                      <p className="text-xs text-white/65 mt-1.5">
                        Transfer coins to Reseller Agencies, run Instant UID Coin Recharge, and audit daily sales ledger.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('resellers')}
                      className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black text-xs"
                    >
                      Open Reseller &amp; Recharge →
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/30 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#FEF08A] uppercase">
                          4. VIP, Frame &amp; Entry Engine
                        </span>
                        <span className="text-lg">✨</span>
                      </div>
                      <p className="text-xs text-white/65 mt-1.5">
                        Upload SVGA/PNG frames &amp; entrance mounts, and directly assign to any User ID with custom expiry or Permanent status.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('store')}
                      className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#BE185D] text-white font-black text-xs"
                    >
                      Open VIP &amp; Frame Engine →
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/30 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#FEF08A] uppercase">
                          5. Live Room &amp; User Security
                        </span>
                        <span className="text-lg">🎙️</span>
                      </div>
                      <p className="text-xs text-white/65 mt-1.5">
                        Switch room seats (4 to 15 seats), lock/close rooms, change wallpaper, and enforce Device Ban, IP Ban, or ID Mute.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('rooms')}
                      className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#1D4ED8] text-white font-black text-xs"
                    >
                      Monitor Rooms &amp; Users →
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#FEF08A] uppercase">
                          6. Standalone HTML/CSS/JS Code
                        </span>
                        <span className="text-lg">💻</span>
                      </div>
                      <p className="text-xs text-white/65 mt-1.5">
                        Copy or download the complete single-file HTML5, CSS3 &amp; Vanilla JS Super Admin code ready for Node.js/Firebase APIs.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('code')}
                      className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#F59E0B] text-[#140B29] font-black text-xs"
                    >
                      View &amp; Download Code →
                    </button>
                  </div>
                </div>

                {/* Live Subordinate Admin Role Granular Permission Matrix on Dashboard */}
                <div className="p-4 rounded-2xl bg-[#170C2E] border border-[#FACC15]/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase">
                        🛡️ Subordinate Admin Role Permission Matrix (Quick Toggle)
                      </h3>
                      <p className="text-[11px] text-white/60">
                        Toggle granular access checkboxes (<strong className="text-[#FEF08A]">Recharge Access</strong>, <strong className="text-[#FEF08A]">Ban Users</strong>, <strong className="text-[#FEF08A]">Store Edit</strong>, etc.) for subordinate admin roles (`Official Admin`, `Moderator`, `Agency Manager`).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('admins')}
                      className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#140B29] font-black text-xs"
                    >
                      Open Full 108-Admin Matrix →
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-white/15 bg-[#0C061A]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#1B0E36] border-b border-white/15 text-[#FEF08A]">
                          <th className="py-2 px-3 font-black uppercase text-[10.5px]">
                            Subordinate Role
                          </th>
                          <th className="py-2 px-2.5 text-center">🪙 Recharge Access</th>
                          <th className="py-2 px-2.5 text-center">🚫 Ban Users</th>
                          <th className="py-2 px-2.5 text-center">🏪 Store Edit</th>
                          <th className="py-2 px-2.5 text-center">🎙️ Room Mod</th>
                          <th className="py-2 px-2.5 text-center">💼 Reseller</th>
                          <th className="py-2 px-2.5 text-center">✨ VIP Assign</th>
                          <th className="py-2 px-2.5 text-center">📜 Audit Logs</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(['Official Admin', 'Moderator', 'Agency Manager'] as const).map(
                          (subRole) => (
                            <tr
                              key={subRole}
                              className="border-b border-white/10 last:border-b-0 hover:bg-white/[0.03]"
                            >
                              <td className="py-2.5 px-3 font-black text-[#FEF08A]">{subRole}</td>
                              {(
                                [
                                  { key: 'onlyCoinRecharge', label: 'Recharge Access' },
                                  { key: 'onlyUserBan', label: 'Ban Users' },
                                  { key: 'onlyStoreControl', label: 'Store Edit' },
                                  { key: 'roomModeration', label: 'Room Moderation' },
                                  { key: 'resellerTransfer', label: 'Reseller Transfer' },
                                  { key: 'vipFrameAssign', label: 'VIP Frame Assign' },
                                  { key: 'auditLogView', label: 'Audit Log View' },
                                ] as const
                              ).map((permCol) => {
                                const isChecked = roleMatrixConfig[subRole][permCol.key];
                                return (
                                  <td key={permCol.key} className="py-2.5 px-2.5 text-center">
                                    <label className="inline-flex items-center justify-center gap-1.5 cursor-pointer select-none px-2 py-1 rounded-lg bg-black/40 border border-white/10 hover:border-[#FACC15]/50">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          playUIClick('toggle');
                                          const nextVal = !isChecked;
                                          setRoleMatrixConfig((prev) => ({
                                            ...prev,
                                            [subRole]: {
                                              ...prev[subRole],
                                              [permCol.key]: nextVal,
                                            },
                                          }));
                                          setAdminsList((prev) =>
                                            prev.map((a) =>
                                              a.role === subRole
                                                ? {
                                                    ...a,
                                                    permissions: {
                                                      ...a.permissions,
                                                      [permCol.key]: nextVal,
                                                    },
                                                  }
                                                : a
                                            )
                                          );
                                          triggerToast(
                                            `${nextVal ? '✅ Enabled' : '🔒 Disabled'} "${permCol.label}" for ${subRole} role!`
                                          );
                                        }}
                                        className="w-4 h-4 accent-[#FACC15] cursor-pointer"
                                      />
                                      <span
                                        className={`text-[10px] font-black ${
                                          isChecked ? 'text-[#FACC15]' : 'text-white/35'
                                        }`}
                                      >
                                        {isChecked ? 'ON' : 'OFF'}
                                      </span>
                                    </label>
                                  </td>
                                );
                              })}
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB 1: DYNAMIC 200+ GIFT STORE MANAGER
               ================================================================= */}
            {sidebarTab === 'gifts' && (
              <div className="space-y-4">
                {/* Top Controls: Search, Category Filter, Bulk Actions, Add Gift */}
                <div className="p-3.5 rounded-2xl bg-[#180C30] border border-[#FACC15]/30 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                    <input
                      type="text"
                      value={giftSearch}
                      onChange={(e) => {
                        setGiftSearch(e.target.value);
                        setGiftPage(1);
                      }}
                      placeholder="🔍 Search 210+ gifts by name or ID..."
                      className="px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/35 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#FACC15] flex-1 min-w-[180px]"
                    />
                    <select
                      value={giftCategoryFilter}
                      onChange={(e) => {
                        setGiftCategoryFilter(e.target.value as 'All' | GiftCategoryType);
                        setGiftPage(1);
                      }}
                      className="px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/35 text-xs text-[#FEF08A] font-bold focus:outline-none"
                    >
                      <option value="All">All Categories ({giftsList.length})</option>
                      <option value="Normal">Normal</option>
                      <option value="VIP">VIP</option>
                      <option value="Luxury">Luxury</option>
                      <option value="Combo">Combo</option>
                      <option value="Lucky">Lucky</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const pageIds = paginatedGifts.map((g) => g.id);
                        const allSelected = pageIds.every((id) => selectedGiftIds.includes(id));
                        if (allSelected) {
                          setSelectedGiftIds((prev) => prev.filter((id) => !pageIds.includes(id)));
                        } else {
                          setSelectedGiftIds((prev) => Array.from(new Set([...prev, ...pageIds])));
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-bold text-white"
                    >
                      ☑️ Select Page ({selectedGiftIds.length})
                    </button>

                    {selectedGiftIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkDeleteGifts}
                        className="px-3 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-xs font-black text-white"
                      >
                        🗑️ Delete ({selectedGiftIds.length})
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingGift(null);
                        setGiftForm({
                          name: '',
                          price: '50000',
                          category: 'Luxury',
                          svgaUrl: 'https://cdn.yamistar.live/svga/new_luxury.svga',
                          soundFxUrl: 'https://cdn.yamistar.live/sfx/new_luxury.mp3',
                          iconEmoji: '👑',
                          rebatePercent: '50',
                        });
                        setIsGiftModalOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs shadow"
                    >
                      + Add SVGA Gift
                    </button>
                  </div>
                </div>

                {/* Paginated 200+ Gift Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {paginatedGifts.map((gift) => {
                    const isChecked = selectedGiftIds.includes(gift.id);
                    return (
                      <div
                        key={gift.id}
                        className={`p-3 rounded-2xl border transition-all relative flex flex-col justify-between ${
                          isChecked
                            ? 'bg-[#29154E] border-[#FACC15] shadow-[0_0_15px_rgba(250,204,21,0.25)]'
                            : 'bg-[#150B2A] border-white/10 hover:border-[#FACC15]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedGiftIds((prev) =>
                                prev.includes(gift.id)
                                  ? prev.filter((id) => id !== gift.id)
                                  : [...prev, gift.id]
                              );
                            }}
                            className="w-3.5 h-3.5 accent-[#FACC15] cursor-pointer"
                          />
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-[#9333EA]/30 text-[#E9D5FF] border border-[#C084FC]/30">
                            {gift.category}
                          </span>
                        </div>

                        <div className="my-2.5 flex flex-col items-center text-center">
                          <div className="w-12 h-12 rounded-2xl bg-black/40 border border-[#FACC15]/25 flex items-center justify-center text-2xl shadow-inner overflow-hidden">
                            {gift.thumbnailUrl ? (
                              <img
                                src={gift.thumbnailUrl}
                                alt={gift.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              gift.iconEmoji
                            )}
                          </div>
                          <div className="text-xs font-extrabold text-white mt-2 truncate w-full">
                            {gift.name}
                          </div>
                          <div className="text-[11px] font-black text-[#FACC15] tabular-nums mt-0.5">
                            🪙 {gift.price.toLocaleString()}
                          </div>
                          <div className="text-[9.5px] text-white/45 truncate w-full mt-0.5">
                            {gift.id} • Rebate {gift.rebatePercent}%
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGift(gift);
                              setGiftForm({
                                name: gift.name,
                                price: String(gift.price),
                                category: gift.category,
                                svgaUrl: gift.svgaUrl,
                                soundFxUrl: gift.soundFxUrl,
                                iconEmoji: gift.iconEmoji,
                                rebatePercent: String(gift.rebatePercent),
                              });
                              setIsGiftModalOpen(true);
                            }}
                            className="flex-1 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-[#FEF08A]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGiftsList((prev) => prev.filter((g) => g.id !== gift.id));
                              triggerToast(`🗑️ Removed Gift ${gift.name}`);
                            }}
                            className="px-2 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-[10.5px] font-bold text-red-300"
                          >
                            Del
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Bar */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#150B2A] border border-white/10">
                  <span className="text-xs text-white/65">
                    Showing page <strong className="text-[#FEF08A]">{giftPage}</strong> of{' '}
                    <strong className="text-[#FEF08A]">{totalGiftPages}</strong> ({filteredGifts.length} gifts)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={giftPage <= 1}
                      onClick={() => setGiftPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded-lg bg-white/10 disabled:opacity-40 text-xs font-bold"
                    >
                      ‹ Prev
                    </button>
                    <button
                      type="button"
                      disabled={giftPage >= totalGiftPages}
                      onClick={() => setGiftPage((p) => Math.min(totalGiftPages, p + 1))}
                      className="px-3 py-1 rounded-lg bg-[#FACC15] text-[#140B29] disabled:opacity-40 text-xs font-black"
                    >
                      Next ›
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB 2: SUPER ADMIN & 100+ ADMIN ROLE SYSTEM + PERMISSION MATRIX
               ================================================================= */}
            {sidebarTab === 'admins' && (
              <div className="space-y-4">
                {/* Full Multi-Role Subordinate Permission Matrix Grid + Create Admin */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                  {/* Left: Subordinate Role Granular Permission Matrix Grid */}
                  <div className="xl:col-span-8 p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/40 space-y-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#FACC15] text-[#140B29] text-[10px] font-black uppercase">
                            RBAC Engine
                          </span>
                          <h3 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase tracking-wide">
                            👑 Subordinate Admin Role Permission Matrix
                          </h3>
                        </div>
                        <p className="text-[11px] text-white/65 mt-1">
                          Toggle granular access checkboxes (<strong className="text-[#FEF08A]">Recharge Access</strong>, <strong className="text-[#FEF08A]">Ban Users</strong>, <strong className="text-[#FEF08A]">Store Edit</strong>, etc.) across subordinate admin roles.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={selectedRoleForMatrix}
                          onChange={(e) =>
                            setSelectedRoleForMatrix(e.target.value as AdminRoleHierarchy)
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#0B0518] border border-[#FACC15]/50 text-xs font-black text-[#FEF08A] focus:outline-none"
                        >
                          <option value="Official Admin">Focus: Official Admin</option>
                          <option value="Moderator">Focus: Moderator</option>
                          <option value="Agency Manager">Focus: Agency Manager</option>
                          <option value="Super Admin">Focus: Super Admin</option>
                        </select>
                      </div>
                    </div>

                    {/* Quick Isolation Preset Bar for Selected Subordinate Role */}
                    <div className="p-2.5 rounded-xl bg-[#0E0720] border border-[#FACC15]/25 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#E9D5FF]">
                        ⚡ Quick Preset for <span className="text-[#FEF08A] underline">{selectedRoleForMatrix}</span>:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const preset: AdminPermissionSet = {
                              onlyCoinRecharge: true,
                              onlyUserBan: false,
                              onlyStoreControl: false,
                              roomModeration: false,
                              resellerTransfer: false,
                              vipFrameAssign: false,
                              auditLogView: false,
                            };
                            setRoleMatrixConfig((prev) => ({
                              ...prev,
                              [selectedRoleForMatrix]: preset,
                            }));
                            setAdminsList((prev) =>
                              prev.map((a) =>
                                a.role === selectedRoleForMatrix
                                  ? { ...a, permissions: { ...preset } }
                                  : a
                              )
                            );
                            triggerToast(`🪙 Set "${selectedRoleForMatrix}" to ONLY Recharge Access!`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-[10.5px] font-black text-[#FEF08A]"
                        >
                          Only Recharge Access
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const preset: AdminPermissionSet = {
                              onlyCoinRecharge: false,
                              onlyUserBan: true,
                              onlyStoreControl: false,
                              roomModeration: false,
                              resellerTransfer: false,
                              vipFrameAssign: false,
                              auditLogView: false,
                            };
                            setRoleMatrixConfig((prev) => ({
                              ...prev,
                              [selectedRoleForMatrix]: preset,
                            }));
                            setAdminsList((prev) =>
                              prev.map((a) =>
                                a.role === selectedRoleForMatrix
                                  ? { ...a, permissions: { ...preset } }
                                  : a
                              )
                            );
                            triggerToast(`🚫 Set "${selectedRoleForMatrix}" to ONLY Ban Users!`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-[10.5px] font-black text-rose-200"
                        >
                          Only Ban Users
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const preset: AdminPermissionSet = {
                              onlyCoinRecharge: false,
                              onlyUserBan: false,
                              onlyStoreControl: true,
                              roomModeration: false,
                              resellerTransfer: false,
                              vipFrameAssign: false,
                              auditLogView: false,
                            };
                            setRoleMatrixConfig((prev) => ({
                              ...prev,
                              [selectedRoleForMatrix]: preset,
                            }));
                            setAdminsList((prev) =>
                              prev.map((a) =>
                                a.role === selectedRoleForMatrix
                                  ? { ...a, permissions: { ...preset } }
                                  : a
                              )
                            );
                            triggerToast(`🏪 Set "${selectedRoleForMatrix}" to ONLY Store Edit!`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/40 text-[10.5px] font-black text-purple-200"
                        >
                          Only Store Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const preset: AdminPermissionSet = {
                              onlyCoinRecharge: true,
                              onlyUserBan: true,
                              onlyStoreControl: true,
                              roomModeration: true,
                              resellerTransfer: true,
                              vipFrameAssign: true,
                              auditLogView: true,
                            };
                            setRoleMatrixConfig((prev) => ({
                              ...prev,
                              [selectedRoleForMatrix]: preset,
                            }));
                            setAdminsList((prev) =>
                              prev.map((a) =>
                                a.role === selectedRoleForMatrix
                                  ? { ...a, permissions: { ...preset } }
                                  : a
                              )
                            );
                            triggerToast(`✅ Granted All Permissions to "${selectedRoleForMatrix}"!`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10.5px] font-black text-emerald-200"
                        >
                          Grant All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const preset: AdminPermissionSet = {
                              onlyCoinRecharge: false,
                              onlyUserBan: false,
                              onlyStoreControl: false,
                              roomModeration: false,
                              resellerTransfer: false,
                              vipFrameAssign: false,
                              auditLogView: false,
                            };
                            setRoleMatrixConfig((prev) => ({
                              ...prev,
                              [selectedRoleForMatrix]: preset,
                            }));
                            setAdminsList((prev) =>
                              prev.map((a) =>
                                a.role === selectedRoleForMatrix
                                  ? { ...a, permissions: { ...preset } }
                                  : a
                              )
                            );
                            triggerToast(`🔒 Revoked All Permissions for "${selectedRoleForMatrix}"!`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[10.5px] font-bold text-white/75"
                        >
                          Revoke All
                        </button>
                      </div>
                    </div>

                    {/* Interactive Side-by-Side Subordinate Role Matrix Table */}
                    <div className="overflow-x-auto rounded-xl border border-white/15 bg-[#0C061A]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#1B0E36] border-b border-white/15 text-[#FEF08A]">
                            <th className="py-2.5 px-3 font-black uppercase text-[10.5px]">
                              Granular Access Capability
                            </th>
                            {(
                              [
                                { role: 'Super Admin', badge: 'Root Tier', sub: 'Full Control' },
                                { role: 'Official Admin', badge: 'Subordinate L1', sub: 'Operations' },
                                { role: 'Moderator', badge: 'Subordinate L2', sub: 'Safety & Rooms' },
                                { role: 'Agency Manager', badge: 'Subordinate L3', sub: 'Coins & Sales' },
                              ] as const
                            ).map((col) => {
                              const isFocused = selectedRoleForMatrix === col.role;
                              return (
                                <th
                                  key={col.role}
                                  onClick={() => setSelectedRoleForMatrix(col.role)}
                                  className={`py-2.5 px-3 text-center cursor-pointer transition-colors ${
                                    isFocused
                                      ? 'bg-[#FACC15]/15 border-x border-[#FACC15]/40'
                                      : 'hover:bg-white/5'
                                  }`}
                                >
                                  <div className="text-[11px] font-black text-white">{col.role}</div>
                                  <div className="text-[9.5px] font-bold text-[#FACC15]">{col.badge}</div>
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {(
                            [
                              {
                                key: 'onlyCoinRecharge',
                                title: 'Recharge Access',
                                desc: 'Instant UID coin recharge & wallet top-up',
                                icon: '🪙',
                              },
                              {
                                key: 'onlyUserBan',
                                title: 'Ban Users',
                                desc: 'Device Ban, IP Ban, ID Mute & kick powers',
                                icon: '🚫',
                              },
                              {
                                key: 'onlyStoreControl',
                                title: 'Store Edit',
                                desc: 'Add, edit, price & delete 200+ SVGA gifts',
                                icon: '🏪',
                              },
                              {
                                key: 'roomModeration',
                                title: 'Room Moderation',
                                desc: 'Switch 4–15 mic seats, lock/close rooms & wallpaper',
                                icon: '🎙️',
                              },
                              {
                                key: 'resellerTransfer',
                                title: 'Reseller Transfer',
                                desc: 'Wholesale coin transfer to merchant agencies',
                                icon: '💼',
                              },
                              {
                                key: 'vipFrameAssign',
                                title: 'VIP & Frame Assign',
                                desc: 'Direct assign SVGA frames, mounts & VIP badges',
                                icon: '✨',
                              },
                              {
                                key: 'auditLogView',
                                title: 'Audit Log Access',
                                desc: 'Inspect daily sales ledger & security logs',
                                icon: '📜',
                              },
                            ] as const
                          ).map((perm) => (
                            <tr
                              key={perm.key}
                              className="border-b border-white/10 last:border-b-0 hover:bg-white/[0.03]"
                            >
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-base">{perm.icon}</span>
                                  <div>
                                    <div className="font-black text-white text-xs">
                                      {perm.title}
                                    </div>
                                    <div className="text-[10px] text-white/50">{perm.desc}</div>
                                  </div>
                                </div>
                              </td>
                              {(
                                [
                                  'Super Admin',
                                  'Official Admin',
                                  'Moderator',
                                  'Agency Manager',
                                ] as const
                              ).map((roleName) => {
                                const isChecked = roleMatrixConfig[roleName][perm.key];
                                const isFocused = selectedRoleForMatrix === roleName;
                                return (
                                  <td
                                    key={roleName}
                                    className={`py-2.5 px-3 text-center ${
                                      isFocused ? 'bg-[#FACC15]/[0.07]' : ''
                                    }`}
                                  >
                                    <label className="inline-flex items-center justify-center gap-1.5 cursor-pointer select-none px-2.5 py-1 rounded-lg border transition-all hover:scale-105 bg-black/40 border-white/15">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          playUIClick('toggle');
                                          const nextVal = !isChecked;
                                          setSelectedRoleForMatrix(roleName);
                                          setRoleMatrixConfig((prev) => ({
                                            ...prev,
                                            [roleName]: {
                                              ...prev[roleName],
                                              [perm.key]: nextVal,
                                            },
                                          }));
                                        }}
                                        className="w-4 h-4 accent-[#FACC15] rounded cursor-pointer"
                                      />
                                      <span
                                        className={`text-[10px] font-black uppercase ${
                                          isChecked ? 'text-[#FACC15]' : 'text-white/35'
                                        }`}
                                      >
                                        {isChecked ? 'ON' : 'OFF'}
                                      </span>
                                    </label>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminsList((prev) =>
                            prev.map((adm) =>
                              adm.role === selectedRoleForMatrix
                                ? {
                                    ...adm,
                                    permissions: { ...roleMatrixConfig[selectedRoleForMatrix] },
                                  }
                                : adm
                            )
                          );
                          triggerToast(
                            `✅ Synced "${selectedRoleForMatrix}" checkboxes to all matching subordinate accounts!`
                          );
                        }}
                        className="flex-1 min-w-[220px] py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs shadow"
                      >
                        Sync &ldquo;{selectedRoleForMatrix}&rdquo; Matrix to Role Accounts
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminsList((prev) =>
                            prev.map((adm) => ({
                              ...adm,
                              permissions: { ...roleMatrixConfig[adm.role] },
                            }))
                          );
                          triggerToast(
                            `🚀 Synced entire 4-Role Permission Matrix across all ${adminsList.length} Admin accounts!`
                          );
                        }}
                        className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#9333EA] to-[#6B21A8] border border-[#FACC15]/40 text-white font-black text-xs"
                      >
                        Sync All 4 Roles to {adminsList.length} Admins
                      </button>
                    </div>
                  </div>

                  {/* Right: Create New Subordinate Admin Account */}
                  <div className="xl:col-span-4 p-4 rounded-2xl bg-[#180C30] border border-[#C084FC]/35 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="text-xs sm:text-sm font-black text-[#E9D5FF] uppercase">
                        ➕ Create Subordinate Admin
                      </h3>
                      <p className="text-[11px] text-white/60 mt-0.5">
                        Onboard Official Admins, Moderators, or Agency Managers with role matrix permissions.
                      </p>

                      <div className="space-y-2.5 mt-3">
                        <div>
                          <label className="text-[10.5px] font-bold text-white/60 block mb-1">
                            Admin Nickname / Handle
                          </label>
                          <input
                            type="text"
                            value={newAdminName}
                            onChange={(e) => setNewAdminName(e.target.value)}
                            placeholder="e.g., Official_Zoya_Admin"
                            className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/15 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10.5px] font-bold text-white/60 block mb-1">
                            Subordinate Role Tier
                          </label>
                          <select
                            value={newAdminRole}
                            onChange={(e) => setNewAdminRole(e.target.value as AdminRoleHierarchy)}
                            className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/15 text-xs text-[#FEF08A] font-bold"
                          >
                            <option value="Official Admin">Official Admin (Subordinate L1)</option>
                            <option value="Moderator">Moderator (Subordinate L2)</option>
                            <option value="Agency Manager">Agency Manager (Subordinate L3)</option>
                            <option value="Super Admin">Super Admin (Root)</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10.5px] font-bold text-white/60 block mb-1">
                            Assigned Operating Region
                          </label>
                          <input
                            type="text"
                            value={newAdminRegion}
                            onChange={(e) => setNewAdminRegion(e.target.value)}
                            placeholder="Assigned Region (e.g., India, PK, MENA)"
                            className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/15 text-xs text-white"
                          />
                        </div>

                        {/* Live Preview of Inherited Role Checkboxes */}
                        <div className="p-2.5 rounded-xl bg-[#0C061A] border border-white/10 space-y-1.5">
                          <div className="text-[10px] font-black text-[#FEF08A] uppercase">
                            Inherited {newAdminRole} Access:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(
                              [
                                { k: 'onlyCoinRecharge', l: 'Recharge Access' },
                                { k: 'onlyUserBan', l: 'Ban Users' },
                                { k: 'onlyStoreControl', l: 'Store Edit' },
                                { k: 'roomModeration', l: 'Room Mod' },
                                { k: 'resellerTransfer', l: 'Reseller' },
                                { k: 'vipFrameAssign', l: 'VIP Frame' },
                                { k: 'auditLogView', l: 'Audit Log' },
                              ] as const
                            ).map((item) => {
                              const enabled = roleMatrixConfig[newAdminRole][item.k];
                              return (
                                <span
                                  key={item.k}
                                  className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border ${
                                    enabled
                                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                      : 'bg-white/5 border-white/10 text-white/35 line-through'
                                  }`}
                                >
                                  {enabled ? '✓' : '✕'} {item.l}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!newAdminName.trim()) {
                          triggerToast('⚠️ Enter Admin Name!');
                          return;
                        }
                        const created: AdminAccountRecord = {
                          id: `ADM-${1001 + adminsList.length}`,
                          name: newAdminName.trim(),
                          email: `${newAdminName.toLowerCase().replace(/\s+/g, '')}@yamistar.live`,
                          role: newAdminRole,
                          region: newAdminRegion || 'Global',
                          status: 'Active',
                          lastLoginIp: '103.88.14.99',
                          permissions: { ...roleMatrixConfig[newAdminRole] },
                        };
                        setAdminsList((prev) => [created, ...prev]);
                        setNewAdminName('');
                        triggerToast(`🛡️ Created ${created.role} "${created.name}" (${created.id})!`);
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#9333EA] to-[#7E22CE] border border-[#FACC15]/40 text-white font-black text-xs shadow"
                    >
                      + Add Admin to 100+ Roster
                    </button>
                  </div>
                </div>

                {/* 100+ Admin Management Table with Per-Account Granular Checkboxes */}
                <div className="p-4 rounded-2xl bg-[#150B2A] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase">
                        🛡️ Individual Admin Roster &amp; Per-Account Granular Checkboxes ({filteredAdmins.length})
                      </h4>
                      <p className="text-[11px] text-white/55">
                        Click any checkbox in an admin&apos;s row to grant or revoke individual powers (Recharge Access, Ban Users, Store Edit, etc.) in real time.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => {
                          setAdminSearch(e.target.value);
                          setAdminPage(1);
                        }}
                        placeholder="🔍 Search 108+ admins by ID, name, or region..."
                        className="px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/30 text-xs text-white min-w-[210px]"
                      />
                      <select
                        value={adminRoleFilter}
                        onChange={(e) => {
                          setAdminRoleFilter(e.target.value as 'All' | AdminRoleHierarchy);
                          setAdminPage(1);
                        }}
                        className="px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/30 text-xs text-[#FEF08A] font-bold"
                      >
                        <option value="All">All Roles ({adminsList.length})</option>
                        <option value="Super Admin">Super Admin</option>
                        <option value="Official Admin">Official Admin</option>
                        <option value="Moderator">Moderator</option>
                        <option value="Agency Manager">Agency Manager</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/15 text-[#FEF08A]">
                          <th className="py-2.5 px-2">Admin ID</th>
                          <th className="py-2.5 px-2">Name &amp; Region</th>
                          <th className="py-2.5 px-2">Subordinate Role</th>
                          <th className="py-2.5 px-2">
                            Granular Access Checkboxes (Recharge / Ban / Store / Room / VIP)
                          </th>
                          <th className="py-2.5 px-2">Status</th>
                          <th className="py-2.5 px-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedAdmins.map((adm) => (
                          <tr key={adm.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                            <td className="py-2.5 px-2 font-mono font-bold text-[#C084FC]">
                              {adm.id}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="font-bold text-white">{adm.name}</div>
                              <div className="text-[10px] text-white/50">
                                {adm.region} • IP {adm.lastLoginIp}
                              </div>
                            </td>
                            <td className="py-2.5 px-2">
                              <select
                                value={adm.role}
                                onChange={(e) => {
                                  const nextRole = e.target.value as AdminRoleHierarchy;
                                  setAdminsList((prev) =>
                                    prev.map((item) =>
                                      item.id === adm.id
                                        ? {
                                            ...item,
                                            role: nextRole,
                                            permissions: { ...roleMatrixConfig[nextRole] },
                                          }
                                        : item
                                    )
                                  );
                                  triggerToast(
                                    `👑 Updated ${adm.name} role to ${nextRole} with role permissions!`
                                  );
                                }}
                                className="px-2 py-1 rounded-lg bg-[#0B0518] border border-[#FACC15]/40 text-[#FEF08A] text-[10.5px] font-bold"
                              >
                                <option value="Super Admin">Super Admin</option>
                                <option value="Official Admin">Official Admin</option>
                                <option value="Moderator">Moderator</option>
                                <option value="Agency Manager">Agency Manager</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                  [
                                    { key: 'onlyCoinRecharge', label: 'Recharge Access' },
                                    { key: 'onlyUserBan', label: 'Ban Users' },
                                    { key: 'onlyStoreControl', label: 'Store Edit' },
                                    { key: 'roomModeration', label: 'Room Mod' },
                                    { key: 'resellerTransfer', label: 'Reseller' },
                                    { key: 'vipFrameAssign', label: 'VIP Assign' },
                                    { key: 'auditLogView', label: 'Audit Log' },
                                  ] as const
                                ).map((permItem) => {
                                  const activePerm = adm.permissions[permItem.key];
                                  return (
                                    <label
                                      key={permItem.key}
                                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer transition-all select-none ${
                                        activePerm
                                          ? 'bg-[#FACC15]/20 border-[#FACC15]/60 text-[#FEF08A]'
                                          : 'bg-white/5 border-white/10 text-white/40 hover:border-white/25'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={activePerm}
                                        onChange={() => {
                                          playUIClick('toggle');
                                          setAdminsList((prev) =>
                                            prev.map((item) =>
                                              item.id === adm.id
                                                ? {
                                                    ...item,
                                                    permissions: {
                                                      ...item.permissions,
                                                      [permItem.key]: !activePerm,
                                                    },
                                                  }
                                                : item
                                            )
                                          );
                                          triggerToast(
                                            `${!activePerm ? '✅ Granted' : '🔒 Revoked'} "${permItem.label}" for ${adm.name} (${adm.id})`
                                          );
                                        }}
                                        className="w-3 h-3 accent-[#FACC15] cursor-pointer"
                                      />
                                      <span>{permItem.label}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="py-2.5 px-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                  adm.status === 'Active'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-red-500/20 text-red-300'
                                }`}
                              >
                                {adm.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setAdminsList((prev) =>
                                    prev.map((item) =>
                                      item.id === adm.id
                                        ? {
                                            ...item,
                                            status:
                                              item.status === 'Active' ? 'Suspended' : 'Active',
                                          }
                                        : item
                                    )
                                  );
                                  triggerToast(`🔄 ${adm.name} status switched!`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white"
                              >
                                {adm.status === 'Active' ? 'Suspend' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-white/60">
                      Page {adminPage} of {totalAdminPages} ({filteredAdmins.length} Admins)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={adminPage <= 1}
                        onClick={() => setAdminPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1 rounded-lg bg-white/10 disabled:opacity-40 text-xs font-bold"
                      >
                        ‹ Prev
                      </button>
                      <button
                        type="button"
                        disabled={adminPage >= totalAdminPages}
                        onClick={() => setAdminPage((p) => Math.min(totalAdminPages, p + 1))}
                        className="px-3 py-1 rounded-lg bg-[#FACC15] text-[#140B29] disabled:opacity-40 text-xs font-black"
                      >
                        Next ›
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB 3: COIN SELLER & MERCHANT AGENCY MODULE
               ================================================================= */}
            {sidebarTab === 'resellers' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* 1. Super Admin to Reseller Coin Transfer */}
                  <div className="p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase">
                        🏦 Super Admin ➔ Reseller Coin Transfer
                      </h3>
                      <span className="text-xs font-bold text-emerald-400">
                        Treasury: {masterTreasuryCoins.toLocaleString()} 🪙
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-[11px] text-white/70 font-semibold">
                        Select Official Reseller Agency
                      </label>
                      <select
                        value={selectedResellerId}
                        onChange={(e) => setSelectedResellerId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/35 text-xs text-white font-bold"
                      >
                        {resellers.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.agencyName} ({r.country}) — Bal: {r.coinBalance.toLocaleString()}
                          </option>
                        ))}
                      </select>

                      <label className="block text-[11px] text-white/70 font-semibold">
                        Coin Transfer Amount
                      </label>
                      <input
                        type="number"
                        value={resellerTransferAmount}
                        onChange={(e) => setResellerTransferAmount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/35 text-xs text-[#FEF08A] font-black"
                      />

                      <div className="flex flex-wrap gap-1.5">
                        {[1000000, 5000000, 10000000, 50000000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setResellerTransferAmount(String(amt))}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-[#FEF08A]"
                          >
                            +{(amt / 1000000).toFixed(0)}M Coins
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleTransferToReseller}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs shadow-lg"
                      >
                        🪙 Authorize Reseller Coin Transfer
                      </button>
                    </div>
                  </div>

                  {/* 2. Instant Coin Direct Recharge Tool (User ID -> Amount -> Confirm) */}
                  <div className="p-4 rounded-2xl bg-[#180C30] border border-[#34D399]/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs sm:text-sm font-black text-[#34D399] uppercase">
                        ⚡ Instant Coin Direct Recharge Tool
                      </h3>
                      <span className="text-xs font-bold text-[#FEF08A]">
                        Live App Bal: {userCoins.toLocaleString()} 🪙
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-[11px] text-white/70 font-semibold">
                        Target User ID (UID)
                      </label>
                      <input
                        type="text"
                        value={directRechargeUid}
                        onChange={(e) => setDirectRechargeUid(e.target.value)}
                        placeholder="Enter User ID (e.g. 10176759)"
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#34D399]/40 text-xs text-white font-bold"
                      />

                      <label className="block text-[11px] text-white/70 font-semibold">
                        Recharge Coin Amount
                      </label>
                      <input
                        type="number"
                        value={directRechargeAmount}
                        onChange={(e) => setDirectRechargeAmount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#34D399]/40 text-xs text-[#34D399] font-black"
                      />

                      <div className="flex flex-wrap gap-1.5">
                        {[100000, 500000, 1000000, 10000000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setDirectRechargeAmount(String(amt))}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-emerald-300"
                          >
                            +{amt.toLocaleString()}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleDirectUserRecharge}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-black text-xs shadow-lg"
                      >
                        ⚡ Confirm Instant Direct Recharge
                      </button>
                    </div>
                  </div>
                </div>

                {/* Reseller Agencies Overview + Daily Sales Ledger & Audit Log */}
                <div className="p-4 rounded-2xl bg-[#150B2A] border border-white/10 space-y-3">
                  <h3 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase">
                    📜 Daily Sales Ledger &amp; Coin Audit Log
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/15 text-[#FEF08A]">
                          <th className="py-2 px-2">TX ID</th>
                          <th className="py-2 px-2">Time</th>
                          <th className="py-2 px-2">Type</th>
                          <th className="py-2 px-2">Operator</th>
                          <th className="py-2 px-2">Target UID / Agency</th>
                          <th className="py-2 px-2">Coin Amount</th>
                          <th className="py-2 px-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLedger.map((entry) => (
                          <tr key={entry.txId} className="border-b border-white/5">
                            <td className="py-2 px-2 font-mono text-[#C084FC] font-bold">
                              {entry.txId}
                            </td>
                            <td className="py-2 px-2 text-white/60">{entry.timestamp}</td>
                            <td className="py-2 px-2 font-bold text-white">{entry.type}</td>
                            <td className="py-2 px-2 text-white/75">{entry.operator}</td>
                            <td className="py-2 px-2">
                              <span className="font-bold text-[#FEF08A]">{entry.targetName}</span>{' '}
                              <span className="text-white/50">({entry.targetId})</span>
                            </td>
                            <td className="py-2 px-2 font-black text-emerald-400 tabular-nums">
                              +{entry.amount.toLocaleString()} 🪙
                            </td>
                            <td className="py-2 px-2">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
                                {entry.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB 4: REAL-TIME ROOM & USER SECURITY MANAGEMENT
               ================================================================= */}
            {sidebarTab === 'rooms' && (
              <div className="space-y-4">
                {/* Active Voice Room Monitor */}
                <div className="p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/35 space-y-3">
                  <h3 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase">
                    🎙️ Active Voice Room Monitor (Change 4–15 Seats, Lock, Wallpaper, Close)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {managedRooms.map((rm) => (
                      <div
                        key={rm.roomId}
                        className="p-3.5 rounded-2xl bg-[#0E0720] border border-white/10 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-xs font-black text-white flex items-center gap-1.5">
                              <span>{rm.roomName}</span>
                              {rm.isLocked && <span className="text-[#FACC15]">🔒</span>}
                            </div>
                            <div className="text-[10.5px] text-white/55">
                              ID: {rm.roomId} • Host: {rm.hostName} • 👥 {rm.onlineCount} Online
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              rm.status === 'Live'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {rm.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <label className="block text-[10px] text-white/55">
                              Mic Seats (4 to 15)
                            </label>
                            <select
                              value={rm.seatsCount}
                              onChange={(e) => {
                                const seats = Number(e.target.value) as LiveManagedRoom['seatsCount'];
                                setManagedRooms((prev) =>
                                  prev.map((item) =>
                                    item.roomId === rm.roomId ? { ...item, seatsCount: seats } : item
                                  )
                                );
                                triggerToast(`🎙️ Room ${rm.roomId} switched to ${seats} Mic Seats!`);
                              }}
                              className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[#180C30] border border-[#FACC15]/30 text-xs text-[#FEF08A] font-bold"
                            >
                              <option value={4}>4 Seats (Party)</option>
                              <option value={8}>8 Seats (Classic)</option>
                              <option value={9}>9 Seats (StarChat)</option>
                              <option value={12}>12 Seats (Clan)</option>
                              <option value={15}>15 Seats (Grand Hall)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] text-white/55">
                              Room Wallpaper
                            </label>
                            <select
                              value={rm.wallpaper}
                              onChange={(e) => {
                                const wp = e.target.value as LiveManagedRoom['wallpaper'];
                                setManagedRooms((prev) =>
                                  prev.map((item) =>
                                    item.roomId === rm.roomId ? { ...item, wallpaper: wp } : item
                                  )
                                );
                                triggerToast(`🖼️ Room ${rm.roomId} wallpaper set to ${wp}!`);
                              }}
                              className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[#180C30] border border-[#C084FC]/30 text-xs text-[#E9D5FF] font-bold"
                            >
                              <option value="Royal Purple">Royal Purple</option>
                              <option value="Golden Palace">Golden Palace</option>
                              <option value="Cyber Neon">Cyber Neon</option>
                              <option value="Emerald Oasis">Emerald Oasis</option>
                              <option value="Midnight Star">Midnight Star</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setManagedRooms((prev) =>
                                prev.map((item) =>
                                  item.roomId === rm.roomId
                                    ? { ...item, isLocked: !item.isLocked }
                                    : item
                                )
                              );
                              triggerToast(
                                `🔐 Room ${rm.roomId} ${rm.isLocked ? 'Unlocked' : 'Locked'}!`
                              );
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-[#FEF08A]"
                          >
                            {rm.isLocked ? '🔓 Unlock Room' : '🔒 Lock Room'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setManagedRooms((prev) =>
                                prev.map((item) =>
                                  item.roomId === rm.roomId
                                    ? {
                                        ...item,
                                        status: item.status === 'Live' ? 'Closed' : 'Live',
                                      }
                                    : item
                                )
                              );
                              triggerToast(
                                `🚨 Room ${rm.roomId} ${
                                  rm.status === 'Live' ? 'Force Closed' : 'Re-Opened'
                                }!`
                              );
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-xs font-bold text-red-300"
                          >
                            {rm.status === 'Live' ? '⛔ Close Room' : '▶️ Re-Open Room'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* User Security: Device Ban, IP Ban, ID Mute, VIP Badge Level Assign */}
                <div className="p-4 rounded-2xl bg-[#150B2A] border border-white/10 space-y-3">
                  <h3 className="text-xs sm:text-sm font-black text-[#FEF08A] uppercase">
                    🛡️ User Security Console (Device Ban • IP Ban • ID Mute • VIP Level Assign)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/15 text-[#FEF08A]">
                          <th className="py-2 px-2">User &amp; UID</th>
                          <th className="py-2 px-2">Device Fingerprint &amp; IP</th>
                          <th className="py-2 px-2">VIP Badge Level</th>
                          <th className="py-2 px-2">Security Controls</th>
                        </tr>
                      </thead>
                      <tbody>
                        {managedUsers.map((u) => (
                          <tr key={u.uid} className="border-b border-white/5">
                            <td className="py-2.5 px-2">
                              <div className="font-bold text-white">{u.nickname}</div>
                              <div className="text-[10.5px] text-[#FACC15]">UID: {u.uid}</div>
                            </td>
                            <td className="py-2.5 px-2 font-mono text-[10.5px] text-white/65">
                              <div>{u.deviceId}</div>
                              <div>IP: {u.ipAddress}</div>
                            </td>
                            <td className="py-2.5 px-2">
                              <select
                                value={u.vipLevel}
                                onChange={(e) => {
                                  const nextVip = e.target.value;
                                  setManagedUsers((prev) =>
                                    prev.map((item) =>
                                      item.uid === u.uid ? { ...item, vipLevel: nextVip } : item
                                    )
                                  );
                                  if (
                                    u.uid === (userProfile.uid || '10176759') &&
                                    onUpdateProfile
                                  ) {
                                    onUpdateProfile({
                                      ...userProfile,
                                      equippedStatusTag: nextVip,
                                    });
                                  }
                                  triggerToast(`👑 Assigned ${nextVip} to ${u.nickname}!`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#0B0518] border border-[#FACC15]/40 text-xs font-black text-[#FEF08A]"
                              >
                                <option value="VIP 1">VIP 1</option>
                                <option value="VIP 3">VIP 3</option>
                                <option value="VIP 6">VIP 6</option>
                                <option value="SVIP 4">SVIP 4</option>
                                <option value="SVIP 8">SVIP 8 Supreme</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManagedUsers((prev) =>
                                      prev.map((item) =>
                                        item.uid === u.uid
                                          ? { ...item, deviceBanned: !item.deviceBanned }
                                          : item
                                      )
                                    );
                                    triggerToast(
                                      `📱 Device ${u.deviceId} ${
                                        u.deviceBanned ? 'Unbanned' : 'Banned'
                                      }!`
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black ${
                                    u.deviceBanned
                                      ? 'bg-red-600 text-white'
                                      : 'bg-white/10 text-white/80 hover:bg-red-500/30'
                                  }`}
                                >
                                  {u.deviceBanned ? '📱 Device Banned' : 'Device Ban'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManagedUsers((prev) =>
                                      prev.map((item) =>
                                        item.uid === u.uid
                                          ? { ...item, ipBanned: !item.ipBanned }
                                          : item
                                      )
                                    );
                                    triggerToast(
                                      `🌐 IP ${u.ipAddress} ${u.ipBanned ? 'Unbanned' : 'Banned'}!`
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black ${
                                    u.ipBanned
                                      ? 'bg-orange-600 text-white'
                                      : 'bg-white/10 text-white/80 hover:bg-orange-500/30'
                                  }`}
                                >
                                  {u.ipBanned ? '🌐 IP Banned' : 'IP Ban'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManagedUsers((prev) =>
                                      prev.map((item) =>
                                        item.uid === u.uid
                                          ? { ...item, idMuted: !item.idMuted }
                                          : item
                                      )
                                    );
                                    triggerToast(
                                      `🔇 UID ${u.uid} ${u.idMuted ? 'Unmuted' : 'Muted'}!`
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black ${
                                    u.idMuted
                                      ? 'bg-purple-600 text-white'
                                      : 'bg-white/10 text-white/80 hover:bg-purple-500/30'
                                  }`}
                                >
                                  {u.idMuted ? '🔇 ID Muted' : 'ID Mute'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB 5: REAL 8-CATEGORY SHOP & MY BACKPACK STORE PUBLISHER
               ================================================================= */}
            {sidebarTab === 'store' && (
              <div className="space-y-4">
                {/* Top Quick Banner: Open Live Emerald Shop */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#180C30] border border-[#FACC15]/50 flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-[#FEF08A]">
                      🏪 Real 8-Category Shop &amp; My Backpack Publisher ({storeAssets.length} Permanent Items)
                    </h3>
                    <p className="text-[11px] text-white/75 mt-0.5">
                      Jis category me item add karoge (Frame, Car, Entrance Show, Ring, etc.) sirf usi category me jayega aur permanent rahega jab tak aap yahan se Delete na karo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenShopModal}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs shadow-lg whitespace-nowrap"
                  >
                    🛍️ Open Live Shop &amp; My Backpack
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* LEFT (7 COLS): PUBLISH ITEM TO EXACT SHOP CATEGORY */}
                  <div className="lg:col-span-7 p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/45 space-y-3 shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs sm:text-sm font-black text-[#FEF08A]">
                          1. Select Exact Shop Category &amp; Upload Real Item
                        </h3>
                        <p className="text-[10.5px] text-white/65 mt-0.5">
                          Choose exact target folder: Frame &rarr; Profile photo frame, Car &rarr; Car, Entry &rarr; Entrance Show, Ring &rarr; Ring
                        </p>
                      </div>
                    </div>

                    {/* 8 EXACT SHOP CATEGORIES SELECTOR GRID */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {EXACT_SIDEBAR_CATEGORIES.map((cat) => {
                        const isSelected = newShopCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              playUIClick('toggle');
                              setNewShopCategory(cat.id);
                            }}
                            className={`p-2 rounded-xl border flex items-center gap-2 text-left transition-all ${
                              isSelected
                                ? 'bg-[#08502B] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                                : 'bg-[#0B0518] border-white/10 hover:border-white/30'
                            }`}
                          >
                            <img
                              src={SHOP_CATEGORY_3D_ICON_MAP[cat.id]}
                              alt={cat.fullLabel}
                              referrerPolicy="no-referrer"
                              className={`w-9 h-9 rounded-full object-cover bg-[#073207] border-[1.5px] shrink-0 ${
                                isSelected ? 'border-[#FCE46D]' : 'border-[#16C688]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div
                                className={`text-[11px] font-black truncate ${
                                  isSelected ? 'text-[#FEF08A]' : 'text-white'
                                }`}
                              >
                                {cat.fullLabel}
                              </div>
                              <div className="text-[9.5px] text-white/55 truncate">
                                {cat.shopSidebarLabel}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* REAL PHONE GALLERY FILE UPLOAD */}
                    <div className="p-3 rounded-xl bg-[#0B0518] border-2 border-dashed border-[#FACC15]/45 hover:border-[#FACC15] transition-colors">
                      <label className="block cursor-pointer">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-black text-[#FEF08A]">
                            📱 Upload Image / GIF / Video from Phone Gallery
                          </span>
                          <span className="text-[10px] font-bold text-[#C084FC]">
                            .PNG • .JPG • .GIF • .SVGA • .MP4
                          </span>
                        </div>
                        <input
                          type="file"
                          accept=".png, .jpg, .jpeg, .gif, .svga, .mp4, image/*, video/*"
                          onChange={handleGalleryFileSelect}
                          className="block w-full text-xs text-white/80 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-black file:bg-gradient-to-r file:from-[#FACC15] file:to-[#D97706] file:text-[#140B29] hover:file:opacity-95 cursor-pointer"
                        />
                      </label>
                    </div>

                    {/* LIVE PREVIEW OF SELECTED ASSET */}
                    {(newAssetPreviewUrl || newAssetUrl.trim()) && (
                      <div className="p-3 rounded-xl bg-[#063B1E] border border-[#FACC15]/60 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-16 h-16 rounded-2xl bg-[#042814] border border-[#FACC15] flex items-center justify-center overflow-hidden relative shrink-0">
                            {newAssetFormat === 'MP4' ? (
                              <video
                                src={newAssetPreviewUrl || newAssetUrl}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="w-full h-full object-cover"
                              />
                            ) : newShopCategory === 'profile_photo_frame' &&
                              newAssetFormat !== 'SVGA' ? (
                              <div className="avatar-frame-container size-sm shrink-0 select-none">
                                <img
                                  src={userProfile.avatar}
                                  alt={userProfile.nickname}
                                  referrerPolicy="no-referrer"
                                  className="avatar-profile-img bg-[#063B1E]"
                                />
                                <img
                                  src={newAssetPreviewUrl || newAssetUrl}
                                  alt="Frame Preview"
                                  referrerPolicy="no-referrer"
                                  className="avatar-frame-overlay custom-uploaded-frame"
                                />
                              </div>
                            ) : (
                              <img
                                src={newAssetPreviewUrl || newAssetUrl}
                                alt="Item Preview"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#FEF08A] truncate">
                              Target: Shop &rarr;{' '}
                              {
                                EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === newShopCategory)
                                  ?.fullLabel
                              }
                            </div>
                            <div className="text-[11px] font-bold text-white truncate mt-0.5">
                              {newAssetName || newAssetFileName || 'Ready to publish'}
                            </div>
                            <div className="text-[10px] text-[#B8ECCE]">
                              {newAssetFormat} &bull; {formatDurationLabel(newDurationDays)} &bull;{' '}
                              {newAssetFileSize || 'Direct URL'}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setNewAssetPreviewUrl('');
                            setNewAssetUrl('');
                            setNewAssetFileName('');
                            setNewAssetFileSize('');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-500/25 hover:bg-red-500/40 text-[10.5px] font-bold text-red-200 shrink-0"
                        >
                          Clear
                        </button>
                      </div>
                    )}

                    {/* NAME, PRICE & OPTIONAL LUCKY NUMBER */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={newAssetName}
                        onChange={(e) => setNewAssetName(e.target.value)}
                        placeholder={`Item Name (e.g. Royal ${
                          EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === newShopCategory)
                            ?.fullLabel || 'Item'
                        })`}
                        className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#0B0518] border border-white/15 text-xs text-white font-semibold"
                      />
                      <input
                        type="number"
                        min={0}
                        value={newAssetPrice}
                        onChange={(e) => setNewAssetPrice(e.target.value)}
                        placeholder="Coins Price (e.g. 50000)"
                        className="px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/40 text-xs text-[#FEF08A] font-black tabular-nums"
                      />
                    </div>

                    {newShopCategory === 'lucky_account' && (
                      <input
                        type="text"
                        value={newSpecialNumber}
                        onChange={(e) => setNewSpecialNumber(e.target.value.slice(0, 24))}
                        placeholder="Lucky Account Number / Event Title (e.g. 888888 or King)"
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/40 text-xs text-[#FEF08A] font-bold"
                      />
                    )}

                    {/* DURATION SELECTOR + FORMAT + DIRECT URL */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-8 grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { days: 7, label: '7 day' },
                            { days: 15, label: '15 day' },
                            { days: 30, label: '30 day' },
                            { days: 0, label: 'Permanent' },
                          ] as const
                        ).map((dur) => (
                          <button
                            key={dur.days}
                            type="button"
                            onClick={() => setNewDurationDays(dur.days)}
                            className={`py-2 rounded-xl text-[11px] font-black border transition-colors ${
                              newDurationDays === dur.days
                                ? 'bg-[#FACC15] text-[#140B29] border-[#FEF9C3]'
                                : 'bg-[#0B0518] text-white/75 border-white/15'
                            }`}
                          >
                            {dur.label}
                          </button>
                        ))}
                      </div>
                      <select
                        value={newAssetFormat}
                        onChange={(e) =>
                          setNewAssetFormat(e.target.value as VipFrameEntryAsset['format'])
                        }
                        className="sm:col-span-4 px-3 py-2 rounded-xl bg-[#0B0518] border border-white/15 text-xs text-[#C084FC] font-bold"
                      >
                        <option value="PNG">PNG / APNG</option>
                        <option value="GIF">Animated GIF</option>
                        <option value="SVGA">SVGA Animation</option>
                        <option value="MP4">MP4 Video</option>
                        <option value="JPG">JPG / JPEG</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      value={newAssetUrl.startsWith('data:') ? '' : newAssetUrl}
                      onChange={(e) => {
                        setNewAssetUrl(e.target.value);
                        setNewAssetPreviewUrl(e.target.value);
                      }}
                      placeholder="Or paste direct PNG / GIF / MP4 / SVGA image/video URL..."
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/15 text-xs text-white"
                    />

                    {/* PUBLISH PERMANENTLY TO EXACT SHOP CATEGORY */}
                    <button
                      type="button"
                      disabled={isPublishingAsset}
                      onClick={async () => {
                        const catMeta =
                          EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === newShopCategory) ||
                          EXACT_SIDEBAR_CATEGORIES[0];
                        const resolvedMedia = (newAssetPreviewUrl || newAssetUrl).trim();
                        if (!resolvedMedia && !(newShopCategory === 'lucky_account' && newSpecialNumber.trim())) {
                          triggerToast(
                            '⚠️ Please upload an image/GIF/video from Gallery or paste a valid URL first!'
                          );
                          return;
                        }
                        const finalName =
                          newAssetName.trim() ||
                          (newSpecialNumber.trim()
                            ? `Lucky ${newSpecialNumber.trim()}`
                            : newAssetFileName
                            ? newAssetFileName.replace(/\.[^/.]+$/, '')
                            : `${catMeta.fullLabel} #${storeAssets.length + 1}`);
                        const parsedCoins = Math.max(0, parseInt(newAssetPrice, 10) || 0);

                        setIsPublishingAsset(true);
                        try {
                          await publishRealShopCatalogItem({
                            name: finalName,
                            shopCategory: newShopCategory,
                            priceCoins: parsedCoins,
                            durationDays: newDurationDays,
                            durationLabel: formatDurationLabel(newDurationDays),
                            mediaUrl: resolvedMedia || SHOP_CATEGORY_3D_ICON_MAP[newShopCategory],
                            mediaFormat: newAssetFormat,
                            specialNumber: newSpecialNumber.trim(),
                          });
                          renderStoreItems();
                          setNewAssetName('');
                          setNewAssetPreviewUrl('');
                          setNewAssetUrl('');
                          setNewAssetFileName('');
                          setNewAssetFileSize('');
                          setNewSpecialNumber('');
                          playUIClick('reward');
                          triggerToast(
                            `✅ "${finalName}" permanently added to Shop -> ${catMeta.fullLabel}!`
                          );
                        } finally {
                          setIsPublishingAsset(false);
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-[#16A34A] via-[#059669] to-[#D97706] border border-[#FACC15] text-white font-black text-xs shadow-lg hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50"
                    >
                      {isPublishingAsset
                        ? 'Saving Permanently...'
                        : `📤 Publish Permanently to Shop -> ${
                            EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === newShopCategory)
                              ?.fullLabel || newShopCategory
                          }`}
                    </button>
                  </div>

                  {/* RIGHT (5 COLS): DIRECT ASSIGN ITEM TO ANY 8-DIGIT USER UID'S MY BACKPACK */}
                  <div className="lg:col-span-5 p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/40 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <h3 className="text-xs sm:text-sm font-black text-[#FEF08A]">
                        🎁 2. Direct Assign to User&apos;s My Backpack (By 8-Digit UID)
                      </h3>
                      <p className="text-[10.5px] text-white/65">
                        Send any published Shop item directly into a user&apos;s real My Backpack under its exact category folder.
                      </p>

                      <label className="block text-[11px] text-white/75 font-semibold">
                        Target 8-Digit User UID
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        value={assignTargetUid}
                        onChange={(e) =>
                          setAssignTargetUid(e.target.value.replace(/\D/g, '').slice(0, 8))
                        }
                        placeholder="Enter 8-digit UID (e.g. 41062499)"
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/35 text-xs text-white font-bold tabular-nums"
                      />

                      <label className="block text-[11px] text-white/75 font-semibold">
                        Select Published Shop Item
                      </label>
                      <select
                        value={assignSelectedAssetId}
                        onChange={(e) => setAssignSelectedAssetId(e.target.value)}
                        disabled={storeAssets.length === 0}
                        className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-[#FACC15]/35 text-xs text-[#FEF08A] font-bold disabled:opacity-50"
                      >
                        {storeAssets.length === 0 ? (
                          <option value="">No items in Shop yet — publish one on the left</option>
                        ) : (
                          storeAssets.map((a) => {
                            const catLabel =
                              EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === a.shopCategory)
                                ?.fullLabel || a.shopCategory;
                            return (
                              <option key={a.id} value={a.id}>
                                {a.previewIcon} {a.name} [{catLabel} • {a.durationLabel}]
                              </option>
                            );
                          })
                        )}
                      </select>

                      {(() => {
                        const sel = storeAssets.find((a) => a.id === assignSelectedAssetId);
                        if (!sel) return null;
                        const catLabel =
                          EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === sel.shopCategory)
                            ?.fullLabel || sel.shopCategory;
                        return (
                          <div className="p-2.5 rounded-xl bg-[#0B0518] border border-white/10 flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-[#063B1E] border border-[#FACC15]/45 flex items-center justify-center overflow-hidden shrink-0">
                              {sel.thumbnailDataUrl && sel.format === 'MP4' ? (
                                <video
                                  src={sel.thumbnailDataUrl}
                                  autoPlay
                                  loop
                                  muted
                                  playsInline
                                  className="w-full h-full object-cover"
                                />
                              ) : sel.thumbnailDataUrl && sel.format !== 'SVGA' ? (
                                <img
                                  src={sel.thumbnailDataUrl}
                                  alt={sel.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <span className="text-2xl">{sel.previewIcon}</span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-black text-white truncate">{sel.name}</div>
                              <div className="text-[10.5px] text-[#FEF08A] font-bold truncate">
                                Folder: {catLabel} &bull; 🪙 {sel.priceCoins.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      <label className="block text-[11px] text-white/75 font-semibold">
                        Validity Duration in User&apos;s Backpack
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {['7 Days', '15 Days', '30 Days', 'Permanent'].map((exp) => (
                          <button
                            key={exp}
                            type="button"
                            onClick={() => setAssignExpiry(exp)}
                            className={`py-1.5 rounded-lg text-xs font-black border ${
                              assignExpiry === exp
                                ? 'bg-[#FACC15] text-[#140B29] border-[#FEF08A]'
                                : 'bg-white/5 text-white/70 border-white/10'
                            }`}
                          >
                            {exp}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={storeAssets.length === 0}
                      onClick={() => void handleDirectAssignAsset()}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs shadow-lg mt-3 disabled:opacity-45"
                    >
                      ✨ Send Directly to UID&apos;s My Backpack
                    </button>
                  </div>
                </div>

                {/* LIVE PERMANENT SHOP CATALOG (ITEMS STAY FOREVER UNTIL DELETED HERE) */}
                <div className="p-4 rounded-2xl bg-[#150B2A] border border-[#FACC15]/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-[#FEF08A]">
                        🏪 Live Permanent Shop Items ({storeAssets.length} Active)
                      </h4>
                      <p className="text-[11px] text-white/60">
                        Yeh items Shop me apne-apne category folder me permanent set hain — jab tak aap &ldquo;Delete from Shop&rdquo; nahi dabayenge tab tak kabhi delete nahi honge.
                      </p>
                    </div>
                  </div>

                  {/* Category Filter Tabs */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setCatalogFilterCategory('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        catalogFilterCategory === 'all'
                          ? 'bg-[#FACC15] text-[#140B29]'
                          : 'bg-[#0B0518] text-white/75 border border-white/10'
                      }`}
                    >
                      All ({storeAssets.length})
                    </button>
                    {EXACT_SIDEBAR_CATEGORIES.map((cat) => {
                      const count = storeAssets.filter((a) => a.shopCategory === cat.id).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCatalogFilterCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            catalogFilterCategory === cat.id
                              ? 'bg-[#088845] text-white border border-[#FACC15]'
                              : 'bg-[#0B0518] text-white/75 border border-white/10'
                          }`}
                        >
                          {cat.fullLabel} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const visibleAssets =
                      catalogFilterCategory === 'all'
                        ? storeAssets
                        : storeAssets.filter((a) => a.shopCategory === catalogFilterCategory);

                    if (visibleAssets.length === 0) {
                      return (
                        <div className="py-10 text-center rounded-xl bg-[#0B0518]/70 border border-white/10">
                          <div className="text-xs font-bold text-[#FEF08A]">
                            No items published in this category yet
                          </div>
                          <p className="text-[11px] text-white/55 mt-1">
                            Upar se category select karke Gallery se image/GIF/MP4 upload karein aur Publish dabayein.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {visibleAssets.map((asset) => {
                          const catMeta =
                            EXACT_SIDEBAR_CATEGORIES.find((c) => c.id === asset.shopCategory) ||
                            EXACT_SIDEBAR_CATEGORIES[0];
                          const isAvatarFrame = asset.shopCategory === 'profile_photo_frame';
                          const isPlayableEffect =
                            asset.shopCategory === 'car' || asset.shopCategory === 'entrance_show';

                          return (
                            <div
                              key={asset.id}
                              className="p-3 rounded-2xl bg-[#063B1E] border border-[#FACC15]/40 flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1 text-[10px] text-[#FEF08A] font-bold mb-1.5">
                                  <span className="truncate">{catMeta.fullLabel}</span>
                                  <span className="text-[#B8ECCE] shrink-0">
                                    {asset.durationLabel}
                                  </span>
                                </div>

                                <div className="w-20 h-20 mx-auto my-2 rounded-2xl bg-[#042814] border border-[#FACC15]/35 flex items-center justify-center overflow-hidden">
                                  {asset.thumbnailDataUrl && asset.format === 'MP4' ? (
                                    <video
                                      src={asset.thumbnailDataUrl}
                                      autoPlay
                                      loop
                                      muted
                                      playsInline
                                      className="w-full h-full object-cover"
                                    />
                                  ) : asset.thumbnailDataUrl &&
                                    isAvatarFrame &&
                                    asset.format !== 'SVGA' ? (
                                    <div className="avatar-frame-container size-sm shrink-0 select-none">
                                      <img
                                        src={userProfile.avatar}
                                        alt={userProfile.nickname}
                                        referrerPolicy="no-referrer"
                                        className="avatar-profile-img bg-[#063B1E]"
                                      />
                                      <img
                                        src={asset.thumbnailDataUrl}
                                        alt={asset.name}
                                        referrerPolicy="no-referrer"
                                        className="avatar-frame-overlay custom-uploaded-frame"
                                      />
                                    </div>
                                  ) : asset.thumbnailDataUrl && asset.format !== 'SVGA' ? (
                                    <img
                                      src={asset.thumbnailDataUrl}
                                      alt={asset.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-contain"
                                    />
                                  ) : (
                                    <span className="text-3xl">{asset.previewIcon}</span>
                                  )}
                                </div>

                                <div className="text-xs font-extrabold text-white text-center truncate">
                                  {asset.name}
                                </div>
                                <div className="text-[11px] font-black text-[#FACC15] text-center mt-0.5 tabular-nums">
                                  🪙 {asset.priceCoins.toLocaleString()}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-white/15">
                                {isPlayableEffect && (
                                  <button
                                    type="button"
                                    onClick={() => triggerEntryEffect(asset)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#088845] hover:bg-[#0A9E50] text-white text-[10.5px] font-black border border-[#FACC15]/50"
                                  >
                                    ▶ Play
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    removePublishedStoreAsset(asset.id);
                                    setStoreAssets((prev) =>
                                      prev.filter((item) => item.id !== asset.id)
                                    );
                                    triggerToast(
                                      `🗑️ Deleted "${asset.name}" from Shop (${catMeta.fullLabel})`
                                    );
                                  }}
                                  className="flex-1 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-[10.5px] font-black text-white whitespace-nowrap"
                                >
                                  Delete from Shop
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Recent Direct Assignments Log (Only Real Assignments Shown) */}
                {assignedHistory.length > 0 && (
                  <div className="p-4 rounded-2xl bg-[#150B2A] border border-white/10 space-y-2.5">
                    <h4 className="text-xs font-black text-[#FEF08A]">
                      Recent Direct Backpack Assignments
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {assignedHistory.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl bg-[#0B0518] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.thumbnailDataUrl && (
                              <img
                                src={item.thumbnailDataUrl}
                                alt={item.assetName}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-contain bg-black/50 border border-[#FACC15]/30 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {item.assetName}
                              </div>
                              <div className="text-[10.5px] text-white/60 truncate">
                                UID: <strong className="text-[#FACC15]">{item.userId}</strong> &bull;{' '}
                                {item.shopCategoryLabel}
                              </div>
                            </div>
                          </div>
                          <span className="text-[#FEF08A] text-[10.5px] font-bold shrink-0">
                            {item.expiryLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* =================================================================
                TAB 6: SETTINGS & BACKEND API INTEGRATION
               ================================================================= */}
            {sidebarTab === 'settings' && (
              <div className="p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/35 space-y-4">
                <h3 className="text-sm font-black text-[#FEF08A] uppercase">
                  ⚙️ Node.js / Firebase Admin SDK Endpoint Configuration
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#0B0518] border border-white/10 space-y-1">
                    <div className="font-bold text-[#C084FC]">REST API Base URL</div>
                    <input
                      type="text"
                      defaultValue="https://api.yamistar.live/v1/admin"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#150B2A] border border-white/15 text-white"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B0518] border border-white/10 space-y-1">
                    <div className="font-bold text-[#C084FC]">Firebase Realtime / Firestore Project</div>
                    <input
                      type="text"
                      defaultValue="yamistar-voice-prod-cluster"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#150B2A] border border-white/15 text-white"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B0518] border border-white/10 space-y-1">
                    <div className="font-bold text-[#C084FC]">SVGA CDN Bucket</div>
                    <input
                      type="text"
                      defaultValue="https://cdn.yamistar.live/svga/"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#150B2A] border border-white/15 text-white"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B0518] border border-white/10 space-y-1">
                    <div className="font-bold text-[#C084FC]">Global Gift Rebate Ratio (%)</div>
                    <input
                      type="number"
                      defaultValue={50}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#150B2A] border border-white/15 text-[#FEF08A] font-black"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerToast('✅ Saved Backend API & Cluster Settings!')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs"
                >
                  Save System Configuration
                </button>
              </div>
            )}

            {/* =================================================================
                TAB 7: COMPLETE HTML5, CSS3 & JS CODE VIEWER / DOWNLOADER
               ================================================================= */}
            {sidebarTab === 'code' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[#180C30] border border-[#FACC15]/40 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-[#FEF08A]">
                      💻 Standalone HTML5, CSS3 &amp; Vanilla JavaScript Super Admin Code
                    </h3>
                    <p className="text-xs text-white/65">
                      Ready to save as <code className="text-[#FACC15]">index.html</code> and connect directly to Node.js Express or Firebase Admin SDK.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyStandaloneCode}
                      className="px-3.5 py-2 rounded-xl bg-[#FACC15] text-[#140B29] font-black text-xs shadow"
                    >
                      📋 Copy Full Code
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadStandaloneHtml}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#9333EA] to-[#6B21A8] border border-[#FACC15]/40 text-white font-black text-xs"
                    >
                      ⬇️ Download .HTML File
                    </button>
                  </div>
                </div>

                <pre className="p-4 rounded-2xl bg-[#07030F] border border-white/15 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-[54vh] leading-relaxed select-all">
                  {STANDALONE_YAMI_STAR_ADMIN_CODE}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* ================= ADD / EDIT GIFT MODAL ================= */}
        {isGiftModalOpen && (
          <div
            className="fixed inset-0 z-[110] bg-black/80 flex items-center justify-center p-4"
            onClick={() => setIsGiftModalOpen(false)}
          >
            <div
              className="w-full max-w-[440px] rounded-2xl bg-[#160B2E] border border-[#FACC15]/50 p-5 space-y-3.5 shadow-2xl text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#FEF08A] uppercase">
                  {editingGift ? `✏️ Edit Gift (${editingGift.id})` : '➕ Add New SVGA Gift'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsGiftModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/10 text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-white/70 mb-1">Gift Name</label>
                  <input
                    type="text"
                    value={giftForm.name}
                    onChange={(e) => setGiftForm({ ...giftForm, name: e.target.value })}
                    placeholder="e.g. Royal Golden Dragon"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-white/70 mb-1">Price in Coins</label>
                    <input
                      type="number"
                      value={giftForm.price}
                      onChange={(e) => setGiftForm({ ...giftForm, price: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-[#FEF08A] font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-white/70 mb-1">Category</label>
                    <select
                      value={giftForm.category}
                      onChange={(e) =>
                        setGiftForm({
                          ...giftForm,
                          category: e.target.value as GiftCategoryType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-[#FEF08A] font-bold"
                    >
                      <option value="Normal">Normal</option>
                      <option value="VIP">VIP</option>
                      <option value="Luxury">Luxury</option>
                      <option value="Combo">Combo</option>
                      <option value="Lucky">Lucky</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-white/70 mb-1">Icon / Emoji</label>
                    <input
                      type="text"
                      value={giftForm.iconEmoji}
                      onChange={(e) => setGiftForm({ ...giftForm, iconEmoji: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-white/70 mb-1">Rebate (%)</label>
                    <input
                      type="number"
                      value={giftForm.rebatePercent}
                      onChange={(e) => setGiftForm({ ...giftForm, rebatePercent: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-emerald-400 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/70 mb-1">SVGA Animation URL / Link</label>
                  <input
                    type="text"
                    value={giftForm.svgaUrl}
                    onChange={(e) => setGiftForm({ ...giftForm, svgaUrl: e.target.value })}
                    placeholder="https://cdn.yamistar.live/svga/..."
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-white"
                  />
                </div>

                <div>
                  <label className="block text-white/70 mb-1">Sound FX Link (.mp3 / .wav)</label>
                  <input
                    type="text"
                    value={giftForm.soundFxUrl}
                    onChange={(e) => setGiftForm({ ...giftForm, soundFxUrl: e.target.value })}
                    placeholder="https://cdn.yamistar.live/sfx/..."
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0518] border border-white/20 text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGiftModalOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-white/10 text-xs font-bold text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGiftModal}
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#140B29] font-black text-xs"
                >
                  Save Gift
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
