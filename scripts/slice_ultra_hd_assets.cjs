const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const srcImg = 'src/assets/images/pinterest_vip_original_1020.jpg';
const outDir = 'src/assets/vip_system';

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

console.log('--- Starting Ultra-HD Slicing with High Sharpness and Crisp Alpha ---');

// Helper to run convert with Lanczos upscale, clean luminance-based alpha mask, and unsharp sharpening
function sliceAsset(box, targetFile, options = {}) {
  const resizePercent = options.resize || 250;
  const threshold = options.threshold || 20;
  const target = path.join(outDir, targetFile);

  // Command:
  // 1. Crop from source
  // 2. High-quality 250% Lanczos upscale
  // 3. Alpha mask based on luminance thresholding (smooth level) to wipe dark background perfectly without edge halo
  // 4. Unsharp mask for crystal clear details
  const cmd = `convert "${srcImg}" -crop ${box} +repage -filter Lanczos -resize ${resizePercent}% -alpha off \\( +clone -colorspace Gray -threshold ${threshold}% -blur 0x1.2 -level 15%,85% \\) -compose CopyOpacity -composite -unsharp 0x1+1.5+0.02 "${target}"`;
  
  execSync(cmd);
  console.log(`✓ Generated ${targetFile}`);
}

// 1. Royal Arch / Wings Border Banners ("border wala bainer")
console.log('\n[1/5] Slicing Royal Wings / Arch Border Banners...');
sliceAsset('252x85+0+885', 'vip_arch_wings_banner_1.png', { resize: 300, threshold: 20 });
sliceAsset('270x95+248+870', 'vip_arch_wings_banner_2.png', { resize: 300, threshold: 20 });

// 2. Eight HD Avatar Frames
console.log('\n[2/5] Slicing 8 Avatar Frames...');
const frames = [
  { id: 1, name: 'vip_frame_1.png', box: '235x215+12+4' },
  { id: 2, name: 'vip_frame_2.png', box: '235x215+264+4' },
  { id: 3, name: 'vip_frame_3.png', box: '235x215+518+4' },
  { id: 4, name: 'vip_frame_4.png', box: '235x215+768+4' },
  { id: 5, name: 'vip_frame_5.png', box: '235x220+14+228' },
  { id: 6, name: 'vip_frame_6.png', box: '235x220+264+228' },
  { id: 7, name: 'vip_frame_7.png', box: '235x220+768+228' }, // Col 4 is SVIP7
  { id: 8, name: 'vip_frame_8.png', box: '235x220+518+228' }, // Col 3 is SVIP8
];

frames.forEach(f => {
  sliceAsset(f.box, f.name, { resize: 250, threshold: 20 });
});

// 3. Eight HD Animal Crest Emblems
console.log('\n[3/5] Slicing 8 Animal Crest Emblems...');
const crests = [
  { id: 1, name: 'vip_crest_1.png', box: '205x205+535+870' },
  { id: 2, name: 'vip_crest_2.png', box: '230x230+775+860' },
  { id: 3, name: 'vip_crest_3.png', box: '210x215+32+1080' },
  { id: 4, name: 'vip_crest_4.png', box: '215x215+276+1080' },
  { id: 5, name: 'vip_crest_5.png', box: '220x220+530+1080' },
  { id: 6, name: 'vip_crest_6.png', box: '225x225+775+1080' },
  { id: 7, name: 'vip_crest_7.png', box: '215x215+25+1295' },
  { id: 8, name: 'vip_crest_8.png', box: '215x215+275+1295' },
];

crests.forEach(c => {
  sliceAsset(c.box, c.name, { resize: 250, threshold: 20 });
});

// 4. Eight HD Chat Bubbles
console.log('\n[4/5] Slicing 8 Chat Bubbles...');
const bubbles = [
  { id: 1, name: 'vip_bubble_1.png', box: '225x75+14+510' },
  { id: 2, name: 'vip_bubble_2.png', box: '225x75+264+510' },
  { id: 3, name: 'vip_bubble_3.png', box: '225x75+518+510' },
  { id: 4, name: 'vip_bubble_4.png', box: '225x75+768+510' },
  { id: 5, name: 'vip_bubble_5.png', box: '225x75+14+718' },
  { id: 6, name: 'vip_bubble_6.png', box: '225x75+264+718' },
  { id: 7, name: 'vip_bubble_7.png', box: '225x75+518+718' },
  { id: 8, name: 'vip_bubble_8.png', box: '225x75+768+718' },
];

bubbles.forEach(b => {
  sliceAsset(b.box, b.name, { resize: 250, threshold: 20 });
});

// 5. Eight HD Title Badges
console.log('\n[5/5] Slicing 8 Title Badges...');
const titles = [
  { id: 1, name: 'vip_title_1.png', box: '255x92+765+1555' },
  { id: 3, name: 'vip_title_3.png', box: '255x90+505+1360' },
  { id: 4, name: 'vip_title_4.png', box: '255x92+0+1745' },
  { id: 5, name: 'vip_title_5.png', box: '255x90+760+1360' },
  { id: 6, name: 'vip_title_6.png', box: '255x92+0+1555' },
  { id: 7, name: 'vip_title_7.png', box: '255x92+252+1555' },
  { id: 8, name: 'vip_title_8.png', box: '255x92+505+1555' },
];

titles.forEach(t => {
  sliceAsset(t.box, t.name, { resize: 250, threshold: 20 });
});

// Synthesize Title 2 (SVIP2) with Fire Eagle crest on Amber-Gold pill
const title2Target = path.join(outDir, 'vip_title_2.png');
const title4File = path.join(outDir, 'vip_title_4.png');
const crest2File = path.join(outDir, 'vip_crest_2.png');

try {
  const cloneCmd = `convert "${title4File}" -crop 480x230+160+0 +repage /tmp/pill_body_hd.png && convert -size 637x230 xc:none /tmp/pill_body_hd.png -geometry +160+0 -composite \\( "${crest2File}" -resize 200x200 \\) -geometry +0+15 -composite "${title2Target}"`;
  execSync(cloneCmd);
  console.log('✓ Synthesized VIP 2 title in Ultra-HD');
} catch (e) {
  fs.copyFileSync(title4File, title2Target);
}

console.log('\n=== ALL ASSETS RE-SLICED IN ULTRA-HD WITH CRYSTAL CLARITY ===');
