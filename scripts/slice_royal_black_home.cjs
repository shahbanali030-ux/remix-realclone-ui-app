const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SRC = path.join(process.cwd(), 'public/assets/ref_home_black_target.jpg');
const OUT_DIR = path.join(process.cwd(), 'public/assets/home_royal_black');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

const W = 1080;
const H = 2213;
const srcRgb = execSync(`convert "${SRC}" -depth 8 rgb:-`, {
  maxBuffer: 32 * 1024 * 1024,
});

function saveRgbaToWebp(rgbaBuf, w, h, filename, quality = 94) {
  const outPath = path.join(OUT_DIR, filename);
  execSync(
    `convert -size ${w}x${h} -depth 8 rgba:- -quality ${quality} "${outPath}"`,
    { input: rgbaBuf, maxBuffer: 32 * 1024 * 1024 }
  );
  console.log(`✓ Saved ${filename} (${w}x${h})`);
}

/**
 * Extracts sub-rect [x0..x0+w-1, y0..y0+h-1] and flood-fills exterior white/light background
 * from all 4 edges with smooth anti-aliased de-fringing so it sits cleanly on #000000 black!
 */
function cropWithWhiteExteriorRemoved(x0, y0, w, h, whiteThresh = 228) {
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * W + (x0 + x)) * 3;
      const di = (y * w + x) * 4;
      rgba[di] = srcRgb[si];
      rgba[di + 1] = srcRgb[si + 1];
      rgba[di + 2] = srcRgb[si + 2];
      rgba[di + 3] = 255;
    }
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;

  function isBgLike(x, y) {
    const di = (y * w + x) * 4;
    const r = rgba[di];
    const g = rgba[di + 1];
    const b = rgba[di + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    // White or very pale near-white neutral background
    return minC >= whiteThresh && sat <= 36;
  }

  function pushSeed(x, y) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBgLike(x, y)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  }

  for (let x = 0; x < w; x++) {
    pushSeed(x, 0);
    pushSeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushSeed(0, y);
    pushSeed(w - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % w;
    const y = (idx / w) | 0;
    rgba[idx * 4 + 3] = 0;

    if (x > 0) pushSeed(x - 1, y);
    if (x + 1 < w) pushSeed(x + 1, y);
    if (y > 0) pushSeed(x, y - 1);
    if (y + 1 < h) pushSeed(x, y + 1);
  }

  // 2-pixel soft edge de-fringing & white-halo decontamination for #000000 black background
  const alphaCopy = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alphaCopy[i] = rgba[i * 4 + 3];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (alphaCopy[idx] === 0) continue;

      let touchingZero = false;
      let nearZero = false;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h || alphaCopy[ny * w + nx] === 0) {
            nearZero = true;
            if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) touchingZero = true;
          }
        }
      }

      if (nearZero) {
        const di = idx * 4;
        const r = rgba[di];
        const g = rgba[di + 1];
        const b = rgba[di + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        // If edge pixel is pale/white fringe, attenuate alpha and pull white spill out of RGB
        if (lum > 205 && sat < 45) {
          const factor = touchingZero
            ? Math.max(0, Math.min(1, (242 - lum) / 45))
            : Math.max(0.25, Math.min(1, (248 - lum) / 40));
          rgba[di + 3] = Math.round(rgba[di + 3] * factor);
          // Decontaminate white spill
          rgba[di] = Math.round(r * 0.72);
          rgba[di + 1] = Math.round(g * 0.72);
          rgba[di + 2] = Math.round(b * 0.72);
        } else if (touchingZero) {
          rgba[di + 3] = Math.round(rgba[di + 3] * 0.88);
        }
      }
    }
  }

  return rgba;
}

// 1. TOP EMERALD-GOLD LANTERN ARCH HEADER (1080 x 216) -> Melts into #000000 black!
{
  const h = 216;
  const rgba = Buffer.alloc(W * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < W; x++) {
      let sampleX = x;
      // Cleanly erase baked "Mine | Party | Events" text (x:34..605, y:82..192) & 3 right icons (x:748..1056, y:76..178)
      // while preserving top lanterns (y < 76) and far-left/far-right golden arch corners!
      const inLeftNavText = y >= 78 && y <= 194 && x >= 28 && x <= 612;
      const inRightIcons =
        y >= 74 &&
        y <= 182 &&
        x >= 742 &&
        x <= 1058 &&
        !(x > 992 && y < 96);

      const siOrig = (y * W + x) * 3;
      let r = srcRgb[siOrig];
      let g = srcRgb[siOrig + 1];
      let b = srcRgb[siOrig + 2];

      if (inLeftNavText || inRightIcons) {
        const cleanX = 622 + ((x * 5 + y * 3) % 108);
        const siClean = (y * W + cleanX) * 3;
        let edgeDist = 99;
        if (inLeftNavText) {
          edgeDist = Math.min(y - 78, 194 - y, x - 28, 612 - x);
        } else {
          edgeDist = Math.min(y - 74, 182 - y, x - 742, 1058 - x);
        }
        const blend = Math.max(0, Math.min(1, edgeDist / 12));
        r = Math.round(r * (1 - blend) + srcRgb[siClean] * blend);
        g = Math.round(g * (1 - blend) + srcRgb[siClean + 1] * blend);
        b = Math.round(b * (1 - blend) + srcRgb[siClean + 2] * blend);
      }

      // Fade smoothly to transparent (0 alpha) between y=118 and y=212 so #000000 black shows cleanly underneath
      let alpha = 255;
      if (y > 118) {
        const t = Math.min(1, (y - 118) / (210 - 118));
        const smooth = 1 - t * t * (3 - 2 * t);
        alpha = Math.round(255 * smooth);
        const darken = 0.35 + 0.65 * smooth;
        r = Math.round(r * darken * 0.78);
        g = Math.round(g * darken * 0.92);
        b = Math.round(b * darken * 0.9);
      }

      const di = (y * W + x) * 4;
      rgba[di] = r;
      rgba[di + 1] = g;
      rgba[di + 2] = b;
      rgba[di + 3] = alpha;
    }
  }
  saveRgbaToWebp(rgba, W, h, 'top_emerald_lantern_header.webp', 94);
}

