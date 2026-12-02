const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const srcDir = '/tmp/ranking_refs';
const outDir = path.join(process.cwd(), 'src/assets/ranking_system');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const dailyImg = path.join(srcDir, 'daily.jpg');
const weeklyImg = path.join(srcDir, 'weekly.jpg');
const monthlyImg = path.join(srcDir, 'monthly.jpg');

function run(cmd) {
  execSync(cmd, { stdio: 'inherit' });
}

console.log('=== [1/5] Generating Seamless Spotless HD Palace Staircase Backdrops ===');

/**
 * Builds a 1080x960 spotless, seamless, symmetrical palace backdrop:
 * - Left side x:0..175 stays 100% original razor-sharp balustrades, columns & palace arches
 * - Upper hall x:165..540 smoothly extends x:125..170 with explicit left->right Barycentric alpha ramp (0 at x=165 -> 100% opaque by x=255..540, ZERO ghost text/avatars!)
 * - Central staircase y:460..795, x:205..540 samples PURE unobstructed horizontal steps from y:590..785, x:205..285 (below wings, left of text!) so crisp horizontal steps run cleanly across the middle!
 * - Mirrors clean 540px left half -> 1080px so right-side "Local v" pill & top-right gift icon never exist!
 */
function buildCleanPalace(srcFile, outName, opts = {}) {
  const {
    upperSampleX = 122,
    upperSampleW = 46,
    upperStartX = 162,
    stepSrcX = 205,
    stepSrcY = 592,
    stepSrcW = 76,
    stepSrcH = 190,
    stairStartX = 205,
    stairSplitY = 465,
  } = opts;

  const outPath = path.join(outDir, outName);
  const pfx = `/tmp/v4_${outName.replace(/\W+/g, '_')}`;

  // 1. Clean upper-left half (540x795+0+0)
  run(`convert "${srcFile}" -crop 540x795+0+0 +repage "${pfx}_left.png"`);

  // 2A. Upper hall fill for x:upperStartX..540 (100% opaque from x = upperStartX+85 to 540!)
  const upperFillW = 540 - upperStartX;
  run(
    `convert "${pfx}_left.png" -crop ${upperSampleW}x795+${upperSampleX}+0 +repage ` +
      `-filter Lanczos -resize ${upperFillW}x795! -blur 24x4 "${pfx}_upper_fill.png"`
  );
  // Explicit left(black=0) -> right(white=100%) ramp reaching 100% BEFORE x=206 (so zero capsule border ever shows!)
  const rampPx = Math.max(36, 204 - upperStartX);
  run(
    `convert -size ${upperFillW}x795 xc: -sparse-color Barycentric "0,0 black ${rampPx},0 white" "${pfx}_upper_hmask.png"`
  );
  run(
    `convert "${pfx}_upper_fill.png" "${pfx}_upper_hmask.png" -alpha off -compose CopyOpacity -composite "${pfx}_upper_masked.png"`
  );
  run(
    `convert "${pfx}_left.png" "${pfx}_upper_masked.png" -geometry +${upperStartX}+0 -compose Over -composite "${pfx}_with_upper.png"`
  );

  // 2B. Pure horizontal staircase steps (sampled from unobstructed steps!)
  const stairH = 795 - stairSplitY;
  const stairFillW = 540 - stairStartX;
  run(
    `convert "${pfx}_left.png" -crop ${stepSrcW}x${stepSrcH}+${stepSrcX}+${stepSrcY} +repage ` +
      `-filter Lanczos -resize ${stairFillW}x${stairH}! -blur 22x0.8 "${pfx}_stair_fill.png"`
  );
  run(
    `convert -size ${stairFillW}x${stairH} xc: -sparse-color Barycentric "0,0 black 68,0 white" "${pfx}_stair_hmask.png"`
  );
  run(
    `convert -size ${stairFillW}x${stairH} xc: -sparse-color Barycentric "0,0 black 0,65 white" "${pfx}_stair_vmask.png"`
  );
  run(
    `convert "${pfx}_stair_hmask.png" "${pfx}_stair_vmask.png" -compose Multiply -composite "${pfx}_stair_mask.png"`
  );
  run(
    `convert "${pfx}_stair_fill.png" "${pfx}_stair_mask.png" -alpha off -compose CopyOpacity -composite "${pfx}_stair_masked.png"`
  );
  run(
    `convert "${pfx}_with_upper.png" "${pfx}_stair_masked.png" -geometry +${stairStartX}+${stairSplitY} -compose Over -composite "${pfx}_half_clean.png"`
  );

  // 3. Mirror left 540px half -> 1080px, extend bottom to 960px pure #000000, add top header & bottom floor fades
  run(
    `convert "${pfx}_half_clean.png" \\( +clone -flop \\) +append ` +
      `-background "#000000" -gravity North -extent 1080x960 ` +
      `\\( -size 1080x108 xc:"#05070B" \\) -geometry +0+0 -compose Over -composite ` +
      `\\( -size 1080x78 gradient:"#05070B"-"rgba(5,7,11,0)" \\) -geometry +0+108 -compose Over -composite ` +
      `\\( -size 1080x170 gradient:"rgba(0,0,0,0)"-"#000000" \\) -geometry +0+625 -compose Over -composite ` +
      `-quality 94 "${outPath}"`
  );
  console.log(`✓ Created spotless seamless HD ${outName}`);
}

