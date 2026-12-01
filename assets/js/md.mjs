// Shared markdown renderer for articles. Used by scripts/prerender.mjs (build time)
// and assets/js/app.js (runtime), so the static and rendered pages never drift.
// Supports: ## headings, paragraphs, bold, italic, inline code, links, images,
// bullet and numbered lists, blockquotes, horizontal rules. Everything else is escaped text.

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = u => /^(https?:\/\/|mailto:|\/|\.\/|\.\.\/|#)/i.test(String(u).trim()) ? String(u).trim() : '#';

const inline = s => s
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, u) => `<img src="${safeUrl(u)}" alt="${alt}" loading="lazy" decoding="async">`)
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, u) => `<a href="${safeUrl(u)}">${txt}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(«"'،؛])\*([^*\n]+)\*/g, '$1<em>$2</em>');

export function mdToHtml(src) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    if (/^-{3,}$/.test(line)) { out.push('<hr>'); i++; continue; }
    let m;
    if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) {
      const lv = Math.min(Math.max(m[1].length, 2), 4);
      out.push(`<h${lv}>${inline(esc(m[2]))}</h${lv}>`); i++; continue;
    }
    if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line))) {
      out.push(`<figure><img src="${safeUrl(m[2])}" alt="${esc(m[1])}" loading="lazy" decoding="async"></figure>`); i++; continue;
    }
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) { buf.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
      out.push(`<blockquote>${inline(esc(buf.join(' ')))}</blockquote>`); continue;
    }
    if (/^[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^[-*+]\s+/, '')); i++; }
      out.push(`<ul>${items.map(x => `<li>${inline(esc(x))}</li>`).join('')}</ul>`); continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^\d+[.)]\s+/, '')); i++; }
      out.push(`<ol>${items.map(x => `<li>${inline(esc(x))}</li>`).join('')}</ol>`); continue;
    }
    const buf = [{text: line, br: /  +$/.test(lines[i])}]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>\s?|!\[|[-*+]\s|\d+[.)]\s|-{3,}$)/.test(lines[i].trim())) { buf.push({text: lines[i].trim(), br: /  +$/.test(lines[i])}); i++; }
    const para = buf.map((b, n) => inline(esc(b.text)) + (b.br ? '<br>' : n < buf.length - 1 ? ' ' : '')).join('');
    out.push(`<p>${para}</p>`);
  }
  return out.join('\n');
}

export const stripFm = s => String(s || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');

export function plainText(md) {
  return String(md || '')
    .replace(/^---[\s\S]*?---/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