// 2. TOP-RIGHT 3 3D HEADER ICONS (Chest, Search, House) keyed from local teal bg
function sliceHeaderIcon(x0, y0, w, h, filename) {
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const bgI = ((y0 + y) * W + 680) * 3;
    const bgR = srcRgb[bgI];
    const bgG = srcRgb[bgI + 1];
    const bgB = srcRgb[bgI + 2];
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * W + (x0 + x)) * 3;
      const r = srcRgb[si];
      const g = srcRgb[si + 1];
      const b = srcRgb[si + 2];
      const dist =
        Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
      let a = 255;
      if (dist < 28) a = 0;
      else if (dist < 58) a = Math.round(((dist - 28) / 30) * 255);

      const di = (y * w + x) * 4;
      rgba[di] = r;
      rgba[di + 1] = g;
      rgba[di + 2] = b;
      rgba[di + 3] = a;
    }
  }
  saveRgbaToWebp(rgba, w, h, filename, 95);
}
sliceHeaderIcon(752, 82, 82, 82, 'icon_header_chest.webp');
sliceHeaderIcon(866, 82, 78, 82, 'icon_header_search.webp');
sliceHeaderIcon(966, 80, 88, 84, 'icon_header_house.webp');

// 3. HERO BANNER ("Inviting friends can get $100 at most", 1014 x 303) with rounded-rect alpha mask
{
  const bx0 = 33, by0 = 222, bw = 1014, bh = 303, rx = 34;
  const rgba = Buffer.alloc(bw * bh * 4);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const si = ((by0 + y) * W + (bx0 + x)) * 3;
      const di = (y * bw + x) * 4;
      rgba[di] = srcRgb[si];
      rgba[di + 1] = srcRgb[si + 1];
      rgba[di + 2] = srcRgb[si + 2];

      const qx = Math.max(0, Math.max(rx - x, x - (bw - 1 - rx)));
      const qy = Math.max(0, Math.max(rx - y, y - (bh - 1 - rx)));
      const dist = Math.hypot(qx, qy) - rx;
      let a = 255;
      if (dist > 0.6) a = 0;
      else if (dist > -1.2) a = Math.round(((0.6 - dist) / 1.8) * 255);
      rgba[di + 3] = a;
    }
  }
  saveRgbaToWebp(rgba, bw, bh, 'hero_invite_100_banner.webp', 94);
}

// 4. THREE ROYAL 3D GOLDEN PALACE PODIUM STAGE CARDS (Exterior white -> alpha=0!)
saveRgbaToWebp(
  cropWithWhiteExteriorRemoved(28, 540, 332, 327, 224),
  332,
  327,
  'stage_room_ranking.webp',
  95
);
saveRgbaToWebp(
  cropWithWhiteExteriorRemoved(369, 540, 332, 327, 224),
  332,
  327,
  'stage_cp_ranking.webp',
  95
);
saveRgbaToWebp(
  cropWithWhiteExteriorRemoved(709, 540, 334, 327, 224),
  334,
  327,
  'stage_family_ranking.webp',
  95
);

// 5. TWO ORNATE GEM-STUDDED FILTER PLAQUES (Popular & New, exterior white -> alpha=0!)
saveRgbaToWebp(
  cropWithWhiteExteriorRemoved(32, 901, 334, 92, 226),
  334,
  92,
  'plaque_popular.webp',
  95
);
saveRgbaToWebp(
  cropWithWhiteExteriorRemoved(380, 901, 224, 92, 226),
  224,
  92,
  'plaque_new.webp',
  95
);

