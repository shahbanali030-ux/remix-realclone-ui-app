/**
 * Master Auto-Asset & Structural Theme Engine for VIP Noble Center
 * 
 * Capabilities:
 * 1. Dynamic Chroma-Key: Removes black/near-black backgrounds with adaptive feathered alpha
 *    so PNG logos remain 100% transparent without dark circular backgrounds or halos.
 * 2. Auto-Crop & Subject Centering: Analyzes alpha bounds to perfectly center the emblem.
 * 3. One-Click Combo Auto-Mapping: Auto-generates matching circular badge, avatar frame accent,
 *    and chat bubble graphic for the 3 privilege cards.
 * 4. Adaptive Tier Color Extraction: Auto-extracts primary accent, secondary gold, glow RGBA,
 *    background gradients, and wing palettes aligned with the active VIP tier.
 */

export interface ExtractedVipPalette {
  accentColor: string;
  secondaryGold: string;
  glowRgba: string;
  bgGrad: string;
  borderColor: string;
  wingsGradStart: string;
  wingsGradEnd: string;
  wingsCoreGem: string;
}

export interface AutoMappedComboResult {
  heroCrestUrl: string;
  circularBadgeUrl: string;
  avatarFrameUrl: string;
  chatBubbleUrl: string;
  palette: ExtractedVipPalette;
}

/**
 * Standard Tier Color Foundations
 */
export const TIER_DEFAULT_PALETTES: Record<number, ExtractedVipPalette> = {
  1: {
    accentColor: '#67E8F9', // Silver-Cyan
    secondaryGold: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.65)',
    bgGrad: 'linear-gradient(180deg, #0E3A4C 0%, #082230 52%, #05131C 100%)',
    borderColor: '#67E8F9',
    wingsGradStart: '#67E8F9',
    wingsGradEnd: '#0284C7',
    wingsCoreGem: '#E0F2FE',
  },
  2: {
    accentColor: '#FDE047', // Silver-Gold
    secondaryGold: '#60A5FA',
    glowRgba: 'rgba(253, 224, 71, 0.65)',
    bgGrad: 'linear-gradient(180deg, #1E3A8A 0%, #172554 52%, #0B132B 100%)',
    borderColor: '#FDE047',
    wingsGradStart: '#FDE047',
    wingsGradEnd: '#3B82F6',
    wingsCoreGem: '#FEF08A',
  },
  3: {
    accentColor: '#F59E0B', // Royal Amber Gold
    secondaryGold: '#FBBF24',
    glowRgba: 'rgba(245, 158, 11, 0.65)',
    bgGrad: 'linear-gradient(180deg, #78350F 0%, #451A03 52%, #1C0A00 100%)',
    borderColor: '#F59E0B',
    wingsGradStart: '#F59E0B',
    wingsGradEnd: '#D97706',
    wingsCoreGem: '#FDE047',
  },
  4: {
    accentColor: '#C084FC', // Amethyst Purple-Gold
    secondaryGold: '#FDE047',
    glowRgba: 'rgba(192, 132, 252, 0.65)',
    bgGrad: 'linear-gradient(180deg, #4C1D95 0%, #2E1065 52%, #19053B 100%)',
    borderColor: '#C084FC',
    wingsGradStart: '#C084FC',
    wingsGradEnd: '#7E22CE',
    wingsCoreGem: '#F3E8FF',
  },
  5: {
    accentColor: '#38BDF8', // Sapphire-Purple/Blue Gold
    secondaryGold: '#FDE047',
    glowRgba: 'rgba(56, 189, 248, 0.65)',
    bgGrad: 'linear-gradient(180deg, #0C4A6E 0%, #082F49 52%, #031B2A 100%)',
    borderColor: '#38BDF8',
    wingsGradStart: '#818CF8',
    wingsGradEnd: '#4338CA',
    wingsCoreGem: '#C7D2FE',
  },
  6: {
    accentColor: '#E879F9', // Magenta-Gold
    secondaryGold: '#FDE047',
    glowRgba: 'rgba(232, 121, 249, 0.68)',
    bgGrad: 'linear-gradient(180deg, #581C87 0%, #3B0764 52%, #150228 100%)',
    borderColor: '#E879F9',
    wingsGradStart: '#E879F9',
    wingsGradEnd: '#A21CAF',
    wingsCoreGem: '#FDF4FF',
  },
  7: {
    accentColor: '#F87171', // Luxury Crimson/Ruby Red-Gold
    secondaryGold: '#FDE047',
    glowRgba: 'rgba(239, 68, 68, 0.78)',
    bgGrad: 'linear-gradient(180deg, #7F1D1D 0%, #450A0A 52%, #1F0202 100%)',
    borderColor: '#F87171',
    wingsGradStart: '#EF4444',
    wingsGradEnd: '#991B1B',
    wingsCoreGem: '#FEE2E2',
  },
};

