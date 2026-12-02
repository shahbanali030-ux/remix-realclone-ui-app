import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MAX_SHOWCASE_MEDAL_SLOTS,
  addCustomMedalDefinition,
  deleteCustomMedalDefinition,
  grantOrRevokeMedalForUser,
  readRealUserCheckInStreak,
  resolveUserMedalKit,
  toggleWearMedalInShowcase,
  type MedalArtVariant,
  type MedalRankTier,
  type MedalTabCategory,
  type ResolvedMedalItem,
} from '../data/medalKitStore';
import { resolveFullUserProfile } from '../data/userProfileStore';
import type { UserProfileData } from './AuthLoginFlow';
import { auth, compressImageFileToDataUrl } from '../lib/firebase';
import { playUIClick } from '../utils/uiSound';

/**
 * 1:1 Winged Heraldic Rank Emblem Badge (`S` | `A` | `B` | `C`)
 * Matches the winged rank icons in the top `My medal` summary bar and top-left of every medal card.
 */
export const MedalRankCrestBadge: React.FC<{
  rank: MedalRankTier;
  size?: 'xs' | 'sm' | 'md';
}> = ({ rank, size = 'sm' }) => {
  const uidId = React.useId().replace(/:/g, '');
  const dims =
    size === 'xs'
      ? 'w-[22px] h-[18px]'
      : size === 'md'
      ? 'w-[34px] h-[28px]'
      : 'w-[27px] h-[22px]';

  const palette =
    rank === 'S'
      ? {
          wingTop: '#FEF08A',
          wingMid: '#F59E0B',
          wingBot: '#B45309',
          coreTop: '#EA580C',
          coreBot: '#7C2D12',
          rim: '#FDE047',
          text: '#FFFBEB',
        }
      : rank === 'A'
      ? {
          wingTop: '#FDE68A',
          wingMid: '#F43F5E',
          wingBot: '#9F1239',
          coreTop: '#E11D48',
          coreBot: '#881337',
          rim: '#FDA4AF',
          text: '#FFF1F2',
        }
      : rank === 'B'
      ? {
          wingTop: '#F8FAFC',
          wingMid: '#94A3B8',
          wingBot: '#475569',
          coreTop: '#38BDF8',
          coreBot: '#0369A1',
          rim: '#E2E8F0',
          text: '#F8FAFC',
        }
      : {
          wingTop: '#FED7AA',
          wingMid: '#D97706',
          wingBot: '#78350F',
          coreTop: '#B45309',
          coreBot: '#451A03',
          rim: '#FDBA74',
          text: '#FFF7ED',
        };

  return (
    <svg
      viewBox="0 0 44 34"
      className={`${dims} shrink-0 select-none drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.65)]`}
      aria-label={`Rank ${rank}`}
    >
      <defs>
        <linearGradient id={`rkWing-${uidId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.wingTop} />
          <stop offset="52%" stopColor={palette.wingMid} />
          <stop offset="100%" stopColor={palette.wingBot} />
        </linearGradient>
        <linearGradient id={`rkCore-${uidId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.coreTop} />
          <stop offset="100%" stopColor={palette.coreBot} />
        </linearGradient>
      </defs>

      {/* Left 3-feather Heraldic Wing */}
      <path
        d="M15,17 L2,8 L5,14 L1,16 L6,20 L3,23 L14,23 Z"
        fill={`url(#rkWing-${uidId})`}
      />
      {/* Right 3-feather Heraldic Wing */}
      <path
        d="M29,17 L42,8 L39,14 L43,16 L38,20 L41,23 L30,23 Z"
        fill={`url(#rkWing-${uidId})`}
      />
      {/* Top Mini Crown Peak */}
      <polygon
        points="17,9 19.5,4 22,7.5 24.5,4 27,9"
        fill={`url(#rkWing-${uidId})`}
      />
      {/* Hexagonal Shield Core */}
      <polygon
        points="22,7 31,12 30,23 22,30 14,23 13,12"
        fill={`url(#rkCore-${uidId})`}
        stroke={palette.rim}
        strokeWidth="1.5"
      />
      {/* Rank Letter */}
      <text
        x="22"
        y="22.5"
        textAnchor="middle"
        fill={palette.text}
        fontSize="13.5"
        fontWeight="900"
        fontFamily="Outfit, system-ui, sans-serif"
      >
        {rank}
      </text>
    </svg>
  );
};

/**
 * Renders any Medal Crest (WebP transparent 3D emblem OR bespoke 3D Heraldic SVG Crest)
 * Used in `My medal` 10-slot showcase, Medal Cards, Zoom Preview, and Personal Homepage `Medal (N)`.
 */
export const MedalEmblemGraphic: React.FC<{
  artVariant?: MedalArtVariant | string;
  imageUrl?: string;
  name: string;
  size?: number;
  lazy?: boolean;
  className?: string;
}> = ({
  artVariant = 'image_webp',
  imageUrl,
  name,
  size = 104,
  lazy = false,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');

  if (imageUrl && (artVariant === 'image_webp' || !artVariant)) {
    return (
      <img
        src={imageUrl}
        alt={name}
        width={size}
        height={size}
        decoding={lazy ? 'async' : 'sync'}
        loading={lazy ? 'lazy' : 'eager'}
        referrerPolicy="no-referrer"
        className={`object-contain select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)] ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  // Bespoke 3D Heraldic Winged Medal SVG Renderer
  const renderSvgMedal = () => {
    switch (artVariant) {
      case 'svg_sapphire_sovereign_s':
        // Row 1 Col 1 in video: Gold-winged royal sapphire diamond shield
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`goldW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="35%" stopColor="#FACC15" />
                <stop offset="75%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id={`saphC-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="50%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <radialGradient id={`saphGlow-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="62" r="50" fill={`url(#saphGlow-${uid})`} />
            {/* Grand Golden Feathered Wings */}
            <path
              d="M42,62 L8,30 L16,47 L6,50 L18,63 L10,70 L24,77 L19,84 L44,82 Z"
              fill={`url(#goldW-${uid})`}
            />
            <path
              d="M78,62 L112,30 L104,47 L114,50 L102,63 L110,70 L96,77 L101,84 L76,82 Z"
              fill={`url(#goldW-${uid})`}
            />
            {/* Royal Gold Crown */}
            <polygon
              points="40,34 36,16 50,25 60,12 70,25 84,16 80,34"
              fill={`url(#goldW-${uid})`}
              stroke="#FEF08A"
              strokeWidth="1.2"
            />
            {/* Shield Outer Gold Bezel */}
            <path
              d="M60,26 L90,40 C90,69 78,89 60,103 C42,89 30,69 30,40 Z"
              fill={`url(#goldW-${uid})`}
              stroke="#FEF9C3"
              strokeWidth="1.5"
            />
            {/* Inner Sapphire Core */}
            <path
              d="M60,32 L84,43 C84,66 74,83 60,95 C46,83 36,66 36,43 Z"
              fill={`url(#saphC-${uid})`}
            />
            {/* Faceted Cyan-White Diamond Star */}
            <polygon
              points="60,42 74,62 60,82 46,62"
              fill="#93C5FD"
              stroke="#EFF6FF"
              strokeWidth="1.5"
            />
            <polygon points="60,46 68,62 60,76 52,62" fill="#DBEAFE" />
          </svg>
        );

      case 'svg_emerald_lv60_b':
      case 'svg_emerald_lv10_b': {
        // Row 1 Col 2 in video: Silver-winged emerald shield with bold `60` / `10`
        const numLabel = artVariant === 'svg_emerald_lv60_b' ? '60' : '10';
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`silvW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
              <linearGradient id={`emCore-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="55%" stopColor="#059669" />
                <stop offset="100%" stopColor="#064E3B" />
              </linearGradient>
            </defs>
            {/* Silver Spread Wings */}
            <path
              d="M42,62 L10,34 L18,49 L8,54 L20,66 L14,74 L43,78 Z"
              fill={`url(#silvW-${uid})`}
            />
            <path
              d="M78,62 L110,34 L102,49 L112,54 L100,66 L106,74 L77,78 Z"
              fill={`url(#silvW-${uid})`}
            />
            {/* Silver Crown */}
            <polygon
              points="43,34 40,20 52,27 60,16 68,27 80,20 77,34"
              fill={`url(#silvW-${uid})`}
            />
            {/* Outer Silver Shield */}
            <path
              d="M60,28 L88,40 C88,68 77,87 60,101 C43,87 32,68 32,40 Z"
              fill={`url(#silvW-${uid})`}
              stroke="#F8FAFC"
              strokeWidth="1.5"
            />
            {/* Emerald Faceted Shield */}
            <path
              d="M60,34 L82,44 C82,65 73,81 60,93 C47,81 38,65 38,44 Z"
              fill={`url(#emCore-${uid})`}
              stroke="#6EE7B7"
              strokeWidth="1"
            />
            <text
              x="60"
              y="70"
              textAnchor="middle"
              fill="#ECFDF5"
              fontSize="24"
              fontWeight="900"
              fontFamily="Outfit, system-ui, sans-serif"
            >
              {numLabel}
            </text>
          </svg>
        );
      }

      case 'svg_royal_bond_b':
        // Row 1 Col 3 in video: Blue-crimson winged bond heart/clasp shield
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`bondW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="50%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <linearGradient id={`bondHeart-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="50%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
            </defs>
            <path
              d="M41,62 L9,35 L18,50 L9,56 L22,68 L16,76 L43,79 Z"
              fill={`url(#bondW-${uid})`}
            />
            <path
              d="M79,62 L111,35 L102,50 L111,56 L98,68 L104,76 L77,79 Z"
              fill={`url(#bondW-${uid})`}
            />
            <circle
              cx="60"
              cy="62"
              r="30"
              fill="#1E293B"
              stroke="#FBBF24"
              strokeWidth="4"
            />
            <circle cx="60" cy="62" r="24" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.5" />
            <path
              d="M60,78 C60,78 43,66 43,54 C43,47.5 48,43 53.5,43 C56.8,43 59,45 60,47.2 C61,45 63.2,43 66.5,43 C72,43 77,47.5 77,54 C77,66 60,78 60,78 Z"
              fill={`url(#bondHeart-${uid})`}
              stroke="#FFE4E6"
              strokeWidth="1.4"
            />
          </svg>
        );

      case 'svg_amethyst_charm_b':
        // Row 1 Col 4 in video: Amethyst-gold crowned charm crest
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`amGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id={`amGem-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E879F9" />
                <stop offset="50%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#4C1D95" />
              </linearGradient>
            </defs>
            <path
              d="M42,63 L10,36 L19,51 L10,58 L23,69 L18,77 L44,80 Z"
              fill={`url(#amGold-${uid})`}
            />
            <path
              d="M78,63 L110,36 L101,51 L110,58 L97,69 L102,77 L76,80 Z"
              fill={`url(#amGold-${uid})`}
            />
            <polygon
              points="42,33 38,18 51,26 60,14 69,26 82,18 78,33"
              fill={`url(#amGold-${uid})`}
            />
            <polygon
              points="60,27 89,45 84,81 60,101 36,81 31,45"
              fill={`url(#amGold-${uid})`}
              stroke="#FEF9C3"
              strokeWidth="1.4"
            />
            <polygon
              points="60,34 82,48 78,77 60,93 42,77 38,48"
              fill={`url(#amGem-${uid})`}
            />
            <polygon
              points="60,44 66,57 80,59 69,68 72,82 60,75 48,82 51,68 40,59 54,57"
              fill="#F5D0FE"
            />
          </svg>
        );

      case 'svg_family_trophy_b':
        // Row 2 Col 1 in video: Silver-jade winged honor trophy shield
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`famSilv-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="50%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id={`famJade-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2DD4BF" />
                <stop offset="60%" stopColor="#0F766E" />
                <stop offset="100%" stopColor="#134E4A" />
              </linearGradient>
            </defs>
            <path
              d="M41,62 L8,34 L17,49 L8,55 L21,67 L15,75 L43,79 Z"
              fill={`url(#famSilv-${uid})`}
            />
            <path
              d="M79,62 L112,34 L103,49 L112,55 L99,67 L105,75 L77,79 Z"
              fill={`url(#famSilv-${uid})`}
            />
            <path
              d="M60,26 L89,39 C89,68 77,88 60,102 C43,88 31,68 31,39 Z"
              fill={`url(#famSilv-${uid})`}
              stroke="#F1F5F9"
              strokeWidth="1.5"
            />
            <path
              d="M60,33 L82,43 C82,65 73,81 60,93 C47,81 38,65 38,43 Z"
              fill={`url(#famJade-${uid})`}
            />
            {/* Golden Honor Cup Inside */}
            <path
              d="M48,46 H72 V57 C72,64 66.5,69 60,69 C53.5,69 48,64 48,57 Z"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1.2"
            />
            <rect x="57" y="69" width="6" height="9" fill="#F59E0B" />
            <rect x="50" y="78" width="20" height="4.5" rx="2" fill="#FDE047" />
          </svg>
        );

      case 'svg_noble_crown_a':
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`nobGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="45%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id={`nobRub-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="55%" stopColor="#BE123C" />
                <stop offset="100%" stopColor="#4C0519" />
              </linearGradient>
            </defs>
            <path
              d="M42,62 L7,28 L16,47 L6,52 L19,65 L12,73 L43,80 Z"
              fill={`url(#nobGold-${uid})`}
            />
            <path
              d="M78,62 L113,28 L104,47 L114,52 L101,65 L108,73 L77,80 Z"
              fill={`url(#nobGold-${uid})`}
            />
            <circle
              cx="60"
              cy="62"
              r="31"
              fill={`url(#nobGold-${uid})`}
              stroke="#FEF08A"
              strokeWidth="1.6"
            />
            <circle cx="60" cy="62" r="25" fill={`url(#nobRub-${uid})`} />
            <polygon
              points="44,70 42,50 52,58 60,44 68,58 78,50 76,70"
              fill={`url(#nobGold-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.2"
            />
          </svg>
        );

      case 'svg_star_pioneer_c':
        // Row 2 Col 2 in video: Bronze-copper winged star pioneer shield
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`brzW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FED7AA" />
                <stop offset="50%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id={`brzC-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#451A03" />
              </linearGradient>
            </defs>
            <path
              d="M42,62 L12,38 L19,52 L11,58 L23,68 L18,75 L44,78 Z"
              fill={`url(#brzW-${uid})`}
            />
            <path
              d="M78,62 L108,38 L101,52 L109,58 L97,68 L102,75 L76,78 Z"
              fill={`url(#brzW-${uid})`}
            />
            <polygon
              points="60,28 86,44 82,78 60,98 38,78 34,44"
              fill={`url(#brzW-${uid})`}
              stroke="#FFEDD5"
              strokeWidth="1.4"
            />
            <polygon
              points="60,35 79,47 76,74 60,90 44,74 41,47"
              fill={`url(#brzC-${uid})`}
            />
            <polygon
              points="60,44 65,56 78,57 68,66 71,79 60,72 49,79 52,66 42,57 55,56"
              fill="#FFEDD5"
            />
          </svg>
        );

      case 'svg_solar_overlord_s':
        // Event Medal Row 2 Left in video: Solar Overlord (Rank S)
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`solW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="40%" stopColor="#FACC15" />
                <stop offset="80%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#7C2D12" />
              </linearGradient>
              <radialGradient id={`solCore-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#9A3412" />
              </radialGradient>
            </defs>
            {/* Fiery Solar Wings */}
            <path
              d="M40,62 L4,24 L15,45 L4,50 L17,64 L8,72 L24,80 L19,88 L44,83 Z"
              fill={`url(#solW-${uid})`}
            />
            <path
              d="M80,62 L116,24 L105,45 L116,50 L103,64 L112,72 L96,80 L101,88 L76,83 Z"
              fill={`url(#solW-${uid})`}
            />
            {/* Sunburst Rays */}
            <polygon
              points="60,12 66,28 82,18 76,34 94,32 82,46 98,52 83,60 96,72 80,74 86,90 70,84 68,102 60,87 52,102 50,84 34,90 40,74 24,72 37,60 22,52 38,46 26,32 44,34 38,18 54,28"
              fill={`url(#solW-${uid})`}
            />
            <circle
              cx="60"
              cy="58"
              r="25"
              fill={`url(#solCore-${uid})`}
              stroke="#FEF9C3"
              strokeWidth="2"
            />
            <circle cx="60" cy="58" r="14" fill="#FFFBEB" opacity="0.85" />
          </svg>
        );

      case 'svg_gift_weekly_top10_b':
        // Event Medal Row 2 Right in video: Gift Weekly TOP10 (Rank B)
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`gwSilv-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
              <linearGradient id={`gwPink-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F472B6" />
                <stop offset="55%" stopColor="#DB2777" />
                <stop offset="100%" stopColor="#831843" />
              </linearGradient>
            </defs>
            <path
              d="M40,60 L8,32 L17,48 L7,54 L20,66 L14,74 L43,78 Z"
              fill={`url(#gwSilv-${uid})`}
            />
            <path
              d="M80,60 L112,32 L103,48 L113,54 L100,66 L106,74 L77,78 Z"
              fill={`url(#gwSilv-${uid})`}
            />
            <polygon
              points="43,32 39,17 51,25 60,13 69,25 81,17 77,32"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1"
            />
            <circle
              cx="60"
              cy="60"
              r="29"
              fill={`url(#gwSilv-${uid})`}
              stroke="#F8FAFC"
              strokeWidth="1.5"
            />
            <circle cx="60" cy="60" r="23" fill={`url(#gwPink-${uid})`} />
            {/* 3D Gift Box Icon */}
            <rect x="49" y="52" width="22" height="16" rx="2.5" fill="#FDE047" />
            <rect x="47" y="47" width="26" height="6" rx="1.5" fill="#F59E0B" />
            <rect x="58" y="47" width="4" height="21" fill="#BE123C" />
            {/* Bottom Ribbon Banner TOP 10 */}
            <rect
              x="32"
              y="79"
              width="56"
              height="16"
              rx="8"
              fill="#F59E0B"
              stroke="#FEF08A"
              strokeWidth="1.2"
            />
            <text
              x="60"
              y="90.5"
              textAnchor="middle"
              fill="#FFFBEB"
              fontSize="10"
              fontWeight="900"
              fontFamily="Outfit, system-ui, sans-serif"
            >
              TOP 10
            </text>
          </svg>
        );

      case 'svg_crimson_vanguard_c':
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`cvBrz-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FED7AA" />
                <stop offset="55%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#7C2D12" />
              </linearGradient>
              <linearGradient id={`cvCore-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
            </defs>
            <path
              d="M42,62 L11,36 L19,51 L10,57 L22,68 L17,75 L44,79 Z"
              fill={`url(#cvBrz-${uid})`}
            />
            <path
              d="M78,62 L109,36 L101,51 L110,57 L98,68 L103,75 L76,79 Z"
              fill={`url(#cvBrz-${uid})`}
            />
            <path
              d="M60,26 L88,40 C88,68 76,88 60,101 C44,88 32,68 32,40 Z"
              fill={`url(#cvBrz-${uid})`}
              stroke="#FFEDD5"
              strokeWidth="1.4"
            />
            <path
              d="M60,33 L81,44 C81,65 72,81 60,92 C48,81 39,65 39,44 Z"
              fill={`url(#cvCore-${uid})`}
            />
            <polygon points="60,42 72,62 60,82 48,62" fill="#FCA5A5" />
          </svg>
        );

      case 'svg_abyssal_helm_a':
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`ahW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <linearGradient id={`ahC-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#312E81" />
                <stop offset="100%" stopColor="#090D16" />
              </linearGradient>
            </defs>
            <path
              d="M41,62 L8,30 L17,48 L7,54 L20,67 L13,75 L43,80 Z"
              fill={`url(#ahW-${uid})`}
            />
            <path
              d="M79,62 L112,30 L103,48 L113,54 L100,67 L107,75 L77,80 Z"
              fill={`url(#ahW-${uid})`}
            />
            <polygon
              points="60,24 90,42 85,80 60,102 35,80 30,42"
              fill={`url(#ahW-${uid})`}
              stroke="#E0F2FE"
              strokeWidth="1.5"
            />
            <polygon
              points="60,31 83,45 79,76 60,94 41,76 37,45"
              fill={`url(#ahC-${uid})`}
            />
            {/* Glowing Knight Visor Helm */}
            <path
              d="M47,50 C47,41 73,41 73,50 V69 L60,80 L47,69 Z"
              fill="#94A3B8"
              stroke="#E2E8F0"
              strokeWidth="1.2"
            />
            <polygon points="50,57 60,61 70,57 67,63 60,65 53,63" fill="#22D3EE" />
          </svg>
        );

      case 'svg_rose_sovereign_c':
      default:
        return (
          <svg viewBox="0 0 120 120" width={size} height={size} className={className}>
            <defs>
              <linearGradient id={`rsW-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFE4E6" />
                <stop offset="55%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#9F1239" />
              </linearGradient>
              <linearGradient id={`rsC-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#4C0519" />
              </linearGradient>
            </defs>
            <path
              d="M42,62 L11,36 L19,51 L10,57 L22,68 L17,75 L44,79 Z"
              fill={`url(#rsW-${uid})`}
            />
            <path
              d="M78,62 L109,36 L101,51 L110,57 L98,68 L103,75 L76,79 Z"
              fill={`url(#rsW-${uid})`}
            />
            <circle
              cx="60"
              cy="62"
              r="29"
              fill={`url(#rsW-${uid})`}
              stroke="#FFF1F2"
              strokeWidth="1.4"
            />
            <circle cx="60" cy="62" r="22" fill={`url(#rsC-${uid})`} />
            <circle cx="60" cy="62" r="10" fill="#FDA4AF" />
            <circle cx="60" cy="62" r="5" fill="#FFF1F2" />
          </svg>
        );
    }
  };

  return (
    <div
      className="inline-flex items-center justify-center select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
      style={{ width: size, height: size }}
    >
      {renderSvgMedal()}
    </div>
  );
};

