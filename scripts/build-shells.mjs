// Generates the per-page HTML shells for every language, plus sitemap.xml and robots.txt.
// Run from repo root: node scripts/build-shells.mjs
//
// One source of copy per page and language lives in data/pages.json, one base URL in
// data/site.json (through scripts/site.mjs), and one HTML shape in scripts/template.html.
// English pages sit at /services/, Arabic pages at /ar/services/, and every page carries
// its own canonical plus the hreflang pair that points at its counterpart.
import {readFileSync, writeFileSync, mkdirSync} from 'fs';
import {SITE} from './site.mjs';

const PAGES = ['home', 'services', 'marketing-alexandria', 'information', 'portfolio', 'articles', 'certifications', 'social', 'contact', 'privacy'];
const LANGS = ['en', 'ar'];
const HTML_LANG = {en: 'en', ar: 'ar'}, OG_LOCALE = {en: 'en_US', ar: 'ar_AR'};
const SKIP = {en: 'Skip to content', ar: 'تخطَّ إلى المحتوى'};
const JSMSG = {en: 'Enable JavaScript to see the full site.', ar: 'فعّل JavaScript لعرض الموقع كاملًا.'};
const LABEL = {en: 'Main', ar: 'القائمة الرئيسية'};

const tpl = readFileSync('scripts/template.html', 'utf8');
const copy = JSON.parse(readFileSync('data/pages.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Path of a page in a language, always with a trailing slash, relative to the site root.
const relPath = (lang, page) => `${lang === 'ar' ? 'ar/' : ''}${page === 'home' ? '' : `${page}/`}`;
const depth = rel => rel.split('/').filter(Boolean).length;
const rootOf = rel => (depth(rel) ? '../'.repeat(depth(rel)) : './');

const alternates = (enRel, arRel) => [
  `<link rel="alternate" hreflang="en" href="${SITE}${enRel}">`,
  `<link rel="alternate" hreflang="ar" href="${SITE}${arRel}">`,
  `<link rel="alternate" hreflang="x-default" href="${SITE}${enRel}">`
].join('\n');

const urls = [];
for (const page of PAGES) {
  const enRel = relPath('en', page), arRel = relPath('ar', page);
  for (const lang of LANGS) {
    const rel = lang === 'ar' ? arRel : enRel,
          c = copy[lang]?.[page] || copy.en[page],
          file = `${rel}index.html`;
    mkdirSync(rel || '.', {recursive: true});
    writeFileSync(file, tpl
      .replaceAll('{{LANG}}', HTML_LANG[lang])
      .replaceAll('{{DIR}}', lang === 'ar' ? 'rtl' : 'ltr')
      .replaceAll('{{OGLOCALE}}', OG_LOCALE[lang])
      .replaceAll('{{SKIP}}', SKIP[lang])
      .replaceAll('{{JSMSG}}', JSMSG[lang])
      .replaceAll('{{NAVLABEL}}', LABEL[lang])
      .replaceAll('{{PRELOAD}}', page === 'home' ? `<link rel="preload" as="image" imagesrcset="${rootOf(rel)}assets/profile/profile-400.webp 400w, ${rootOf(rel)}assets/profile/profile-640.webp 640w, ${rootOf(rel)}assets/profile/profile-800.webp 800w" imagesizes="(max-width: 760px) 270px, (max-width: 820px) 300px, (max-width: 1200px) 40vw, 470px" fetchpriority="high">` : ['information', 'certifications'].includes(page) ? `<link rel="preload" as="image" href="${rootOf(rel)}assets/profile/profile-800.webp" fetchpriority="high">` : '')
      .replaceAll('{{ROOT}}', rootOf(rel))
      .replaceAll('{{PAGE}}', page)
      .replaceAll('{{TITLE}}', esc(c.title))
      .replaceAll('{{DESC}}', esc(c.desc))
      .replaceAll('{{SITE}}', SITE)
      .replaceAll('{{PATH}}', rel)
      .replaceAll('{{ALT}}', alternates(enRel, arRel)));
  }
  urls.push({en: `${SITE}${enRel}`, ar: `${SITE}${arRel}`});
}

const link = (hreflang, href) => `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`;
const entry = u => `<url><loc>${u.en}</loc>${link('en', u.en)}${link('ar', u.ar)}${link('x-default', u.en)}</url>\n<url><loc>${u.ar}</loc>${link('en', u.en)}${link('ar', u.ar)}${link('x-default', u.en)}</url>`;
// /press/ is one bilingual page with no counterpart, so it goes in without alternates.
const pressEntry = `<url><loc>${SITE}press/</loc><xhtml:link rel="alternate" hreflang="en" href="${SITE}press/"/><xhtml:link rel="alternate" hreflang="ar" href="${SITE}ar/press/"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE}press/"/></url>\n<url><loc>${SITE}ar/press/</loc><xhtml:link rel="alternate" hreflang="en" href="${SITE}press/"/><xhtml:link rel="alternate" hreflang="ar" href="${SITE}ar/press/"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE}press/"/></url>`;
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map(entry).join('\n')}\n${pressEntry}\n</urlset>\n`);
// /admin/ is the owner console: never indexed, never linked from the site.
writeFileSync('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`shells: ${PAGES.length * LANGS.length} pages (${PAGES.length} en + ${PAGES.length} ar), sitemap ${urls.length * 2} URLs with hreflang pairs`);
