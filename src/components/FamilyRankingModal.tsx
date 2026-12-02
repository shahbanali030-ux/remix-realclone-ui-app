import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { playUIClick } from '../utils/uiSound';
import { IndiaFlagIcon } from './RoomCoverPosters';
import { loadGlobalCurrentUser, type UserProfileData } from './AuthLoginFlow';
import {
  boostRealFamilyPower,
  formatRankingScore,
  getLiveFamilyCountdownParts,
  getLiveFamilyRankings,
  getMyRealFamilyRankingStatus,
  type RankingRegion,
  type RealRankedFamilyEntry,
} from '../data/rankingStore';
import {
  createAndJoinCustomFamily,
  joinFamilyForCurrentUser,
  leaveFamilyForCurrentUser,
  updateRealFamilyDetails,
} from '../data/userProfileStore';
import type { ProfileLookupTarget } from './UserProfileHomepageModal';

export interface FamilyRankingModalProps {
  userProfile?: UserProfileData;
  userCoins: number;
  onSpendCoins: (amount: number) => void;
  onOpenRoomById?: (roomId: string) => void;
  onOpenUserProfileHomepage?: (target: ProfileLookupTarget) => void;
  onOpenFamilyCenter?: (
    screen: 'home' | 'management' | 'weekly_reward',
    familyId?: string
  ) => void;
  onClose: () => void;
}

type FamilyPeriodTab = 'month' | 'week' | 'level';
type FamilySubView = 'rankings' | 'reward';

interface RewardTierItem {
  id: string;
  name: string;
  duration: string;
  image: string;
}

interface RewardTierCardSpec {
  tierTitle: string;
  subtitle?: string;
  vaultCoins: string;
  items: RewardTierItem[];
}

const FAMILY_MONTHLY_REWARD_TIERS: RewardTierCardSpec[] = [
  {
    tierTitle: 'TOP1',
    vaultCoins: '27,000,000',
    items: [
      {
        id: 't1-frame',
        name: 'Family Dominance Avatar Frame (Member*15)',
        duration: 'x45d',
        image: '/assets/family_ranking/rew_top1_frame.webp',
      },
      {
        id: 't1-car',
        name: 'Shadow Chariot Mount (Chief)',
        duration: 'x45d',
        image: '/assets/family_ranking/rew_top1_car.webp',
      },
      {
        id: 't1-title',
        name: 'Top Family Title (Member*10)',
        duration: 'x45d',
        image: '/assets/family_ranking/rew_top1_title.webp',
      },
      {
        id: 't1-medal',
        name: 'Monthly Top 1 Family Medal (All Members)',
        duration: 'x7d',
        image: '/assets/family_ranking/rew_top1_medal.webp',
      },
    ],
  },
  {
    tierTitle: 'TOP2',
    vaultCoins: '16,200,000',
    items: [
      {
        id: 't2-frame',
        name: 'Family Glory Avatar Frame (Member*12)',
        duration: 'x40d',
        image: '/assets/family_ranking/rew_top2_frame.webp',
      },
      {
        id: 't2-car',
        name: 'Golden Phantom Mount (Chief)',
        duration: 'x40d',
        image: '/assets/family_ranking/rew_top2_car.webp',
      },
      {
        id: 't2-title',
        name: 'Elite Family Title (Member*8)',
        duration: 'x40d',
        image: '/assets/family_ranking/rew_top2_title.webp',
      },
      {
        id: 't2-medal',
        name: 'Monthly Top 2 Family Medal (All Members)',
        duration: 'x7d',
        image: '/assets/family_ranking/rew_top2_medal.webp',
      },
    ],
  },
  {
    tierTitle: 'TOP3',
    vaultCoins: '10,800,000',
    items: [
      {
        id: 't3-frame',
        name: 'Family Honor Avatar Frame (Member*10)',
        duration: 'x40d',
        image: '/assets/family_ranking/rew_top2_frame.webp',
      },
      {
        id: 't3-car',
        name: 'Royal Vanguard Mount (Chief)',
        duration: 'x40d',
        image: '/assets/family_ranking/rew_top2_car.webp',
      },
      {
        id: 't3-title',
        name: 'Honor Family Title (Member*6)',
        duration: 'x40d',
        image: '/assets/family_ranking/rew_top2_title.webp',
      },
      {
        id: 't3-medal',
        name: 'Monthly Top 3 Family Medal (All Members)',
        duration: 'x7d',
        image: '/assets/family_ranking/rew_top2_medal.webp',
      },
    ],
  },
  {
    tierTitle: 'TOP4',
    subtitle: 'Top 4 – 10 Families',
    vaultCoins: '5,400,000',
    items: [
      {
        id: 't4-frame',
        name: 'Starlight Family Frame (Member*8)',
        duration: 'x35d',
        image: '/assets/family_ranking/rew_top4_frame.webp',
      },
      {
        id: 't4-car',
        name: 'Azure Steed Mount (Chief)',
        duration: 'x35d',
        image: '/assets/family_ranking/rew_top4_car.webp',
      },
      {
        id: 't4-title',
        name: 'Rising Family Title (Member*5)',
        duration: 'x35d',
        image: '/assets/family_ranking/rew_top4_title.webp',
      },
    ],
  },
];

/**
 * Orange Hexagonal "EXP" Badge matching Screenshots 1 & 2 1:1
 */
const OrangeExpHexIcon: React.FC<{ small?: boolean }> = ({ small }) => (
  <svg
    className={small ? 'w-[14px] h-[14px] shrink-0' : 'w-[17px] h-[17px] shrink-0'}
    viewBox="0 0 24 24"
    fill="none"
  >
    <defs>
      <linearGradient id="famExpHexGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <polygon
      points="12,1.8 21,6.9 21,17.1 12,22.2 3,17.1 3,6.9"
      fill="url(#famExpHexGrad)"
      stroke="#FEF08A"
      strokeWidth="1.3"
    />
    <text
      x="12"
      y="14.6"
      textAnchor="middle"
      fontSize="7.2"
      fontWeight="900"
      fill="#451A03"
      letterSpacing="-0.2"
    >
      EXP
    </text>
  </svg>
);