/**
 * Crisp White Rounded Padlock Overlay (`🔒`) placed dead-center over locked medals
 * Matches the exact white padlock icon seen on locked Event & Achievement cards in the video.
 */
const LockedMedalPadlockOverlay: React.FC = () => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
    <svg
      viewBox="0 0 40 44"
      className="w-[34px] h-[38px] drop-shadow-[0_3px_8px_rgba(0,0,0,0.78)]"
      aria-hidden="true"
    >
      {/* Shackle */}
      <path
        d="M12,18 V12.5 C12,7.8 15.6,4.2 20,4.2 C24.4,4.2 28,7.8 28,12.5 V18"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* White Rounded Lock Body */}
      <rect
        x="7"
        y="17"
        width="26"
        height="22"
        rx="6"
        fill="#FFFFFF"
      />
      {/* Keyhole Cutout */}
      <circle cx="20" cy="26.5" r="2.6" fill="#64748B" />
      <rect x="18.8" y="28" width="2.4" height="5.2" rx="1.2" fill="#64748B" />
    </svg>
  </div>
);

/**
 * Exact 1:1 `Customize medals` Empty State Illustration from Reference Video:
 * Diagonal striped V-ribbon neck straps (`\ /`) fading from top opacity 0 into a horizontal clasp collar
 * and warm cream-peach beveled hexagonal medal (`#F5D5C0` -> `#E6BFA6`) with a soft `?` circle center.
 */
