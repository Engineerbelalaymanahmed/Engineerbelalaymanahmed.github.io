// Builds the site-wide social preview (1200x630) from the current identity files, so a
// stale portrait or an old logo can never be served from a committed preview file again.
//   node scripts/build-og-site.mjs
// Written at deploy time, like the article previews: nothing binary is committed.
import sharp from 'sharp';
import {mkdirSync, existsSync} from 'node:fs';
import {dirname} from 'node:path';

const W = 1200, H = 630;
const PORTRAIT = 'assets/profile/profile-800.webp';
const LOGO = 'assets/branding/logo-900.webp';
const OUT = 'assets/branding/og-identity.jpg';

for (const f of [PORTRAIT, LOGO]) {
  if (!existsSync(f)) { console.error(`og-site: ${f} is missing`); process.exit(1); }
}

// Background: near-black with a warm glow on the portrait side and a gold hairline top/bottom.
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="glow" cx="74%" cy="55%" r="60%">
      <stop offset="0%" stop-color="#3d2b0f" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#191307" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#0b0b0d" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#c9a227" stop-opacity="0"/>
      <stop offset="50%" stop-color="#e8c766" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#c9a227" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#0b0b0d"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect x="0" y="0" width="${W}" height="3" fill="url(#gold)"/>
  <rect x="0" y="${H - 3}" width="${W}" height="3" fill="url(#gold)"/>
</svg>`);

// The studio portrait has the logo printed inside it; crop to the person only.
const crop = {left: 470, top: 0, width: 330, height: 800};
const cardH = 600, cardW = Math.round(crop.width * cardH / crop.height);
const cardX = W - cardW - 84, cardY = Math.round((H - cardH) / 2);
const portrait = await sharp(PORTRAIT).extract(crop).resize({height: cardH, width: cardW, fit: 'cover'}).toBuffer();
const pMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}"><rect width="${cardW}" height="${cardH}" rx="18" fill="#fff"/></svg>`);
const pPlate = await sharp(portrait).ensureAlpha().composite([{input: pMask, blend: 'dest-in'}]).png().toBuffer();
const pFrame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}"><rect x="1" y="1" width="${cardW - 2}" height="${cardH - 2}" rx="18" fill="none" stroke="#c9a227" stroke-opacity="0.5" stroke-width="2"/></svg>`);

// Soft fade so the portrait melts into the background instead of sitting on a hard edge.
// Logo on a rounded plate with a gold hairline, matching the footer treatment.
const logoW = 460;
const logo = await sharp(LOGO).resize({width: logoW}).toBuffer();
const logoH = (await sharp(logo).metadata()).height;
const logoX = 96, logoY = Math.round((H - logoH) / 2);
const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${logoW}" height="${logoH}"><rect width="${logoW}" height="${logoH}" rx="14" fill="#fff"/></svg>`);
const plate = await sharp(logo).ensureAlpha().composite([{input: mask, blend: 'dest-in'}]).png().toBuffer();
const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${logoW}" height="${logoH}"><rect x="1" y="1" width="${logoW - 2}" height="${logoH - 2}" rx="14" fill="none" stroke="#c9a227" stroke-opacity="0.45" stroke-width="2"/></svg>`);

mkdirSync(dirname(OUT), {recursive: true});
await sharp(bg)
  .composite([
    {input: pPlate, left: cardX, top: cardY},
    {input: pFrame, left: cardX, top: cardY},
    {input: plate, left: logoX, top: logoY},
    {input: frame, left: logoX, top: logoY},
  ])
  .jpeg({quality: 90, mozjpeg: true})
  .toFile(OUT);

const meta = await sharp(OUT).metadata();
console.log(`og-site: ${OUT} (${meta.width}x${meta.height}, ${meta.format})`);
