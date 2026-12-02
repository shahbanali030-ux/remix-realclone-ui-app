import React, { useState, useEffect } from 'react';
import { shouldRenderFrame60Fps } from '../utils/mobilePerf';

interface HeroLuckyDrawBannerProps {
  onOpenLuckyDraw: () => void;
  onOpenShop?: () => void;
  onOpenInviteReward?: () => void;
  onOpenAdminPanel?: () => void;
}

const HOME_PARTY_CAROUSEL_SLIDES = [
  { id: 'invite_100', dotIdx: 3, label: 'Inviting friends can get $100 at most' },
  { id: 'lucky_draw', dotIdx: 4, label: 'Lucky Draw' },
  { id: 'coin_seller_store', dotIdx: 5, label: 'Coin Seller & Verified Trader' },
  { id: 'customer_care_helpdesk', dotIdx: 6, label: 'Official Helpdesk Support' },
  { id: 'family_honors', dotIdx: 7, label: 'Family Honors & Crown Leader' },
  { id: 'vip_entry_svga', dotIdx: 8, label: 'VIP Entry Mounts & SVGA Gifts' },
] as const;

export const HeroLuckyDrawBanner: React.FC<HeroLuckyDrawBannerProps> = ({
  onOpenLuckyDraw,
  onOpenShop,
  onOpenInviteReward,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);

  // Smooth auto-carousel rotation (4.8s per slide synced via 60fps-capped requestAnimationFrame)
  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = 0;
    let lastSwitchMs = performance.now();

    const tick = (now: number) => {
      if (shouldRenderFrame60Fps(lastFrameMs, now)) {
        lastFrameMs = now;
        if (now - lastSwitchMs >= 4800) {
          lastSwitchMs = now;
          setSlideIdx((prev) => (prev + 1) % HOME_PARTY_CAROUSEL_SLIDES.length);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const currentSlide = HOME_PARTY_CAROUSEL_SLIDES[slideIdx];

  const handleBannerClick = () => {
    if (currentSlide.id === 'invite_100') {
      if (onOpenInviteReward) {
        onOpenInviteReward();
      } else {
        onOpenLuckyDraw();
      }
    } else if (currentSlide.id === 'lucky_draw') {
      onOpenLuckyDraw();
    } else if (onOpenShop) {
      onOpenShop();
    } else {
      onOpenLuckyDraw();
    }
  };

  return (
    <div className="px-2.5 pt-1.5 shrink-0 bg-white">
      <button
        type="button"
        onClick={handleBannerClick}
        aria-label={currentSlide.label}
        className="gpu-accelerate w-full aspect-[1014/303] rounded-[14px] relative overflow-hidden text-left block shadow-[0_6px_18px_rgba(15,23,42,0.12)] active:scale-[0.99] transition-transform focus:outline-none bg-white"
        style={{
          background:
            currentSlide.id === 'invite_100'
              ? '#FFFFFF'
              : currentSlide.id === 'coin_seller_store'
              ? 'radial-gradient(circle at 38% 58%, #059669 0%, #065F46 48%, #022C22 100%)'
              : currentSlide.id === 'customer_care_helpdesk'
              ? 'radial-gradient(circle at 38% 58%, #0891B2 0%, #155E75 50%, #083344 100%)'
              : currentSlide.id === 'family_honors'
              ? 'radial-gradient(circle at 38% 58%, #B45309 0%, #7C2D12 52%, #2A0A04 100%)'
              : currentSlide.id === 'vip_entry_svga'
              ? 'radial-gradient(circle at 38% 58%, #7C3AED 0%, #4C1D95 52%, #1E1B4B 100%)'
              : 'radial-gradient(circle at 38% 58%, #E5941E 0%, #873B08 48%, #341203 100%)',
        }}
      >
        {currentSlide.id !== 'invite_100' && (
          <>
            {/* Ornate Arabian Palace Archways & Golden Garland Lights SVG Backdrop */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-55"
              viewBox="0 0 400 110"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="archGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFF099" />
                  <stop offset="50%" stopColor="#C26E14" />
                  <stop offset="100%" stopColor="#3B1503" />
                </linearGradient>
                <radialGradient id="palaceGlow" cx="0.4" cy="0.52" r="0.52">
                  <stop offset="0%" stopColor="#FFECB3" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#521F04" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="400" height="110" fill="url(#palaceGlow)" />
              <path
                d="M-10,110 L-10,36 Q42,-10 94,36 L94,110 Z"
                fill="#2B0E02"
                fillOpacity="0.35"
                stroke="url(#archGold)"
                strokeWidth="3"
                opacity="0.65"
              />
              <path
                d="M88,110 L88,28 Q168,-22 248,28 L248,110 Z"
                fill="#421804"
                fillOpacity="0.3"
                stroke="url(#archGold)"
                strokeWidth="3.5"
                opacity="0.75"
              />
              <path d="M138,110 Q195,42 252,110 Z" fill="#F6B132" opacity="0.4" />
              <path
                d="M0,22 Q48,11 102,1"
                fill="none"
                stroke="#FFF3B0"
                strokeWidth="1.2"
                opacity="0.9"
              />
              <circle cx="14" cy="19" r="2.3" fill="#FFFDE7" />
              <circle cx="34" cy="14.5" r="2.5" fill="#FFFDE7" />
              <circle cx="56" cy="10" r="2.2" fill="#FFFDE7" />
              <circle cx="78" cy="5.5" r="2.5" fill="#FFFDE7" />
              <circle cx="96" cy="2" r="2" fill="#FFFDE7" />
            </svg>

            {/* 3D Floating Gold Coins Around the Left & Center */}
            <div className="absolute -left-2 top-6 w-4.5 h-4.5 rounded-full bg-gradient-to-br from-[#FFF59D] via-[#F5B120] to-[#9E5606] border border-[#FFF9C4] shadow-xs rotate-45" />
            <div className="absolute left-2.5 bottom-2 w-6 h-3 rounded-full bg-gradient-to-r from-[#FFF176] via-[#E59816] to-[#8C4704] border border-[#FFECB3] -rotate-12 shadow-xs" />
            <div className="absolute left-[122px] bottom-1.5 w-4.5 h-3 rounded-full bg-gradient-to-r from-[#FFE57F] to-[#B36209] border border-[#FFF59D]/70 rotate-12" />
            <div className="absolute left-[190px] bottom-4 w-3.5 h-5 rounded-full bg-gradient-to-b from-[#FFE885] to-[#B8680B] border border-[#FFF59D]/80 rotate-12 shadow-xs" />
          </>
        )}

        {currentSlide.id === 'invite_100' ? (
          <img
            src="/assets/home_royal_black/hero_invite_100_banner.webp"
            alt="Inviting friends can get $100 at most"
            decoding="sync"
            loading="eager"
            className="w-full h-full object-cover select-none pointer-events-none"
          />
        ) : currentSlide.id === 'lucky_draw' ? (
          <>
            {/* Left Side: "Lucky Draw" 3D Extruded Title & Glossy "GO >" Pill Button */}
            <div className="relative z-10 pl-3 pt-3.5 flex flex-col items-start w-[212px]">
              <div className="relative leading-none select-none">
                <span
                  aria-hidden="true"
                  className="block font-black text-[23px] tracking-tight"
                  style={{
                    fontFamily: '"Arial Black", "Montserrat", sans-serif',
                    color: '#6E2602',
                    WebkitTextStroke: '3.8px #5E1E02',
                    transform: 'translateY(2px)',
                    filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.65))',
                  }}
                >
                  Lucky Draw
                </span>
                <span
                  className="absolute inset-0 block font-black text-[23px] tracking-tight bg-gradient-to-b from-[#FFFFFF] via-[#FFD54F] to-[#F2780C] bg-clip-text text-transparent"
                  style={{
                    fontFamily: '"Arial Black", "Montserrat", sans-serif',
                    WebkitTextStroke: '0.6px #A84305',
                  }}
                >
                  Lucky Draw
                </span>
              </div>

              <div
                className="mt-2 ml-7 w-[102px] h-[28px] rounded-full relative flex items-center justify-center shadow-[0_3px_8px_rgba(0,0,0,0.5)] border-[1.5px] border-[#FFF59D]"
                style={{
                  background: 'linear-gradient(180deg, #FFF176 0%, #FFB300 50%, #E65100 100%)',
                }}
              >
                <div className="absolute top-[2px] left-2.5 right-2.5 h-[8px] rounded-full bg-gradient-to-b from-white/80 to-white/5 pointer-events-none" />
                <span
                  className="relative z-10 font-black text-[15px] tracking-wide flex items-center gap-0.5"
                  style={{
                    color: '#FFFFFF',
                    WebkitTextStroke: '1.1px #B84102',
                    textShadow: '0 1.5px 0 #9A3402',
                    fontFamily: '"Arial Black", sans-serif',
                  }}
                >
                  GO <span className="text-[13px] ml-0.5">›</span>
                </span>
              </div>
            </div>

            {/* Right Side: Ornate 3D Golden Slot Machine Board */}
            <div className="absolute right-1.5 top-1 bottom-1 w-[136px] flex flex-col items-center justify-center">
              <div className="w-[102px] h-[11px] rounded-t-md bg-gradient-to-r from-[#8D4208] via-[#FACC15] to-[#8D4208] border-t border-x border-[#FEF08A] flex items-center justify-center px-1 shadow-2xs">
                <span className="text-[5.5px] font-extrabold text-[#451A03] truncate tracking-tight">
                  Cremey Won Coinsx500
                </span>
              </div>

              <div className="w-[130px] h-[75px] rounded-[8px] p-[2.5px] bg-gradient-to-b from-[#FEF08A] via-[#D97706] to-[#78350F] shadow-md border border-[#FEF9C3] relative">
                <div className="w-full h-full rounded-[5px] bg-[#3E1603] p-[1.5px] grid grid-cols-4 gap-[1.5px]">
                  <div className="col-span-1 row-span-3 rounded-[4px] bg-gradient-to-b from-[#ECFDF5] via-[#86EFAC] to-[#15803D] border border-[#FEF08A] flex flex-col items-center justify-between py-1 px-0.5 relative overflow-hidden">
                    <svg className="w-[22px] h-[34px] drop-shadow-2xs" viewBox="0 0 28 42">
                      <rect x="3" y="4" width="22" height="32" rx="2" fill="#166534" stroke="#BBF7D0" strokeWidth="1" />
                      <rect x="5" y="2" width="20" height="30" rx="2" fill="#22C55E" stroke="#DCFCE7" strokeWidth="1" />
                      <circle cx="15" cy="17" r="5" fill="#15803D" />
                      <text x="15" y="20" textAnchor="middle" fill="#FEF08A" fontSize="8" fontWeight="900">$</text>
                    </svg>
                    <span
                      className="font-black text-[9.5px] text-[#FEF08A] leading-none"
                      style={{ WebkitTextStroke: '0.5px #451A03', textShadow: '0 1px 1px #000' }}
                    >
                      $100
                    </span>
                  </div>

                  <div className="col-span-1 flex flex-col gap-[1.5px]">
                    <div className="flex-1 rounded-[2.5px] bg-gradient-to-b from-[#7C2D12] to-[#451A03] border border-[#F59E0B]/80 flex flex-col items-center justify-center leading-none">
                      <span className="text-[7px] leading-none">🎡</span>
                      <span className="text-[3.8px] text-[#FDE68A] font-bold">Ferris</span>
                    </div>
                    <div className="flex-1 rounded-[2.5px] bg-gradient-to-b from-[#7C2D12] to-[#451A03] border border-[#F59E0B]/80 flex flex-col items-center justify-center leading-none">
                      <span className="text-[7px] leading-none">⌚</span>
                      <span className="text-[3.8px] text-[#FDE68A] font-bold">Watch</span>
                    </div>
                    <div className="flex-1 rounded-[2.5px] bg-gradient-to-b from-[#7C2D12] to-[#451A03] border border-[#F59E0B]/80 flex flex-col items-center justify-center leading-none">
                      <span className="text-[7px] leading-none">🦋</span>
                      <span className="text-[4.5px] text-[#FEF08A] font-black">$5</span>
                    </div>
                  </div>

                  <div className="col-span-1 flex flex-col gap-[1.5px]">
                    <div className="flex-1 rounded-[2.5px] bg-gradient-to-b from-[#7C2D12] to-[#451A03] border border-[#F59E0B]/80 flex flex-col items-center justify-center leading-none">
                      <span className="text-[7px] leading-none">🏎️</span>
                      <span className="text-[3.8px] text-[#FDE68A] font-bold">SuperCar</span>
                    </div>
                    <div className="flex-1 rounded-[2.5px] bg-gradient-to-b from-[#7C2D12] to-[#451A03] border border-[#F59E0B]/80 flex flex-col items-center justify-center leading-none">
                      <span className="text-[6.5px] leading-none">💵</span>
                      <span className="text-[4.5px] text-[#FEF08A] font-black">$10</span>
                    </div>
                    <div className="flex-1 rounded-[2.5px] bg-gradient-to-b from-[#7C2D12] to-[#451A03] border border-[#F59E0B]/80 flex flex-col items-center justify-center leading-none">
                      <span className="text-[6.5px] leading-none">🪙</span>
                      <span className="text-[4.5px] text-[#FEF08A] font-black">$20</span>
                    </div>
                  </div>

                  <div className="col-span-1 row-span-3 rounded-[4px] bg-gradient-to-b from-[#ECFDF5] via-[#86EFAC] to-[#15803D] border border-[#FEF08A] flex flex-col items-center justify-between py-1 px-0.5 relative overflow-hidden">
                    <svg className="w-[22px] h-[34px] drop-shadow-2xs" viewBox="0 0 28 42">
                      <rect x="3" y="4" width="22" height="32" rx="2" fill="#166534" stroke="#BBF7D0" strokeWidth="1" />
                      <rect x="5" y="2" width="20" height="30" rx="2" fill="#22C55E" stroke="#DCFCE7" strokeWidth="1" />
                      <circle cx="15" cy="17" r="5" fill="#15803D" />
                      <text x="15" y="20" textAnchor="middle" fill="#FEF08A" fontSize="8" fontWeight="900">$</text>
                    </svg>
                    <span
                      className="font-black text-[9.5px] text-[#FEF08A] leading-none"
                      style={{ WebkitTextStroke: '0.5px #451A03', textShadow: '0 1px 1px #000' }}
                    >
                      $50
                    </span>
                  </div>
                </div>

                <div className="absolute -bottom-2 -left-2.5 right-0 h-5 flex items-end justify-between px-1 pointer-events-none">
                  <div className="w-5 h-3 rounded-[2px] bg-gradient-to-r from-[#22C55E] to-[#15803D] border border-[#BBF7D0] -rotate-12 shadow-2xs flex items-center justify-center text-[6px] font-black text-[#FEF08A]">
                    $
                  </div>
                  <div className="flex items-center -space-x-1">
                    <span className="w-3 h-3 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#B45309] border border-[#FEF9C3] inline-block shadow-xs" />
                    <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#B45309] border border-[#FEF9C3] inline-block shadow-xs" />
                    <span className="w-3 h-3 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#B45309] border border-[#FEF9C3] inline-block shadow-xs" />
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Auto-Injected Official Shop Carousel Banners (Slots 2..5) */
          <div className="relative z-10 h-full px-3.5 flex items-center justify-between">
            <div className="max-w-[215px]">
              <span className="px-2 py-0.5 rounded-full bg-black/35 border border-[#FEF08A]/60 text-[#FEF08A] text-[8.5px] font-black uppercase tracking-wider">
                {currentSlide.id === 'coin_seller_store'
                  ? '💲 Merchant / Agent Store'
                  : currentSlide.id === 'customer_care_helpdesk'
                  ? '🎧 Official / Support Frames'
                  : currentSlide.id === 'family_honors'
                  ? '👑 Family Honors Store'
                  : '🐎 VIP Vehicles & SVGA Store'}
              </span>
              <div
                className="text-[18px] font-black text-white leading-tight mt-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                style={{ fontFamily: '"Arial Black", sans-serif' }}
              >
                {currentSlide.id === 'coin_seller_store'
                  ? 'Coin Seller & Trader'
                  : currentSlide.id === 'customer_care_helpdesk'
                  ? 'Official Helpdesk'
                  : currentSlide.id === 'family_honors'
                  ? 'Crown Leader Wings'
                  : '3D Royal Chariot'}
              </div>
              <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FEF08A] to-[#F59E0B] text-[#451A03] text-[10px] font-black shadow-xs">
                <span>OPEN SHOP ›</span>
              </div>
            </div>

            {/* Right 3D Emblem */}
            <div className="w-[82px] h-[74px] rounded-2xl bg-black/25 border border-[#FEF08A]/50 flex flex-col items-center justify-center shadow-inner shrink-0">
              <span className="text-[32px] leading-none">
                {currentSlide.id === 'coin_seller_store'
                  ? '💲'
                  : currentSlide.id === 'customer_care_helpdesk'
                  ? '🎧'
                  : currentSlide.id === 'family_honors'
                  ? '👑'
                  : '🐎'}
              </span>
              <span className="mt-1 text-[8px] font-black text-[#FEF08A] uppercase">
                {currentSlide.id === 'coin_seller_store'
                  ? 'Verified ✓'
                  : currentSlide.id === 'customer_care_helpdesk'
                  ? 'Helpdesk ✓'
                  : currentSlide.id === 'family_honors'
                  ? 'Gold Wings'
                  : 'SVGA Mount'}
              </span>
            </div>
          </div>
        )}

        {/* Bottom Carousel Pagination Dots */}
        <div
          className="absolute bottom-1.5 left-0 right-0 flex items-center justify-center gap-[4px] z-20"
          onClick={(e) => e.stopPropagation()}
        >
          {Array.from({ length: 11 }).map((_, idx) => {
            const isActive = idx === currentSlide.dotIdx;
            return (
              <span
                key={idx}
                onClick={() => {
                  const foundIdx = HOME_PARTY_CAROUSEL_SLIDES.findIndex(
                    (s) => s.dotIdx === idx
                  );
                  setSlideIdx(foundIdx !== -1 ? foundIdx : idx % HOME_PARTY_CAROUSEL_SLIDES.length);
                }}
                className={`rounded-full transition-all cursor-pointer ${
                  isActive
                    ? 'w-[6px] h-[5px] bg-[#FFD000] shadow-[0_0_4px_#FFD000]'
                    : 'w-[4.5px] h-[4.5px] bg-white/45'
                }`}
              />
            );
          })}
        </div>
      </button>
    </div>
  );
};
