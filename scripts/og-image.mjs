// One rule for an article's social preview image, shared by the page builder and the
// rasteriser, so the HTML and the file it points at can never drift apart.
import {existsSync} from 'node:fs';

// The site-wide preview, used by every page that has no art of its own.
export const DEFAULT_OG = 'assets/branding/og-identity.jpg';

const clean = p => String(p || '').trim().replace(/^\//, '');

// The art for an article lives in its own folder. A cover.svg there wins, so a redrawn
// cover is picked up with no change here; otherwise the article's own og: or cover: path,
// and the site default only when the article has no art at all.
export function ogSourceFor(a) {
  const svg = `assets/articles/${a.slug}/cover.svg`;
  if (existsSync(svg)) return svg;
  for (const p of [clean(a.og), clean(a.cover)]) {
    if (p && p !== DEFAULT_OG && existsSync(p)) return p;
  }
  return null;
}

// Where that article's rasterised preview is written, and the path its page points at.
export function ogImageFor(a) {
  return ogSourceFor(a) ? `assets/articles/${a.slug}/og.png` : DEFAULT_OG;
}
