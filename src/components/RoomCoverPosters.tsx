import React from 'react';
import { ASSETS, COIN_RATES } from '../data/mockData';

export const IndiaFlagIcon: React.FC = () => (
  <svg
    className="w-[19px] h-[13px] rounded-[2px] shrink-0 shadow-[0_0_1px_rgba(0,0,0,0.3)]"
    viewBox="0 0 24 16"
  >
    <rect width="24" height="5.33" y="0" fill="#FF9933" />
    <rect width="24" height="5.33" y="5.33" fill="#FFFFFF" />
    <rect width="24" height="5.34" y="10.66" fill="#138808" />
    <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.6" />
    <circle cx="12" cy="8" r="0.5" fill="#000080" />
  </svg>
);

/**
 * True-Aspect-Ratio 3D Royal Winged Border Frame for Room Card #1 (Gold) and Room Card #2 (Ice-Blue/Silver)
 */
export const OrnateRankCardFrame: React.FC<{ rank: 1 | 2 }> = ({ rank }) => {
  const isGold = rank === 1;
  const uid = isGold ? 'r1gold' : 'r2ice';

  return (
    <div className="absolute -inset-[4px] pointer-events-none z-30 select-none">
      {/* 1. Outer 3D Sculpted Metallic Border & Side Baroque Moldings */}
      <svg
        className="absolute inset-0 w-full h-full overflow-visible"
        viewBox="0 0 180 180"
        preserveAspectRatio="none"
      >
        <defs>
          {isGold ? (
            <>
              <linearGradient id={`${uid}-border`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="28%" stopColor="#FACC15" />
                <stop offset="62%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id={`${uid}-corner`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="40%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </>
          ) : (
            <>
              <linearGradient id={`${uid}-border`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="30%" stopColor="#BAE6FD" />
                <stop offset="65%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <linearGradient id={`${uid}-corner`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </>
          )}
        </defs>

        {/* Outer Beveled Metallic Frame */}
        <rect
          x="3"
          y="3"
          width="174"
          height="174"
          rx="11"
          fill="none"
          stroke={`url(#${uid}-border)`}
          strokeWidth="4.2"
        />
        {/* Inner Specular Rim Line */}
        <rect
          x="5.5"
          y="5.5"
          width="169"
          height="169"
          rx="9"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.9"
          opacity="0.8"
        />

        {/* Top-Left & Top-Right Baroque Scroll Corner Wings */}
        <path
          d="M2,26 C-2,14 2,5 14,2 C19,1 26,2 30,5 C20,6 12,12 8,24 Z"
          fill={`url(#${uid}-corner)`}
          stroke={`url(#${uid}-border)`}
          strokeWidth="0.8"
        />
        <path
          d="M178,26 C182,14 178,5 166,2 C161,1 154,2 150,5 C160,6 168,12 172,24 Z"
          fill={`url(#${uid}-corner)`}
          stroke={`url(#${uid}-border)`}
          strokeWidth="0.8"
        />

        {/* Left & Right Center Sculpted Side Filigree Moldings */}
        <path
          d="M3,66 C-1,78 -1,102 3,114 L6,108 C3,98 3,82 6,72 Z"
          fill={`url(#${uid}-corner)`}
        />
        <path
          d="M177,66 C181,78 181,102 177,114 L174,108 C177,98 177,82 174,72 Z"
          fill={`url(#${uid}-corner)`}
        />

        {/* Bottom-Left & Bottom-Right Baroque Corner Brackets */}
        <path
          d="M2,154 C-2,166 2,175 14,178 C20,179 26,178 30,175 C20,174 12,168 8,156 Z"
          fill={`url(#${uid}-corner)`}
          stroke={`url(#${uid}-border)`}
          strokeWidth="0.8"
        />
        <path
          d="M178,154 C182,166 178,175 166,178 C160,179 154,178 150,175 C160,174 168,168 172,156 Z"
          fill={`url(#${uid}-corner)`}
          stroke={`url(#${uid}-border)`}
          strokeWidth="0.8"
        />
      </svg>

      {/* 2. TOP-CENTER TRUE-ASPECT-RATIO 3D WINGED MEDALLION ("1" OR "2") */}
      <svg
        className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-[118px] h-[28px] overflow-visible drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
        viewBox="0 0 130 32"
      >
        <defs>
          {isGold ? (
            <>
              <linearGradient id={`${uid}-wTop`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="30%" stopColor="#FEF08A" />
                <stop offset="70%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id={`${uid}-wMid`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="60%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <radialGradient id={`${uid}-gem`} cx="0.4" cy="0.35" r="0.65">
                <stop offset="0%" stopColor="#FDBA74" />
                <stop offset="45%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#7C2D12" />
              </radialGradient>
            </>
          ) : (
            <>
              <linearGradient id={`${uid}-wTop`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#E0F2FE" />
                <stop offset="75%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
              <linearGradient id={`${uid}-wMid`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#BAE6FD" />
                <stop offset="60%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <radialGradient id={`${uid}-gem`} cx="0.4" cy="0.35" r="0.65">
                <stop offset="0%" stopColor="#93C5FD" />
                <stop offset="45%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </radialGradient>
            </>
          )}
        </defs>

        {/* Left 3-Tier Sculpted Feathered Wing */}
        <path
          d="M52,18 C36,9 18,4 3,4 C6,9 13,13 21,15 C11,15 5,16 2,19 C9,22 18,22 27,22 C18,23 13,25 11,27 C23,28 38,25 52,22 Z"
          fill={`url(#${uid}-wMid)`}
        />
        <path
          d="M52,16 C38,8 22,3 7,3 C11,8 19,11 28,13 C17,13 10,14 7,17 C14,19 24,20 34,20 C24,21 19,22 17,24 C28,25 41,23 52,20 Z"
          fill={`url(#${uid}-wTop)`}
        />

        {/* Right 3-Tier Sculpted Feathered Wing */}
        <path
          d="M78,18 C94,9 112,4 127,4 C124,9 117,13 109,15 C119,15 125,16 128,19 C121,22 112,22 103,22 C112,23 117,25 119,27 C107,28 92,25 78,22 Z"
          fill={`url(#${uid}-wMid)`}
        />
        <path
          d="M78,16 C92,8 108,3 123,3 C119,8 111,11 102,13 C113,13 120,14 123,17 C116,19 106,20 96,20 C106,21 111,22 113,24 C102,25 89,23 78,20 Z"
          fill={`url(#${uid}-wTop)`}
        />

        {/* Top Mini Crown Points Above Medallion */}
        <polygon
          points="56,6 59,0.5 62,4 65,0 68,4 71,0.5 74,6"
          fill={`url(#${uid}-wTop)`}
          stroke={isGold ? '#78350F' : '#1E3A8A'}
          strokeWidth="0.6"
        />

        {/* Center Perfect Circular Medallion Shield */}
        <circle
          cx="65"
          cy="16.5"
          r="11.5"
          fill={`url(#${uid}-gem)`}
          stroke={`url(#${uid}-wTop)`}
          strokeWidth="2.4"
        />
        <circle
          cx="65"
          cy="16.5"
          r="8.8"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.8"
          strokeDasharray="2 1.2"
          opacity="0.85"
        />

        {/* Crisp Rank Number "1" or "2" */}
        <text
          x="65"
          y="21.2"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="13.5"
          fontWeight="900"
          style={{
            fontFamily: '"Arial Black", sans-serif',
            filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.85))',
          }}
        >
          {rank}
        </text>
      </svg>

      {/* 3. Bottom-Center Faceted Gem Ornament */}
      <svg
        className="absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-[26px] h-[10px] overflow-visible"
        viewBox="0 0 26 10"
      >
        <polygon
          points="2,5 13,0 24,5 13,10"
          fill={isGold ? '#FACC15' : '#7DD3FC'}
          stroke={isGold ? '#78350F' : '#1E3A8A'}
          strokeWidth="0.8"
        />
        <polygon points="8,5 13,2 18,5 13,8" fill={isGold ? '#EA580C' : '#2563EB'} />
      </svg>
    </div>
  );
};

export const RecommendRibbonBadge: React.FC = () => (
  <div className="absolute top-1.5 left-1.5 z-20 flex items-center pointer-events-none">
    <div
      className="h-[18px] pl-1 pr-2.5 rounded-l-full flex items-center gap-1"
      style={{
        background:
          'linear-gradient(90deg, #FF5722 0%, #FF7043 78%, rgba(255,112,67,0) 100%)',
      }}
    >
      <div className="w-[13px] h-[13px] rounded-full bg-gradient-to-b from-[#FF8A65] to-[#E64A19] border border-white/80 flex items-center justify-center shadow-2xs">
        <svg className="w-2 h-2 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C9.5 6 7 8.5 7 13a5 5 0 0 0 10 0c0-2-1-4-2-5.5-.5 1.5-1.5 2-2 2-.8 0-1.5-.8-1-2.5.3-1 1-3 0-5z" />
        </svg>
      </div>
      <span
        className="text-white font-black text-[10px] tracking-tight drop-shadow-[0_1px_1px_rgba(180,40,10,0.7)]"
        style={{ fontFamily: '"Arial Black", sans-serif' }}
      >
        Recommend
      </span>
    </div>
  </div>
);

export const AudioWaveBars: React.FC<{ count: number; withPill?: boolean }> = ({
  count,
  withPill = false,
}) => (
  <div
    className={`flex items-center gap-1 text-white text-[10px] font-bold ${
      withPill
        ? 'bg-black/45 backdrop-blur-[2px] px-1.5 py-0.5 rounded-full'
        : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
    }`}
  >
    <div className="flex items-end gap-[1.5px] h-[9.5px]">
      <span className="w-[1.8px] h-[5px] bg-[#22D3EE] rounded-full animate-pulse" />
      <span className="w-[1.8px] h-[9.5px] bg-[#22D3EE] rounded-full" />
      <span className="w-[1.8px] h-[6px] bg-[#22D3EE] rounded-full animate-pulse" />
    </div>
    <span className="tabular-nums leading-none">{count}</span>
  </div>
);

export const CSRoomPoster: React.FC<{ hostAvatar: string; hostName: string; count: number }> = ({
  hostAvatar,
  hostName,
  count,
}) => {
  return (
    <div
      className="w-full h-full relative overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #7A540C 0%, #2B1B03 52%, #0D0801 100%)',
      }}
    >
      <RecommendRibbonBadge />

      {/* Decorative Golden Soundwave Rings */}
      <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 200 200">
        <circle
          cx="100"
          cy="84"
          r="54"
          fill="none"
          stroke="#F5B82E"
          strokeWidth="0.7"
          strokeDasharray="4 2"
        />
        <circle cx="100" cy="84" r="65" fill="none" stroke="#F5B82E" strokeWidth="0.5" />
      </svg>

      {/* Top-Left Yellow Speech Bubble with "..." */}
      <div className="absolute top-6 left-2 w-6.5 h-4.5 rounded-lg bg-gradient-to-b from-[#FFE45E] to-[#E59400] flex items-center justify-center gap-0.5 shadow-xs rotate-[-8deg]">
        <span className="w-1 h-1 rounded-full bg-[#1E1402]" />
        <span className="w-1 h-1 rounded-full bg-[#1E1402]" />
        <span className="w-1 h-1 rounded-full bg-[#1E1402]" />
      </div>

      {/* Top-Right 3D Black & Gold Headphones */}
      <div className="absolute top-2.5 right-1.5 w-8.5 h-8.5 rotate-12 flex items-center justify-center drop-shadow-xs">
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <path
            d="M10,26 A14,14 0 0,1 38,26"
            fill="none"
            stroke="#F5B819"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect x="6" y="23" width="7" height="12" rx="3.5" fill="#222" stroke="#F5B819" strokeWidth="1.5" />
          <rect x="35" y="23" width="7" height="12" rx="3.5" fill="#222" stroke="#F5B819" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Left Shield Badge */}
      <div className="absolute top-[56px] left-2 w-5 h-6 bg-gradient-to-b from-[#3A2807] to-[#1A1102] border border-[#F0B429] rounded-b-lg rounded-t-xs flex items-center justify-center shadow-xs -rotate-6">
        <span className="text-[8.5px] text-[#F7C644]">👤</span>
      </div>

      {/* Right Shield Badge */}
      <div className="absolute top-[56px] right-2 w-5 h-6 bg-gradient-to-b from-[#3A2807] to-[#1A1102] border border-[#F0B429] rounded-b-lg rounded-t-xs flex items-center justify-center shadow-xs rotate-6">
        <span className="text-[8.5px] text-[#F7C644] font-bold">✔</span>
      </div>

      {/* Center Golden Sun Orb with "Waki star" Logo */}
      <div className="absolute top-[24px] left-1/2 -translate-x-1/2 w-[72px] h-[62px] rounded-full bg-gradient-to-b from-[#FFF176] via-[#FFD014] to-[#E09000] shadow-[0_0_18px_rgba(255,204,0,0.55)] flex flex-col items-center justify-center pt-0.5 border border-[#FFF59D]">
        <svg className="w-3.5 h-2.5 -mb-0.5 text-[#231F20]" viewBox="0 0 24 14" fill="none">
          <path d="M5,9 Q12,3 19,9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8,12 Q12,8 16,12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div
          className="text-[19px] font-black text-[#221E1F] tracking-tighter leading-none"
          style={{ fontFamily: '"Arial Rounded MT Bold", "Arial Black", sans-serif' }}
        >
          Waki
        </div>
        <div className="mt-0.5 px-2.5 py-[0.5px] bg-gradient-to-r from-[#8A5600] via-[#6B4200] to-[#8A5600] rounded-xs border border-[#FFE57F]">
          <span className="block text-[7px] font-bold text-[#FFE875] tracking-wider leading-none">
            star
          </span>
        </div>
      </div>

      {/* Lower Typography Section: INDIAN OFFICIAL CUSTOMER SERVICE */}
      <div className="absolute bottom-[19px] inset-x-1 flex flex-col items-center text-center z-10">
        <div className="flex items-center gap-1 bg-black/50 px-1.5 py-[0.5px] rounded-full border border-[#F5B82E]/40 mb-0.5">
          <span className="text-[6px]">🇮🇳</span>
          <span className="text-[5.5px] font-extrabold text-[#FFD54F] tracking-wider">
            INDIAN OFFICIAL
          </span>
          <span className="text-[6px]">🇮🇳</span>
        </div>
        <div
          className="text-[15.5px] font-black text-white leading-[0.95] tracking-tight drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)]"
          style={{ fontFamily: '"Arial Black", sans-serif' }}
        >
          CUSTOMER
        </div>
        <div
          className="text-[16.5px] font-black text-[#FFC812] leading-[0.95] tracking-wide drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)]"
          style={{ fontFamily: '"Arial Black", sans-serif' }}
        >
          SERVICE
        </div>
        <div className="text-[4.8px] font-bold text-white/85 tracking-wider mt-0.5">
          🎧 WE ARE HERE TO HELP YOU 🎧
        </div>
      </div>

      {/* Bottom Scrim + Host Avatar & Equalizer */}
      <div className="absolute inset-x-0 bottom-0 h-6.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-end justify-between px-1.5 pb-1 z-20">
        <div className="flex items-center gap-1 min-w-0">
          <img
            src={hostAvatar}
            alt={hostName}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="w-[18px] h-[18px] rounded-full object-cover border border-white/60 shrink-0"
          />
          <span className="text-white text-[10px] font-semibold truncate">{hostName}</span>
        </div>
        <AudioWaveBars count={count} />
      </div>
    </div>
  );
};