/**
/**
 * Loads an HTMLImageElement safely with automated retry and CORS-resilient fallbacks.
 * Correctly avoids setting crossOrigin on blob: or data: URLs which triggers browser CORS errors.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!src) {
      return reject(new Error('Empty image source provided'));
    }

    const isBlobOrData = src.startsWith('blob:') || src.startsWith('data:');

    const tryLoad = (useCrossOrigin: boolean, retryLevel: number) => {
      const img = new Image();

      // Only set crossOrigin if it is an external URL, never on blob: or data:
      if (useCrossOrigin && !isBlobOrData) {
        img.crossOrigin = 'anonymous';
      }

      // 6-second timeout before retry
      const timer = setTimeout(() => {
        if (useCrossOrigin) {
          tryLoad(false, retryLevel + 1);
        } else {
          reject(new Error(`Timeout loading image: ${src.slice(0, 60)}`));
        }
      }, 6000);

      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };

      img.onerror = (err) => {
        clearTimeout(timer);
        if (useCrossOrigin) {
          // Retry attempt 1: load without crossOrigin
          tryLoad(false, retryLevel + 1);
        } else if (retryLevel === 1 && !isBlobOrData && (src.startsWith('http://') || src.startsWith('https://'))) {
          // Retry attempt 2: fetch as blob and load from object URL
          fetch(src, { mode: 'cors' })
            .then((res) => {
              if (!res.ok) throw new Error('Fetch failed');
              return res.blob();
            })
            .then((blob) => {
              const objUrl = URL.createObjectURL(blob);
              const retryImg = new Image();
              retryImg.onload = () => resolve(retryImg);
              retryImg.onerror = () => reject(err);
              retryImg.src = objUrl;
            })
            .catch(() => reject(err));
        } else {
          reject(err);
        }
      };

      img.src = src;
    };

    // For blob: and data: URLs, crossOrigin must NOT be used
    tryLoad(!isBlobOrData, 0);
  });
}

/**
 * Dynamic Chroma-Key & Auto-Crop Engine:
 * Removes dark/black backgrounds and crops transparent edges
 */
export async function autoChromaKeyAndCrop(imageSrc: string): Promise<string> {
  try {
    const img = await loadImage(imageSrc);
    const canvas = document.createElement('canvas');
    const w = img.naturalWidth || img.width || 300;
    const h = img.naturalHeight || img.height || 300;
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return imageSrc;

    ctx.drawImage(img, 0, 0, w, h);
    let imgData: ImageData;
    try {
      imgData = ctx.getImageData(0, 0, w, h);
    } catch {
      // Tainted canvas (CORS restriction) - safely return original source without breaking
      return imageSrc;
    }
    const data = imgData.data;

    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;

    // Advanced dynamic chroma key:
    // Identify near-black or dark vignetting pixels and convert them to pure transparent alpha.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a < 15) {
          data[i + 3] = 0;
          continue;
        }

        const max = Math.max(r, g, b);
        const brightness = (r + g + b) / 3;

        // Black pixel threshold: max < 42 or brightness < 40
        if (max < 42 || brightness < 40) {
          data[i + 3] = 0; // Pure 100% transparent
        } else if (brightness < 68 && max - Math.min(r, g, b) < 20) {
          // Dark grayish compression feathering
          const factor = (brightness - 40) / 28;
          data[i + 3] = Math.max(0, Math.min(255, Math.round(a * factor * factor)));
        }

        // Check if pixel is part of the subject
        if (data[i + 3] > 25) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // If no subject detected, return transparent canvas
    if (minX >= maxX || minY >= maxY) {
      return canvas.toDataURL('image/png');
    }

    // Auto-crop to subject with gentle 6% padding
    const cropW = maxX - minX;
    const cropH = maxY - minY;
    const pad = Math.max(cropW, cropH) * 0.06;
    const targetSize = Math.max(cropW + pad * 2, cropH + pad * 2);

    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = 512;
    croppedCanvas.height = 512;
    const cCtx = croppedCanvas.getContext('2d');
    if (!cCtx) return canvas.toDataURL('image/png');

    const destX = (512 - (cropW / targetSize) * 512) / 2;
    const destY = (512 - (cropH / targetSize) * 512) / 2;
    const destW = (cropW / targetSize) * 512;
    const destH = (cropH / targetSize) * 512;

    cCtx.drawImage(canvas, minX, minY, cropW, cropH, destX, destY, destW, destH);
    return croppedCanvas.toDataURL('image/png');
  } catch {
    return imageSrc;
  }
}

