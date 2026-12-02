import React, { useMemo, useRef, useState } from 'react';
import { playUIClick } from '../utils/uiSound';

export type EventCategoryKey = 'popular' | 'coins' | 'vip' | 'user';

export interface EventsCenterViewProps {
  userCoins: number;
  userLevel?: number;
  onAddCoins: (amount: number) => void;
  onOpenLuckyDraw: () => void;
  onOpenShop: () => void;
  onOpenVipCenter: () => void;
  onOpenInviteReward: () => void;
  onOpenRoomRanking: () => void;
  onOpenCpRanking: () => void;
  onOpenFamilyRanking: () => void;
  onOpenFamilyWeeklyReward?: () => void;
  onEnterLiveRoom: () => void;
}

interface EventRewardTier {
  id: string;
  label: string;
  targetText: string;
  rewardCoins: number;
  extraPerk: string;
}

interface EventCardConfig {
  id: string;
  title: string;
  bannerSrc: string;
  categories: EventCategoryKey[];
  actionLabel: string;
  actionType:
    | 'vip_recharge'
    | 'live_room'
    | 'family_ranking'
    | 'family_weekly_reward'
    | 'upgrade_milestones'
    | 'cp_ranking'
    | 'room_ranking'
    | 'invite_reward'
    | 'lucky_draw'
    | 'shop_decorations';
  tiers: EventRewardTier[];
  renderSummary: () => React.ReactNode;
}

const CLAIMED_EVENTS_STORAGE_KEY = 'yamistar_events_claimed_tiers_v1';