export const CoinSellerPoster: React.FC<{ hostAvatar: string; hostName: string; count: number }> = ({
  hostAvatar,
  hostName,
  count,
}) => {
  return (
    <div
      className="w-full h-full relative overflow-hidden select-none p-1 flex flex-col justify-between"
      style={{
        background: 'linear-gradient(180deg, #161105 0%, #261B04 50%, #0E0901 100%)',
      }}
    >
      <RecommendRibbonBadge />

      {/* Top Header Row */}
      <div className="flex items-center justify-between pl-3 pr-0.5">
        <span className="text-[5.5px] font-black text-[#FFD646] tracking-tight truncate">
          👑 WAKI STAR COINS OFFICIAL SELLER
        </span>
        <div className="w-3.5 h-3.5 rounded-full bg-[#FFD600] text-black font-black text-[4px] flex flex-col items-center justify-center leading-none shrink-0">
          <span>Waki</span>
        </div>
      </div>

      {/* Upper Profile + WhatsApp Number Section */}
      <div className="flex items-center gap-1 mt-0.5">
        <div className="w-[33px] h-[33px] rounded-full p-[1.5px] bg-gradient-to-b from-[#FFE680] via-[#D48817] to-[#7D4404] shrink-0 shadow-xs ml-0.5">
          <img
            src={ASSETS.WASEEM_AVATAR}
            alt="Waseem Khan"
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="w-full h-full rounded-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col items-center text-center leading-none">
          <span className="text-[6.5px] font-black text-[#FFE066] tracking-tight">
            WASEEM SELLER
          </span>
          <span className="text-[4.5px] font-bold text-[#FFF2B2] my-[0.5px]">
            ✨ 100% TRUSTED & VERIFIED ✨
          </span>
          <span className="text-[4.5px] font-extrabold text-white">
            📞 CONTACT ON WHATSAPP
          </span>
          <div className="mt-[1px] w-full bg-gradient-to-r from-[#FFE552] to-[#F5B016] rounded-full px-1 py-[1px] flex items-center justify-between border border-white/70">
            <span className="text-[7px] font-black text-[#1A1202] tracking-tighter tabular-nums">
              +91 9690914808
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#25D366] text-white text-[5.5px] flex items-center justify-center font-bold">
              ✆
            </span>
          </div>
        </div>
      </div>

      {/* Middle Section: 7 Rate Rows on Left + QR Code Box on Right */}
      <div className="grid grid-cols-12 gap-1 my-auto items-center">
        <div className="col-span-7 flex flex-col gap-[1px]">
          {COIN_RATES.map((row, idx) => (
            <div
              key={idx}
              className="h-[8.5px] rounded-full bg-gradient-to-r from-[#2D1E04] via-[#120C02] to-[#2D1E04] border border-[#E5A01D]/80 px-1 flex items-center justify-between text-[4.8px] font-extrabold leading-none"
            >
              <span className="text-[#FFD646] tabular-nums">{row.inr}</span>
              <span className="text-[#F59E0B] text-[4px]">➔</span>
              <span className="text-white tabular-nums">{row.coins}</span>
            </div>
          ))}
        </div>

        <div className="col-span-5 flex flex-col items-center">
          <span className="text-[4.5px] font-extrabold text-[#FFE57F] leading-none truncate w-full text-center">
            Name: WASEEM KHAN
          </span>
          <span className="text-[4.5px] font-black text-[#FF4D6D] leading-none my-[1px]">
            UPI Available
          </span>
          <div className="w-[40px] h-[40px] bg-white p-0.5 rounded-[3px] border border-[#F5B82E] flex items-center justify-center">
            <svg viewBox="0 0 21 21" className="w-full h-full text-black" fill="currentColor">
              <path d="M0,0 h7 v7 h-7 z M1,1 v5 h5 v-5 z M2,2 h3 v3 h-3 z" />
              <path d="M14,0 h7 v7 h-7 z M15,1 v5 h5 v-5 z M16,2 h3 v3 h-3 z" />
              <path d="M0,14 h7 v7 h-7 z M1,15 v5 h5 v-5 z M2,16 h3 v3 h-3 z" />
              <rect x="8" y="1" width="2" height="2" />
              <rect x="11" y="2" width="2" height="3" />
              <rect x="8" y="5" width="3" height="2" />
              <rect x="1" y="8" width="3" height="2" />
              <rect x="6" y="8" width="2" height="3" />
              <rect x="9" y="9" width="3" height="3" fill="#D97706" />
              <rect x="13" y="8" width="2" height="2" />
              <rect x="17" y="9" width="3" height="2" />
              <rect x="14" y="12" width="3" height="2" />
              <rect x="8" y="14" width="2" height="3" />
              <rect x="11" y="16" width="3" height="2" />
              <rect x="15" y="16" width="2" height="4" />
            </svg>
          </div>
        </div>
      </div>

      <div className="h-3.5" />

      {/* Bottom Scrim + Host Avatar ("👑 SAIFI 🪙 S...") & Equalizer */}
      <div className="absolute inset-x-0 bottom-0 h-6.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex items-end justify-between px-1.5 pb-1 z-20">
        <div className="flex items-center gap-1 min-w-0">
          <img
            src={hostAvatar}
            alt={hostName}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="w-[18px] h-[18px] rounded-full object-cover border border-white/60 shrink-0"
          />
          <span className="text-white text-[10px] font-semibold truncate">{hostName}</span>
        </div>
        <AudioWaveBars count={count} />
      </div>
    </div>
  );
};

