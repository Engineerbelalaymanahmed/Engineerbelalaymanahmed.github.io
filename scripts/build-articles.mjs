// Builds the articles section from content/articles/*.md
// Run from repo root AFTER scripts/generate-pages.sh and BEFORE scripts/prerender.mjs:
//   node scripts/build-articles.mjs
// Each article is one markdown file per language: <slug>.ar.md and/or <slug>.en.md
// Front matter: title, summary, date (YYYY-MM-DD), tags [a, b], cover (optional path),
// platforms (optional "Name|url" list), draft (true/false).
// Drafts are skipped entirely unless ARTICLES_PREVIEW=1 (local preview only).
import {readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync} from 'fs';
import {plainText} from '../assets/js/md.mjs';
import {SITE, root} from './site.mjs';
import {ogImageFor} from './og-image.mjs';

const DIR = 'content/articles', PREVIEW = process.env.ARTICLES_PREVIEW === '1';
const NAME = 'Engineer Belal Ayman Ahmed';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const parse = raw => {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    if (v.startsWith('[')) v = v.slice(1, -1).split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else if (/^(true|false)$/.test(v)) v = v === 'true';
    meta[k] = v;
  }
  return {meta, body: m[2].trim()};
};

if (!existsSync(DIR)) { writeFileSync('data/articles.json', '[]\n'); console.log('articles: none'); process.exit(0); }

