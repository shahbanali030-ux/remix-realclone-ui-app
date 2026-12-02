const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function walk(dir) {
  let out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full.includes(path.join('public', 'assets', 'aistudio'))) continue;
      out.push(...walk(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

const HERO_JPG_PATTERNS = [
  'palace_blue_bg',
  'palace_gold_bg',
  'palace_pink_bg',
  'disco_stage_header_4k',
  'cheery_star_king_login',
  'vip_lv10_rose_wing_banner',
];

function getMaxPngWidth(base) {
  if (/^arch_(blue|gold|pink)\.png$/i.test(base)) return 760;
  if (/^vip_arch_wings_banner/i.test(base)) return 560;
  if (/^frame_(sq|circ).*top1\.png$/i.test(base)) return 480;
  if (/^vip_(crest|frame)_[0-9]+\.png$/i.test(base)) return 360;
  if (/^vip_(title|bubble)_[0-9]+/i.test(base)) return 380;
  return 360;
}

function shouldCreateWebpCompanion(filePath) {
  const base = path.basename(filePath);
  if (/^(test_|ref_|banners_section|vip_title_2_blank|vip_arch_wings_banner_[0-9]+_hd)/i.test(base)) {
    return false;
  }
  return (
    filePath.startsWith(path.join('src', 'assets', 'vip_system')) ||
    filePath.startsWith(path.join('src', 'assets', 'ranking_system')) ||
    filePath.startsWith('public')
  );
}

const files = [...walk('src/assets'), ...walk('public')].filter((f) =>
  /\.(jpg|jpeg|png)$/i.test(f)
);

let totalBefore = 0;
let totalAfter = 0;
let webpTotal = 0;
let webpCount = 0;

for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  const base = path.basename(file);
  const beforeSize = fs.statSync(file).size;
  totalBefore += beforeSize;

  const tmpFile = `${file}.opt${ext}`;

  try {
    if (ext === '.jpg' || ext === '.jpeg') {
      const isHero = HERO_JPG_PATTERNS.some((p) => base.includes(p));
      const maxDim = isHero ? '760x760>' : '440x440>';
      const quality = isHero ? '83' : '84';

      execFileSync('convert', [
        file,
        '-resize',
        maxDim,
        '-sampling-factor',
        '4:2:0',
        '-strip',
        '-interlace',
        'none',
        '-quality',
        quality,
        tmpFile,
      ]);

      const newSize = fs.statSync(tmpFile).size;
      if (newSize > 0 && newSize < beforeSize) {
        fs.renameSync(tmpFile, file);
      } else if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    } else if (ext === '.png') {
      const maxW = getMaxPngWidth(base);
      execFileSync('convert', [
        file,
        '-resize',
        `${maxW}x${maxW}>`,
        '-strip',
        '-define',
        'png:compression-level=9',
        '-define',
        'png:compression-filter=5',
        tmpFile,
      ]);

      const newSize = fs.statSync(tmpFile).size;
      if (newSize > 0 && newSize < beforeSize) {
        fs.renameSync(tmpFile, file);
      } else if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }

      if (shouldCreateWebpCompanion(file)) {
        const webpPath = file.replace(/\.png$/i, '.webp');
        execFileSync('ffmpeg', [
          '-y',
          '-loglevel',
          'error',
          '-i',
          file,
          '-c:v',
          'libwebp',
          '-lossless',
          '0',
          '-q:v',
          '89',
          '-compression_level',
          '6',
          webpPath,
        ]);
        if (fs.existsSync(webpPath)) {
          webpTotal += fs.statSync(webpPath).size;
          webpCount++;
        }
      }
    }
  } catch (err) {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    console.error(`Failed on ${file}:`, err.message);
  }

  totalAfter += fs.statSync(file).size;
}

console.log(
  `Optimized ${files.length} files: ${(totalBefore / 1024 / 1024).toFixed(2)} MB -> ${(
    totalAfter /
    1024 /
    1024
  ).toFixed(2)} MB`
);
console.log(
  `Generated ${webpCount} TrueColorAlpha WebP companions totaling ${(
    webpTotal /
    1024 /
    1024
  ).toFixed(2)} MB`
);