buildCleanPalace(dailyImg, 'palace_blue_bg.jpg', {
  upperSampleX: 112,
  upperSampleW: 40,
  upperStartX: 148,
  stepSrcX: 215,
  stepSrcY: 595,
  stepSrcW: 72,
  stepSrcH: 145,
  stairStartX: 215,
  stairSplitY: 470,
});

buildCleanPalace(weeklyImg, 'palace_gold_bg.jpg', {
  upperSampleX: 122,
  upperSampleW: 36,
  upperStartX: 152,
  stepSrcX: 205,
  stepSrcY: 625,
  stepSrcW: 80,
  stepSrcH: 145,
  stairStartX: 205,
  stairSplitY: 520,
});

buildCleanPalace(monthlyImg, 'palace_pink_bg.jpg', {
  upperSampleX: 112,
  upperSampleW: 40,
  upperStartX: 148,
  stepSrcX: 306,
  stepSrcY: 590,
  stepSrcW: 38,
  stepSrcH: 155,
  stairStartX: 235,
  stairSplitY: 475,
});

console.log('\n=== [2/5] Slicing Spotless 3D Gold Divider Arches ===');
run(`convert "${dailyImg}" -crop 1080x114+0+1262 +repage -unsharp 0x1+0.9+0.02 "${path.join(outDir, 'arch_blue.png')}"`);
run(`convert "${weeklyImg}" -crop 1080x114+0+1528 +repage -unsharp 0x1+0.9+0.02 "${path.join(outDir, 'arch_gold.png')}"`);
run(`convert "${monthlyImg}" -crop 1080x114+0+1408 +repage -unsharp 0x1+0.9+0.02 "${path.join(outDir, 'arch_pink.png')}"`);

console.log('\n=== [3/5] Slicing Spotless Gift Box, Coins, Hearts & Authentic Badges ===');

function sliceOnBlack(srcFile, cropBox, outName, thresholdPct = 10, scalePct = 200) {
  const outPath = path.join(outDir, outName);
  run(
    `convert "${srcFile}" -crop ${cropBox} +repage -filter Lanczos -resize ${scalePct}% -alpha off ` +
      `\\( +clone -colorspace Gray -threshold ${thresholdPct}% -morphology Open Disk:1.2 -blur 0x1.0 -level 15%,85% \\) ` +
      `-compose CopyOpacity -composite -trim +repage -unsharp 0x1+1.2+0.02 "${outPath}"`
  );
}

sliceOnBlack(dailyImg, '76x90+962+14', 'gift_box_top.png', 11, 200);
sliceOnBlack(dailyImg, '52x50+167+1200', 'coin_star.png', 10, 220);
sliceOnBlack(monthlyImg, '52x50+178+1332', 'heart_pink.png', 10, 220);
sliceOnBlack(dailyImg, '216x42+222+1092', 'badge_honor.png', 10, 200);
sliceOnBlack(dailyImg, '172x44+54+1150', 'badge_vip8.png', 9, 220);
sliceOnBlack(dailyImg, '168x44+600+1150', 'badge_vip7.png', 9, 220);
sliceOnBlack(weeklyImg, '148x44+730+1250', 'badge_vip4.png', 9, 220);
sliceOnBlack(dailyImg, '162x44+320+1714', 'badge_vip6.png', 16, 220);
sliceOnBlack(dailyImg, '156x44+322+2074', 'badge_vip2.png', 14, 220);

run(
  `convert "${monthlyImg}" -crop 112x112+754+900 +repage -filter Lanczos -resize 200x200! ` +
    `-unsharp 0x1+1.1+0.02 "${path.join(outDir, 'mysterious_man_avatar.png')}"`
);

console.log('\n=== [4/5] Extracting Spotless Top #1, #2, #3 Circular & Square 3D Winged Frames ===');

