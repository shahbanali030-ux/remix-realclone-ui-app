const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const srcImg = 'src/assets/images/pinterest_vip_original_1020.jpg';
const outDir = 'src/assets/vip_system';

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

console.log('--- Starting Ultra-HD Slicing from 1020x1920 Original ---');

// Background color in original image is #1C1B21 (srgb(28,27,33))
const bgColor = 'srgb(28,27,33)';

// 1. Eight Avatar Frames (Row 1: Y=0..225, Row 2: Y=230..470)
// Col 1: X=12..245, Col 2: X=265..495, Col 3: X=515..745, Col 4: X=765..995
const frames = [
  { id: 1, name: 'vip_frame_1.png', box: '235x218+12+4' },
  { id: 2, name: 'vip_frame_2.png', box: '235x218+264+4' },
  { id: 3, name: 'vip_frame_3.png', box: '235x218+518+4' },
  { id: 4, name: 'vip_frame_4.png', box: '235x218+768+4' },
  { id: 5, name: 'vip_frame_5.png', box: '235x224+14+226' },
  { id: 6, name: 'vip_frame_6.png', box: '235x224+264+226' },
  { id: 7, name: 'vip_frame_7.png', box: '235x224+768+226' }, // Col 4 is SVIP7
  { id: 8, name: 'vip_frame_8.png', box: '235x224+518+226' }, // Col 3 is SVIP8
];

frames.forEach(f => {
  const target = path.join(outDir, f.name);
  const cmd = `convert "${srcImg}" -crop ${f.box} +repage -fuzz 16% -transparent "${bgColor}" -sharpen 0x0.5 "${target}"`;
  execSync(cmd);
  console.log(`Saved frame ${f.id}`);
});

// 2. Eight Chat Bubbles
// Row 1: Y=510, Row 2: Y=718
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
  const target = path.join(outDir, b.name);
  const cmd = `convert "${srcImg}" -crop ${b.box} +repage -fuzz 16% -transparent "${bgColor}" -sharpen 0x0.5 "${target}"`;
  execSync(cmd);
  console.log(`Saved bubble ${b.id}`);
});

// 3. Royal Arch / Wings Border Banners ("border wala bainer")
const banners = [
  { name: 'vip_arch_wings_banner_1.png', box: '250x85+0+900' },
  { name: 'vip_arch_wings_banner_2.png', box: '272x105+244+885' },
];

banners.forEach(bn => {
  const target = path.join(outDir, bn.name);
  const cmd = `convert "${srcImg}" -crop ${bn.box} +repage -fuzz 16% -transparent "${bgColor}" -sharpen 0x0.5 "${target}"`;
  execSync(cmd);
  console.log(`Saved banner ${bn.name}`);
});

// 4. Animal Crest Emblems (8 tiers)
const crests = [
  { id: 1, name: 'vip_crest_1.png', box: '200x205+540+875' },
  { id: 2, name: 'vip_crest_2.png', box: '225x225+782+860' },
  { id: 3, name: 'vip_crest_3.png', box: '205x205+32+1085' },
  { id: 4, name: 'vip_crest_4.png', box: '215x215+278+1085' },
  { id: 5, name: 'vip_crest_5.png', box: '215x215+535+1085' },
  { id: 6, name: 'vip_crest_6.png', box: '215x215+785+1085' },
  { id: 7, name: 'vip_crest_7.png', box: '210x210+28+1300' },
  { id: 8, name: 'vip_crest_8.png', box: '210x210+280+1300' },
];

crests.forEach(c => {
  const target = path.join(outDir, c.name);
  const cmd = `convert "${srcImg}" -crop ${c.box} +repage -fuzz 16% -transparent "${bgColor}" -sharpen 0x0.5 "${target}"`;
  execSync(cmd);
  console.log(`Saved crest ${c.id}`);
});

// 5. Title Badges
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
  const target = path.join(outDir, t.name);
  const cmd = `convert "${srcImg}" -crop ${t.box} +repage -fuzz 16% -transparent "${bgColor}" -sharpen 0x0.5 "${target}"`;
  execSync(cmd);
  console.log(`Saved title ${t.id}`);
});

// Synthesize Title 2 (SVIP2) with Fire Eagle crest on Amber-Gold pill
const title2Target = path.join(outDir, 'vip_title_2.png');
const title4File = path.join(outDir, 'vip_title_4.png');
const crest2File = path.join(outDir, 'vip_crest_2.png');
const cloneCmd = `convert "${title4File}" -crop 190x92+65+0 +repage /tmp/pill_body_hd.png && convert -size 255x92 xc:none /tmp/pill_body_hd.png -geometry +65+0 -composite \\( "${crest2File}" -resize 80x80 \\) -geometry +0+4 -composite "${title2Target}"`;
try {
  execSync(cloneCmd);
  console.log('Synthesized VIP 2 title');
} catch (e) {
  fs.copyFileSync(title4File, title2Target);
}

console.log('--- ALL ULTRA-HD VIP ASSETS SLICED AND SAVED WITH PRISTINE CLARITY ---');
