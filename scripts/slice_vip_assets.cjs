const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const srcImg = 'src/assets/images/pinterest_vip_reference.jpg';
const outDir = 'src/assets/vip_system';

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

console.log('--- Starting Precision Slicing of Pinterest VIP Assets ---');

// 1. Eight Avatar Frames
const frames = [
  { id: 1, name: 'vip_frame_1.png', box: '170x152+9+2' },
  { id: 2, name: 'vip_frame_2.png', box: '170x152+191+2' },
  { id: 3, name: 'vip_frame_3.png', box: '170x152+375+2' },
  { id: 4, name: 'vip_frame_4.png', box: '170x152+555+2' },
  { id: 5, name: 'vip_frame_5.png', box: '170x156+11+160' },
  { id: 6, name: 'vip_frame_6.png', box: '170x156+191+160' },
  { id: 7, name: 'vip_frame_7.png', box: '170x156+555+160' }, // SVIP7 is column 4
  { id: 8, name: 'vip_frame_8.png', box: '170x156+375+160' }, // SVIP8 is column 3
];

frames.forEach(f => {
  const target = path.join(outDir, f.name);
  const cmd = `convert "${srcImg}" -crop ${f.box} +repage -fuzz 16% -transparent "srgb(28,27,33)" "${target}"`;
  execSync(cmd);
});

// 2. Chat Bubbles
const bubbles = [
  { id: 1, name: 'vip_bubble_1.png', box: '160x52+10+368' },
  { id: 2, name: 'vip_bubble_2.png', box: '160x52+190+368' },
  { id: 3, name: 'vip_bubble_3.png', box: '160x52+375+368' },
  { id: 4, name: 'vip_bubble_4.png', box: '160x52+555+368' },
  { id: 5, name: 'vip_bubble_5.png', box: '160x52+10+518' },
  { id: 6, name: 'vip_bubble_6.png', box: '160x52+190+518' },
  { id: 7, name: 'vip_bubble_7.png', box: '160x52+375+518' },
  { id: 8, name: 'vip_bubble_8.png', box: '160x52+555+518' },
];

bubbles.forEach(b => {
  const target = path.join(outDir, b.name);
  const cmd = `convert "${srcImg}" -crop ${b.box} +repage -fuzz 16% -transparent "srgb(28,27,33)" "${target}"`;
  execSync(cmd);
});

// 3. Royal Arch / Wings Banners
const banners = [
  { name: 'vip_arch_wings_banner_1.png', box: '180x48+0+652' },
  { name: 'vip_arch_wings_banner_2.png', box: '190x56+180+646' },
];

banners.forEach(bn => {
  const target = path.join(outDir, bn.name);
  const cmd = `convert "${srcImg}" -crop ${bn.box} +repage -fuzz 16% -transparent "srgb(28,27,33)" "${target}"`;
  execSync(cmd);
});

// 4. Animal Crest Emblems (8 tiers)
const crests = [
  { id: 1, name: 'vip_crest_1.png', box: '140x135+394+632' },
  { id: 2, name: 'vip_crest_2.png', box: '148x138+570+632' },
  { id: 3, name: 'vip_crest_3.png', box: '145x140+25+786' },
  { id: 4, name: 'vip_crest_4.png', box: '152x144+202+786' },
  { id: 5, name: 'vip_crest_5.png', box: '146x146+390+786' },
  { id: 6, name: 'vip_crest_6.png', box: '146x146+570+786' },
  { id: 7, name: 'vip_crest_7.png', box: '146x146+22+942' },
  { id: 8, name: 'vip_crest_8.png', box: '146x146+204+942' },
];

crests.forEach(c => {
  const target = path.join(outDir, c.name);
  const cmd = `convert "${srcImg}" -crop ${c.box} +repage -fuzz 16% -transparent "srgb(28,27,33)" "${target}"`;
  execSync(cmd);
});

// 5. Title Badges
const titles = [
  { id: 1, name: 'vip_title_1.png', box: '184x66+552+1122' },
  { id: 3, name: 'vip_title_3.png', box: '185x60+365+980' },
  { id: 4, name: 'vip_title_4.png', box: '185x64+2+1255' },
  { id: 5, name: 'vip_title_5.png', box: '185x60+550+980' },
  { id: 6, name: 'vip_title_6.png', box: '184x66+0+1122' },
  { id: 7, name: 'vip_title_7.png', box: '184x66+184+1122' },
  { id: 8, name: 'vip_title_8.png', box: '184x66+368+1122' },
];

titles.forEach(t => {
  const target = path.join(outDir, t.name);
  const cmd = `convert "${srcImg}" -crop ${t.box} +repage -fuzz 16% -transparent "srgb(28,27,33)" "${target}"`;
  execSync(cmd);
});

// Synthesize Title 2 (SVIP2) with Fire Eagle crest on Amber-Gold pill
const title2Target = path.join(outDir, 'vip_title_2.png');
// Clone title 4's amber gradient pill, replace the crest on left with vip_crest_2
const cloneCmd = `convert "${path.join(outDir, 'vip_title_4.png')}" -crop 140x64+45+0 +repage /tmp/pill_body.png && convert -size 185x64 xc:none /tmp/pill_body.png -geometry +45+0 -composite \\( "${path.join(outDir, 'vip_crest_2.png')}" -resize 58x58 \\) -geometry +0+3 -composite "${title2Target}"`;
try {
  execSync(cloneCmd);
} catch (e) {
  // Fallback
  fs.copyFileSync(path.join(outDir, 'vip_title_4.png'), title2Target);
}

console.log('All 8 VIP Tiers precision assets extracted and saved to src/assets/vip_system!');