function buildRank1Frames() {
  run(`convert "${dailyImg}" -crop 690x360+195+285 +repage /tmp/r1_daily2.png`);
  run(`convert "${monthlyImg}" -crop 690x360+195+285 +repage /tmp/r1_monthly2.png`);
  run(`convert "${weeklyImg}" -crop 690x360+195+286 +repage /tmp/r1_weekly2.png`);

  run(`convert /tmp/r1_daily2.png -crop 124x84+283+272 +repage /tmp/r1_goldstar_bottom.png`);
  run(
    `convert -size 124x84 xc:black -fill white -draw "polygon 62,4 116,18 104,78 62,83 20,78 8,18" -blur 0x3 /tmp/r1_goldstar_mask.png`
  );
  run(
    `convert /tmp/r1_goldstar_bottom.png /tmp/r1_goldstar_mask.png -alpha off -compose CopyOpacity -composite /tmp/r1_goldstar_patched.png`
  );
  run(
    `convert /tmp/r1_weekly2.png /tmp/r1_goldstar_patched.png -geometry +283+268 -compose Over -composite /tmp/r1_weekly_clean.png`
  );

  run(
    `convert /tmp/r1_monthly2.png /tmp/r1_daily2.png -compose Difference -composite ` +
      `-colorspace Gray -negate -level 65%,94% /tmp/r1_sim_md2.png`
  );
  run(
    `convert /tmp/r1_monthly2.png /tmp/r1_weekly2.png -compose Difference -composite ` +
      `-colorspace Gray -negate -level 65%,94% /tmp/r1_sim_mw2.png`
  );
  run(
    `convert /tmp/r1_daily2.png /tmp/r1_weekly2.png -compose Difference -composite ` +
      `-colorspace Gray -negate -level 65%,94% /tmp/r1_sim_dw2.png`
  );

  // Wing polygon starts at y=16 at tips so zero countdown text touches wing tips, while difference matting carves exact feathers!
  const wingPolyLeft =
    '345,42 292,50 258,88 228,142 162,92 102,38 30,16 38,64 22,76 52,136 30,146 76,198 60,210 114,252 102,264 170,292 225,308 285,332 345,352';
  const wingPolyRight =
    '345,42 398,50 432,88 462,142 528,92 588,38 660,16 652,64 668,76 638,136 660,146 614,198 630,210 576,252 588,264 520,292 465,308 405,332 345,352';

  run(
    `convert -size 690x360 xc:black -fill white ` +
      `-draw "polygon ${wingPolyLeft}" -draw "polygon ${wingPolyRight}" ` +
      `-blur 0x3.0 /tmp/r1_outer_guard2.png`
  );

  // Charm Circular Top #1 Alpha Mask
  run(
    `convert /tmp/r1_sim_mw2.png /tmp/r1_sim_md2.png -compose Lighten -composite ` +
      `-fill white -draw "circle 345,205 345,88" -draw "circle 345,98 345,48" -draw "circle 345,306 345,346" ` +
      `/tmp/r1_outer_guard2.png -compose Multiply -composite ` +
      `-fill black -draw "circle 345,205 345,126" -morphology Open Disk:1.2 -blur 0x1.2 -level 22%,86% /tmp/r1_circ_alpha2.png`
  );

  run(
    `convert /tmp/r1_monthly2.png /tmp/r1_circ_alpha2.png -alpha off -compose CopyOpacity -composite ` +
      `-unsharp 0x1+1.0+0.02 "${path.join(outDir, 'frame_circ_top1.png')}"`
  );
  console.log('✓ Created spotless frame_circ_top1.png (Charm Pink Heart)');

  // Gift Circular Top #1 Alpha Mask (uses sim_dw2 + sim_mw2 so weekly golden pillar behind wings is cleanly removed!)
  run(
    `convert /tmp/r1_sim_mw2.png /tmp/r1_sim_dw2.png -compose Lighten -composite ` +
      `-fill white -draw "circle 345,205 345,88" -draw "circle 345,98 345,48" -draw "circle 345,306 345,346" ` +
      `/tmp/r1_outer_guard2.png -compose Multiply -composite ` +
      `-fill black -draw "circle 345,205 345,126" -morphology Open Disk:1.2 -blur 0x1.2 -level 22%,86% /tmp/r1_circ_gift_alpha.png`
  );

  run(
    `convert /tmp/r1_weekly_clean.png /tmp/r1_circ_gift_alpha.png -alpha off -compose CopyOpacity -composite ` +
      `-unsharp 0x1+1.0+0.02 "${path.join(outDir, 'frame_circ_gift_top1.png')}"`
  );
  console.log('✓ Created spotless frame_circ_gift_top1.png (Gift Gold-Red Star)');

  // Room Square Top #1 Alpha Mask
  run(
    `convert /tmp/r1_sim_md2.png /tmp/r1_sim_dw2.png -compose Lighten -composite ` +
      `-fill white -draw "roundrectangle 238,104 452,316 14,14" -draw "circle 345,96 345,46" -draw "circle 345,316 345,350" ` +
      `/tmp/r1_outer_guard2.png -compose Multiply -composite ` +
      `-fill black -draw "roundrectangle 249,115 441,303 8,8" -morphology Open Disk:1.2 -blur 0x1.2 -level 22%,86% /tmp/r1_sq_alpha2.png`
  );

  run(
    `convert /tmp/r1_daily2.png /tmp/r1_sq_alpha2.png -alpha off -compose CopyOpacity -composite ` +
      `-unsharp 0x1+1.0+0.02 "${path.join(outDir, 'frame_sq_top1.png')}"`
  );
  console.log('✓ Created spotless frame_sq_top1.png');
}

buildRank1Frames();

console.log('\n=== [5/5] V4 Spotless Seamless Assets Complete! ===');