const CustomizeMedalsEmptyIllustration: React.FC = () => (
  <div className="flex flex-col items-center justify-center pt-10 pb-16 select-none">
    <svg
      viewBox="0 0 210 236"
      className="w-[178px] h-[200px]"
      aria-label="No custom medals yet"
    >
      <defs>
        <linearGradient id="custVRibbonOuter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9A8580" stopOpacity="0" />
          <stop offset="38%" stopColor="#A68E87" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#C8AFA6" stopOpacity="0.58" />
        </linearGradient>
        <linearGradient id="custVRibbonStripe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EAD5C8" stopOpacity="0" />
          <stop offset="42%" stopColor="#EAD5C8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#F5E1D3" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id="custHexRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF0E5" />
          <stop offset="48%" stopColor="#F5D5C0" />
          <stop offset="100%" stopColor="#D7AD95" />
        </linearGradient>
        <linearGradient id="custHexFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2CEB8" />
          <stop offset="100%" stopColor="#DFB49B" />
        </linearGradient>
        <linearGradient id="custQuestionBadge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFA188" />
          <stop offset="100%" stopColor="#B8876E" />
        </linearGradient>
      </defs>

      {/* Left Diagonal V-Ribbon Neck Strap (`\`) */}
      <polygon
        points="24,8 66,8 106,112 78,112"
        fill="url(#custVRibbonOuter)"
      />
      <polygon
        points="36,8 54,8 99,112 85,112"
        fill="url(#custVRibbonStripe)"
      />

      {/* Right Diagonal V-Ribbon Neck Strap (`/`) */}
      <polygon
        points="186,8 144,8 104,112 132,112"
        fill="url(#custVRibbonOuter)"
      />
      <polygon
        points="174,8 156,8 111,112 125,112"
        fill="url(#custVRibbonStripe)"
      />

      {/* Horizontal Clasp Collar Bar & Bail Loop */}
      <rect
        x="76"
        y="108"
        width="58"
        height="8"
        rx="4"
        fill="#E9C7B2"
        stroke="#FFF0E5"
        strokeWidth="0.9"
        opacity="0.92"
      />
      <rect
        x="96"
        y="115"
        width="18"
        height="7"
        rx="3"
        fill="#D7AD95"
        opacity="0.9"
      />

      {/* Warm Cream-Peach Beveled Hexagonal Medal */}
      <polygon
        points="105,120 149,145 149,195 105,220 61,195 61,145"
        fill="url(#custHexRim)"
        stroke="#FFF0E5"
        strokeWidth="1.4"
      />
      <polygon
        points="105,129 141,150 141,190 105,211 69,190 69,150"
        fill="url(#custHexFace)"
        stroke="#FBE5D6"
        strokeWidth="0.9"
      />

      {/* Soft Inner Circle with `?` */}
      <circle
        cx="105"
        cy="170"
        r="21"
        fill="url(#custQuestionBadge)"
        stroke="#FBE5D6"
        strokeWidth="1.3"
      />
      <text
        x="105"
        y="178.5"
        textAnchor="middle"
        fill="#FFF5EE"
        fontSize="24"
        fontWeight="700"
        fontFamily="Outfit, system-ui, sans-serif"
      >
        ?
      </text>
    </svg>
  </div>
);

