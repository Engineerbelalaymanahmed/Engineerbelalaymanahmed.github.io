// Builds the articles section from content/articles/*.md
// Run from repo root AFTER scripts/generate-pages.sh and BEFORE scripts/prerender.mjs:
//   node scripts/build-articles.mjs
// Each article is one markdown file per language: <slug>.ar.md and/or <slug>.en.md
// Front matter: title, summary, date (YYYY-MM-DD), tags [a, b], cover (optional path),
// platforms (optional "Name|url" list), draft (true/false).
// Drafts are skipped entirely unless ARTICLES_PREVIEW=1 (local preview only).
import {readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync} from 'fs';
import {plainText} from '../assets/js/md.mjs';

const DIR = 'content/articles', PREVIEW = process.env.ARTICLES_PREVIEW === '1';
const SITE = JSON.parse(readFileSync('data/site.json', 'utf8')).siteUrl;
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
  slug: a.slug, date: a.date, tags: a.tags, cover: a.cover, platforms: a.platforms,
  draft: a.draft, primary: a.langs.ar && !a.langs.en ? 'ar' : 'en', langs: a.langs
}));
writeFileSync('data/articles.json', JSON.stringify(index, null, 1) + '\n');

// Per-page HTML shells from scripts/template.html, same shape as generate-pages.sh output.
const tpl = readFileSync('scripts/template.html', 'utf8');
const shell = (dir, root, page, title, desc, path) => {
  mkdirSync(dir, {recursive: true});
  writeFileSync(`${dir}/index.html`, tpl
    .replaceAll('{{ROOT}}', root).replaceAll('{{PAGE}}', page)
    .replaceAll('{{TITLE}}', esc(title)).replaceAll('{{DESC}}', esc(desc))
    .replaceAll('{{SITE}}', SITE).replaceAll('{{PATH}}', path));
};
shell('articles', '../', 'articles', `Articles - ${NAME}`, 'Articles and research on digital marketing, brands and cybersecurity.', 'articles/');
const OG = (a) => {
  const v = a.langs.en || a.langs.ar, base = SITE.replace(/\/$/, ''), url = `${base}/articles/${a.slug}/`;
  const ogPath = a.og || a.cover;
  const img = ogPath ? `${base}/${ogPath.replace(/^\//, '')}` : `${base}/assets/branding/og.jpg`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: v.title, description: v.summary || v.title,
    datePublished: a.date, inLanguage: v.lang, image: [img],
    mainEntityOfPage: {'@type': 'WebPage', '@id': url},
    url,
    author: {'@type': 'Person', '@id': base + '/#person', name: 'Belal Ayman Ahmed', url: base + '/'},
    publisher: {'@type': 'Organization', '@id': base + '/#org', name: 'EBAA', url: base + '/',
      logo: {'@type': 'ImageObject', url: `${base}/assets/branding/logo-900.webp`, width: 900, height: 600}},
    dateModified: a.date,
    articleSection: (v.tags && v.tags.length) ? v.tags : undefined,
    wordCount: v.words
  };
  return [
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(img)}">`,
    `<meta property="article:published_time" content="${esc(a.date)}">`,
    `<meta property="article:author" content="Belal Ayman Ahmed">`,
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`
  ].join('\n');
};

for (const a of live) {
  const v = a.langs.en || a.langs.ar;
  // Arabic headlines are long; a short brand suffix keeps the title inside the SERP width.
  shell(`articles/${a.slug}`, '../../', 'article', `${v.title} | ${v.lang === 'ar' ? 'EBAA' : NAME}`, v.summary || v.title, `articles/${a.slug}/`);
  // Article pages replace the site-level Open Graph type and add article metadata + structured data.
  const f = `articles/${a.slug}/index.html`;
  let html = readFileSync(f, 'utf8');
  html = html.replace('<meta property="og:type" content="website">', OG(a));
  const ogPath2 = a.og || a.cover;
  if (ogPath2) html = html.replaceAll(`${SITE}assets/branding/og.jpg`, `${SITE.replace(/\/$/, '')}/${ogPath2.replace(/^\//, '')}`);
  writeFileSync(f, html);
}

// Sitemap: add the listing plus every published article.
const sm = readFileSync('sitemap.xml', 'utf8');
const have = new Set([...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));
const add = [{loc: `${SITE}articles/`, lastmod: ''},
  ...live.map(a => ({loc: `${SITE}articles/${a.slug}/`, lastmod: a.date}))]
  .filter(r => !have.has(r.loc))
  .map(r => `<url><loc>${r.loc}</loc>${r.lastmod ? `<lastmod>${r.lastmod}</lastmod>` : ''}</url>`).join('\n');
if (add) writeFileSync('sitemap.xml', sm.replace('</urlset>', `${add}\n</urlset>`));

console.log(`articles: ${live.length} built${PREVIEW ? ' (preview: drafts included)' : ''}`);
for (const a of live) console.log(`  ${a.date}  ${a.slug}  [${Object.keys(a.langs).join(', ')}]${a.draft ? '  DRAFT' : ''}`);