/**
 * Extracts vibrant palette aligned with VIP tier rules
 */
export async function extractVipThemePalette(
  imageSrc: string,
  tier: number
): Promise<ExtractedVipPalette> {
  const fallback = TIER_DEFAULT_PALETTES[tier] || TIER_DEFAULT_PALETTES[1];
  try {
    const img = await loadImage(imageSrc);
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback;

    ctx.drawImage(img, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;

    let bestR = 245,
      bestG = 158,
      bestB = 11;
    let maxScore = -1;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a < 120) continue;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const brightness = (r + g + b) / 3;

      if (brightness < 38 || brightness > 235) continue;

      const delta = max - min;
      const sat = max === 0 ? 0 : delta / max;
      const score = sat * 2.2 + brightness / 255;

      if (score > maxScore) {
        maxScore = score;
        bestR = r;
        bestG = g;
        bestB = b;
      }
    }

    if (maxScore < 0) return fallback;

    const hex = `#${((1 << 24) + (bestR << 16) + (bestG << 8) + bestB).toString(16).slice(1)}`;
    const glowRgba = `rgba(${bestR}, ${bestG}, ${bestB}, 0.72)`;
    const borderColor = hex;

    return {
      accentColor: hex,
      secondaryGold: fallback.secondaryGold,
      glowRgba,
      bgGrad: `linear-gradient(180deg, rgba(${Math.round(bestR * 0.35)}, ${Math.round(bestG * 0.35)}, ${Math.round(bestB * 0.35)}, 0.95) 0%, rgba(${Math.round(bestR * 0.12)}, ${Math.round(bestG * 0.12)}, ${Math.round(bestB * 0.12)}, 0.98) 52%, #07090E 100%)`,
      borderColor,
      wingsGradStart: hex,
      wingsGradEnd: fallback.wingsGradEnd,
      wingsCoreGem: fallback.wingsCoreGem,
    };
  } catch {
    return fallback;
  }
}

/**
 * Auto-generates matching Circular Badge for Card 1 (VIP Title)
 */
export async function generateCircularBadgeGraphic(
  emblemPngUrl: string,
  accentColor: string,
  secondaryGold: string,
  tier: number
): Promise<string> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return emblemPngUrl;

    const cx = 128;
    const cy = 128;

    // 1. Outer radiant glow
    const outerGlow = ctx.createRadialGradient(cx, cy, 70, cx, cy, 126);
    outerGlow.addColorStop(0, `${accentColor}33`);
    outerGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    // 2. Gold laurel wreath ring background
    const goldGrad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
    goldGrad.addColorStop(0, '#FFFBEB');
    goldGrad.addColorStop(0.3, secondaryGold || '#FDE047');
    goldGrad.addColorStop(0.7, accentColor || '#F59E0B');
    goldGrad.addColorStop(1, '#78350F');

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Inner dark disc
    const innerDisc = ctx.createRadialGradient(cx, cy, 10, cx, cy, 104);
    innerDisc.addColorStop(0, '#1E293B');
    innerDisc.addColorStop(0.8, '#0B0F19');
    innerDisc.addColorStop(1, '#05070C');
    ctx.fillStyle = innerDisc;
    ctx.beginPath();
    ctx.arc(cx, cy, 104, 0, Math.PI * 2);
    ctx.fill();

    // 4. Inner gold thin rim
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Center emblem
    const emblemImg = await loadImage(emblemPngUrl);
    ctx.drawImage(emblemImg, 42, 38, 172, 172);

    // 6. Bottom tier ribbon label
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = secondaryGold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 36, cy + 86, 72, 22, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = secondaryGold;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`VIP ${tier}`, cx, cy + 98);

    return canvas.toDataURL('image/png');
  } catch {
    return emblemPngUrl;
  }
}

/**
 * Auto-generates matching Avatar Frame Graphic for Card 2 (Exclusive Frame)
 */