interface MedalOfHonorModalProps {
  targetUid?: string;
  targetName?: string;
  initialAdminOpen?: boolean;
  currentUserProfile: UserProfileData;
  onClose: () => void;
}

export const MedalOfHonorModal: React.FC<MedalOfHonorModalProps> = ({
  targetUid,
  targetName,
  initialAdminOpen = false,
  currentUserProfile,
  onClose,
}) => {
  const effectiveUid = targetUid || currentUserProfile.uid || '';
  const isSelf = !targetUid || targetUid === currentUserProfile.uid;
  const isVerifiedSuperAdmin =
    Boolean(initialAdminOpen) ||
    auth.currentUser?.email?.toLowerCase() === 'alishahban898@gmail.com' ||
    currentUserProfile.phoneOrEmail?.toLowerCase() === 'alishahban898@gmail.com';

  const [activeTab, setActiveTab] = useState<MedalTabCategory>('event');
  const [syncTick, setSyncTick] = useState<number>(0);
  const [previewMedal, setPreviewMedal] = useState<ResolvedMedalItem | null>(null);
  const [showMoreWallDrawer, setShowMoreWallDrawer] = useState<boolean>(false);
  const [showAdminDrawer, setShowAdminDrawer] = useState<boolean>(Boolean(initialAdminOpen));
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Admin Custom Medal & Grant Form State
  const [adminMedalName, setAdminMedalName] = useState<string>('');
  const [adminMedalCategory, setAdminMedalCategory] = useState<MedalTabCategory>('customize');
  const [adminMedalRank, setAdminMedalRank] = useState<MedalRankTier>('S');
  const [adminMedalReq, setAdminMedalReq] = useState<string>('Official Custom Honor');
  const [adminMedalImgUrl, setAdminMedalImgUrl] = useState<string>('');
  const [adminGrantUid, setAdminGrantUid] = useState<string>(effectiveUid || '');
  const [adminSelectedMedalId, setAdminSelectedMedalId] = useState<string>('evt_001');
  const adminFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const bump = () => setSyncTick((t) => t + 1);
    window.addEventListener('waki-medal-kit-updated', bump);
    window.addEventListener('waki-user-profiles-updated', bump);
    window.addEventListener('waki-ranking-updated', bump);
    return () => {
      window.removeEventListener('waki-medal-kit-updated', bump);
      window.removeEventListener('waki-user-profiles-updated', bump);
      window.removeEventListener('waki-ranking-updated', bump);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  const resolvedProfile = useMemo(
    () =>
      resolveFullUserProfile({
        uid: effectiveUid,
        name: targetName,
        currentUser: currentUserProfile,
      }),
    [effectiveUid, targetName, currentUserProfile, syncTick]
  );

  const medalKit = useMemo(() => {
    const streak = readRealUserCheckInStreak(resolvedProfile.uid);
    return resolveUserMedalKit({
      uid: resolvedProfile.uid,
      userLevel: resolvedProfile.userLevel,
      expPoints: resolvedProfile.expPoints,
      vipLevel: resolvedProfile.vipLevel,
      charmScore: resolvedProfile.charmScore,
      fansCount: resolvedProfile.fansCount,
      hasFamily: Boolean(resolvedProfile.joinedFamily),
      hasCpPartner: Boolean(resolvedProfile.cpPartner),
      checkInStreak: streak,
    });
  }, [resolvedProfile, syncTick]);

  // Keep previewMedal live-synced when state updates
  const livePreviewMedal = useMemo(() => {
    if (!previewMedal) return null;
    return medalKit.allMedals.find((m) => m.id === previewMedal.id) || null;
  }, [previewMedal, medalKit.allMedals]);

  useEffect(() => {
    if (
      medalKit.allMedals.length > 0 &&
      !medalKit.allMedals.some((m) => m.id === adminSelectedMedalId)
    ) {
      setAdminSelectedMedalId(medalKit.allMedals[0].id);
    }
  }, [medalKit.allMedals, adminSelectedMedalId]);

  const displayedTabMedals =
    activeTab === 'achievement'
      ? medalKit.achievementMedals
      : activeTab === 'event'
      ? medalKit.eventMedals
      : medalKit.customizeMedals;

  const currentShowcaseIds = useMemo(
    () => medalKit.showcaseMedals.map((m) => m.id),
    [medalKit.showcaseMedals]
  );

  const handleToggleWear = (medal: ResolvedMedalItem) => {
    if (!isSelf) {
      showToast('You can only edit your own My medal showcase');
      return;
    }
    if (!medal.isUnlocked) {
      showToast('Unlock this medal first to wear it in My medal');
      return;
    }
    playUIClick('toggle');
    const res = toggleWearMedalInShowcase(
      resolvedProfile.uid,
      medal.id,
      currentShowcaseIds
    );
    showToast(res.message);
  };

  const handleAdminUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.gif') || lower.endsWith('.webp') || lower.endsWith('.png')) {
        // Keep animated GIF / transparent WebP / PNG intact if compact, otherwise compress
        if (file.size <= 180 * 1024) {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
          });
          setAdminMedalImgUrl(dataUrl);
          showToast('Medal emblem file loaded');
          return;
        }
      }
      const compressed = await compressImageFileToDataUrl(file, 300, 0.85);
      setAdminMedalImgUrl(compressed);
      showToast('Medal emblem optimized & loaded');
    } catch {
      showToast('Could not read image file');
    }
  };

  const handleCreateCustomMedal = () => {
    if (!adminMedalName.trim()) {
      showToast('Enter a medal name first');
      return;
    }
    if (!adminMedalImgUrl.trim()) {
      showToast('Upload a medal emblem image or paste an image URL');
      return;
    }
    playUIClick('reward');
    const created = addCustomMedalDefinition({
      name: adminMedalName,
      category: adminMedalCategory,
      rank: adminMedalRank,
      imageUrl: adminMedalImgUrl.trim(),
      requirementLabel: adminMedalReq,
      autoGrantUid: adminGrantUid.trim() || undefined,
    });
    setActiveTab(created.category);
    setAdminMedalName('');
    setAdminMedalImgUrl('');
    showToast(`Added "${created.name}" to ${created.category} medals`);
  };

  const handleGrantOrRevokeByUid = (grant: boolean) => {
    const uidTarget = adminGrantUid.trim() || resolvedProfile.uid;
    if (!uidTarget) {
      showToast('Enter a valid User UID');
      return;
    }
    playUIClick('reward');
    const res = grantOrRevokeMedalForUser(uidTarget, adminSelectedMedalId, grant);
    showToast(res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Medal of Honor"
    >
      <div
        className="app-viewport-shell flex flex-col overflow-hidden select-none text-white"
        style={{
          background:
            'linear-gradient(180deg, #081C20 0%, #102D31 18%, #0B161B 38%, #0A1116 100%)',
        }}
      >
        {/* Toast Feedback */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#070D12]/95 border border-[#5EEAD4]/40 text-[12px] font-semibold text-[#FDE68A] shadow-xl whitespace-nowrap">
            {toastMsg}
          </div>
        )}

        {/* Subtle Top Emerald-Gold Spotlight Aurora Beams Matching Video Header */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[185px] pointer-events-none z-0 overflow-hidden"
        >
          <div
            className="absolute -top-10 left-1/2 -translate-x-1/2 w-[360px] h-[165px] opacity-40"
            style={{
              background:
                'conic-gradient(from 145deg at 50% 0%, transparent 0deg, rgba(94,234,212,0.22) 22deg, rgba(253,230,138,0.16) 36deg, transparent 58deg, rgba(45,212,191,0.18) 76deg, transparent 105deg)',
              filter: 'blur(12px)',
            }}
          />
        </div>

        {/* ================= 1. STICKY HEADER (`Medal of Honor`) ================= */}
        <header className="min-h-[50px] px-2 pt-[max(6px,env(safe-area-inset-top))] pb-1 flex items-center justify-between shrink-0 relative z-20">
          <button
            type="button"
            onClick={() => {
              playUIClick('nav');
              onClose();
            }}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/90 hover:text-white active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4] rounded-lg"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <h1
            className="text-[17px] font-bold text-[#FDE68A] tracking-wide truncate"
            style={{ fontFamily: 'Outfit, Plus Jakarta Sans, sans-serif' }}
          >
            Medal of Honor
          </h1>

          {isVerifiedSuperAdmin ? (
            <button
              type="button"
              onClick={() => {
                playUIClick('nav');
                setAdminGrantUid(resolvedProfile.uid || '');
                setShowAdminDrawer(true);
              }}
              className="min-w-[44px] min-h-[36px] px-2 rounded-lg text-[11px] font-semibold text-[#5EEAD4]/90 hover:text-white active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]"
            >
              Admin
            </button>
          ) : (
            <div className="w-[44px]" />
          )}
        </header>

        {/* ================= SCROLLABLE BODY ================= */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col">
          {/* ================= 2. TOP `My medal` 10-SLOT SHOWCASE CARD ================= */}
          <section className="px-3 pt-1">
            <div
              className="rounded-[16px] px-3.5 py-3 border border-[#A7C4B5]/60 shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
              style={{
                background:
                  'linear-gradient(180deg, #1E4D4A 0%, #173E3C 55%, #1F4E4B 100%)',
              }}
            >
              {/* Top Row: `My medal` + Live `S / A / B / C` Rank Counts + `More >` */}
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[12.5px] font-semibold text-[#E2ECE9] shrink-0">
                  {isSelf ? 'My medal' : `${resolvedProfile.nickname}'s medal`}
                </span>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {(['S', 'A', 'B', 'C'] as const).map((tier) => (
                    <div key={tier} className="flex items-center gap-0.5 shrink-0">
                      <MedalRankCrestBadge rank={tier} size="xs" />
                      <span className="text-[12px] font-medium text-[#E2ECE9] tabular-nums">
                        x{medalKit.rankCounts[tier]}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playUIClick('nav');
                    setShowMoreWallDrawer(true);
                  }}
                  className="min-h-[32px] pl-1.5 flex items-center gap-0.5 text-[12px] font-medium text-[#CBE2DC] hover:text-white active:scale-95 transition-transform shrink-0 focus:outline-none"
                >
                  <span>More</span>
                  <span aria-hidden="true" className="text-[14px] leading-none">
                    ›
                  </span>
                </button>
              </div>

              {/* 2x5 = 10 Showcase Slots */}
              <div className="grid grid-cols-5 gap-2.5 mt-3 place-items-center">
                {medalKit.showcaseSlots.map((slotMedal, idx) =>
                  slotMedal ? (
                    <button
                      key={`slot-${idx}-${slotMedal.id}`}
                      type="button"
                      onClick={() => {
                        playUIClick('toggle');
                        setPreviewMedal(slotMedal);
                      }}
                      title={slotMedal.name}
                      className="w-[50px] h-[50px] rounded-full flex items-center justify-center relative active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A]"
                    >
                      <MedalEmblemGraphic
                        artVariant={slotMedal.artVariant}
                        imageUrl={slotMedal.imageUrl}
                        name={slotMedal.name}
                        size={48}
                      />
                    </button>
                  ) : (
                    <button
                      key={`slot-empty-${idx}`}
                      type="button"
                      onClick={() => {
                        playUIClick('nav');
                        setShowMoreWallDrawer(true);
                      }}
                      aria-label={`Empty medal slot ${idx + 1}`}
                      className="w-[48px] h-[48px] rounded-full bg-[#1B4341] border-[1.5px] border-[#C8C6A7]/75 flex items-center justify-center text-[#D8D6BA] text-[18px] font-semibold active:scale-95 transition-transform focus:outline-none"
                    >
                      ?
                    </button>
                  )
                )}
              </div>
            </div>
          </section>

          {/* ================= 3. THREE FOLDER-STYLE ARCH TABS ================= */}
          <div
            role="tablist"
            aria-label="Medal categories"
            className="grid grid-cols-3 gap-1.5 px-3 mt-3.5 shrink-0 relative z-10"
          >
            {(
              [
                { id: 'achievement', lines: ['Achievement', 'medal'] },
                { id: 'event', lines: ['Event medal'] },
                { id: 'customize', lines: ['Customize', 'medals'] },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    playUIClick('nav');
                    setActiveTab(tab.id);
                  }}
                  className={`min-h-[44px] rounded-t-[13px] px-2 py-1.5 text-[11.5px] leading-[1.15] flex flex-col items-center justify-center text-center transition-all focus:outline-none ${
                    isActive
                      ? 'font-semibold text-white bg-gradient-to-b from-[#17252B] via-[#163B40] to-[#1D6F73] border-t border-x border-[#5EEAD4]/40 shadow-[inset_0_-3px_10px_rgba(45,212,191,0.38)]'
                      : 'font-medium text-[#CBD5E1] bg-[#141C22] border-t border-x border-white/5 hover:text-white'
                  }`}
                >
                  {tab.lines.map((ln) => (
                    <span key={ln} className="block">
                      {ln}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>

          {/* ================= 4. TAB PANEL SURFACE (`#0D131A` Dark Canvas) ================= */}
          <div className="flex-1 bg-[#0D131A] rounded-t-[18px] border-t border-white/5 px-3 pt-3 pb-6 relative z-10">
            {activeTab === 'customize' && displayedTabMedals.length === 0 ? (
              <CustomizeMedalsEmptyIllustration />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {displayedTabMedals.map((medal, idx) => (
                  <div
                    key={medal.id}
                    onClick={() => {
                      playUIClick('toggle');
                      setPreviewMedal(medal);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPreviewMedal(medal);
                      }
                    }}
                    className={`rounded-[14px] px-2.5 pt-2.5 pb-3 flex flex-col items-center justify-between relative min-h-[168px] cursor-pointer active:scale-[0.99] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4] ${
                      medal.isUnlocked && activeTab === 'achievement'
                        ? 'bg-gradient-to-b from-[#102B2C] to-[#09191B] border border-[#2DD4BF]/20'
                        : 'bg-[#070D12] border border-white/[0.04]'
                    }`}
                  >
                    {/* Top Row: Left Winged Rank Crest + Right `▶` Play Zoom Trigger */}
                    <div className="w-full flex items-center justify-between z-10">
                      <MedalRankCrestBadge rank={medal.rank} size="sm" />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playUIClick('toggle');
                          setPreviewMedal(medal);
                        }}
                        aria-label={`Preview ${medal.name}`}
                        className="w-[24px] h-[24px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors focus:outline-none"
                      >
                        <svg viewBox="0 0 16 16" className="w-3 h-3 fill-white/85 ml-0.5">
                          <polygon points="4,2.5 13,8 4,13.5" />
                        </svg>
                      </button>
                    </div>

                    {/* Center 3D Medal Crest + Centered White Padlock when Locked */}
                    <div className="relative my-1 flex items-center justify-center w-[108px] h-[108px]">
                      <div className={medal.isUnlocked ? '' : 'opacity-90'}>
                        <MedalEmblemGraphic
                          artVariant={medal.artVariant}
                          imageUrl={medal.imageUrl}
                          name={medal.name}
                          size={104}
                          lazy={idx >= 16}
                        />
                      </div>
                      {!medal.isUnlocked && <LockedMedalPadlockOverlay />}
                    </div>

                    {/* Bottom Clean Medal Title + Quiet Unboxed Status */}
                    <div className="w-full text-center mt-0.5 space-y-0.5">
                      <div
                        className={`text-[12.5px] font-medium leading-[1.22] line-clamp-2 min-h-[16px] ${
                          medal.isUnlocked ? 'text-[#E2E8F0]' : 'text-[#8B95A1]'
                        }`}
                      >
                        {medal.name}
                      </div>
                      {medal.isEquipped ? (
                        <div className="text-[10.5px] text-[#5EEAD4] font-medium">
                          Wearing in My medal
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ================= 5. `▶` FULL ZOOM ANIMATED MEDAL PREVIEW OVERLAY ================= */}
        {livePreviewMedal && (
          <div
            className="absolute inset-0 z-40 bg-black/85 backdrop-blur-xs flex items-center justify-center p-5"
            onClick={() => setPreviewMedal(null)}
          >
            <div
              className="w-full max-w-[330px] rounded-[20px] bg-[#0B151B] border border-[#5EEAD4]/35 p-5 flex flex-col items-center text-center relative shadow-[0_16px_48px_rgba(0,0,0,0.85)]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewMedal(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 text-sm"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 mb-2">
                <MedalRankCrestBadge rank={livePreviewMedal.rank} size="md" />
                <span className="text-[13px] font-semibold text-[#CBD5E1]">
                  Rank {livePreviewMedal.rank} Honor
                </span>
              </div>

              {/* Large Illuminated Crest Showcase */}
              <div className="relative w-[176px] h-[176px] flex items-center justify-center my-2">
                <div
                  className="absolute inset-3 rounded-full blur-2xl opacity-45 pointer-events-none"
                  style={{
                    background:
                      livePreviewMedal.rank === 'S'
                        ? 'radial-gradient(circle, #FACC15 0%, transparent 70%)'
                        : livePreviewMedal.rank === 'A'
                        ? 'radial-gradient(circle, #FB7185 0%, transparent 70%)'
                        : livePreviewMedal.rank === 'B'
                        ? 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)'
                        : 'radial-gradient(circle, #F59E0B 0%, transparent 70%)',
                  }}
                />
                <div className="relative transition-transform duration-300 scale-105">
                  <MedalEmblemGraphic
                    artVariant={livePreviewMedal.artVariant}
                    imageUrl={livePreviewMedal.imageUrl}
                    name={livePreviewMedal.name}
                    size={160}
                  />
                </div>
                {!livePreviewMedal.isUnlocked && <LockedMedalPadlockOverlay />}
              </div>

              <h3 className="text-[18px] font-bold text-[#FDE68A] mt-1">
                {livePreviewMedal.name}
              </h3>
              <p className="text-[12.5px] text-[#94A3B8] mt-1">
                {livePreviewMedal.requirementLabel}
              </p>

              {/* Progress Bar for Achievement / Unlock Status */}
              <div className="w-full mt-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px] text-[#CBD5E1] tabular-nums">
                  <span>{livePreviewMedal.isUnlocked ? 'Unlocked' : 'Locked'}</span>
                  <span>{livePreviewMedal.progressText}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#14B8A6] to-[#FACC15] transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (livePreviewMedal.progressCurrent /
                            Math.max(1, livePreviewMedal.progressTarget)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full mt-5 space-y-2">
                {isSelf && livePreviewMedal.isUnlocked && (
                  <button
                    type="button"
                    onClick={() => handleToggleWear(livePreviewMedal)}
                    className={`w-full py-2.5 px-4 rounded-xl text-[13.5px] font-bold transition-colors ${
                      livePreviewMedal.isEquipped
                        ? 'bg-white/12 text-white hover:bg-white/20'
                        : 'bg-gradient-to-r from-[#14B8A6] to-[#0D9488] text-white shadow-lg'
                    }`}
                  >
                    {livePreviewMedal.isEquipped
                      ? 'Remove from My medal'
                      : 'Wear in My medal'}
                  </button>
                )}

                {isVerifiedSuperAdmin && livePreviewMedal.isCustomAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteCustomMedalDefinition(livePreviewMedal.id);
                      setPreviewMedal(null);
                      showToast('Custom medal removed from catalog');
                    }}
                    className="w-full py-2 px-4 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-[12px] font-semibold"
                  >
                    Delete Custom Medal (Admin)
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= 6. `More >` MY MEDAL WALL & 10-SLOT MANAGER DRAWER ================= */}
        {showMoreWallDrawer && (
          <div
            className="absolute inset-0 z-40 bg-black/80 flex flex-col justify-end"
            onClick={() => setShowMoreWallDrawer(false)}
          >
            <div
              className="w-full max-h-[82%] rounded-t-[22px] bg-[#0B161B] border-t border-[#5EEAD4]/35 p-4 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h2 className="text-[15.5px] font-bold text-[#FDE68A]">
                    My medal Showcase ({medalKit.showcaseMedals.length}/{MAX_SHOWCASE_MEDAL_SLOTS})
                  </h2>
                  <p className="text-[11.5px] text-[#94A3B8]">
                    {medalKit.unlockedMedals.length} real medals unlocked
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMoreWallDrawer(false)}
                  className="w-8 h-8 rounded-full bg-white/10 text-white text-sm flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-4">
                {medalKit.unlockedMedals.length === 0 ? (
                  <div className="py-12 text-center space-y-1.5">
                    <div className="text-[14px] font-semibold text-[#CBD5E1]">
                      0 Medals Unlocked Yet
                    </div>
                    <p className="text-[12px] text-[#64748B] max-w-[260px] mx-auto">
                      Complete daily check-in, level up, join a family, or rank in weekly TOP 10 events to unlock permanent medals.
                    </p>
                  </div>
                ) : (
                  (['S', 'A', 'B', 'C'] as const).map((tier) => {
                    const group = medalKit.unlockedMedals.filter((m) => m.rank === tier);
                    if (group.length === 0) return null;
                    return (
                      <div key={tier} className="space-y-2">
                        <div className="flex items-center gap-2">
                          <MedalRankCrestBadge rank={tier} size="sm" />
                          <span className="text-[12.5px] font-semibold text-[#E2ECE9] tabular-nums">
                            Rank {tier} Unlocked ({group.length})
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {group.map((m) => (
                            <div
                              key={m.id}
                              className="rounded-xl bg-[#070D12] border border-white/10 p-2.5 flex flex-col items-center gap-1.5"
                            >
                              <MedalEmblemGraphic
                                artVariant={m.artVariant}
                                imageUrl={m.imageUrl}
                                name={m.name}
                                size={64}
                              />
                              <span className="text-[11px] text-[#CBD5E1] font-medium truncate w-full text-center">
                                {m.name}
                              </span>
                              {isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleWear(m)}
                                  className={`w-full py-1 px-2 rounded-lg text-[11px] font-semibold ${
                                    m.isEquipped
                                      ? 'bg-white/15 text-white'
                                      : 'bg-[#14B8A6] text-[#042F2E]'
                                  }`}
                                >
                                  {m.isEquipped ? 'Remove' : 'Wear'}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= 7. ADMIN MEDAL MANAGER & PERMANENT UID GRANT DRAWER ================= */}
        {showAdminDrawer && (
          <div
            className="absolute inset-0 z-40 bg-black/85 flex flex-col justify-end"
            onClick={() => setShowAdminDrawer(false)}
          >
            <div
              className="w-full max-h-[86%] rounded-t-[22px] bg-[#0B161B] border-t border-[#FDE68A]/40 p-4 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h2 className="text-[15.5px] font-bold text-[#FDE68A]">
                    Medal Kit Admin Panel
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    Permanent medal grant/revoke by UID &amp; Customize medals uploader
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminDrawer(false)}
                  className="w-8 h-8 rounded-full bg-white/10 text-white text-sm flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3.5 space-y-5">
                {/* Part A: Grant or Revoke Existing Medal Permanently by UID */}
                <div className="space-y-2.5 pb-4 border-b border-white/10">
                  <h3 className="text-[13px] font-semibold text-[#5EEAD4]">
                    1. Grant / Revoke Permanent Medal by User UID
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#94A3B8] mb-1">
                        Target User UID
                      </label>
                      <input
                        type="text"
                        value={adminGrantUid}
                        onChange={(e) => setAdminGrantUid(e.target.value)}
                        placeholder="e.g. 10176759"
                        className="w-full px-3 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[12px] text-white tabular-nums focus:outline-none focus:border-[#5EEAD4]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#94A3B8] mb-1">
                        Select Medal
                      </label>
                      <select
                        value={adminSelectedMedalId}
                        onChange={(e) => setAdminSelectedMedalId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[12px] text-white focus:outline-none focus:border-[#5EEAD4]"
                      >
                        {medalKit.allMedals.map((m) => (
                          <option key={m.id} value={m.id}>
                            [{m.rank}] {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleGrantOrRevokeByUid(true)}
                      className="py-2 px-3 rounded-lg bg-gradient-to-r from-[#14B8A6] to-[#0D9488] text-white text-[12px] font-bold"
                    >
                      Grant Permanently
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrantOrRevokeByUid(false)}
                      className="py-2 px-3 rounded-lg bg-rose-950/80 border border-rose-500/40 text-rose-200 text-[12px] font-semibold"
                    >
                      Revoke from UID
                    </button>
                  </div>
                </div>

                {/* Part B: Add New Custom / Event / Achievement Medal */}
                <div className="space-y-2.5">
                  <h3 className="text-[13px] font-semibold text-[#FDE68A]">
                    2. Add Medal to Customize / Event / Achievement
                  </h3>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#94A3B8] mb-1">
                        Medal Title
                      </label>
                      <input
                        type="text"
                        value={adminMedalName}
                        onChange={(e) => setAdminMedalName(e.target.value)}
                        placeholder="e.g. Royal King Crest"
                        className="w-full px-3 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[12px] text-white focus:outline-none focus:border-[#5EEAD4]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[11px] text-[#94A3B8] mb-1">
                          Tab
                        </label>
                        <select
                          value={adminMedalCategory}
                          onChange={(e) =>
                            setAdminMedalCategory(e.target.value as MedalTabCategory)
                          }
                          className="w-full px-2 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[11.5px] text-white focus:outline-none"
                        >
                          <option value="customize">Customize</option>
                          <option value="event">Event</option>
                          <option value="achievement">Achievement</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#94A3B8] mb-1">
                          Rank
                        </label>
                        <select
                          value={adminMedalRank}
                          onChange={(e) =>
                            setAdminMedalRank(e.target.value as MedalRankTier)
                          }
                          className="w-full px-2 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[11.5px] text-white focus:outline-none"
                        >
                          <option value="S">S</option>
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#94A3B8] mb-1">
                      Unlock Description
                    </label>
                    <input
                      type="text"
                      value={adminMedalReq}
                      onChange={(e) => setAdminMedalReq(e.target.value)}
                      placeholder="Exclusive Custom Honor"
                      className="w-full px-3 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[12px] text-white focus:outline-none focus:border-[#5EEAD4]"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adminFileInputRef.current?.click()}
                      className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-[12px] font-semibold text-white shrink-0"
                    >
                      Upload PNG / GIF / WebP
                    </button>
                    <input
                      ref={adminFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAdminUploadFile}
                      className="hidden"
                    />
                    <input
                      type="text"
                      value={adminMedalImgUrl}
                      onChange={(e) => setAdminMedalImgUrl(e.target.value)}
                      placeholder="Or paste direct image URL"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#070D12] border border-white/15 text-[12px] text-white focus:outline-none focus:border-[#5EEAD4]"
                    />
                  </div>

                  {adminMedalImgUrl && (
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-[#070D12] border border-white/10">
                      <img
                        src={adminMedalImgUrl}
                        alt="Preview"
                        className="w-12 h-12 object-contain rounded-lg"
                      />
                      <span className="text-[11.5px] text-[#5EEAD4]">
                        Emblem ready to publish
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleCreateCustomMedal}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#D97706] text-[#111827] text-[13px] font-bold"
                  >
                    Publish Medal to {adminMedalCategory === 'customize' ? 'Customize medals' : `${adminMedalCategory} medal`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
