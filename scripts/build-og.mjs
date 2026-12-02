// Rasterises each article's cover into a 1200x630 PNG for social previews.
// Runs in the Pages workflow AFTER the pages are built and BEFORE the upload, so the PNGs
// are served from the deployed site while nothing binary is ever committed to the repo.
//   node scripts/build-og.mjs
// Reads data/articles.json, so scripts/build-articles.mjs must have run first.
import {readFileSync, existsSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import sharp from 'sharp';
import {ogImageFor, ogSourceFor, DEFAULT_OG} from './og-image.mjs';

const W = 1200, H = 630;
// The site's own background, so a cover that is not 1200x630 sits on the brand colour
// instead of on white bars.
const BG = '#0d0d0f';
// A rendered PNG smaller than this is a blank or failed render, not a cover.
const MIN_BYTES = 6000;

if (!existsSync('data/articles.json')) {
  console.error('og: data/articles.json is missing - run node scripts/build-articles.mjs first');
  process.exit(1);
}
const articles = JSON.parse(readFileSync('data/articles.json', 'utf8')).filter(a => !a.draft);

// Read the size straight out of the PNG header, so a wrong size fails here rather than on
// someone's timeline.
const pngSize = file => {
  const b = readFileSync(file);
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null;
  return {width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length};
};

const problems = [];
let made = 0;
for (const a of articles) {
  const src = ogSourceFor(a), out = ogImageFor(a);
  if (!src) continue;              // no art of its own: the site default is its preview
  try {
    mkdirSync(dirname(out), {recursive: true});
    // density raises the resolution an SVG is rasterised at before it is scaled down, which
    // keeps the Arabic type in the covers crisp.
    await sharp(src, {density: 144}).resize(W, H, {fit: 'contain', background: BG})
      .png({compressionLevel: 9}).toFile(out);
    const size = pngSize(out);
    if (!size) problems.push(`${a.slug}: ${out} is not a readable PNG`);
    else if (size.width !== W || size.height !== H) problems.push(`${a.slug}: ${out} is ${size.width}x${size.height}, expected ${W}x${H}`);
    else if (size.bytes < MIN_BYTES) problems.push(`${a.slug}: ${out} is ${size.bytes} bytes, the render looks blank`);
    else { made++; console.log(`og: ${a.slug} -> ${out} (${size.width}x${size.height}, ${size.bytes} bytes) from ${src}`); }
  } catch (e) {
    problems.push(`${a.slug}: could not rasterise ${src} - ${e.message}`);
  }
}

// Every article page points at its og:image; a page must never ship pointing at nothing.
for (const a of articles) {
  const out = ogImageFor(a);
  if (!existsSync(out)) problems.push(`${a.slug}: ${out} is missing, the page would ship a dead og:image`);
}

if (problems.length) {
  for (const p of problems) console.error(`og: FAIL ${p}`);
  console.error(`og: ${problems.length} problem(s); refusing to ship broken social previews`);
  process.exit(1);
}
console.log(`og: ${made} cover(s) rasterised at ${W}x${H}; every article og:image resolves (default ${DEFAULT_OG})`);