export async function generateAvatarFrameGraphic(
  emblemPngUrl: string,
  accentColor: string,
  secondaryGold: string,
  _tier: number
): Promise<string> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return emblemPngUrl;

    const cx = 128;
    const cy = 128;

    // Outer circular frame ring (transparent center for avatar)
    const goldGrad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
    goldGrad.addColorStop(0, '#FFFBEB');
    goldGrad.addColorStop(0.4, secondaryGold || '#FDE047');
    goldGrad.addColorStop(0.8, accentColor || '#F59E0B');
    goldGrad.addColorStop(1, '#92400E');

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 102, 0, Math.PI * 2);
    ctx.stroke();

    // Inner accent rim
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 95, 0, Math.PI * 2);
    ctx.stroke();

    // Sweeping wings left & right of avatar frame
    ctx.fillStyle = goldGrad;
    // Left wing feather accents
    ctx.beginPath();
    ctx.ellipse(36, cy - 16, 26, 10, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(32, cy + 14, 24, 9, Math.PI / 5, 0, Math.PI * 2);
    ctx.fill();

    // Right wing feather accents
    ctx.beginPath();
    ctx.ellipse(220, cy - 16, 26, 10, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(224, cy + 14, 24, 9, -Math.PI / 5, 0, Math.PI * 2);
    ctx.fill();

    // Center crest crestlet on top of frame
    const emblemImg = await loadImage(emblemPngUrl);
    ctx.drawImage(emblemImg, cx - 34, 4, 68, 68);

    return canvas.toDataURL('image/png');
  } catch {
    return emblemPngUrl;
  }
}

/**
 * Auto-generates matching Chat Bubble Graphic for Card 3 (Chat Bubble)
 */
export async function generateChatBubbleGraphic(
  emblemPngUrl: string,
  accentColor: string,
  secondaryGold: string,
  tier: number
): Promise<string> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return emblemPngUrl;

    // Luxury chat bubble body
    const x = 14;
    const y = 14;
    const w = 246;
    const h = 120;
    const r = 18;

    // Gradient background for chat bubble
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, '#1E293B');
    bgGrad.addColorStop(0.5, '#0F172A');
    bgGrad.addColorStop(1, '#090D16');
    ctx.fillStyle = bgGrad;

    const goldGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    goldGrad.addColorStop(0, '#FFFBEB');
    goldGrad.addColorStop(0.3, secondaryGold || '#FDE047');
    goldGrad.addColorStop(0.7, accentColor || '#F59E0B');
    goldGrad.addColorStop(1, '#78350F');
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    // Chat tail
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = secondaryGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 28, y + h);
    ctx.lineTo(x + 16, y + h + 16);
    ctx.lineTo(x + 44, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mini Crest watermark on upper right
    const emblemImg = await loadImage(emblemPngUrl);
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(emblemImg, x + w - 46, y + 8, 38, 38);
    ctx.restore();

    // Bubble text preview
    ctx.fillStyle = secondaryGold;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`VIP ${tier} Noble`, x + 16, y + 32);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '11px sans-serif';
    ctx.fillText('Hello, Noble VIP! Welcome to Live Party.', x + 16, y + 54);

    return canvas.toDataURL('image/png');
  } catch {
    return emblemPngUrl;
  }
}

/**
 * One-Click Master Combo Pipeline:
 * Coordinates dynamic chroma key, cropping, palette extraction,
 * and privilege asset generation in a single call.
 */
export async function executeMasterComboPipeline(
  imageSrc: string,
  tier: number
): Promise<AutoMappedComboResult> {
  // 1. Dynamic Chroma-Key & Auto-Crop
  const heroCrestUrl = await autoChromaKeyAndCrop(imageSrc);

  // 2. Palette Extraction
  const palette = await extractVipThemePalette(heroCrestUrl, tier);

  // 3. Auto-generate matching Privilege Card graphics
  const [circularBadgeUrl, avatarFrameUrl, chatBubbleUrl] = await Promise.all([
    generateCircularBadgeGraphic(heroCrestUrl, palette.accentColor, palette.secondaryGold, tier),
    generateAvatarFrameGraphic(heroCrestUrl, palette.accentColor, palette.secondaryGold, tier),
    generateChatBubbleGraphic(heroCrestUrl, palette.accentColor, palette.secondaryGold, tier),
  ]);

  return {
    heroCrestUrl,
    circularBadgeUrl,
    avatarFrameUrl,
    chatBubbleUrl,
    palette,
  };
}