const bySlug = new Map();
for (const file of readdirSync(DIR).sort()) {
  const m = /^(.+)\.(ar|en)\.md$/.exec(file);
  if (!m) continue;
  const [, slug, lang] = m, raw = readFileSync(`${DIR}/${file}`, 'utf8'), parsed = parse(raw);
  if (!parsed) { console.error(`articles: ${file} has no front matter, skipped`); continue; }
  const {meta, body} = parsed;
  for (const k of ['title', 'summary', 'date']) if (!meta[k]) console.error(`articles: ${file} missing "${k}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '')) console.error(`articles: ${file} date must be YYYY-MM-DD`);
  const words = plainText(body).split(/\s+/).filter(Boolean).length;
  const a = bySlug.get(slug) || {slug, date: meta.date, tags: [], cover: meta.cover || '', platforms: [], draft: false, langs: {}};
  a.date = a.date || meta.date;
  if (meta.tags?.length) a.tags = meta.tags;
  if (meta.cover) a.cover = meta.cover;
  if (meta.og) a.og = meta.og;
  if (meta.platforms?.length) a.platforms = meta.platforms.map(p => { const [label, url] = String(p).split('|'); return {label: label.trim(), url: (url || '').trim()}; }).filter(p => p.url);
  if (meta.draft === true) a.draft = true;
  a.langs[lang] = {
    title: meta.title || slug, summary: meta.summary || '', lang,
    file: `${DIR}/${file}`, words, tags: meta.tags || [], byline: meta.byline || '',
    minutes: Math.max(1, Math.round(words / (lang === 'ar' ? 180 : 200)))
  };
  bySlug.set(slug, a);
}

const all = [...bySlug.values()].sort((x, y) => String(y.date).localeCompare(String(x.date)));
const live = all.filter(a => !a.draft || PREVIEW);
const index = live.map(a => ({
  slug: a.slug, date: a.date, tags: a.tags, cover: a.cover, og: a.og || '', platforms: a.platforms,
  draft: a.draft, primary: a.langs.ar && !a.langs.en ? 'ar' : 'en', langs: a.langs
}));
writeFileSync('data/articles.json', JSON.stringify(index, null, 1) + '\n');

// Per-page HTML shells from scripts/template.html, same shape as generate-pages.sh output.
const tpl = readFileSync('scripts/template.html', 'utf8');
const SKIP = {en: 'Skip to content', ar: 'تخطَّ إلى المحتوى'};
const JSMSG = {en: 'Enable JavaScript to see the full site.', ar: 'فعّل JavaScript لعرض الموقع كاملًا.'};
const NAVLABEL = {en: 'Main', ar: 'القائمة الرئيسية'};
const OG_LOCALE = {en: 'en_US', ar: 'ar_AR'};
const altLinks = (enPath, arPath) => [
  `<link rel="alternate" hreflang="en" href="${SITE}${enPath}">`,
  `<link rel="alternate" hreflang="ar" href="${SITE}${arPath}">`,
  `<link rel="alternate" hreflang="x-default" href="${SITE}${enPath}">`
].join('\n');

// Search engines cut a meta description around 155-160 characters. A summary is
// written for the page, not for the SERP, so trim it at the last sentence end (or
// word break) inside the limit instead of letting Google cut mid-word.
const clampDesc = (str, max = 158) => {
  const t = String(str || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const slice = t.slice(0, max + 1);
  const cut = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('؟ '), slice.lastIndexOf('! '));
  if (cut > max * 0.55) return slice.slice(0, cut + 1).trim();
  const space = slice.lastIndexOf(' ');
  return (space > 0 ? slice.slice(0, space) : slice).replace(/[،,;:]$/, '').trim() + '…';
};

const shell = (dir, root, page, title, desc, path, lang = 'en', alt = '') => {
  mkdirSync(dir, {recursive: true});
  writeFileSync(`${dir}/index.html`, tpl
    .replaceAll('{{LANG}}', lang).replaceAll('{{DIR}}', lang === 'ar' ? 'rtl' : 'ltr')
    .replaceAll('{{OGLOCALE}}', OG_LOCALE[lang]).replaceAll('{{SKIP}}', SKIP[lang])
    .replaceAll('{{JSMSG}}', JSMSG[lang]).replaceAll('{{NAVLABEL}}', NAVLABEL[lang])
    .replaceAll('{{PRELOAD}}', '')
      .replaceAll('{{ROOT}}', root).replaceAll('{{PAGE}}', page)
    .replaceAll('{{TITLE}}', esc(title)).replaceAll('{{DESC}}', esc(desc))
    .replaceAll('{{SITE}}', SITE).replaceAll('{{PATH}}', path).replaceAll('{{ALT}}', alt));
};
shell('articles', '../', 'articles', `Articles - ${NAME}`, 'Articles and research on digital marketing, brands and cybersecurity.', 'articles/', 'en', altLinks('articles/', 'ar/articles/'));
shell('ar/articles', '../../', 'articles', 'المقالات | المهندس بلال أيمن أحمد', 'مقالات وأبحاث في التسويق الرقمي والعلامات التجارية والأمن السيبراني.', 'ar/articles/', 'ar', altLinks('articles/', 'ar/articles/'));
const OG = (a, x, canonicalPath, L) => {
  const base = SITE.replace(/\/$/, ''), url = `${base}/${canonicalPath}`;
  // Always the raster the build generates for this article, never the source art: social
  // platforms do not render SVG, and a cover's own size is not 1200x630.
  const img = `${base}/${ogImageFor(a)}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: x.title, description: x.summary || x.title,
    datePublished: a.date, inLanguage: x.lang, image: [img],
    mainEntityOfPage: {'@type': 'WebPage', '@id': url},
    url,
    author: {'@type': 'Person', '@id': base + '/#person', name: 'Belal Ayman Ahmed', url: base + '/'},
    publisher: {'@type': 'Organization', '@id': base + '/#org', name: 'EBAA', url: base + '/',
      logo: {'@type': 'ImageObject', url: `${base}/assets/branding/logo-900.webp`, width: 900, height: 600}},
    dateModified: a.date,
    articleSection: (x.tags && x.tags.length) ? x.tags : undefined,
    wordCount: x.words
  };
  // Breadcrumbs give the article a place in the site tree, in the page's own language.
  const home = `${base}/${x.lang === 'ar' ? 'ar/' : ''}`, list = `${home}articles/`;
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: x.lang === 'ar' ? 'الرئيسية' : 'Home', item: home},
      {'@type': 'ListItem', position: 2, name: x.lang === 'ar' ? 'المقالات' : 'Articles', item: list},
      {'@type': 'ListItem', position: 3, name: x.title, item: url}
    ]
  };
  return [
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="article:published_time" content="${esc(a.date)}">`,
    `<meta property="article:author" content="Belal Ayman Ahmed">`,
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
    `<script type="application/ld+json">${JSON.stringify(crumbs)}</script>`
  ].join('\n');
};

for (const a of live) {
  const v = a.langs.en || a.langs.ar;
  // Arabic headlines are long; a short brand suffix keeps the title inside the SERP width.
  const langs = Object.keys(a.langs), primary = langs.includes('en') ? 'en' : 'ar';
  const pathOf = L => `${L === 'ar' ? 'ar/' : ''}articles/${a.slug}/`;
  // hreflang only ever points at URLs that really hold that language. An article with one
  // language gets a single self-referencing pair; the duplicate URL (which canonicalises
  // here) carries none, so the two signals cannot contradict each other.
  const altFor = () => {
    const have = ['en', 'ar'].filter(L => a.langs[L]);
    if (have.length > 1) return altLinks(pathOf('en'), pathOf('ar'));
    return have.length
      ? `<link rel="alternate" hreflang="${have[0]}" href="${SITE}${pathOf(have[0])}">\n<link rel="alternate" hreflang="x-default" href="${SITE}${pathOf(have[0])}">`
      : '';
  };
  // Both language URLs always exist so no link on the site can 404. When an article has
  // only one language, the other URL shows that language's text and its canonical points
  // at the URL that really holds the article, so Google sees one page, not two.
  for (const L of ['en', 'ar']) {
    const x = a.langs[L] || a.langs[primary],
          canonical = a.langs[L] ? pathOf(L) : pathOf(primary),
          alt = a.langs[L] ? altFor() : '',
          dir = `${L === 'ar' ? 'ar/' : ''}articles/${a.slug}`,
          // Depth-derived, so /ar/articles/<slug>/ reaches assets three levels up, not two.
          root = '../'.repeat(dir.split('/').filter(Boolean).length);
    shell(dir, root, 'article',
      `${x.title} | ${x.lang === 'ar' ? 'EBAA' : NAME}`, clampDesc(x.summary || x.title), canonical, L, alt);
    // Each language page replaces the site-level Open Graph type and carries its own
    // Article and BreadcrumbList structured data, in that page's language.
    const f = `${dir}/index.html`;
    let html = readFileSync(f, 'utf8');
    html = html.replace('<meta property="og:type" content="website">', OG(a, x, canonical, L))
      // The page's own locale follows the text it actually shows, not the URL it sits at.
      .replace(/<meta property="og:locale" content="[^"]*">/, `<meta property="og:locale" content="${x.lang === 'ar' ? 'ar_AR' : 'en_US'}">`);
    // One og:image and one twitter:image per page, both absolute and both pointing at the
    // generated 1200x630 PNG. The template's tags are rewritten in place; appending a second
    // og:image here is what used to give article pages two of them.
    const img = `${SITE.replace(/\/$/, '')}/${ogImageFor(a)}`;
    html = html
      .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(img)}">`)
      .replace(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(x.title)}">`)
      .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${esc(img)}">`);
    // audit fix: a duplicate URL (e.g. /articles/<slug>/ when the article is Arabic only)
    // must not present Arabic text as if it were English. Mark the page title and the h1
    // with the language of the text they actually hold, without changing the URL layout.
    if (x.lang !== L) {
      html = html.replace(/<title>/, `<title lang="${x.lang}">`);
    }
    writeFileSync(f, html);
  }
}

