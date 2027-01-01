// Static prerender: injects crawlable HTML into the generated per-page shells.
// app.js replaces #hdr/#main/#ftr content on load, so JS users see the live app
// unchanged; crawlers and no-JS users get the same text content server-side.
// Run from repo root AFTER scripts/generate-pages.sh: node scripts/prerender.mjs
import {readFileSync, writeFileSync} from 'fs';
import {mdToHtml, stripFm} from '../assets/js/md.mjs';
import {SITE, abs} from './site.mjs';
import {socPath} from '../assets/js/soc-icons.mjs';

const J = f => JSON.parse(readFileSync(f, 'utf8'));
const P = J('data/profile.json'), S = J('data/social-links.json'), I = J('data/i18n.json'),
      SV = J('data/services.json'), SK = J('data/skills.json'), PK = J('data/packages.json'), CT = J('data/services-catalog.json'),
      TM = J('data/terms.json'), PR = J('data/projects.json'), CF = J('data/certificates.json'),
      MKT = J('data/marketing-alexandria-page.json'),
      PRIV = J('data/privacy-page.json'),
      CG = J('data/certificate-groups.json');
const ST = (() => { try { return J('data/stats.json'); } catch { return null; } })();
const tl = (v, l) => v && typeof v === 'object' ? (v[l] ?? v.en ?? '') : (v ?? '');
const ARTS = (() => { try { return J('data/articles.json'); } catch { return []; } })();
// Numbers on the certifications and information pages come from data/certificates.json,
// never from typed digits in the copy: the copy carries {{placeholders}} and this fills them.
const NUMS = (() => {
  const issuerOf = c => ((c.issuer && (c.issuer.en || c.issuer.ar)) || '').trim();
  const grp = CF.filter(c => c.group === 'edraak');
  const certCount = CF.length;
  const edraakGroup = grp.length;
  const edraakSpecs = grp.filter(c => String(c.id).startsWith('edraak-spec')).length;
  const edraakCourses = edraakGroup - edraakSpecs;
  const namedIssuers = new Set(CF.map(issuerOf).filter(Boolean)).size;
  const unspecifiedIssuers = CF.filter(c => !issuerOf(c)).length;
  const hoursTotal = CF.reduce((a, c) => a + (Number(c.hours) || 0), 0);
  const verifyCount = CF.filter(c => c.credentialUrl).length;
  return s => String(s)
    .replace(/\{\{certCount\}\}/g, certCount)
    .replace(/\{\{edraakGroup\}\}/g, edraakGroup)
    .replace(/\{\{edraakCourses\}\}/g, edraakCourses)
    .replace(/\{\{edraakSpecs\}\}/g, edraakSpecs)
    .replace(/\{\{namedIssuers\}\}/g, namedIssuers)
    .replace(/\{\{unspecifiedIssuers\}\}/g, unspecifiedIssuers)
    .replace(/\{\{hoursTotal\}\}/g, hoursTotal)
    .replace(/\{\{verifyCount\}\}/g, verifyCount);
})();
let currentSlug = null;
const fmtDate = (d, l = 'en') => { try { return new Date(d + 'T00:00:00Z').toLocaleDateString(l === 'ar' ? 'ar-EG' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}); } catch { return d; } };
const uiL = (k, l) => I[l]?.[k] ?? I.en[k] ?? k;
let lang = 'en';
const ui = k => I[lang]?.[k] ?? I.en[k] ?? k, t = v => v && typeof v === 'object' ? v[lang] ?? v.en ?? '' : v ?? '';
const DIRS = {en: '', ar: 'ar/'}, other = l => (l === 'ar' ? 'en' : 'ar');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Render a group intro: lead paragraph, then the "**Name** — description" entries as a list.
const mdIntro = s => {
  const re = /\*\*(.+?)\*\*/g, items = [];
  let lead = '', last = 0, m;
  while ((m = re.exec(s))) {
    const chunk = s.slice(last, m.index), num = /(\d+)\.\s*$/.exec(chunk);
    if (!items.length) lead = num ? chunk.replace(/\s*\d+\.\s*$/, '') : chunk;
    else items[items.length - 1].body += num ? chunk.replace(/\s*\d+\.\s*$/, '') : chunk;
    items.push({ name: m[1], body: '', num: num ? Number(num[1]) : null });
    last = re.lastIndex;
  }
  if (!items.length) return `<p class="mut">${esc(s.trim())}</p>`;
  items[items.length - 1].body += s.slice(last);
  const clean = x => x.replace(/\s*[-–]\s*$/, '').trim();
  lead = clean(lead);
  const lis = items.map(it => `<li><strong>${esc(it.name)}</strong>${esc(clean(it.body))}</li>`);
  if (items.length === 1) return `<p class="mut">${lead ? esc(lead) + ' ' : ''}<strong>${esc(items[0].name)}</strong>${esc(clean(items[0].body))}</p>`;
  const tag = items.every(it => it.num !== null) ? 'ol' : 'ul';
  return `${lead ? `<p class="mut">${esc(lead)}</p>` : ''}<${tag} class="fld mut">${lis.join('')}</${tag}>`;
};
const num = n => Number(n).toLocaleString('en-US');
const NAV = ['home', 'services', 'information', 'portfolio', 'articles', 'certifications', 'social', 'contact', 'portal'];