function loadClaimedTiers(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CLAIMED_EVENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveClaimedTiers(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(CLAIMED_EVENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

const SIDEBAR_CATEGORIES: Array<{
  id: EventCategoryKey;
  iconSrc: string;
  lines: string[];
  defaultDot: boolean;
}> = [
  {
    id: 'popular',
    iconSrc: '/assets/events_center/cat_popular.webp',
    lines: ['Popular'],
    defaultDot: true,
  },
  {
    id: 'coins',
    iconSrc: '/assets/events_center/cat_coins.webp',
    lines: ['Coins &', 'Decorations'],
    defaultDot: true,
  },
  {
    id: 'vip',
    iconSrc: '/assets/events_center/cat_vip.webp',
    lines: ['VIP'],
    defaultDot: true,
  },
  {
    id: 'user',
    iconSrc: '/assets/events_center/cat_user.webp',
    lines: ['User'],
    defaultDot: false,
  },
];

const EVENT_CARDS: EventCardConfig[] = [
  {
    id: 'ev_01_recharge_benefit',
    title: 'रिचार्ज लाभ 15% (Recharge Benefit)',
    bannerSrc: '/assets/events_center/ev_01_recharge_benefit.webp',
    categories: ['popular', 'coins', 'vip'],
    actionLabel: 'Open VIP & Recharge Center',
    actionType: 'vip_recharge',
    tiers: [
      {
        id: 'ev01_t1',
        label: 'Starter Recharge Rebate (15%)',
        targetText: 'Daily Check-In Rebate Pack',
        rewardCoins: 15000,
        extraPerk: '+ 3-Day Royal Crown Frame Trial',
      },
      {
        id: 'ev01_t2',
        label: 'Super Decoration Batch Bonus',
        targetText: 'Updated Decoration Pack',
        rewardCoins: 35000,
        extraPerk: '+ VIP Prestige Points',
      },
    ],
    renderSummary: () => (
      <div className="space-y-0.5">
        <p>
          पेमेंट करके कॉइन, वीआईपी, सजावटी आइटम प्राप्त करें। कॉइन का अधिकतम रीबेट{' '}
          <span className="text-[#FFD54F] font-semibold">15%</span>
        </p>
        <p>* हालिया अपडेट: सजावट पुरस्कारों का एक बैच बदला गया</p>
      </div>
    ),
  },
  {
    id: 'ev_02_lots_of_coins',
    title: 'बहुत सारे सिक्के (Room Gift Rebate)',
    bannerSrc: '/assets/events_center/ev_02_lots_of_coins.webp',
    categories: ['popular', 'coins'],
    actionLabel: 'Enter Live Room & Send Gifts',
    actionType: 'live_room',
    tiers: [
      {
        id: 'ev02_t1',
        label: 'Room Gifting Starter Rebate',
        targetText: 'Send gifts in any party room',
        rewardCoins: 25000,
        extraPerk: '+ New Decoration Chest',
      },
      {
        id: 'ev02_t2',
        label: 'Mega Rebate Pool Share (Up to 2160M)',
        targetText: 'Weekly Room Gift Milestone',
        rewardCoins: 60000,
        extraPerk: '+ Luxury Entry Effect',
      },
    ],
    renderSummary: () => (
      <div className="space-y-0.5">
        <p>
          रूम में उपहार देने से कॉइन प्राप्त करें, अधिकतम{' '}
          <span className="text-[#FFD54F] font-semibold">2160M</span> कॉइन रीबेट में मिलें
        </p>
        <p>* हालिया अपडेट: कई सजावट पुरस्कार जोड़े गए</p>
      </div>
    ),
  },
  {
    id: 'ev_03_family_weekly',
    title: 'परिवार साप्ताहिक पुरस्कार (Family Weekly Rewards)',
    bannerSrc: '/assets/events_center/ev_03_family_weekly.webp',
    categories: ['popular', 'coins'],
    actionLabel: 'Open Family Weekly Reward',
    actionType: 'family_weekly_reward',
    tiers: [
      {
        id: 'ev03_t1',
        label: 'Family Member Weekly Gift Pack',
        targetText: 'Support your family this week',
        rewardCoins: 20000,
        extraPerk: '+ Family Honor Crest',
      },
      {
        id: 'ev03_t2',
        label: 'Top Family Treasury Share (Up to 1282.5M)',
        targetText: 'Family Weekly Honor Pool',
        rewardCoins: 50000,
        extraPerk: '+ Exclusive Family Frame',
      },
    ],
    renderSummary: () => (
      <p>
        परिवार में शामिल करके उपहार दें, हर हफ्ते कॉइन और सजावटी आइटम प्राप्त करें, अधिकतम{' '}
        <span className="text-[#FFD54F] font-semibold">1282.5M</span> कॉइन मिलें
      </p>
    ),
  },
  {
    id: 'ev_04_upgrade_coins',
    title: 'अपग्रेड करें सिक्के पाएं (Level Up Coins)',
    bannerSrc: '/assets/events_center/ev_04_upgrade_coins.webp',
    categories: ['popular', 'coins', 'user'],
    actionLabel: 'Go to Live Room to Level Up',
    actionType: 'upgrade_milestones',
    tiers: [
      {
        id: 'ev04_t1',
        label: 'Level 5 Upgrade Reward',
        targetText: 'Reach User Level 5',
        rewardCoins: 30000,
        extraPerk: '+ Wealth Badge Boost',
      },
      {
        id: 'ev04_t2',
        label: 'Level 15 Upgrade Reward (Up to 744M Pool)',
        targetText: 'Reach User Level 15',
        rewardCoins: 75000,
        extraPerk: '+ Golden Wings Avatar Frame',
      },
    ],
    renderSummary: () => (
      <p>
        आप <span className="text-[#FFD54F] font-semibold">744M</span> सिक्के तक कमा सकते हैं!
      </p>
    ),
  },
  {
    id: 'ev_05_pro_rebate',
    title: 'प्रो रिबेट (Pro Super Coin Rebate)',
    bannerSrc: '/assets/events_center/ev_05_pro_rebate.webp',
    categories: ['popular', 'coins'],
    actionLabel: 'Send Rebate Gifts in Live Room',
    actionType: 'live_room',
    tiers: [
      {
        id: 'ev05_t1',
        label: 'Pro Rebate Daily Gold Share',
        targetText: 'Super Coin Rebate Live',
        rewardCoins: 28000,
        extraPerk: '+ Gold Coin Rain Bonus',
      },
    ],
    renderSummary: () => (
      <p>
        सुपर कॉइन रिबेट उपहार अब लाइव हैं, ढेर सारी सामग्री और स्वर्ण मुद्रा पुरस्कार आपके शेयर करने का इंतजार कर रहे हैं!
      </p>
    ),
  },
  {
    id: 'ev_06_weekly_cp',
    title: 'साप्ताहिक TOP1 CP (Weekly TOP1 CP)',
    bannerSrc: '/assets/events_center/ev_06_weekly_cp.webp',
    categories: ['popular', 'vip'],
    actionLabel: 'Open CP Ranking',
    actionType: 'cp_ranking',
    tiers: [
      {
        id: 'ev06_t1',
        label: 'CP Sweetheart Weekly Gift Bonus',
        targetText: 'Send CP Star Gifts',
        rewardCoins: 22000,
        extraPerk: '+ Romantic CP Ring Aura',
      },
    ],
    renderSummary: () => (
      <p>
        हर हफ्ते साप्ताहिक स्टार गिफ्ट भेजकर रैंकिंग में ऊपर आएं और शानदार इनाम जीतें!
      </p>
    ),
  },
  {
    id: 'ev_07_weekly_star',
    title: 'Weekly Star Championship',
    bannerSrc: '/assets/events_center/ev_07_weekly_star.webp',
    categories: ['popular', 'vip'],
    actionLabel: 'Open Weekly Star Ranking',
    actionType: 'room_ranking',
    tiers: [
      {
        id: 'ev07_t1',
        label: 'Weekly Star Challenger Pack',
        targetText: 'Send Weekly Star Gifts',
        rewardCoins: 26000,
        extraPerk: '+ Star Trophy Spotlight',
      },
    ],
    renderSummary: () => (
      <p>
        हर हफ्ते साप्ताहिक स्टार गिफ्ट भेजकर रैंकिंग में ऊपर आएं और शानदार इनाम जीतें!
      </p>
    ),
  },
  {
    id: 'ev_08_invite_coins',
    title: 'दोस्तों को आमंत्रित करें और सिक्के पाएँ',
    bannerSrc: '/assets/events_center/ev_08_invite_coins.webp',
    categories: ['popular', 'user'],
    actionLabel: 'Invite Friends & Earn Coins',
    actionType: 'invite_reward',
    tiers: [
      {
        id: 'ev08_t1',
        label: 'Friend Invite Starter Chest',
        targetText: 'Share Invitation Link',
        rewardCoins: 20000,
        extraPerk: '+ 10% Friend Gift Commission',
      },
    ],
    renderSummary: () => (
      <p>
        आमंत्रित किए गए दोस्तों के रजिस्ट्रेशन, उपहार देने, गेम खेलने से आप कॉइन प्राप्त कर सकें
      </p>
    ),
  },
  {
    id: 'ev_09_lucky_draw',
    title: 'लकी ड्रा (Lucky Draw Wheel)',
    bannerSrc: '/assets/events_center/ev_09_lucky_draw.webp',
    categories: ['popular', 'coins'],
    actionLabel: 'Play Lucky Draw Now (GO >)',
    actionType: 'lucky_draw',
    tiers: [
      {
        id: 'ev09_t1',
        label: 'Lucky Spin Free Coin Voucher',
        targetText: 'Daily Lucky Wheel Bonus',
        rewardCoins: 18000,
        extraPerk: '+ Lucky Draw Spin Boost',
      },
    ],
    renderSummary: () => (
      <p>
        लॉटरी खेलकर डॉलर (निकासी योग्य), कॉइन, वीआईपी, सजावटी आइटम प्राप्त करें
      </p>
    ),
  },
  {
    id: 'ev_10_vip_recharge',
    title: 'VIP Recharge Rewards',
    bannerSrc: '/assets/events_center/ev_10_vip_recharge.webp',
    categories: ['popular', 'vip'],
    actionLabel: 'Browse Luxury Cars, Frames & VIP',
    actionType: 'shop_decorations',
    tiers: [
      {
        id: 'ev10_t1',
        label: 'VIP Spectacular Frame & Car Preview Bonus',
        targetText: 'Weekly / Monthly VIP Target',
        rewardCoins: 40000,
        extraPerk: '+ Special Number ID Eligibility',
      },
    ],
    renderSummary: () => (
      <div className="space-y-0.5">
        <p>
          Reach the weekly/monthly recharge target to win a car, medal, and a{' '}
          <span className="text-[#FFD54F] font-semibold">Special Numbers</span>
        </p>
        <p>
          Recent Update: Avatar frame rewards updated—more varieties and more spectacular designs.
        </p>
      </div>
    ),
  },
  {
    id: 'ev_11_invite_usd',
    title: 'दोस्तों को आमंत्रित कर अमेरिकी डॉलर कमाएँ!',
    bannerSrc: '/assets/events_center/ev_11_invite_usd.webp',
    categories: ['popular', 'user'],
    actionLabel: 'Open $1500 USD Invite Center',
    actionType: 'invite_reward',
    tiers: [
      {
        id: 'ev11_t1',
        label: 'USD Promoter Welcome Bonus',
        targetText: 'Monthly Cash Rebate Program (Up to 1500$)',
        rewardCoins: 32000,
        extraPerk: '+ Cash Withdrawal Rebate Tier',
      },
    ],
    renderSummary: () => (
      <p>
        आमंत्रित किए गए दोस्त पेमेंट करें, आप हर महीने अधिकतम प्राप्त करें{' '}
        <span className="text-[#FFD54F] font-semibold">1500$</span> (निकासी योग्य)
      </p>
    ),
  },
  {
    id: 'ev_12_cp_bestie',
    title: 'CP और बेस्टी (CP & Bestie Relationship)',
    bannerSrc: '/assets/events_center/ev_12_cp_bestie.webp',
    categories: ['popular', 'user'],
    actionLabel: 'Bind CP / Bestie & View Rewards',
    actionType: 'cp_ranking',
    tiers: [
      {
        id: 'ev12_t1',
        label: 'CP & Bestie Costume Gift Pack',
        targetText: 'Invite partner to bind CP or Bestie',
        rewardCoins: 24000,
        extraPerk: '+ Exclusive Couple Costume Trial',
      },
    ],
    renderSummary: () => (
      <p>
        अपने परिचितों को सीपी या बेस्ट फ्रेंड रिलेशनशिप बांधने के लिए आमंत्रित करें और विशेष पोशाक पुरस्कार जीतें!
      </p>
    ),
  },
];

export const EventsCenterView: React.FC<EventsCenterViewProps> = ({
  userCoins,
  onAddCoins,
  onOpenLuckyDraw,
  onOpenShop,
  onOpenVipCenter,
  onOpenInviteReward,
  onOpenRoomRanking,
  onOpenCpRanking,
  onOpenFamilyRanking,
  onOpenFamilyWeeklyReward,
  onEnterLiveRoom,
}) => {
  const [activeCategory, setActiveCategory] = useState<EventCategoryKey>('popular');
  const [visitedCategories, setVisitedCategories] = useState<Record<string, boolean>>({});
  const [selectedEvent, setSelectedEvent] = useState<EventCardConfig | null>(null);
  const [claimedTiers, setClaimedTiers] = useState<Record<string, boolean>>(() =>
    loadClaimedTiers()
  );
  const [toastText, setToastText] = useState<string | null>(null);
  const feedScrollRef = useRef<HTMLDivElement | null>(null);

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'popular') {
      return EVENT_CARDS;
    }
    return EVENT_CARDS.filter((card) => card.categories.includes(activeCategory));
  }, [activeCategory]);

  const showLocalToast = (msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleSelectCategory = (catId: EventCategoryKey) => {
    playUIClick('nav');
    setActiveCategory(catId);
    if (catId !== 'popular') {
      setVisitedCategories((prev) => ({ ...prev, [catId]: true }));
    }
    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleClaimTier = (tier: EventRewardTier) => {
    if (claimedTiers[tier.id]) return;
    playUIClick('reward');
    const updated = { ...claimedTiers, [tier.id]: true };
    setClaimedTiers(updated);
    saveClaimedTiers(updated);
    onAddCoins(tier.rewardCoins);
    showLocalToast(`+${tier.rewardCoins.toLocaleString()} Coins Claimed!`);
  };

  const handleTriggerPrimaryAction = (card: EventCardConfig) => {
    playUIClick('nav');
    setSelectedEvent(null);
    switch (card.actionType) {
      case 'lucky_draw':
        onOpenLuckyDraw();
        break;
      case 'shop_decorations':
        onOpenShop();
        break;
      case 'vip_recharge':
        onOpenVipCenter();
        break;
      case 'invite_reward':
        onOpenInviteReward();
        break;
      case 'room_ranking':
        onOpenRoomRanking();
        break;
      case 'cp_ranking':
        onOpenCpRanking();
        break;
      case 'family_weekly_reward':
        if (onOpenFamilyWeeklyReward) {
          onOpenFamilyWeeklyReward();
        } else {
          onOpenFamilyRanking();
        }
        break;
      case 'family_ranking':
        onOpenFamilyRanking();
        break;
      case 'live_room':
      case 'upgrade_milestones':
      default:
        onEnterLiveRoom();
        break;
    }
  };

  return (
    <div className="relative z-10 flex-1 min-h-0 flex overflow-hidden bg-gradient-to-b from-[#9A2ED6] via-[#7A20CE] to-[#5E17B4] select-none">
      {/* Subtle Top Toast inside Events Center */}
      {toastText && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-[#1E093B]/95 border border-[#FFD54F]/60 text-[#FFD54F] text-xs font-extrabold shadow-lg pointer-events-none whitespace-nowrap">
          🪙 {toastText}
        </div>
      )}

      {/* ================= LEFT 4-CATEGORY SIDEBAR ================= */}
      <aside
        aria-label="Event Categories"
        className="w-[74px] sm:w-[82px] shrink-0 flex flex-col bg-[#7D1EC9]/55 border-r border-white/10 pb-[calc(4rem+env(safe-area-inset-bottom))] overflow-y-auto overscroll-y-contain"
      >
        {SIDEBAR_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          const showRedDot =
            cat.defaultDot && (cat.id === 'popular' || !visitedCategories[cat.id]);

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              aria-pressed={isActive}
              className={`relative w-full py-3.5 px-1 flex flex-col items-center justify-center transition-all focus:outline-none ${
                isActive
                  ? 'bg-gradient-to-b from-[#B260D6]/85 via-[#C98A7A]/90 to-[#E3B85A]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
                  : 'bg-transparent hover:bg-white/10'
              }`}
            >
              {/* Red Notification Dot */}
              {showRedDot && (
                <span className="absolute top-2 right-2 w-[7px] h-[7px] rounded-full bg-[#FF2B2B] shadow-[0_0_4px_rgba(255,43,43,0.8)]" />
              )}

              {/* 3D Category Artwork Icon */}
              <img
                src={cat.iconSrc}
                alt={cat.lines.join(' ')}
                decoding="sync"
                loading="eager"
                className="w-[42px] h-[38px] object-contain drop-shadow-[0_3px_5px_rgba(32,6,74,0.38)] pointer-events-none"
              />

              {/* Crisp Category Label */}
              <span
                className={`mt-1 text-center leading-[1.18] tracking-tight ${
                  isActive
                    ? 'text-[10.5px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                    : 'text-[10px] font-semibold text-white/90'
                }`}
              >
                {cat.lines.map((line, idx) => (
                  <span key={idx} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </aside>

      {/* ================= RIGHT SCROLLABLE 12-EVENT CARDS FEED ================= */}
      <div
        ref={feedScrollRef}
        className="flex-1 min-w-0 overflow-y-auto overscroll-y-contain px-2.5 pt-2.5 pb-[calc(5rem+env(safe-area-inset-bottom))] space-y-3"
      >
        {filteredEvents.map((card) => {
          const hasUnclaimed = card.tiers.some((t) => !claimedTiers[t.id]);

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                playUIClick('card');
                if (card.id === 'ev_03_family_weekly' && onOpenFamilyWeeklyReward) {
                  onOpenFamilyWeeklyReward();
                  return;
                }
                setSelectedEvent(card);
              }}
              className="group relative block w-full text-left rounded-[12px] overflow-hidden bg-[#9B4FD9] shadow-[0_6px_16px_rgba(28,5,68,0.36)] active:scale-[0.985] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F]"
            >
              {/* 1:1 High-Res Event Banner Artwork */}
              <div className="relative w-full aspect-[800/275] bg-[#5B17A8] overflow-hidden">
                <img
                  src={card.bannerSrc}
                  alt={card.title}
                  decoding="async"
                  loading="eager"
                  className="w-full h-full object-cover block group-hover:scale-[1.015] transition-transform duration-200"
                />
                {hasUnclaimed && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF2E2E] ring-2 ring-white/80" />
                )}
              </div>

              {/* 1:1 Lavender-Violet Description Footer with Yellow Highlights */}
              <div className="bg-[#9B4FD9] px-3 py-2.5 text-[11.5px] leading-[1.42] text-white/95 font-medium">
                {card.renderSummary()}
              </div>
            </button>
          );
        })}
      </div>

      {/* ================= INTERACTIVE EVENT DETAIL & REWARD SHEET ================= */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="w-full max-w-[min(100%,480px)] max-h-[88dvh] overflow-y-auto overscroll-y-contain rounded-t-3xl bg-gradient-to-b from-[#4B148C] via-[#310B63] to-[#1D063D] border-t border-white/20 shadow-[0_-12px_40px_rgba(0,0,0,0.6)] pb-[max(24px,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Event Banner Header */}
            <div className="relative w-full aspect-[800/275] bg-[#3A0E72]">
              <img
                src={selectedEvent.bannerSrc}
                alt={selectedEvent.title}
                className="w-full h-full object-cover block"
              />
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/55 text-white text-sm font-bold flex items-center justify-center hover:bg-black/75 focus:outline-none"
              >
                ✕
              </button>
            </div>

            <div className="px-4 pt-3.5 space-y-3.5">
              {/* Event Title & Description */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[15px] font-black text-white leading-snug">
                    {selectedEvent.title}
                  </h3>
                  <span className="text-[11px] font-bold text-[#FFD54F] shrink-0 tabular-nums">
                    🪙 {userCoins.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1.5 rounded-xl bg-white/10 px-3 py-2 text-[12px] leading-[1.45] text-white/95">
                  {selectedEvent.renderSummary()}
                </div>
              </div>

              {/* Claimable Event Bonus Tiers */}
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-200/80">
                  Event Rewards &amp; Bonus Packs
                </div>
                {selectedEvent.tiers.map((tier) => {
                  const isClaimed = Boolean(claimedTiers[tier.id]);
                  return (
                    <div
                      key={tier.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl bg-white/10 border border-white/10 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-extrabold text-white truncate">
                          {tier.label}
                        </div>
                        <div className="text-[10.5px] text-purple-200/80 truncate">
                          {tier.targetText} · {tier.extraPerk}
                        </div>
                        <div className="mt-0.5 text-[11px] font-black text-[#FFD54F] tabular-nums">
                          🪙 +{tier.rewardCoins.toLocaleString()} Coins
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isClaimed}
                        onClick={() => handleClaimTier(tier)}
                        className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black shrink-0 transition-transform active:scale-95 focus:outline-none ${
                          isClaimed
                            ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                            : 'bg-gradient-to-r from-[#FFE066] via-[#FACC15] to-[#F59E0B] text-[#451A03] shadow-md'
                        }`}
                      >
                        {isClaimed ? '✓ Claimed' : 'Claim'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Primary Action CTA */}
              <button
                type="button"
                onClick={() => handleTriggerPrimaryAction(selectedEvent)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FFE066] via-[#FACC15] to-[#F59E0B] text-[#3B1402] font-black text-[13px] shadow-[0_6px_18px_rgba(250,204,21,0.35)] active:scale-[0.985] transition-transform focus:outline-none"
              >
                {selectedEvent.actionLabel} →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