// Sitemap: add the listing plus every published article.
const sm = readFileSync('sitemap.xml', 'utf8');
const have = new Set([...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));
const xl = (hreflang, href) => `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`;
const pairFor = (a, lastmod) => {
  const have = ['en', 'ar'].filter(L => a.langs[L]),
        loc = L => `${SITE}${L === 'ar' ? 'ar/' : ''}articles/${a.slug}/`;
  if (have.length > 1) {
    const links = `${xl('en', loc('en'))}${xl('ar', loc('ar'))}${xl('x-default', loc('en'))}`;
    return [{loc: loc('en'), lastmod, links}, {loc: loc('ar'), lastmod, links}];
  }
  // One language: only the URL that really holds it belongs in the sitemap; the duplicate
  // URL canonicalises to it and must not be advertised as an alternate.
  const only = have[0] || 'en', links = `${xl(only, loc(only))}${xl('x-default', loc(only))}`;
  return [{loc: loc(only), lastmod, links}];
};
const listLinks = `${xl('en', `${SITE}articles/`)}${xl('ar', `${SITE}ar/articles/`)}${xl('x-default', `${SITE}articles/`)}`;
const add = [{loc: `${SITE}articles/`, lastmod: '', links: listLinks},
  {loc: `${SITE}ar/articles/`, lastmod: '', links: listLinks},
  ...live.flatMap(a => pairFor(a, a.date))]
  .filter(r => !have.has(r.loc))
  .map(r => `<url><loc>${r.loc}</loc>${r.lastmod ? `<lastmod>${r.lastmod}</lastmod>` : ''}${r.links || ''}</url>`).join('\n');
if (add) writeFileSync('sitemap.xml', sm.replace('</urlset>', `${add}\n</urlset>`));

console.log(`articles: ${live.length} built${PREVIEW ? ' (preview: drafts included)' : ''}`);
for (const a of live) console.log(`  ${a.date}  ${a.slug}  [${Object.keys(a.langs).join(', ')}]${a.draft ? '  DRAFT' : ''}`);