// Real brand mark per platform, drawn inline so it inherits the card colour.
const socSvg = (platform, cls = 'soc-ico') => { const d = socPath(platform); return d ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>` : ''; };
const socialsHtml = () => `<ul class="soc">${S.filter(s => s.featured).map(s =>
  `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span class="sr">${esc(s.platform)}</span><span class="soc-round" aria-hidden="true">${socSvg(s.platform)}</span></a></li>`).join('')}</ul>`;
const logoHtml = (eager) => `<div class="plate"><img src="{R}assets/branding/logo-900.webp" alt="${esc(t(P.professionalName))} logo" width="900" height="600" loading="${eager?'eager':'lazy'}" decoding="${eager?'sync':'async'}"${eager?' fetchpriority="high"':''}></div>`;

const headerHtml = (page, xl) => `<div class="wrap bar"><a class="brand" href="{R}"><img src="{R}assets/branding/crown.webp" alt="" width="100" height="68"><span>${esc(t(P.professionalName))}</span></a><nav aria-label="${lang === 'ar' ? 'القائمة الرئيسية' : 'Main'}">${NAV.map(p =>
  `<a href="${p === 'portal' ? '{R}portal/' : `{R}${p === 'home' ? '' : p + '/'}`}"${p === page ? ' aria-current="page"' : ''}>${esc(ui(p))}</a>`).join('')}</nav><a id="lt" class="btn sm" href="${xl}" hreflang="${other(lang)}" lang="${other(lang)}">${lang === 'ar' ? 'English' : 'العربية'}</a></div>`;

const footerHtml = () => `<div class="wrap foot">${logoHtml()}<div><strong>${esc(t(P.professionalName))}</strong><p class="mut small">${esc(t(P.bio.short))}</p><p class="small">${esc(tl(P.contact.address.line1, lang))} · ${esc(tl(P.contact.address.line2, lang))}</p><p class="mut small">© ${new Date().getFullYear()} ${esc(t(P.name))}. ${esc(ui('rights'))}.</p></div><nav aria-label="Footer">${[...NAV, 'privacy'].map(p =>
  `<a href="${p === 'portal' ? '{R}portal/' : `{R}${p === 'home' ? '' : p + '/'}`}">${esc(ui(p))}</a>`).join('')}</nav><div>${socialsHtml()}<p class="small"><a href="mailto:${esc(P.contact.professional.email)}" dir="ltr">${esc(P.contact.professional.email)}</a></p></div></div>`;

const sec = (title, body, cls = '') => `<section class="sec rv in${cls ? ' ' + cls : ''}"><div class="wrap">${title ? `<h2 data-scramble>${esc(title)}</h2>` : ''}${body}</div></section>`;
const head = (x, L) => `<section class="phead"><div class="wrap"><h1${L ? ` lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}"` : ''}>${esc(x)}</h1></div></section>`;
const cta = () => sec(ui('ctaTitle'), `<div class="cta"><a class="btn p" href="{R}contact/">${esc(ui('contactCta'))}</a><a class="btn" href="{R}social/">${esc(ui('social'))}</a></div>`, 'center');
const svGrid = () => `<div class="grid">${SV.map(s => `<article class="card"><h2 class="h3">${esc(t(s.title))}</h2><p class="mut">${esc(t(s.text))}</p></article>`).join('')}</div>`;
const skGrid = () => `<div class="grid">${SK.map(g => `<div class="card"><h3>${esc(t(g.group))}</h3><ul class="tags">${g.items.map(x => `<li class="tag">${esc(t(x))}</li>`).join('')}</ul></div>`).join('')}</div>`;
const chips = a => `<ul class="tags">${a.map(x => `<li class="tag">${esc(t(x))}</li>`).join('')}</ul>`;

// Services catalog: every service and its price lives in data/services-catalog.json.
// The markup here only formats it, so a price changes in one place and nowhere else.
const cl = v => (v && typeof v === 'object' ? v[lang] ?? v.en ?? '' : v ?? '');
const wa = txt => 'https://wa.me/201026531399?text=' + encodeURIComponent(txt);
const svcCard = (s, catTitle) => {
  const model = cl(CT.models[s.model] || {}), order = cl(CT.meta.order),
        notes = (s.notes || []).map(n => `<li>${esc(cl(n))}</li>`).join(''),
        hay = [s.name.ar, s.name.en, cl(s.desc), cl(s.price), catTitle, model].join(' '),
        msg = lang === 'ar' ? `مرحبًا، عايز أطلب خدمة: ${cl(s.name)} — من دليل الخدمات.` : `Hello, I would like to request the service: ${cl(s.name)} — from the services catalog.`;
  return `<article class="card svc" data-svc data-cat="${esc(s.cat)}" data-model="${esc(s.model)}" data-search="${esc(hay)}">
<h3 class="svc-name"><span class="svc-no" aria-hidden="true">${s.n}</span> ${esc(cl(s.name))}</h3>
<p class="mut small svc-desc">${esc(cl(s.desc))}</p>
<p class="svc-price">${esc(cl(s.price))}</p>
<p class="svc-meta"><span class="pill">${esc(model)}</span></p>${notes ? `<ul class="svc-notes small mut">${notes}</ul>` : ''}
<a class="btn sm svc-btn" href="${esc(wa(msg))}" target="_blank" rel="noopener noreferrer">${esc(order)}</a></article>`;
};
const catSection = () => {
  const M = CT.meta, total = CT.categories.reduce((n, c) => n + c.services.length, 0),
        list = a => `<ul class="cat-list">${a.map(x => `<li>${esc(cl(x))}</li>`).join('')}</ul>`,
        groups = CT.categories.map(c => `<section class="cat-group" data-cat-group aria-labelledby="cat-${esc(c.id)}">
<div class="cat-h"><span class="cat-no" aria-hidden="true">${esc(c.num)}</span><h2 id="cat-${esc(c.id)}">${esc(cl(c.title))}</h2><p class="mut small cat-n">${c.services.length} ${esc(lang === 'ar' ? (c.services.length >= 3 && c.services.length <= 10 ? 'خدمات' : 'خدمة') : (c.services.length === 1 ? 'service' : 'services'))}</p></div>
<div class="grid cat-grid">${c.services.map(s => svcCard(s, cl(c.title))).join('')}</div></section>`).join('');
  return `<section class="sec rv in" id="catalog"><div class="wrap">
<p class="gold small">${esc(cl(M.brand))}</p><h2>${esc(cl(M.title))}</h2>
<p class="lead">${esc(cl(M.lead))}</p>
<div class="cat-bar" role="search"><label class="sr" for="cat-q">${esc(cl(M.searchLabel))}</label>
<input id="cat-q" type="search" data-cat-q placeholder="${esc(cl(M.searchLabel))}" autocomplete="off">
<select data-cat-section aria-label="${esc(cl(M.allCats))}"><option value="">${esc(cl(M.allCats))}</option>${CT.categories.map(c => `<option value="${esc(c.id)}">${esc(cl(c.title))}</option>`).join('')}</select>
<select data-cat-model aria-label="${esc(cl(M.allModels))}"><option value="">${esc(cl(M.allModels))}</option>${Object.entries(CT.models).map(([k, v]) => `<option value="${esc(k)}">${esc(cl(v))}</option>`).join('')}</select></div>
<p class="small mut cat-count" data-cat-count aria-live="polite">${total} / ${total}</p>
<div class="cat-groups">${groups}</div>
<p class="empty cat-empty" data-cat-empty hidden>${esc(cl(M.noResults))}</p>
<div class="two mt"><div class="card"><h3>${esc(cl(M.rulesTitle))}</h3>${list(CT.rules)}</div><div class="card"><h3>${esc(cl(M.termsTitle))}</h3>${list(CT.terms)}</div></div>
<p class="small mt">${esc(cl(M.priceNote))}</p></div></section>`;
};

// A card image may live in the repo (relative, prefixed with {R}) or in Supabase Storage
// (absolute). Binaries that carry real weight stay out of the repo; see docs/SITE-DATA.md.
const media = s => /^https?:/i.test(String(s)) ? String(s) : `{R}${s}`;
const pkCard = p => {
  const f = p.features[lang] || p.features.en || [],
        wa = 'https://wa.me/201026531399?text=' + encodeURIComponent((lang === 'ar' ? 'مرحبًا، أريد الاستفسار عن باقة ' : 'Hello, I am interested in the ') + t(p.name) + '.');
  return `<article class="card pk">${p.image ? `<a href="${esc(media(p.image))}" target="_blank" rel="noopener noreferrer" class="pk-img"><img src="${esc(media(p.image))}" alt="${esc(t(p.name))}" width="820" height="820" loading="lazy" decoding="async"></a>` : ''}<h3>${esc(t(p.name))}</h3><p class="price">${num(p.price)} ${esc(ui('egp'))}</p><p class="bill mut small">${esc(ui(p.billing))}</p><ul class="feat">${f.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${p.adBudget ? `<p class="small mut">${esc(ui('adBudget'))}: ${num(p.adBudget)} ${esc(ui('egp'))}${p.adBudgetPeriod === 'monthly' ? ' ' + esc(ui('monthly')) : ''}</p>` : ''}${p.outcome ? `<p class="small mut">${esc(ui('outcomeLbl'))}: ${esc(t(p.outcome))}</p>` : ''}${p.audience ? `<p class="small mut">${esc(ui('audienceLbl'))}: ${esc(t(p.audience))}</p>` : ''}<a class="btn sm" href="${wa}" target="_blank" rel="noopener noreferrer">${esc(ui('orderWhats'))}</a></article>`;
};
const pkGroup = (g, tk, ik, nk) => `<div class="pkgroup"><h3 class="mt">${esc(ui(tk))}</h3><p class="mut">${esc(ui(ik))}</p><p class="small mut">${esc(ui(nk))}</p><div class="grid">${PK.filter(p => p.group === g).map(pkCard).join('')}</div></div>`;
const tmBlk = g => TM[g] ? `<div class="card"><h3>${esc(ui(g === 'foundation' ? 'pkFndTitle' : 'pkOpsTitle'))}</h3><ul class="feat">${(TM[g][lang] || TM[g].en || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';


const artCardHtml = a => {
  const x = a.langs[lang] || a.langs.en || a.langs.ar || {};
  const tags = (x.tags || a.tags || []);
  return `<a class="art-card${a.cover ? ' has-cover' : ''}" href="{R}articles/${a.slug}/">${a.cover ? `<span class="art-thumb"><img src="{R}${esc(a.cover)}" alt="${esc(x.title)}" width="1600" height="900" loading="lazy" decoding="async"></span>` : ''}<div class="art-body"><p class="art-meta"><time datetime="${esc(a.date)}">${esc(fmtDate(a.date, x.lang))}</time><span class="dot">·</span><span>${x.minutes} ${esc(ui('minRead'))}</span>${a.draft ? `<span class="badge">${esc(ui('draftNote'))}</span>` : ''}</p><h2 class="h3" dir="auto">${esc(x.title)}</h2><p class="mut" dir="auto">${esc(x.summary)}</p>${tags.length ? `<ul class="tags">${tags.map(g => `<li class="tag">${esc(g)}</li>`).join('')}</ul>` : ''}</div></a>`;
};
const shareRowHtml = (a, x) => {
  const u = `${SITE.replace(/\/$/, '')}/articles/${a.slug}/`, tt = x.title;
  const links = [['WhatsApp', `https://wa.me/?text=${encodeURIComponent(tt + ' ' + u)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`],
    ['X', `https://x.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(tt)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`],
    ['Telegram', `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(tt)}`]];
  return `<div class="share"><span class="share-lab">${esc(ui('share'))}</span>${links.map(([l, h]) => `<a class="btn sm" href="${esc(h)}" target="_blank" rel="noopener noreferrer">${l}</a>`).join('')}</div>`;
};


// Home graphic layer: the channel marquee and the dashboard. Both are built from the same
// data the JS renderer uses, and the counters carry their final value as text so a no-JS
// reader (and a crawler) sees the real numbers, never a zero.
const WG = [
  {id:'channels', type:'channel', h:{en:'Nine Arabic YouTube channels', ar:'تسع قنوات يوتيوب عربية'}},
  {id:'client-work', type:'project', h:{en:'Client work', ar:'شغل لعملاء'}},
  {id:'platform', type:'platform', h:{en:'Own platform', ar:'منصة خاصة'}}
];
const railHtml = () => {
  const ch = PR.filter(p => p.type === 'channel');
  if (!ch.length) return '';
  const card = p => {
    const href = p.links && p.links.length ? esc(p.links[0].url) : `{R}portfolio/?p=${encodeURIComponent(p.slug)}`;
    const attrs = p.links && p.links.length ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="rail-card" href="${href}"${attrs}><div class="rail-media${p.banner ? ' chan' : ''}">${p.banner ? `<img class="chan-banner" src="{R}${esc(p.banner)}" alt="${esc(t(p.title))}" loading="lazy" decoding="async">` : p.thumbnail ? `<img class="sq" src="{R}${esc(p.thumbnail.replace(/\.webp$/, '-rail.webp'))}" width="156" height="156" alt="${esc(t(p.title))}" loading="lazy" decoding="async">` : `<span>${esc(t(p.title))}</span>`}</div><h3>${esc(t(p.title))}</h3><p class="mut small">${esc(t(p.shortDescription))}</p></a>`;
  };
  return `<section class="rail-sec" data-rail id="channels"><div class="rail-sticky"><div class="wrap rail-head"><h2 data-scramble>${esc(ui('railTitle'))}</h2><p class="mut small">${esc(ui('railLead'))}</p><a class="rail-jump" href="#work-explorer">${esc(ui('workJump'))} <span aria-hidden="true">↓</span></a></div><div class="rail-track">${ch.map(card).join('')}</div></div></section>`;
};
const toolHtml = () => sec(ui('toolTitle'), `<div class="tool-wrap"><p class="lead">${esc(ui('toolLead'))}</p><div class="tool-mount" data-tool><p class="small mut">${esc(ui('toolNote'))}</p></div></div>`, 'local-tool');
const STATROWS = [['channels','statChannels'],['hours','statHours'],['certificates','statCerts'],['pages','statPages']];
const dashHtml = () => {
  if (!ST) return '';
  const groups = WG.map(g => ({...g, items: PR.filter(p => p.type === g.type)})).filter(g => g.items.length && g.type !== 'channel');
  if (!groups.length) return '';
  const stats = `<div class="dash" id="work-explorer">${STATROWS.filter(([k]) => ST[k] != null).map(([k, l]) =>
    `<div class="stat"><b class="count" data-count="${ST[k]}">${num(ST[k])}</b><span>${esc(ui(l))}</span></div>`).join('')}</div>`;
  const cards = groups.map(g => `<div class="grid work-grid">${g.items.map(p => {
    const media = p.banner
      ? `<div class="work-media chan"><img class="chan-banner" src="{R}${esc(p.banner)}" alt="${esc(t(p.title))}" loading="lazy" decoding="async"></div>`
      : p.thumbnail
      ? `<div class="work-media"><img src="{R}${esc(p.thumbnail)}" alt="${esc(t(p.title))}" loading="lazy" decoding="async"${p.type === 'channel' ? ' class="sq"' : ''}></div>`
      : `<div class="work-media"><div class="work-tile" aria-hidden="true"><span>${esc(t(p.title))}</span></div></div>`;
    const body = `<div class="work-body"><h3>${esc(t(p.title))}</h3><p class="work-meta">${esc([p.role, p.year].filter(Boolean).join(' · '))}</p><p class="mut">${esc(t(p.shortDescription))}</p></div>`;
    const link = p.links && p.links.length
      ? `<a class="work-link" href="${esc(p.links[0].url)}" target="_blank" rel="noopener noreferrer">${esc(t(p.links[0].label))}</a>`
      : p.type === 'project' ? `<a class="work-link" href="{R}portfolio/?p=${encodeURIComponent(p.slug)}">${esc(ui('overview'))}</a>` : '';
    return `<article class="card work">${media}${body}<div class="work-foot">${link}</div></article>`;
  }).join('')}</div>`).join('');
  return sec(ui('dashTitle'), `<p class="lead">${esc(ui('dashLead'))}</p>${stats}${cards}<p class="small mut mt">${esc(ui('dashNote'))}</p><p class="mt"><a class="btn" href="{R}portfolio/">${esc(ui('portfolio'))}</a></p>`, 'work-explorer');
};

// ---- Consultation booking, testimonials and article reads -----------------
// The three client-side pieces live in assets/js/ebaa-db.js. The booking form
// posts to request_consultation, the only thing an anonymous visitor may do
// with that table; the testimonial section stays hidden, and removes itself,
// until the owner publishes one.
const CONS = {
  ar: {
    eyebrow: 'استشارة 20 دقيقة',
    title: 'احجز 20 دقيقة نتكلم في شغلك',
    lead: 'مكالمة واحدة قصيرة، نحدد فيها إيه اللي واقف في طريق شغلك وإيه أول خطوة تتعمل. مجانًا، ومن غير أي التزام.',
    points: ['نشوف حضورك الحالي على السوشيال ميديا ونقط الضعف فيه',
      'نحدد أهم مشكلة بتضيع عليك عملاء',
      'تخرج بخطوة واحدة واضحة تبدأ بيها بكرة'],
    note: 'المواعيد بتتأكد على واتساب، والرد بيجي مني أنا مش من نظام آلي.',
    noJs: 'الفورم محتاج JavaScript. تقدر تحجز على واتساب على طول.',
    noJsBtn: 'احجز على واتساب'
  },
  en: {
    eyebrow: '20-minute consultation',
    title: 'Book 20 minutes to talk about your business',
    lead: 'One short call to find what is holding your business back and what to do first. Free, and with no obligation.',
    points: ['A look at your current social presence and where it leaks',
      'The one problem costing you customers',
      'One clear step you can start with tomorrow'],
    note: 'Times are confirmed on WhatsApp, and the reply comes from me, not from a system.',
    noJs: 'The form needs JavaScript. You can book on WhatsApp instead.',
    noJsBtn: 'Book on WhatsApp'
  }
};
const TST = {
  ar: {title: 'آراء العملاء', lead: 'كلام من ناس اشتغلت معاهم، منشور زي ما قالوه.'},
  en: {title: 'What clients say', lead: 'Words from people I have worked with, published as they said them.'}
};
const consSection = page => {
  const c = CONS[lang] || CONS.en;
  const w = wa(lang === 'ar' ? 'مرحبًا، عايز أحجز استشارة 20 دقيقة' : 'Hello, I would like to book the 20-minute consultation');
  return `<section class="sec consult-sec" id="consultation"><div class="wrap"><div class="two"><div><p class="gold small">${esc(c.eyebrow)}</p><h2>${esc(c.title)}</h2><p class="lead">${esc(c.lead)}</p><ul class="feat">${c.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul><p class="small mut">${esc(c.note)}</p></div><div class="cons" data-ebaa-consult data-page="${esc(page)}" data-lang="${lang}"><noscript><p class="small mut">${esc(c.noJs)}</p><p><a class="btn p" href="${esc(w)}" target="_blank" rel="noopener noreferrer">${esc(c.noJsBtn)}</a></p></noscript></div></div></div></section>`;
};
const tstSection = () => {
  const c = TST[lang] || TST.en;
  return `<section class="sec" data-ebaa-testimonials hidden><div class="wrap"><h2>${esc(c.title)}</h2><p class="lead">${esc(c.lead)}</p><div class="tst-grid" data-ebaa-testimonials-grid></div></div></section>`;
};

const pages = {
  home: () => [
    `<section class="hero"><div class="wrap"><div><p class="gold">${esc(t(P.bio.short))}</p><h1>${esc(t(P.tagline)[0])}<br>${esc(t(P.tagline)[1])}</h1><p class="lead">${esc(t(P.bio.medium))}</p><div class="cta"><a class="btn p" href="{R}contact/">${esc(ui('contactCta'))}</a><a class="btn" href="{R}portfolio/">${esc(ui('portfolio'))}</a></div>${socialsHtml()}</div><div class="portrait"><img src="{R}assets/profile/profile-800.webp" alt="${esc(t(P.professionalName))}" width="800" height="800" loading="eager" fetchpriority="high" srcset="{R}assets/profile/profile-400.webp 400w, {R}assets/profile/profile-640.webp 640w, {R}assets/profile/profile-800.webp 800w" sizes="(max-width: 760px) 270px, (max-width: 820px) 300px, (max-width: 1200px) 40vw, 470px">${chips(['p1', 'p2', 'p3'].map(ui))}</div></div></section>`,
    railHtml(),
    dashHtml(),
    toolHtml(),
    sec(ui('who'), `<div class="two"><p class="big">${esc(t(P.bio.long))}</p>${logoHtml()}</div>`),
    sec(ui('do'), svGrid()),
    sec(ui('learn'), skGrid()),
    tstSection(),
    sec(ui('going'), `<div><p class="big">${esc(t(P.journeyStatement))}</p><div class="cta mt"><a class="btn p" href="{R}information/">${esc(ui('information'))}</a><a class="btn" href="{R}press/">${esc(ui('press'))}</a><a class="btn" href="{R}social/">${esc(ui('social'))}</a></div></div>`)
  ],
  services: () => [
    head(ui('services')),
    sec(null, `<div class="cta"><a class="btn p" href="{R}marketing-alexandria/">${esc(lang === 'ar' ? 'تسويق إلكتروني في الإسكندرية' : 'Digital marketing in Alexandria')}</a><a class="btn" href="#catalog">${esc(lang === 'ar' ? 'دليل الخدمات الكامل' : 'Full service catalog')}</a></div>`),
    sec(null, svGrid()),
    catSection(),
    sec(ui('packages'), `<div>${pkGroup('foundation', 'pkFndTitle', 'pkFndIntro', 'pkFndNote')}${pkGroup('operations', 'pkOpsTitle', 'pkOpsIntro', 'pkOpsNote')}<p class="small mut mt">${esc(ui('estNote'))}</p></div>`),
    sec(ui('termsTitle'), `<div class="two">${tmBlk('foundation')}${tmBlk('operations')}</div>`),
    consSection('services'),
    tstSection(),
    sec(ui('articles'), `<p class="lead">${esc(ui('articlesIntro'))}</p><div class="cta"><a class="btn" href="{R}articles/">${esc(ui('allArticles'))}</a><a class="btn" href="{R}portfolio/">${esc(ui('portfolio'))}</a></div>`)
  ],
  'marketing-alexandria': () => {
    const m = MKT[lang] || MKT.en;
    const cards = a => `<div class="grid">${a.map(s => `<article class="card"><h3>${esc(s.t)}</h3><p class="mut">${esc(s.d)}</p></article>`).join('')}</div>`;
    const steps = a => `<ol class="tl">${a.map(s => `<li><b>${esc(s.t)}</b><p>${esc(s.d)}</p></li>`).join('')}</ol>`;
    const faq = a => `<div class="grid">${a.map(q => `<details class="card"><summary><strong>${esc(q.q)}</strong></summary><p class="mut mt">${esc(q.a)}</p></details>`).join('')}</div>`;
    const wa = 'https://wa.me/201026531399?text=' + encodeURIComponent(lang === 'ar' ? 'مرحبًا، عايز أعرف أكتر عن التسويق الإلكتروني في الإسكندرية' : 'Hello, I would like to know more about digital marketing in Alexandria');
    return [
      head(m.h1),
      sec(null, `<p class="lead">${esc(m.lead)}</p><div class="two">${m.intro.map(x => `<p class="big">${esc(x)}</p>`).join('')}</div><div class="cta mt"><a class="btn p" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">${esc(m.ctaBtn)}</a><a class="btn" href="{R}services/">${esc(m.packagesBtn)}</a></div>`),
      sec(m.servicesTitle, cards(m.services)),
      sec(m.processTitle, steps(m.process)),
      sec(m.localTitle, `<p class="big">${esc(m.local)}</p>`),
      sec(m.packagesTitle, `<p class="big">${esc(m.packages)}</p><div class="cta mt"><a class="btn" href="{R}services/">${esc(m.packagesBtn)}</a><a class="btn" href="{R}articles/">${esc(ui('articles'))}</a></div>`),
      sec(m.faqTitle, faq(m.faq))
    ];
  },
  privacy: () => {
    const p = PRIV[lang] || PRIV.en;
    return [
      head(p.title),
      sec(null, `<p class="lead">${esc(p.intro)}</p><p class="mut small">${esc(p.updated)}</p>`),
      sec(null, p.sections.map(x => `<div class="card"><h2 class="h3">${esc(x.t)}</h2><p class="mut">${esc(x.d)}</p></div>`).join(''))
    ];
  },
  information: () => {
    const A = (P.about && (P.about[lang] || P.about.en)) || null;
    if (!A) return [head(ui('information')), sec(ui('about'), `<p class="big">${esc(t(P.bio.long))}</p>`), sec(ui('skills'), skGrid()), sec(ui('services'), svGrid())];
    const meta = (A.sections.find(s => s.meta && s.meta.length) || {}).meta || [];
    const profSec = A.sections.find(s => s.profiles && s.profiles.length) || null;
    const blocks = A.sections.filter(s => s.p && s.p.length);
    const val = v => /^https?:/.test(v) ? `<a href="${esc(v)}" dir="ltr">${esc(v.replace(/^https?:\/\//, ''))}</a>`
      : /@/.test(v) ? `<a href="mailto:${esc(v)}" dir="ltr">${esc(v)}</a>` : esc(v);
    const aside = `<aside class="about-aside"><figure class="portrait"><img src="{R}assets/profile/profile-800.webp" alt="${esc(t(P.professionalName))}" width="800" height="800" loading="eager"></figure>`
      + (meta.length ? `<dl class="about-meta">${meta.map(m => `<div><dt>${esc(m.label)}</dt><dd>${val(m.value)}</dd></div>`).join('')}</dl>` : '')
      + (profSec ? `<div class="about-profiles"><h2 class="small">${esc(profSec.h)}</h2><ul>${profSec.profiles.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.label)}</a></li>`).join('')}</ul></div>` : '')
      + `<p class="mt"><a class="btn sm" href="{R}press/">${esc(ui('press'))}</a></p></aside>`;
    const body = `<div class="about-body">${A.intro.map(x => `<p class="lead">${esc(x)}</p>`).join('')}${blocks.map(s => `<section class="about-block"><h2>${esc(s.h)}</h2>${s.p.map(x => `<p>${esc(NUMS(x))}</p>`).join('')}</section>`).join('')}</div>`;
    return [head(A.heading), `<section class="sec about"><div class="wrap about-in">${aside}${body}</div></section>`, sec(ui('skills'), skGrid()), sec(ui('services'), svGrid())];
  },
  portfolio: () => {
    const groups = [
      {id:'channels', type:'channel', h:{en:'Nine Arabic YouTube channels', ar:'تسع قنوات يوتيوب عربية'}, n:{en:'Owned and produced inside the EBAA network: idea, script, voice, illustration and publishing.', ar:'ملكي ومن إنتاج شبكة EBAA: الفكرة والكتابة والصوت والرسم والنشر.'}},
      {id:'client-work', type:'project', h:{en:'Client work', ar:'شغل لعملاء'}, n:{en:'Brand identity design, delivered and published for the client.', ar:'تصميم هوية بصرية، اتسلّم واتنشر للعميل.'}},
      {id:'platform', type:'platform', h:{en:'Own platform', ar:'منصة خاصة'}, n:{en:'Built and run for my own work.', ar:'بناها وبدير عليها شغله.'}}
    ].map(g => ({...g, items: PR.filter(p => p.type === g.type)})).filter(g => g.items.length);
    const media = p => p.banner
      ? `<div class="work-media chan"><img class="chan-banner" src="{R}${esc(p.banner)}" alt="${esc(t(p.title))}" loading="lazy" decoding="async"></div>`
      : p.thumbnail
      ? `<div class="work-media"><img src="{R}${esc(p.thumbnail)}" alt="${esc(t(p.title))}" loading="lazy" decoding="async"${p.type === 'channel' ? ' class="sq"' : ''}></div>`
      : `<div class="work-media"><div class="work-tile" aria-hidden="true"><span>${esc(t(p.title))}</span></div></div>`;
    const body = p => `<div class="work-body"><h3>${esc(t(p.title))}</h3><p class="work-meta">${esc([p.role, p.year].filter(Boolean).join(' · '))}</p><p class="mut">${esc(t(p.shortDescription))}</p></div>`;
    const card = p => {
      const inner = `${media(p)}${body(p)}`;
      if (p.links && p.links.length) return `<a class="card work" href="${esc(p.links[0].url)}" target="_blank" rel="noopener noreferrer">${inner}<span class="work-link">${esc(t(p.links[0].label))}</span></a>`;
      if (p.type === 'project') return `<a class="card work" href="{R}portfolio/?p=${encodeURIComponent(p.slug)}">${inner}<span class="work-link">${esc(ui('overview'))}</span></a>`;
      return `<article class="card work">${inner}</article>`;
    };
    const nav = groups.length > 1 ? `<nav class="work-nav" aria-label="${esc(ui('portfolio'))}">${groups.map(g => `<a href="#${g.id}">${esc(t(g.h))}</a>`).join('')}</nav>` : '';
    return [
      head(ui('portfolio')),
      sec(null, `<div class="work-intro"><p class="lead">${esc(t({en:'Work I own and work I was commissioned for. Every item below is mine or was delivered by me; nothing here is a sample.', ar:'شغل أملكه وشغل اتعملت عليه. كل حاجة تحت دي شغلي أو سلّمتها بنفسي، ومفيش نماذج وهمية.'}))}</p>${nav}</div>`),
      ...groups.map(g => `<section class="sec work-group" id="${g.id}"><div class="wrap"><div class="group-head"><h2>${esc(t(g.h))}</h2><p class="mut">${esc(t(g.n))}</p></div><div class="grid work-grid">${g.items.map(card).join('')}</div></div></section>`)
    ];
  },
  articles: () => {
    const list = ARTS.length ? `<div class="art-list">${ARTS.map(artCardHtml).join('')}</div>` : `<p class="empty">${esc(ui('noArticles'))}</p>`;
    return [head(ui('articles')), sec(null, `<p class="lead">${esc(ui('articlesIntro'))}</p>` + list)];
  },
  article: () => {
    const a = ARTS.find(x => x.slug === currentSlug);
    if (!a) return [head(ui('notFound')), sec(null, `<p class="empty">${esc(ui('notFound'))}</p>`)];
    const x = a.langs[lang] || a.langs.en || a.langs.ar, other = Object.keys(a.langs).find(k => k !== x.lang);
    const body = mdToHtml(stripFm(readFileSync(x.file, 'utf8')));
    const rel = ARTS.filter(r => r.slug !== a.slug).slice(0, 3);
    const byline = `<div class="byline"><img class="avatar" src="{R}assets/profile/profile-800.webp" alt="${esc(tl(P.professionalName, x.lang))}" width="96" height="96" loading="eager" decoding="async"><div class="byline-txt"><a class="byline-name" href="{R}information/">${esc(tl(P.professionalName, x.lang))}</a><p class="small mut">${esc(x.byline || tl(P.bio.short, x.lang))}</p><p class="art-meta"><time datetime="${esc(a.date)}">${esc(fmtDate(a.date, x.lang))}</time><span class="dot">·</span><span>${x.minutes} ${esc(uiL('minRead', x.lang))}</span>${a.draft ? `<span class="badge">${esc(uiL('draftNote', x.lang))}</span>` : ''}</p></div></div>`;
    const cover = a.cover ? `<figure class="art-cover"><img src="{R}${esc(a.cover)}" alt="${esc(x.title)}" width="1600" height="900" loading="eager" decoding="async"></figure>` : '';
    const author = `<aside class="card author"><img class="avatar lg" src="{R}assets/profile/profile-800.webp" alt="${esc(tl(P.professionalName, x.lang))}" width="800" height="800" loading="lazy" decoding="async"><div><p class="gold small">${esc(ui('writtenBy'))}</p><h3>${esc(tl(P.professionalName, x.lang))}</h3><p class="mut small">${esc(tl(P.bio.official, x.lang))}</p><div class="cta"><a class="btn" href="{R}information/">${esc(ui('about'))}</a><a class="btn p" href="{R}contact/">${esc(ui('contactCta'))}</a></div>${socialsHtml()}</div></aside>`;
    return [head(x.title, x.lang), sec(null, `<div class="art-head" lang="${x.lang}" dir="${x.lang === 'ar' ? 'rtl' : 'ltr'}">${cover}${byline}<p class="lead">${esc(x.summary)}</p>${shareRowHtml(a, x)}<div class="prose" lang="${x.lang}" dir="${x.lang === 'ar' ? 'rtl' : 'ltr'}">${body}</div>${a.platforms?.length ? `<p class="small mut mt">${esc(ui('alsoOn'))}: ${a.platforms.map(q => esc(q.label)).join(' · ')}</p>` : ''}${author}<div class="cta mt"><a class="btn p" href="{R}services/">${esc(ui('services'))}</a><a class="btn" href="{R}portfolio/">${esc(ui('portfolio'))}</a><a class="btn" href="{R}press/">${esc(ui('press'))}</a></div><div class="art-lang">${other ? `<a class="btn sm" href="{R}${DIRS[other]}articles/${a.slug}/" hreflang="${other}">${esc(ui(other === 'ar' ? 'readInAr' : 'readInEn'))}</a>` : ''}<a class="btn" href="{R}articles/">${esc(ui('allArticles'))}</a></div><div id="ebaa-comments" data-slug="${esc(a.slug)}" data-title="${esc(x.title)}"></div><div data-ebaa-views data-slug="${esc(a.slug)}" data-lang="${x.lang}" hidden></div><script src="/portal/assets/js/comments.js" defer></script></div>`),
      rel.length ? sec(ui('moreArticles'), `<div class="art-list">${rel.map(artCardHtml).join('')}</div>`) : null];
  },
  certifications: () => {
    const link = c => typeof c.credentialUrl === 'string' && /^https:\/\//.test(c.credentialUrl);
    const issuers = [...new Set(CF.map(c => t(c.issuer)).filter(Boolean))];
    const years = CF.map(c => String(c.date || '').slice(0, 4)).filter(Boolean).sort();
    const hours = CF.reduce((s2, c) => s2 + (Number(c.hours) || 0), 0);
    const star = CF.find(c => c.featured) || CF[0];
    const fact = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>` : '';
    const stat = (v, l, note) => `<li class="cert-stat"><b>${esc(v)}</b><span>${esc(l)}</span>${note ? `<small class="mut">${esc(note)}</small>` : ''}</li>`;
    const lead = lang === 'ar'
      ? `${CF.length} شهادة من ${issuers.length} جهة مانحة، بين ${years[0]} و${years[years.length - 1]}. أكبرها مسار الأمن السيبراني من المعهد القومي للاتصالات: ${star.hours} ساعة.`
      : `${CF.length} certificates from ${issuers.length} issuing bodies, between ${years[0]} and ${years[years.length - 1]}. The largest is the cybersecurity track from Egypt's National Telecommunication Institute: ${star.hours} hours.`;
    const hero = `<section class="cert-hero"><div class="wrap cert-hero-in"><figure class="cert-portrait"><img src="{R}assets/profile/profile-800.webp" alt="${esc(ui('certPortrait'))}" width="800" height="800" loading="eager" decoding="async"><figcaption>${esc(ui('certPortrait'))}</figcaption></figure><div class="cert-hero-txt"><p class="gold small">${esc(ui('certifications'))}</p><h1>${esc(ui('certifications'))}</h1><p class="lead">${esc(lead)}</p><ul class="cert-stats">${stat(CF.length, ui('certStatCerts'))}${stat(issuers.length, ui('certStatIssuers'))}${stat(years[0] + '–' + years[years.length - 1], ui('certStatSpan'))}${stat(hours, ui('certStatHours'), ui('certHoursNote'))}</ul>${CG.verifyNote ? `<p class="small mut">${esc(t(CG.verifyNote))}</p>` : ''}</div></div></section>`;
    const flag = `<section class="sec cert-flag-sec"><div class="wrap"><div class="cert-flag"><figure class="cert-flag-img"><img src="{R}${esc(star.image)}" alt="${esc(t(star.title))}" loading="eager" decoding="async"><figcaption>${esc(ui('certScan'))}</figcaption></figure><div class="cert-flag-body"><span class="badge">${esc(ui('certFlagship'))}</span><h2>${esc(t(star.title))}</h2><p class="gold">${esc(t(star.issuer))}</p><p class="mut small">${esc(t(star.organizer))}</p><dl class="cert-facts">${fact(ui('certPeriod'), t(star.period))}${fact(ui('certHours'), star.hours)}${fact(ui('certScore'), star.score)}${fact(ui('certVerifyShort'), link(star) ? ui('certVerifyYes') : ui('certVerifyNo'))}</dl><p>${esc(t(star.description))}</p></div></div></div></section>`;
    const card = c => `<article class="card cert-card"><div class="cert-thumb">${c.image ? `<img src="{R}${esc(c.image)}" alt="${esc(t(c.title))}" loading="lazy" decoding="async">` : ''}</div><div class="cert-card-body"><h3>${esc(t(c.title))}</h3><p class="mut small">${esc([t(c.issuer) || t(c.organizer), c.date ? fmtDate(c.date, lang) : ui('certNoDate')].filter(Boolean).join(' · '))}</p>${c.description ? `<p class="cert-scope small">${esc(t(c.description))}</p>` : ''}<p class="cert-meta">${Number(c.hours) ? `<span class="pill">${esc(String(c.hours))} ${esc(ui('certHoursShort'))}</span>` : ''}<span class="pill ${link(c) ? 'ok' : 'dim'}">${esc(link(c) ? ui('certVerifyShort') : ui('certVerifyNo'))}</span></p></div></article>`;
    // Two visibly separate halves: specialisations (a whole track finished) and
    // single course completions. CG.kinds decides the order and the wording.
    const kindOf = c => c.kind || 'course';
    const grid = items => `<div class="cert-grid">${items.map(card).join('')}</div>`;
    const groupBlock = (gr, kind) => {
      const items = CF.filter(c => c.group === gr.id && kindOf(c) === kind);
      if (!items.length) return '';
      const body = `${gr.lead ? `<p class="lead">${esc(NUMS(t(gr.lead)))}</p>` : ''}${gr.details ? `<details class="cert-details"><summary>${esc(ui('certAboutIssuer'))}</summary><p class="small mut">${esc(t(gr.details))}</p></details>` : ''}${grid(items)}`;
      return sec(t(gr.title), `${gr.level ? `<p class="gold small">${esc(t(gr.level))}</p>` : ''}${body}`);
    };
    const kindHead = k => k.title ? `<section class="sec rv in cert-kind"><div class="wrap"><h2 class="cert-kind-title">${esc(t(k.title))}</h2>${k.lead ? `<p class="lead">${esc(t(k.lead))}</p>` : ''}</div></section>` : '';
    const kinds = CG.kinds && CG.kinds.length ? CG.kinds : [{id: 'course', grouped: true}];
    const blocks = kinds.flatMap(k => {
      if (k.grouped) return [kindHead(k), ...CG.groups.map(gr => groupBlock(gr, k.id))];
      const items = CF.filter(c => kindOf(c) === k.id);
      if (!items.length) return [];
      return [`<section class="sec rv in cert-kind-block"><div class="wrap"><h2 class="cert-kind-title">${esc(t(k.title))}</h2>${k.lead ? `<p class="lead">${esc(t(k.lead))}</p>` : ''}${grid(items)}</div></section>`];
    });
    return [hero, flag, ...blocks, CG.outro ? sec(null, `<p class="mut small">${esc(t(CG.outro))}</p>`) : ''];
  },
  social: () => {
    const order = ['Professional', 'Personal', 'Technical', 'Content', 'Communication'], g = {};
    S.forEach(s => (g[s.type === 'personal' ? 'Personal' : s.category] ??= []).push(s));
    return [head(ui('social')), ...[...order, ...Object.keys(g).filter(k => !order.includes(k))].filter(k => g[k]).map(k =>
      sec(ui(k.toLowerCase()), `<div class="grid">${g[k].map(s => `<a class="card soc-card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span class="soc-badge" aria-hidden="true">${socSvg(s.platform)}</span><span class="soc-txt"><span class="soc-top"><strong>${esc(s.platform)}</strong><span class="soc-go" aria-hidden="true">&#8599;</span></span><span class="mut" dir="ltr">${esc(s.username)}</span>${s.description ? `<span class="small">${esc(t(s.description))}</span>` : ''}</span></a>`).join('')}</div>`, k === 'Personal' ? 'paper' : ''))];
  },
  contact: () => {
    const c = P.contact, row = (l, v, href) => `<li class="row"><span class="lab">${esc(ui(l))}</span><a href="${href}" dir="ltr">${esc(v)}</a></li>`,
      pRow = (l, v) => `<li class="row"><span class="lab">${esc(ui(l))}</span><span dir="ltr">${esc(v)}</span></li>`;
    return [
      head(ui('contact')),
      sec(null, `<div class="two"><div class="card pro"><h2 class="h3">${esc(ui('professional'))}</h2><ul class="rows">${row('email', c.professional.email, 'mailto:' + c.professional.email)}${row('phone', c.professional.whatsapp, 'tel:' + c.professional.whatsapp.replace(/\s/g, ''))}${row('whatsapp', c.professional.whatsapp, c.professional.whatsappUrl)}${c.professional.telegram ? row('telegram', c.professional.telegram, 'https://t.me/' + c.professional.telegram.slice(1)) : ''}</ul></div>${c.payment ? `<div class="card pay"><h2 class="h3">${esc(ui('paymentMethods'))}</h2><ul class="rows">${c.payment.vodafoneCash ? pRow('vodafoneCash', c.payment.vodafoneCash) : ''}${c.payment.instapay ? pRow('instapay', c.payment.instapay) : ''}</ul></div>` : ''}</div>`),
      c.address ? sec(ui('addressTitle'), `<div class="card"><p><strong>${esc(tl(c.address.venue, lang))}</strong></p><p>${esc(tl(c.address.line1, lang))}<br>${esc(tl(c.address.line2, lang))}</p><p class="mut small">${esc(tl(c.address.note, lang))}</p><p class="mt"><a class="btn" href="${esc(c.mapsUrl)}" target="_blank" rel="noopener noreferrer">${esc(ui('openMap'))}</a></p><iframe src="https://maps.google.com/maps?q=The+Circle+Roushdy+15+Syria+Street+Alexandria&z=16&output=embed" width="100%" height="320" class="map-frame" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${esc(ui('addressTitle'))}"></iframe></div>`) : '',
      sec(null, `<p class="mut small">${lang === 'ar'
        ? 'مفيش فورم تواصل على الصفحة دي بقصد: الرسائل بتوصل على الإيميل أو واتساب أو تليجرام، والرد بيجي من شخص مش من نظام آلي.'
        : 'There is no contact form on this page on purpose: messages arrive by email, WhatsApp or Telegram, and a person replies, not a system.'}</p>`),
      consSection('contact'),
      sec(ui('social'), `<div>${socialsHtml()}<p class="mt"><a class="btn" href="{R}social/">${esc(ui('social'))}</a></p></div>`)
    ];
  }
};

const pageTargets = [];
// The portal is a nav link, not a page this generator builds: /portal/ is a static app.
const NAV_PAGES = NAV.filter(p => p !== 'portal');
for (const L of ['en', 'ar']) {
  for (const p of NAV_PAGES) {
    const dir = `${DIRS[L]}${p === 'home' ? '' : `${p}/`}`,
          up = dir.split('/').filter(Boolean).length;
    pageTargets.push({
      page: p, lang: L, slug: null, file: `${dir}index.html`,
      root: up ? '../'.repeat(up) : './',
      // Where the language switch goes: the same page in the other language.
      counterpart: `${DIRS[other(L)]}${p === 'home' ? '' : `${p}/`}`
    });
  }
}
// The Alexandria landing page is not in the main nav, but it is generated and prerendered
// like every other page: /marketing-alexandria/ and /ar/marketing-alexandria/.
for (const L of ['en', 'ar']) {
  const dir = `${DIRS[L]}marketing-alexandria/`, up = dir.split('/').filter(Boolean).length;
  pageTargets.push({
    page: 'marketing-alexandria', lang: L, slug: null, file: `${dir}index.html`,
    root: up ? '../'.repeat(up) : './',
    counterpart: `${DIRS[other(L)]}marketing-alexandria/`
  });
}
// The privacy policy is a plain page outside the nav, generated like the others.
for (const L of ['en', 'ar']) {
  const dir = `${DIRS[L]}privacy/`, up = dir.split('/').filter(Boolean).length;
  pageTargets.push({
    page: 'privacy', lang: L, slug: null, file: `${dir}index.html`,
    root: up ? '../'.repeat(up) : './',
    counterpart: `${DIRS[other(L)]}privacy/`
  });
}
// One target per article and per language it exists in: /articles/<slug>/ and /ar/articles/<slug>/.
for (const a of ARTS.filter(x => x?.slug)) {
  for (const L of ['en', 'ar']) {
    const dir = `${DIRS[L]}articles/${a.slug}/`, up = dir.split('/').filter(Boolean).length;
    pageTargets.push({
      page: 'article', lang: L, slug: a.slug, file: `${dir}index.html`,
      root: up ? '../'.repeat(up) : './',
      counterpart: `${DIRS[other(L)]}articles/${a.slug}/`
    });
  }
}
const targets = pageTargets;

for (const t of targets) {
  const {page, file, root, counterpart} = t;
  lang = t.lang || 'en';
  currentSlug = t.slug;
  let html = readFileSync(file, 'utf8');
  // {R} is the site root (assets, data). Page links also carry the language prefix.
  const linkRoot = root + (lang === 'ar' ? 'ar/' : '');
  // The press kit is one bilingual page at /press/, outside the language folders, so its
  // links point at the site root rather than at the current language.
  const fill = s => String(s).replaceAll('{R}assets/', `${root}assets/`)
    .replaceAll('{R}portal/', `${root}portal/?lang=${lang}`)
    .replaceAll('{R}press/', `${root}press/`)
    .replaceAll('{R}', linkRoot);
  const parts = [...pages[page]().filter(Boolean), ...(page === 'contact' ? [] : [cta()])].map(fill);
  html = html
    .replace('<header id="hdr"></header>', `<header id="hdr">${fill(headerHtml(page, root + (counterpart ?? '')))}</header>`)
    .replace(/<main id="main" tabindex="-1">[\s\S]*?<\/main>/, `<main id="main" tabindex="-1">${parts.join('')}</main>`)
    .replace('<footer id="ftr"></footer>', `<footer id="ftr">${fill(footerHtml())}</footer>`);
  writeFileSync(file, html);
  console.log(`prerendered ${file}`);
}