export const AloneRoomPoster: React.FC<{
  coverUrl?: string;
  hostAvatar: string;
  hostName: string;
  count: number;
  levelBadge?: string;
  isNew?: boolean;
  hideTopLeftBadges?: boolean;
}> = ({
  coverUrl,
  hostAvatar,
  hostName,
  count,
  levelBadge,
  isNew = true,
  hideTopLeftBadges = false,
}) => {
  const resolvedCover = coverUrl && coverUrl.trim().length > 0 ? coverUrl : hostAvatar;
  const resolvedLevel = levelBadge && levelBadge.trim().length > 0 ? levelBadge : 'Lv.1';

  return (
    <div className="w-full h-full relative overflow-hidden select-none bg-[#111827]">
      <img
        src={resolvedCover}
        alt={hostName}
        decoding="sync"
        loading="eager"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top"
      />

      {/* Top-Left Stacked Real Room Badges */}
      {!hideTopLeftBadges && (
        <div className="absolute top-1.5 left-1.5 flex flex-col items-start gap-1 z-20 pointer-events-none">
          {isNew && (
            <div className="h-[17px] pl-1 pr-2 rounded-full flex items-center gap-1 shadow-2xs bg-gradient-to-r from-[#5BC6F8] to-[#4CA8F6]">
              <div className="w-3.5 h-3.5 rounded-full bg-[#2E8AE6] border border-white/60 flex items-center justify-center text-[7.5px] text-[#99E2FF]">
                ★
              </div>
              <span className="text-white text-[9.5px] font-medium leading-none">New</span>
            </div>
          )}

          <div className="h-[18px] pl-1.5 pr-2 rounded-full flex items-center gap-1 shadow-2xs bg-gradient-to-r from-[#32BA7C] to-[#2DA66D]">
            <span className="text-[10px] leading-none">🎙️</span>
            <span className="text-white text-[9.5px] font-bold leading-none tabular-nums">
              {resolvedLevel}
            </span>
          </div>
        </div>
      )}

      {/* Bottom Scrim + Real Host Avatar, Real Host Name & Real Listener Count */}
      <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-end justify-between px-1.5 pb-1 z-20">
        <div className="flex items-center gap-1 min-w-0">
          <img
            src={hostAvatar}
            alt={hostName}
            decoding="sync"
            loading="eager"
            referrerPolicy="no-referrer"
            className="w-[19px] h-[19px] rounded-full object-cover border border-white shrink-0"
          />
          <span className="text-white text-[10.5px] font-medium truncate drop-shadow">
            {hostName}
          </span>
        </div>
        <AudioWaveBars count={count} withPill />
      </div>
    </div>
  );
};

