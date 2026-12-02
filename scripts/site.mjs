// Single source of truth for the site's absolute base URL.
//
// Every absolute URL the build emits - canonical, og:url, hreflang alternates,
// sitemap.xml, robots.txt and the JSON-LD @id/@graph - is derived from this one
// value, which is read from data/site.json ("siteUrl"). Moving the site to its
// own domain is then a one-line change to data/site.json plus redirects, not a
// rebuild of every page.
//
// SITE=... in the environment still overrides it, for local previews and for
// builds that need to point somewhere else without editing the file.
import {readFileSync} from 'fs';

const fromFile = () => {
  try { return JSON.parse(readFileSync('data/site.json', 'utf8')).siteUrl || ''; }
  catch { return ''; }
};

const raw = String(process.env.SITE || fromFile()).trim();
if (!/^https?:\/\//.test(raw)) {
  throw new Error(`site.mjs: data/site.json "siteUrl" must be an absolute http(s) URL, got ${JSON.stringify(raw)}`);
}

// Always ends with a slash, so `${SITE}${path}` is safe to concatenate.
export const SITE = raw.endsWith('/') ? raw : `${raw}/`;
// Absolute URL for a site-relative path: abs('articles/x/') -> https://host/articles/x/
export const abs = (path = '') => SITE + String(path).replace(/^\/+/, '');
// The same URL without the trailing slash, for @id values that should not end in one.
export const root = SITE.replace(/\/$/, '');