// 6. RANK #1 GOLD DRAGON/PHOENIX WINGED FRAME & RANK #2 ICE-SAPPHIRE CRYSTAL WINGED FRAME
function buildRankedRoomFrameOverlay(x0, y0, w, h, filename) {
  const rgba = cropWithWhiteExteriorRemoved(x0, y0, w, h, 232);
  const cx = Math.round(w / 2);

  // Clean inner aperture right up to the inner sculpted gold/sapphire bevel so zero old poster pixels remain!
  const inX0 = 40;
  const inX1 = w - 40;
  const inY0 = 58;
  const inY1 = h - 34; // 514
  const cornerR = 24;

  for (let y = inY0 - 4; y <= inY1 + 4; y++) {
    for (let x = inX0 - 4; x <= inX1 + 4; x++) {
      // Protect top #1 / #2 winged medallion crest (cx, cy=56, rx=66, ry=46)
      const topCrestDist = Math.hypot((x - cx) / 66, (y - 56) / 46);
      if (topCrestDist <= 1.0) continue;

      // Protect bottom center winged gem (cx, cy=520, rx=62, ry=26)
      const botGemDist = Math.hypot((x - cx) / 62, (y - 520) / 26);
      if (botGemDist <= 1.0) continue;

      const qx = Math.max(0, Math.max(inX0 + cornerR - x, x - (inX1 - cornerR)));
      const qy = Math.max(0, Math.max(inY0 + cornerR - y, y - (inY1 - cornerR)));
      let sdf;
      if (x >= inX0 + cornerR && x <= inX1 - cornerR && y >= inY0 + cornerR && y <= inY1 - cornerR) {
        sdf = -Math.min(x - inX0, inX1 - x, y - inY0, inY1 - y);
      } else if (x < inX0 || x > inX1 || y < inY0 || y > inY1) {
        sdf = Math.hypot(
          Math.max(0, inX0 - x, x - inX1),
          Math.max(0, inY0 - y, y - inY1)
        );
      } else {
        sdf = Math.hypot(qx, qy) - cornerR;
      }

      let crestProtect = 0;
      if (topCrestDist < 1.1) {
        crestProtect = Math.max(crestProtect, (1.1 - topCrestDist) / 0.1);
      }
      if (botGemDist < 1.12) {
        crestProtect = Math.max(crestProtect, (1.12 - botGemDist) / 0.12);
      }

      if (sdf < 0) {
        const borderFade = Math.max(0, Math.min(1, (sdf + 4) / 4));
        const finalKeep = Math.max(borderFade, crestProtect);
        const di = (y * w + x) * 4;
        rgba[di + 3] = Math.round(rgba[di + 3] * finalKeep);
      }
    }
  }

  saveRgbaToWebp(rgba, w, h, filename, 95);
}

buildRankedRoomFrameOverlay(16, 1012, 524, 548, 'room_frame_rank1_gold.webp');
buildRankedRoomFrameOverlay(540, 1012, 534, 548, 'room_frame_rank2_blue.webp');

// 7. BOTTOM 5-TAB EMERALD-TEAL & GOLD PALACE NAVIGATION BAR (1080 x 231)
{
  const ny0 = 1982;
  const nh = H - ny0; // 231
  const rgba = Buffer.alloc(W * nh * 4);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < W; x++) {
      const si = ((ny0 + y) * W + x) * 3;
      const di = (y * W + x) * 4;
      rgba[di] = srcRgb[si];
      rgba[di + 1] = srcRgb[si + 1];
      rgba[di + 2] = srcRgb[si + 2];
      rgba[di + 3] = 255;
    }
  }
  saveRgbaToWebp(rgba, W, nh, 'bottom_emerald_nav_strip.webp', 95);

  // Also slice clean individual 5 icons (y: 1990..2138) so we can highlight whichever tab is active!
  const tabCenters = [108, 324, 540, 756, 972];
  const tabNames = ['party', 'discover', 'family', 'message', 'me'];
  tabCenters.forEach((cx, idx) => {
    const iw = 152, ih = 148;
    const ix0 = cx - iw / 2;
    const iy0 = 1988;
    const iconRgba = Buffer.alloc(iw * ih * 4);
    for (let y = 0; y < ih; y++) {
      // Sample clean teal nav bg between icons at x=216
      const bgI = ((iy0 + y) * W + 216) * 3;
      const bgR = srcRgb[bgI], bgG = srcRgb[bgI + 1], bgB = srcRgb[bgI + 2];
      for (let x = 0; x < iw; x++) {
        const si = ((iy0 + y) * W + (ix0 + x)) * 3;
        const r = srcRgb[si], g = srcRgb[si + 1], b = srcRgb[si + 2];
        const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        let a = 255;
        if (dist < 24) a = 0;
        else if (dist < 52) a = Math.round(((dist - 24) / 28) * 255);
        const di = (y * iw + x) * 4;
        iconRgba[di] = r;
        iconRgba[di + 1] = g;
        iconRgba[di + 2] = b;
        iconRgba[di + 3] = a;
      }
    }
    saveRgbaToWebp(iconRgba, iw, ih, `nav_icon_${tabNames[idx]}.webp`, 95);
  });
}

console.log('=== ALL ROYAL BLACK HOME ASSETS GENERATED SUCCESSFULLY ===');