/**
 * Ornate Winged Metallic Family Tag Plaque matching Screenshots 1 & 2
 */
const WingedFamilyTagBadge: React.FC<{
  tag: string;
  tone?: 'gold' | 'sapphire' | 'rose' | 'emerald';
  compact?: boolean;
}> = ({ tag, tone = 'gold', compact }) => {
  const palette =
    tone === 'sapphire'
      ? {
          bg: 'linear-gradient(90deg, #1E3A8A 0%, #2563EB 50%, #1D4ED8 100%)',
          border: '#93C5FD',
          wing: '#DBEAFE',
          text: '#FFFFFF',
        }
      : tone === 'rose'
      ? {
          bg: 'linear-gradient(90deg, #831843 0%, #DB2777 50%, #9D174D 100%)',
          border: '#FBCFE8',
          wing: '#FCE7F3',
          text: '#FFFFFF',
        }
      : tone === 'emerald'
      ? {
          bg: 'linear-gradient(90deg, #064E3B 0%, #0D9488 50%, #065F46 100%)',
          border: '#99F6E4',
          wing: '#CCFBF1',
          text: '#FFFFFF',
        }
      : {
          bg: 'linear-gradient(90deg, #78350F 0%, #D97706 50%, #92400E 100%)',
          border: '#FDE68A',
          wing: '#FEF08A',
          text: '#FFFBEB',
        };

  return (
    <span className="inline-flex items-center select-none shrink-0">
      <svg className={compact ? 'w-2 h-2.5 -mr-0.5' : 'w-2.5 h-3 -mr-0.5'} viewBox="0 0 12 14" fill="none">
        <path d="M11 3C6 1 1 3 2 7C0.5 9 4 12 11 11Z" fill={palette.wing} />
      </svg>
      <span
        style={{
          background: palette.bg,
          borderColor: palette.border,
          color: palette.text,
        }}
        className={`border rounded-[4px] font-black tracking-wider uppercase leading-none shadow-2xs ${
          compact ? 'px-1.5 py-[1.5px] text-[8px]' : 'px-2 py-[2px] text-[9px]'
        }`}
      >
        {tag}
      </span>
      <svg className={compact ? 'w-2 h-2.5 -ml-0.5' : 'w-2.5 h-3 -ml-0.5'} viewBox="0 0 12 14" fill="none">
        <path d="M1 3C6 1 11 3 10 7C11.5 9 8 12 1 11Z" fill={palette.wing} />
      </svg>
    </span>
  );
};