export const RealLiveRoomPoster = AloneRoomPoster;

export const FruitGamePoster: React.FC<{ timerSeconds: number }> = ({ timerSeconds }) => {
  const formattedTimer = String(timerSeconds).padStart(2, '0');

  return (
    <div
      className="w-full h-full relative overflow-hidden select-none p-1.5 flex flex-col justify-between"
      style={{
        background:
          'radial-gradient(circle at 50% 25%, #6A1B9A 0%, #280647 65%, #120224 100%)',
      }}
    >
      {/* Top-Right Yellow "Active Channel" Ribbon */}
      <div
        className="absolute top-0 right-1 w-[38px] h-[25px] rounded-b-md flex flex-col items-center justify-center leading-none shadow-xs z-20 border-x border-b border-[#FFF59D]"
        style={{
          background: 'linear-gradient(180deg, #FFEB3B 0%, #F5B700 100%)',
        }}
      >
        <span className="text-[7px] font-extrabold text-[#A85503]">Active</span>
        <span className="text-[6.5px] font-extrabold text-[#A85503]">Channel</span>
      </div>

      {/* Top Coins Pill Header */}
      <div className="flex items-center justify-between pr-9">
        <div className="bg-[#3B1066]/90 border border-[#9C4DCC] rounded-full px-1 py-[0.5px] flex items-center gap-0.5">
          <span className="text-[6.5px]">🪙</span>
          <span className="text-[6px] font-bold text-[#FFD54F] tabular-nums">1146500000</span>
        </div>
        <div className="bg-[#3B1066]/90 border border-[#9C4DCC] rounded-full px-1 py-[0.5px] flex items-center gap-0.5">
          <span className="text-[6.5px]">🪙</span>
          <span className="text-[6px] font-bold text-[#FFD54F] tabular-nums">29</span>
        </div>
      </div>

      {/* Neon "Fruit Game" Title */}
      <div className="text-center relative z-10 -my-0.5">
        <div className="text-[7.5px] leading-none mb-[-1px]">🍉🍒🍋🍇</div>
        <span
          className="font-black italic text-[14px] tracking-tight bg-gradient-to-b from-[#FFF59D] via-[#FFB300] to-[#FF4081] bg-clip-text text-transparent drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.8)]"
          style={{ fontFamily: '"Arial Black", sans-serif' }}
        >
          Fruit Game
        </span>
      </div>

      {/* Purple & Gold Slot Machine Cabinet with 3x3 Grid */}
      <div className="mx-auto w-[108px] h-[94px] rounded-t-[12px] rounded-b-[8px] p-[3px] bg-gradient-to-b from-[#FFD54F] via-[#AB47BC] to-[#4A148C] border border-[#FFE082] shadow-md">
        <div className="w-full h-full rounded-[7px] bg-[#2E0959] p-0.5 grid grid-cols-3 grid-rows-3 gap-0.5">
          <div className="rounded-[4px] bg-gradient-to-b from-[#9575CD] to-[#512DA8] border border-white/40 flex flex-col items-center justify-center leading-none">
            <span className="text-[10px]">🍉</span>
            <span className="text-[4.5px] text-white font-bold">5 مرة</span>
          </div>
          <div className="rounded-[4px] bg-gradient-to-b from-[#9575CD] to-[#512DA8] border border-white/40 flex flex-col items-center justify-center leading-none">
            <span className="text-[10px]">🍒</span>
            <span className="text-[4.5px] text-white font-bold">45 مرة</span>
          </div>
          <div className="rounded-[4px] bg-gradient-to-b from-[#9575CD] to-[#512DA8] border border-white/40 flex flex-col items-center justify-center leading-none">
            <span className="text-[10px]">🍊</span>
            <span className="text-[4.5px] text-white font-bold">25 مرة</span>
          </div>

          <div className="rounded-[4px] bg-gradient-to-b from-[#9575CD] to-[#512DA8] border border-white/40 flex flex-col items-center justify-center leading-none">
            <span className="text-[10px]">🍐</span>
            <span className="text-[4.5px] text-white font-bold">5 مرة</span>
          </div>
          <div className="rounded-[4px] bg-[#1A0505] border border-[#FFD54F] flex items-center justify-center shadow-inner">
            <span className="font-mono font-black text-[11px] text-[#FF2A22] tracking-tighter tabular-nums">
              {formattedTimer}
            </span>
          </div>
          <div className="rounded-[4px] bg-gradient-to-b from-[#9575CD] to-[#512DA8] border border-white/40 flex flex-col items-center justify-center leading-none">
            <span className="text-[10px]">🍋</span>
            <span className="text-[4.5px] text-white font-bold">15 مرة</span>
          </div>

          <div className="rounded-[4px] bg-gradient-to-b from-[#4E342E] to-[#271612] border border-[#FFD54F] flex flex-col items-center justify-center leading-none">
            <span className="text-[8px]">🪙</span>
            <span className="text-[4px] text-[#FFD54F] font-bold">31000000</span>
          </div>
          <div className="rounded-[4px] bg-gradient-to-b from-[#4E342E] to-[#271612] border border-[#FFD54F] flex flex-col items-center justify-center leading-none">
            <span className="text-[8px]">🪙</span>
            <span className="text-[4px] text-[#FFD54F] font-bold">33000000</span>
          </div>
          <div className="rounded-[4px] bg-gradient-to-b from-[#9575CD] to-[#512DA8] border border-white/40 flex flex-col items-center justify-center leading-none">
            <span className="text-[10px]">🍇</span>
            <span className="text-[4.5px] text-white font-bold">10 مرة</span>
          </div>
        </div>
      </div>

      {/* Bottom-left Purple Tag: "Birthday Party" */}
      <div className="absolute bottom-1 left-1.5 z-20">
        <div
          className="px-1.5 py-[1px] rounded text-white text-[8.5px] font-semibold shadow-xs"
          style={{
            background: 'linear-gradient(90deg, #9C4DCC 0%, #7B1FA2 100%)',
          }}
        >
          Birthday Party
        </div>
      </div>
    </div>
  );
};