async function compressGalleryImageToDataUrl(file: File, maxDim = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/webp', 0.85));
        } catch {
          resolve(String(reader.result));
        }
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const FamilyRankingModal: React.FC<FamilyRankingModalProps> = ({
  userProfile,
  userCoins,
  onSpendCoins,
  onOpenRoomById,
  onOpenUserProfileHomepage,
  onOpenFamilyCenter,
  onClose,
}) => {
  const activeProfile = userProfile || loadGlobalCurrentUser();
  const [periodTab, setPeriodTab] = useState<FamilyPeriodTab>('month');
  const [subView, setSubView] = useState<FamilySubView>('rankings');
  const [region, setRegion] = useState<RankingRegion>('Local');
  const [isRegionOpen, setIsRegionOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [countdown, setCountdown] = useState(() => getLiveFamilyCountdownParts('month'));
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Create / Edit Real Family Sheet
  const [familyFormMode, setFamilyFormMode] = useState<null | 'create' | 'edit'>(null);
  const [editingFamilyId, setEditingFamilyId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formTag, setFormTag] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [formCrestUrl, setFormCrestUrl] = useState<string>('');
  const crestFileInputRef = useRef<HTMLInputElement | null>(null);

  // Selected Family Detail / Boost / Join Sheet
  const [selectedFamily, setSelectedFamily] = useState<RealRankedFamilyEntry | null>(null);

  // Reward Item Preview Modal
  const [previewReward, setPreviewReward] = useState<RewardTierItem | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  useEffect(() => {
    const sync = () => setRefreshTick((t) => t + 1);
    window.addEventListener('waki-ranking-updated', sync);
    window.addEventListener('waki-user-profiles-updated', sync);
    return () => {
      window.removeEventListener('waki-ranking-updated', sync);
      window.removeEventListener('waki-user-profiles-updated', sync);
    };
  }, []);

  useEffect(() => {
    const mode = periodTab === 'week' ? 'week' : 'month';
    setCountdown(getLiveFamilyCountdownParts(mode));
    const timer = window.setInterval(() => {
      setCountdown(getLiveFamilyCountdownParts(mode));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [periodTab]);

  // Strictly REAL Top 20 Ranked Families (Zero Fake People)
  const top20Families = useMemo(() => {
    void refreshTick;
    return getLiveFamilyRankings(activeProfile, periodTab, region);
  }, [activeProfile, periodTab, region, refreshTick]);

  const myStatus = useMemo(() => {
    void refreshTick;
    return getMyRealFamilyRankingStatus(activeProfile, periodTab, region);
  }, [activeProfile, periodTab, region, refreshTick]);

  const filteredFamilies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return top20Families;
    return top20Families.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.tag.toLowerCase().includes(q) ||
        f.leaderName.toLowerCase().includes(q)
    );
  }, [top20Families, searchQuery]);

  const top1 = top20Families[0] || null;
  const top2 = top20Families[1] || null;
  const top3 = top20Families[2] || null;
  const list4To20 = searchQuery.trim() ? filteredFamilies : top20Families.slice(3, 20);

  const openCreateFamilyModal = () => {
    playUIClick('nav');
    setEditingFamilyId(null);
    setFormName('');
    setFormTag('');
    setFormNotice('');
    setFormCrestUrl(activeProfile.avatar || ASSETS.SHEHZADA_AVATAR);
    setFamilyFormMode('create');
  };

  const openEditFamilyModal = (fam: RealRankedFamilyEntry) => {
    playUIClick('nav');
    setEditingFamilyId(fam.id);
    setFormName(fam.name);
    setFormTag(fam.tag);
    setFormNotice(fam.announcement || '');
    setFormCrestUrl(fam.crestImage);
    setFamilyFormMode('edit');
  };

  const handleUploadCrestPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressGalleryImageToDataUrl(file, 420);
      setFormCrestUrl(dataUrl);
      showToast('📸 Family photo selected!');
    } catch {
      showToast('⚠️ Could not load selected photo');
    }
    e.target.value = '';
  };

  const handleSaveFamilyForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) {
      showToast('Please enter a Family Name');
      return;
    }
    const cleanTag = (formTag.trim() || cleanName.slice(0, 4)).toUpperCase().slice(0, 6);
    playUIClick('reward');

    if (familyFormMode === 'edit' && editingFamilyId) {
      updateRealFamilyDetails({
        familyId: editingFamilyId,
        name: cleanName,
        tag: cleanTag,
        crestImage: formCrestUrl || undefined,
        announcement: formNotice,
      });
      showToast(`✅ Family "${cleanName}" updated!`);
    } else {
      createAndJoinCustomFamily(
        cleanName,
        cleanTag,
        formCrestUrl || activeProfile.avatar,
        formNotice
      );
      showToast(`👑 Real Family "${cleanName}" created & joined!`);
    }
    setFamilyFormMode(null);
    setRefreshTick((t) => t + 1);
  };

  const handleBoostFamilyExp = (fam: RealRankedFamilyEntry, coinsAmount: number) => {
    if (userCoins < coinsAmount) {
      showToast(`🪙 Need ${coinsAmount.toLocaleString()} coins to boost EXP!`);
      return;
    }
    playUIClick('reward');
    onSpendCoins(coinsAmount);
    const updatedList = boostRealFamilyPower(fam.id, coinsAmount, periodTab);
    const refreshedTarget = updatedList.find((item) => item.id === fam.id) || null;
    setSelectedFamily(refreshedTarget);
    setRefreshTick((t) => t + 1);
    showToast(`🔥 +${formatRankingScore(coinsAmount)} EXP added to ${fam.name}!`);
  };

  const formatMetricText = (fam: RealRankedFamilyEntry) => {
    if (periodTab === 'level') {
      return `Lv.${fam.familyLevel} · ${formatRankingScore(fam.numericPower)}`;
    }
    return formatRankingScore(fam.numericPower);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85">
      <div className="relative app-viewport-shell bg-[#171103] text-white flex flex-col overflow-hidden select-none shadow-2xl">
        {/* Toast Banner */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-black/90 border border-[#FACC15]/80 text-[#FEF08A] text-xs font-extrabold shadow-lg whitespace-nowrap">
            {toastMsg}
          </div>
        )}

        {/* ================= MAIN SCROLLABLE PALACE & RANKING / REWARD BODY ================= */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain no-scrollbar pb-[calc(74px+env(safe-area-inset-bottom))]">
          {/* ================= 1. HERO GOLDEN PALACE COLONNADE & RUBY CREST HEADER ================= */}
          <div className="relative w-full aspect-[1080/830] overflow-visible">
            <img
              src="/assets/family_ranking/fam_palace_header.webp"
              alt="Family Monthly Ranking"
              decoding="sync"
              loading="eager"
              className="w-full h-full object-cover pointer-events-none select-none"
            />

            {/* Top Navigation Row: < | Month | Week | Level | 🔍 | ? */}
            <div className="absolute top-0 inset-x-0 z-30 pt-[max(10px,env(safe-area-inset-top))] px-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  playUIClick('nav');
                  onClose();
                }}
                aria-label="Back"
                className="w-9 h-9 flex items-center justify-center rounded-full active:scale-90 transition-transform"
              >
                <svg className="w-6 h-6 text-white drop-shadow" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 19L8 12L15 5"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Center Tabs: Month | Week | Level */}
              <div className="flex items-center gap-6">
                {(
                  [
                    { id: 'month', label: 'Month' },
                    { id: 'week', label: 'Week' },
                    { id: 'level', label: 'Level' },
                  ] as const
                ).map((tab) => {
                  const active = periodTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        setPeriodTab(tab.id);
                      }}
                      className={`relative pb-1.5 flex flex-col items-center transition-all focus:outline-none ${
                        active
                          ? 'text-[17.5px] font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]'
                          : 'text-[15.5px] font-semibold text-white/80 hover:text-white'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {active && (
                        <span className="absolute bottom-0 w-5 h-[3px] rounded-full bg-white shadow-[0_0_8px_#FFFFFF]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Search & Rules Icons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setIsSearchOpen((prev) => !prev);
                  }}
                  aria-label="Search Families"
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-black/20 border border-white/25 active:scale-90 transition-transform"
                >
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2.2" />
                    <path
                      d="M16 16L20.5 20.5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setIsRulesOpen(true);
                  }}
                  aria-label="Ranking Rules"
                  className="w-7 h-7 flex items-center justify-center rounded-full border-[1.8px] border-white/90 text-white text-xs font-black bg-black/20 active:scale-90 transition-transform"
                >
                  ?
                </button>
              </div>
            </div>

            {/* Optional Search Input Drawer */}
            {isSearchOpen && (
              <div className="absolute top-12 inset-x-3 z-40 bg-[#231705]/95 border border-[#F5C451]/60 rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-xl">
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search real family name, tag or chief..."
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-bold text-[#FACC15] px-1"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {/* Countdown Pill + Right "Local v" Selector (Exact Screenshot 1 Position) */}
            <div className="absolute inset-x-0 top-[68.2%] z-30 px-2.5 flex items-center justify-center">
              <div className="h-[24px] px-3 rounded-full bg-[#3A220A]/80 border border-[#FDE68A]/35 backdrop-blur-xs inline-flex items-center gap-1.5 text-[11px] text-[#FEF3C7] shadow">
                <span className="text-white/90 font-medium">Countdown</span>
                {periodTab === 'level' ? (
                  <span className="font-bold text-[#FDE047]">Live Top 20 Level</span>
                ) : (
                  <div className="inline-flex items-center gap-1 tabular-nums font-bold text-white">
                    <span className="px-1 py-[0.5px] rounded bg-white/15 text-[#FEF08A]">
                      {countdown.days}
                    </span>
                    <span className="text-white/85 font-normal">days</span>
                    <span className="px-1 py-[0.5px] rounded bg-white/15">{countdown.hours}</span>
                    <span>:</span>
                    <span className="px-1 py-[0.5px] rounded bg-white/15">{countdown.mins}</span>
                    <span>:</span>
                    <span className="px-1 py-[0.5px] rounded bg-white/15">{countdown.secs}</span>
                  </div>
                )}
              </div>

              {/* Right "Local v" Dropdown Pill */}
              <div className="absolute right-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('tap');
                    setIsRegionOpen((prev) => !prev);
                  }}
                  className="h-[24px] px-2.5 rounded-full bg-[#3A220A]/85 border border-[#FDE68A]/45 text-[11px] font-semibold text-white flex items-center gap-1 active:scale-95"
                >
                  <span>{region}</span>
                  <span className="text-[9px] text-[#FDE68A]">∨</span>
                </button>
                {isRegionOpen && (
                  <div className="absolute right-0 mt-1 w-24 rounded-xl bg-[#271806] border border-[#F5C451]/60 shadow-xl overflow-hidden z-50">
                    {(['Local', 'Global'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          playUIClick('toggle');
                          setRegion(r);
                          setIsRegionOpen(false);
                        }}
                        className={`w-full px-3 py-1.5 text-left text-xs font-semibold ${
                          region === r
                            ? 'bg-[#F5C451] text-[#2A1604]'
                            : 'text-white/85 hover:bg-white/10'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Segmented Gold Capsule: Rankings | Reward (Exact Screenshot 1 & 3 Position) */}
            <div className="absolute inset-x-0 top-[82.5%] z-30 flex justify-center">
              <div className="w-[62%] h-[37px] rounded-full p-[2px] bg-[#2D1B07]/95 border border-[#FDE68A]/70 shadow-[0_4px_14px_rgba(0,0,0,0.65)] grid grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setSubView('rankings');
                  }}
                  style={
                    subView === 'rankings'
                      ? {
                          background:
                            'linear-gradient(180deg, #FFF6B7 0%, #F5C451 52%, #C88A22 100%)',
                        }
                      : undefined
                  }
                  className={`rounded-full text-[13px] font-extrabold transition-all focus:outline-none ${
                    subView === 'rankings'
                      ? 'text-[#451A03] shadow-inner'
                      : 'text-[#D6B887] hover:text-white'
                  }`}
                >
                  Rankings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setSubView('reward');
                  }}
                  style={
                    subView === 'reward'
                      ? {
                          background:
                            'linear-gradient(180deg, #FFF6B7 0%, #F5C451 52%, #C88A22 100%)',
                        }
                      : undefined
                  }
                  className={`rounded-full text-[13px] font-extrabold transition-all focus:outline-none ${
                    subView === 'reward'
                      ? 'text-[#451A03] shadow-inner'
                      : 'text-[#D6B887] hover:text-white'
                  }`}
                >
                  Reward
                </button>
              </div>
            </div>
          </div>

          {/* ================= 2A. RANKINGS VIEW (TOP 3 WINGED SHIELDS + RANKS 4..20 REAL DATA) ================= */}
          {subView === 'rankings' && (
            <div className="w-full bg-[#171103]">
              {periodTab === 'week' && onOpenFamilyCenter && (
                <div className="px-3 pt-2.5 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('reward');
                      onOpenFamilyCenter('weekly_reward', myStatus.myFamily?.id);
                    }}
                    className="w-full rounded-xl overflow-hidden border border-[#F5C451]/55 shadow-md active:scale-[0.99] transition-transform block"
                  >
                    <img
                      src="/assets/family_weekly/weekly_home_banner.webp"
                      alt="Family Weekly Rewards"
                      className="w-full h-auto object-cover block"
                    />
                  </button>
                </div>
              )}

              {/* Top 3 3D Winged Podium Shields Stage */}
              <div className="relative w-full aspect-[1080/670] select-none">
                {/* Layer 1 (z-10): Real Family Crest Photos inside Transparent Shield Windows */}
                {/* NO.1 Center Shield Photo Window */}
                <div
                  className="absolute z-10 overflow-hidden bg-[#2B1706] flex items-center justify-center"
                  style={{
                    left: '41.85%',
                    top: '17.01%',
                    width: '16.39%',
                    height: '25.07%',
                    borderRadius: '10px',
                  }}
                >
                  {top1 ? (
                    <img
                      src={top1.crestImage}
                      alt={top1.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] font-black text-[#FDE68A]/75">+ NO.1</span>
                  )}
                </div>

                {/* NO.2 Left Shield Photo Window */}
                <div
                  className="absolute z-10 overflow-hidden bg-[#10203B] flex items-center justify-center"
                  style={{
                    left: '8.89%',
                    top: '31.04%',
                    width: '15.56%',
                    height: '25.67%',
                    borderRadius: '10px',
                  }}
                >
                  {top2 ? (
                    <img
                      src={top2.crestImage}
                      alt={top2.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] font-black text-[#BAE6FD]/75">+ NO.2</span>
                  )}
                </div>

                {/* NO.3 Right Shield Photo Window */}
                <div
                  className="absolute z-10 overflow-hidden bg-[#331322] flex items-center justify-center"
                  style={{
                    left: '75.74%',
                    top: '31.64%',
                    width: '15.56%',
                    height: '24.78%',
                    borderRadius: '10px',
                  }}
                >
                  {top3 ? (
                    <img
                      src={top3.crestImage}
                      alt={top3.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] font-black text-[#FBCFE8]/75">+ NO.3</span>
                  )}
                </div>

                {/* Layer 2 (z-20): Genuine 1:1 3D Winged Podium Stage Artwork */}
                <img
                  src="/assets/family_ranking/fam_podium_stage.webp"
                  alt="Top 3 Family Shields"
                  decoding="sync"
                  loading="eager"
                  className="relative z-20 w-full h-full object-contain pointer-events-none"
                />

                {/* Layer 3 (z-30): Interactive Shield Overlays & Real Family Text Plaques */}
                {/* NO.1 Center Shield Info & Tap Target */}
                <button
                  type="button"
                  onClick={() =>
                    top1 ? setSelectedFamily(top1) : openCreateFamilyModal()
                  }
                  style={{
                    left: '36.5%',
                    top: '12%',
                    width: '27%',
                    height: '72%',
                  }}
                  className="absolute z-30 flex flex-col items-center justify-end pb-1.5 px-1 text-center focus:outline-none active:scale-95 transition-transform"
                >
                  {top1 ? (
                    <div className="w-full flex flex-col items-center gap-0.5">
                      <div className="w-full flex items-center justify-center gap-1 px-1">
                        <span className="text-[10.5px] font-extrabold text-white truncate max-w-[76px] drop-shadow">
                          {top1.name}
                        </span>
                        <IndiaFlagIcon />
                      </div>
                      <WingedFamilyTagBadge tag={top1.tag} tone="gold" compact />
                      <div className="flex items-center justify-center gap-1 mt-0.5">
                        <OrangeExpHexIcon small />
                        <span className="text-[10.5px] font-black text-[#FEF08A] tabular-nums leading-none">
                          {formatMetricText(top1)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-col items-center gap-0.5 pb-1">
                      <span className="text-[10px] font-bold text-[#FEF08A]">Vacant NO.1</span>
                      <span className="px-2 py-0.5 rounded bg-[#F5C451] text-[#3B1904] text-[9px] font-black">
                        + Create
                      </span>
                    </div>
                  )}
                </button>

                {/* NO.2 Left Shield Info & Tap Target */}
                <button
                  type="button"
                  onClick={() =>
                    top2 ? setSelectedFamily(top2) : openCreateFamilyModal()
                  }
                  style={{
                    left: '4.5%',
                    top: '25%',
                    width: '24.5%',
                    height: '66%',
                  }}
                  className="absolute z-30 flex flex-col items-center justify-end pb-1 px-0.5 text-center focus:outline-none active:scale-95 transition-transform"
                >
                  {top2 ? (
                    <div className="w-full flex flex-col items-center gap-0.5">
                      <div className="w-full flex items-center justify-center gap-0.5 px-0.5">
                        <span className="text-[10px] font-extrabold text-white truncate max-w-[66px] drop-shadow">
                          {top2.name}
                        </span>
                        <IndiaFlagIcon />
                      </div>
                      <WingedFamilyTagBadge tag={top2.tag} tone="sapphire" compact />
                      <div className="flex items-center justify-center gap-0.5 mt-0.5">
                        <OrangeExpHexIcon small />
                        <span className="text-[10px] font-black text-white tabular-nums leading-none">
                          {formatMetricText(top2)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-col items-center gap-0.5 pb-0.5">
                      <span className="text-[9.5px] font-bold text-[#BAE6FD]">Vacant NO.2</span>
                      <span className="px-1.5 py-0.5 rounded bg-white/15 text-white text-[8.5px] font-bold">
                        + Claim
                      </span>
                    </div>
                  )}
                </button>

                {/* NO.3 Right Shield Info & Tap Target */}
                <button
                  type="button"
                  onClick={() =>
                    top3 ? setSelectedFamily(top3) : openCreateFamilyModal()
                  }
                  style={{
                    left: '71%',
                    top: '25%',
                    width: '24.5%',
                    height: '66%',
                  }}
                  className="absolute z-30 flex flex-col items-center justify-end pb-1 px-0.5 text-center focus:outline-none active:scale-95 transition-transform"
                >
                  {top3 ? (
                    <div className="w-full flex flex-col items-center gap-0.5">
                      <div className="w-full flex items-center justify-center gap-0.5 px-0.5">
                        <span className="text-[10px] font-extrabold text-white truncate max-w-[66px] drop-shadow">
                          {top3.name}
                        </span>
                        <IndiaFlagIcon />
                      </div>
                      <WingedFamilyTagBadge tag={top3.tag} tone="rose" compact />
                      <div className="flex items-center justify-center gap-0.5 mt-0.5">
                        <OrangeExpHexIcon small />
                        <span className="text-[10px] font-black text-white tabular-nums leading-none">
                          {formatMetricText(top3)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex flex-col items-center gap-0.5 pb-0.5">
                      <span className="text-[9.5px] font-bold text-[#FBCFE8]">Vacant NO.3</span>
                      <span className="px-1.5 py-0.5 rounded bg-white/15 text-white text-[8.5px] font-bold">
                        + Claim
                      </span>
                    </div>
                  )}
                </button>
              </div>

              {/* Action Bar for Real Family Creation & Top 20 Indicator */}
              <div className="px-3.5 py-2 flex items-center justify-between border-b border-[#F5C451]/15 bg-[#1E1505]">
                <div className="text-[11px] text-[#D6B887] font-medium">
                  Real Family Top 20 · {top20Families.length}/20 Active
                </div>
                <div className="flex items-center gap-2">
                  {myStatus.myFamily && (
                    <button
                      type="button"
                      onClick={() => openEditFamilyModal(myStatus.myFamily!)}
                      className="px-2.5 py-1 rounded-lg bg-white/10 border border-[#F5C451]/35 text-[11px] font-bold text-[#FEF08A] active:scale-95"
                    >
                      Edit My Family
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openCreateFamilyModal}
                    className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#FDE68A] via-[#F5C451] to-[#D97706] text-[#3B1803] text-[11px] font-black shadow active:scale-95"
                  >
                    + Create Family
                  </button>
                </div>
              </div>

              {/* Ranks 4 .. 20 Real Family List (Matches Screenshot 2 1:1) */}
              <div className="divide-y divide-white/6">
                {list4To20.map((fam) => (
                  <button
                    key={fam.id}
                    type="button"
                    onClick={() => {
                      playUIClick('tap');
                      setSelectedFamily(fam);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-white/4 active:bg-white/8 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 text-center text-[15px] font-bold text-[#9A8F7E] tabular-nums shrink-0">
                        {fam.rank}
                      </span>
                      <img
                        src={fam.crestImage}
                        alt={fam.name}
                        referrerPolicy="no-referrer"
                        className="w-[48px] h-[48px] rounded-[10px] object-cover border border-[#F5C451]/35 shrink-0 bg-[#2A1B08]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13.5px] font-bold text-white truncate max-w-[145px]">
                            {fam.name}
                          </span>
                          <IndiaFlagIcon />
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <WingedFamilyTagBadge
                            tag={fam.tag}
                            tone={fam.rank % 2 === 0 ? 'emerald' : 'gold'}
                          />
                          <span className="text-[10.5px] text-white/50 tabular-nums">
                            Lv.{fam.familyLevel} · {fam.members} members
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pl-2">
                      <OrangeExpHexIcon />
                      <span className="text-[14px] font-extrabold text-white tabular-nums">
                        {formatMetricText(fam)}
                      </span>
                    </div>
                  </button>
                ))}

                {top20Families.length === 0 && (
                  <div className="px-5 py-9 text-center space-y-3">
                    <div className="text-sm font-bold text-[#FEF08A]">
                      No Real Families Ranked Yet (Top 1 – 20 Open)
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">
                      Create your real family with your custom photo &amp; tag, or send gifts in live
                      voice rooms to earn real Family Monthly &amp; Weekly EXP up to Top 20!
                    </p>
                    <button
                      type="button"
                      onClick={openCreateFamilyModal}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF3B0] via-[#F5C451] to-[#D97706] text-[#3B1803] text-xs font-black shadow-lg active:scale-95"
                    >
                      + Create First Real Family Now
                    </button>
                  </div>
                )}

                {top20Families.length > 0 && top20Families.length < 20 && !searchQuery.trim() && (
                  <div className="px-4 py-4 flex items-center justify-between bg-[#1B1304]">
                    <span className="text-[11.5px] text-white/55">
                      Ranks #{top20Families.length + 1} – #20 are open for real families
                    </span>
                    <button
                      type="button"
                      onClick={openCreateFamilyModal}
                      className="text-[11.5px] font-bold text-[#F5C451] underline underline-offset-2"
                    >
                      + Add Real Family
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= 2B. REWARD VIEW (SCREENSHOTS 3, 4, 5 — TOP1..TOP4 + WEEKLY REWARD) ================= */}
          {subView === 'reward' && (
            <div className="px-3 pt-3 pb-6 space-y-4 bg-[#171103]">
              {onOpenFamilyCenter && (
                <button
                  type="button"
                  onClick={() => {
                    playUIClick('reward');
                    onOpenFamilyCenter('weekly_reward', myStatus.myFamily?.id);
                  }}
                  className="w-full rounded-xl overflow-hidden border border-[#F5C451]/55 shadow-lg active:scale-[0.99] transition-transform block"
                >
                  <img
                    src="/assets/family_weekly/weekly_home_banner.webp"
                    alt="Family Weekly Rewards"
                    className="w-full h-auto object-cover block"
                  />
                </button>
              )}

              {/* Official Monthly Settlement Notice Box */}
              <div className="rounded-xl bg-[#271806] border border-[#C6934B]/45 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#E7CFA1]">
                After the list settles at 00:00 on the 1st of each month (UTC+5:30), family coins
                will be automatically issued to the family vault, and member rewards will be
                distributed by the family chief
              </div>

              {/* Ornate Crimson-Gold Reward Tier Cards (TOP1, TOP2, TOP3, TOP4) */}
              {FAMILY_MONTHLY_REWARD_TIERS.map((tier) => (
                <div
                  key={tier.tierTitle}
                  className="relative rounded-2xl border-[1.5px] border-[#EAB308]/65 bg-gradient-to-b from-[#5A0E14] via-[#3E080C] to-[#280507] p-3 pt-5 shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
                >
                  {/* Top Ornate Gold-Crimson Ribbon Title */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-6 py-0.5 rounded-full bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#991B1B] border-[1.5px] border-[#FDE68A] shadow-md flex items-center gap-1.5">
                    <span className="text-[13px] font-black tracking-wider text-[#FEF08A] drop-shadow">
                      {tier.tierTitle}
                    </span>
                    {tier.subtitle && (
                      <span className="text-[10px] font-bold text-white/90">
                        ({tier.subtitle})
                      </span>
                    )}
                  </div>

                  {/* Featured Golden Vault Coin Reward Banner */}
                  <div
                    className="mt-1 mb-3 rounded-xl p-2.5 flex items-center justify-between border border-[#FEF08A]/65 shadow-inner"
                    style={{
                      background:
                        'linear-gradient(95deg, #6B2F06 0%, #B45309 48%, #78350F 100%)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={ASSETS.WALLET_TREASURE_CHEST}
                        alt="Family Vault Coins"
                        className="w-12 h-12 rounded-lg object-cover border border-[#FEF08A]/50 shrink-0"
                      />
                      <div>
                        <div className="text-xs font-extrabold text-[#FFFBEB]">
                          Family Vault Coin Reward
                        </div>
                        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/35 border border-[#FDE68A]/40">
                          <span className="text-xs">🪙</span>
                          <span className="text-[13px] font-black text-[#FDE047] tabular-nums">
                            {tier.vaultCoins}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2-Column Grid of Exclusive Member Rewards */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {tier.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          playUIClick('tap');
                          setPreviewReward(item);
                        }}
                        className="relative rounded-xl bg-[#35070A] border border-[#D97706]/45 p-2.5 flex flex-col items-center text-center active:scale-95 transition-transform"
                      >
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-[1px] rounded-md bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-[#2A0E02] text-[9.5px] font-black leading-tight">
                          {item.duration}
                        </span>
                        <div className="w-[74px] h-[74px] rounded-lg overflow-hidden flex items-center justify-center my-1">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className="mt-1 text-[10.5px] font-semibold text-[#FDE68A]/95 leading-snug line-clamp-2">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ================= 3. STICKY BOTTOM USER REAL FAMILY BAR (MATCHES SCREENSHOTS 1 & 2) ================= */}
        <div className="absolute bottom-0 inset-x-0 z-40 h-[68px] bg-[#4B3116] border-t border-[#A16E34]/65 px-3.5 flex items-center justify-between shadow-[0_-6px_20px_rgba(0,0,0,0.65)]">
          {myStatus.myFamily ? (
            <>
              <button
                type="button"
                onClick={() => setSelectedFamily(myStatus.myFamily)}
                className="flex items-center gap-2.5 min-w-0 text-left active:opacity-85"
              >
                <span className="w-5 text-center text-[15px] font-extrabold text-[#E7CFA1] tabular-nums shrink-0">
                  {myStatus.top20Rank ?? '-'}
                </span>
                <img
                  src={myStatus.myFamily.crestImage}
                  alt={myStatus.myFamily.name}
                  referrerPolicy="no-referrer"
                  className="w-[44px] h-[44px] rounded-[10px] object-cover border border-[#FDE68A]/60 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-[13px] font-extrabold text-white truncate max-w-[125px]">
                      {myStatus.myFamily.name}
                    </span>
                    <IndiaFlagIcon />
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <WingedFamilyTagBadge tag={myStatus.myFamily.tag} tone="gold" compact />
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1">
                  <OrangeExpHexIcon small />
                  <span className="text-[13.5px] font-black text-white tabular-nums">
                    {formatMetricText(myStatus.myFamily)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFamily(myStatus.myFamily)}
                  className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#FDE68A] to-[#F59E0B] text-[#3B1803] text-[10.5px] font-black shadow active:scale-95"
                >
                  Boost
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-5 text-center text-[16px] font-bold text-[#E7CFA1]">-</span>
                <img
                  src={activeProfile.avatar || ASSETS.SHEHZADA_AVATAR}
                  alt={activeProfile.nickname}
                  referrerPolicy="no-referrer"
                  className="w-[42px] h-[42px] rounded-[10px] object-cover border border-white/25 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-white truncate">
                    {activeProfile.nickname}
                  </div>
                  <div className="text-[10.5px] text-[#E7CFA1]/80">No family joined yet</div>
                </div>
              </div>
              <button
                type="button"
                onClick={openCreateFamilyModal}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFF3B0] via-[#F5C451] to-[#D97706] text-[#3B1803] text-xs font-black shadow active:scale-95 shrink-0"
              >
                + Create Family
              </button>
            </>
          )}
        </div>

        {/* ================= CREATE / EDIT REAL FAMILY MODAL (WITH CUSTOM GALLERY PHOTO) ================= */}
        {familyFormMode && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setFamilyFormMode(null)}
          >
            <form
              onSubmit={handleSaveFamilyForm}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[356px] rounded-2xl bg-[#1F1506] border border-[#F5C451]/60 p-4 space-y-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#FEF08A]">
                  {familyFormMode === 'edit' ? 'Edit Real Family' : 'Create Real Family'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFamilyFormMode(null)}
                  className="w-7 h-7 rounded-full bg-white/10 text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Custom Family Crest Photo Picker */}
              <div className="flex items-center gap-3">
                <img
                  src={formCrestUrl || activeProfile.avatar || ASSETS.SHEHZADA_AVATAR}
                  alt="Family Crest"
                  className="w-16 h-16 rounded-xl object-cover border-2 border-[#F5C451]"
                />
                <div className="space-y-1.5">
                  <input
                    ref={crestFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCrestPhoto}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => crestFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-[#3B1803] text-xs font-black active:scale-95"
                  >
                    Upload Family Photo
                  </button>
                  <div className="text-[10px] text-white/55">
                    Real photo shown on Top 1–20 Ranking &amp; Home stage
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#E7CFA1] mb-1">
                  Family Name
                </label>
                <input
                  type="text"
                  maxLength={22}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Enter real family name..."
                  className="w-full h-9 rounded-xl bg-black/50 border border-white/20 px-3 text-xs text-white focus:outline-none focus:border-[#F5C451]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#E7CFA1] mb-1">
                  Winged Family Tag (2–6 chars)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={formTag}
                  onChange={(e) => setFormTag(e.target.value.toUpperCase())}
                  placeholder="e.g. KING"
                  className="w-full h-9 rounded-xl bg-black/50 border border-white/20 px-3 text-xs text-white uppercase focus:outline-none focus:border-[#F5C451]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#E7CFA1] mb-1">
                  Family Announcement
                </label>
                <textarea
                  rows={2}
                  maxLength={120}
                  value={formNotice}
                  onChange={(e) => setFormNotice(e.target.value)}
                  placeholder="Welcome to our official family!"
                  className="w-full rounded-xl bg-black/50 border border-white/20 p-2.5 text-xs text-white focus:outline-none focus:border-[#F5C451] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFF3B0] via-[#F5C451] to-[#D97706] text-[#3B1803] text-xs font-black shadow-lg active:scale-98"
              >
                {familyFormMode === 'edit' ? 'Save Family Changes' : 'Create & Join Family'}
              </button>
            </form>
          </div>
        )}

        {/* ================= SELECTED REAL FAMILY DETAIL, JOIN & LIVE EXP BOOST SHEET ================= */}
        {selectedFamily && (
          <div
            className="absolute inset-0 z-50 bg-black/75 flex flex-col justify-end"
            onClick={() => setSelectedFamily(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl bg-[#211606] border-t border-[#F5C451]/60 p-4 pb-6 space-y-3.5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedFamily.crestImage}
                    alt={selectedFamily.name}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-[#F5C451] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#F5C451] text-[#3B1803] text-[10px] font-black">
                        NO.{selectedFamily.rank}
                      </span>
                      <h4 className="text-sm font-black text-white truncate">
                        {selectedFamily.name}
                      </h4>
                      <IndiaFlagIcon />
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <WingedFamilyTagBadge tag={selectedFamily.tag} tone="gold" />
                      <span className="text-[11px] text-[#E7CFA1]">
                        Lv.{selectedFamily.familyLevel} · {selectedFamily.members}/
                        {selectedFamily.maxMembers} Members
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-white/70 truncate">
                      Chief: <span className="font-semibold text-[#FEF08A]">{selectedFamily.leaderName}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFamily(null)}
                  className="w-7 h-7 rounded-full bg-white/10 text-white text-xs font-bold shrink-0"
                >
                  ✕
                </button>
              </div>

              {selectedFamily.announcement && (
                <div className="rounded-xl bg-black/35 border border-white/10 px-3 py-2 text-[11px] text-[#E7CFA1]">
                  {selectedFamily.announcement}
                </div>
              )}

              {/* Live EXP Contribute Buttons */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-[#E7CFA1] mb-1.5">
                  <span>Contribute Coins to Boost Real Family EXP:</span>
                  <span className="font-bold text-[#FDE047] tabular-nums">
                    My Coins: {userCoins.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[10_000, 100_000, 1_000_000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleBoostFamilyExp(selectedFamily, amt)}
                      className="py-2 rounded-xl bg-[#332109] border border-[#F5C451]/45 hover:border-[#F5C451] flex flex-col items-center gap-0.5 active:scale-95"
                    >
                      <span className="text-xs font-black text-[#FEF08A]">
                        +{formatRankingScore(amt)} EXP
                      </span>
                      <span className="text-[10px] text-white/65 tabular-nums">
                        🪙 {amt.toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Row: Join / Leave / Edit / Chief Profile / Party Room */}
              <div className="flex items-center gap-2 pt-1">
                {selectedFamily.isJoinedByMe ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedFamily;
                        setSelectedFamily(null);
                        openEditFamilyModal(target);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#F5C451] text-[#3B1803] text-xs font-black active:scale-95"
                    >
                      Edit Photo / Info
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playUIClick('tap');
                        leaveFamilyForCurrentUser();
                        setSelectedFamily(null);
                        setRefreshTick((t) => t + 1);
                        showToast('Left family');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-white/10 text-white/80 text-xs font-bold active:scale-95"
                    >
                      Leave
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playUIClick('reward');
                      joinFamilyForCurrentUser(selectedFamily.id, 'Member');
                      setSelectedFamily(null);
                      setRefreshTick((t) => t + 1);
                      showToast(`🎉 Joined ${selectedFamily.name}!`);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF3B0] via-[#F5C451] to-[#D97706] text-[#3B1803] text-xs font-black active:scale-95"
                  >
                    Join This Family
                  </button>
                )}

                {onOpenUserProfileHomepage && (
                  <button
                    type="button"
                    onClick={() => {
                      const fam = selectedFamily;
                      setSelectedFamily(null);
                      onOpenUserProfileHomepage({
                        uid: fam.leaderUid,
                        name: fam.leaderName,
                        avatar: fam.leaderAvatar,
                      });
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-bold active:scale-95"
                  >
                    Chief
                  </button>
                )}

                {onOpenFamilyCenter && (
                  <button
                    type="button"
                    onClick={() => {
                      const fam = selectedFamily;
                      setSelectedFamily(null);
                      onOpenFamilyCenter('home', fam.id);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-[#3C2D14] border border-[#F5C451]/55 text-[#FEF08A] text-xs font-black active:scale-95"
                  >
                    Home
                  </button>
                )}

                {onOpenRoomById && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFamily(null);
                      onClose();
                      onOpenRoomById('room-cs');
                    }}
                    className="px-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-[#FEF08A] text-xs font-bold active:scale-95"
                  >
                    Room
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= REWARD ITEM PREVIEW MODAL ================= */}
        {previewReward && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-5"
            onClick={() => setPreviewReward(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[300px] rounded-2xl bg-gradient-to-b from-[#4C0A10] to-[#230407] border border-[#FDE68A]/70 p-5 flex flex-col items-center text-center space-y-3 shadow-2xl"
            >
              <span className="px-2.5 py-0.5 rounded-full bg-[#F5C451] text-[#3B1803] text-xs font-black">
                Validity {previewReward.duration}
              </span>
              <img
                src={previewReward.image}
                alt={previewReward.name}
                className="w-32 h-32 object-contain drop-shadow-[0_6px_16px_rgba(250,204,21,0.35)]"
              />
              <div className="text-sm font-extrabold text-[#FEF08A]">{previewReward.name}</div>
              <p className="text-[11px] text-white/70">
                Automatically unlocked for Top Ranked Real Families upon monthly settlement at
                00:00 (UTC+5:30).
              </p>
              <button
                type="button"
                onClick={() => setPreviewReward(null)}
                className="w-full py-2 rounded-xl bg-[#F5C451] text-[#3B1803] text-xs font-black"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* ================= RANKING RULES MODAL (?) ================= */}
        {isRulesOpen && (
          <div
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setIsRulesOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-2xl bg-[#221606] border border-[#F5C451]/65 p-4 space-y-2.5 text-xs text-[#E7CFA1]"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[#FEF08A]">Family Ranking Rules</h4>
                <button
                  type="button"
                  onClick={() => setIsRulesOpen(false)}
                  className="w-6 h-6 rounded-full bg-white/10 text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>
              <p>
                1. Only real families created by players appear on the Top 1 – Top 20 Family
                Monthly, Weekly, and Level leaderboards.
              </p>
              <p>
                2. Every gift sent in live voice rooms by family members (1 Coin = 1 EXP) and
                direct Family EXP contributions increase your live ranking immediately.
              </p>
              <p>
                3. Monthly rewards settle at 00:00 on the 1st of each month (UTC+5:30), issuing up
                to 27,000,000 Vault Coins plus exclusive Frames, Mounts, Titles, and Medals.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
