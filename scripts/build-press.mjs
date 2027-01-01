// Builds /press/ - a static bilingual press kit page.
// No app.js on this page: the whole document is server-rendered, so a journalist,
// a crawler or a no-JS reader gets the full text, the assets and the contact details.
// Run from repo root after scripts/prerender.mjs: node scripts/build-press.mjs
import {readFileSync, writeFileSync, mkdirSync} from 'fs';
import {SITE} from './site.mjs';
import {socPath} from '../assets/js/soc-icons.mjs';

const J = f => JSON.parse(readFileSync(f, 'utf8'));
const P = J('data/profile.json'), S = J('data/social-links.json'), PR = J('data/projects.json'),
      CF = J('data/certificates.json'), PK = J('data/packages.json'), SK = J('data/skills.json');
const R = '{{R}}';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Same brand mark as the rest of the site: the footer row and the /social/ cards
// draw the real logo, never a two-letter stand-in.
const socSvg = p => { const d = socPath(p); return d ? `<svg class="soc-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>` : ''; };
const t = (v, l) => (v && typeof v === 'object') ? (v[l] ?? v.en ?? '') : (v ?? '');

const NAME_EN = t(P.professionalName, 'en'), NAME_AR = t(P.professionalName, 'ar');
const MAIL = P.contact.professional.email, WA = P.contact.professional.whatsappUrl,
      TEL = P.contact.professional.telegram, PHONE = P.contact.professional.phone,
      WA_TXT = P.contact.professional.whatsapp;

const NAV = [['', 'Home'], ['services/', 'Services'], ['information/', 'Information'], ['portfolio/', 'Portfolio'],
  ['articles/', 'Articles'], ['certifications/', 'Certifications'], ['social/', 'Social Hub'], ['contact/', 'Contact']];
const navHtml = () => NAV.map(([href, label]) => `<a href="${R}${href}">${label}</a>`).join('');
const header = `<header id="hdr"><div class="wrap bar"><a class="brand" href="${R}"><img src="${R}assets/branding/crown.webp" alt="" width="100" height="68"><span>${esc(NAME_EN)}</span></a><nav aria-label="Main">${navHtml()}</nav><a id="lt" class="btn sm" href="{{R}}ar/press/" hreflang="ar" lang="ar">العربية</a></div></header>`;
const footer = `<footer id="ftr"><div class="wrap foot"><div class="plate"><img src="${R}assets/branding/logo-900.webp" alt="${esc(NAME_EN)} logo" width="900" height="600" loading="lazy" decoding="async"></div><div><strong>${esc(NAME_EN)}</strong><p class="mut small">${esc(t(P.bio.short, 'en'))}</p><p class="mut small">© ${new Date().getFullYear()} ${esc(t(P.name, 'en'))}. All rights reserved.</p></div><nav aria-label="Footer">${navHtml()}</nav><div><ul class="soc">${S.filter(s => s.featured).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span class="sr">${esc(s.platform)}</span><span class="soc-round" aria-hidden="true">${socSvg(s.platform)}</span></a></li>`).join('')}</ul><p class="small"><a href="mailto:${esc(MAIL)}" dir="ltr">${esc(MAIL)}</a></p></div></div></footer>`;

const row = (label, value, href) => `<li class="row"><span class="lab">${esc(label)}</span>${href ? `<a href="${esc(href)}" dir="ltr">${esc(value)}</a>` : `<span>${esc(value)}</span>`}</li>`;
const sec = (title, body) => `<section class="sec"><div class="wrap">${title ? `<h2>${title}</h2>` : ''}${body}</div></section>`;
const asset = (name, meta, path) => `<article class="card"><h3>${esc(name)}</h3><p class="mut small">${esc(meta)}</p><p><a class="btn sm" href="${R}${path}" download>${esc('تحميل / Download')}</a></p></article>`;
const arBlock = body => `<div lang="ar" dir="rtl">${body}</div>`;
const enBlock = body => `<div lang="en" dir="ltr">${body}</div>`;

const pkgCount = PK.length, certCount = CF.length, projCount = PR.length;
const counts = new Map();
for (const c of CF) { const k = t(c.issuer, 'en'); if (k) counts.set(k, (counts.get(k) || 0) + 1); }
const certIssuers = [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
const skillsAr = SK.flatMap(g => (g.items || []).map(x => t(x, 'ar'))).join('، ');
const skillsEn = SK.flatMap(g => (g.items || []).map(x => t(x, 'en'))).join(', ');
const projTags = PR.map(p => `<li class="tag">${esc(t(p.title, 'ar'))}</li>`).join('');

const factsAr = `<ul class="rows">
  ${row('الاسم الكامل', t(P.name, 'ar'))}
  ${row('الاسم المهني', NAME_AR)}
  ${row('العلامة التجارية', 'EBAA')}
  ${row('تاريخ الميلاد', t(P.birthDate, 'ar'))}
  ${row('المقر', 'الإسكندرية، مصر')}
  ${row('المجالات', skillsAr)}
  ${row('الموقع', SITE.replace(/^https?:\/\//, ''), SITE)}
</ul>`;
const factsEn = `<ul class="rows">
  ${row('Full name', t(P.name, 'en'))}
  ${row('Professional name', NAME_EN)}
  ${row('Brand', 'EBAA')}
  ${row('Date of birth', t(P.birthDate, 'en'))}
  ${row('Based in', 'Alexandria, Egypt')}
  ${row('Fields', skillsEn)}
  ${row('Website', SITE.replace(/^https?:\/\//, ''), SITE)}
</ul>`;
const contactAr = `<ul class="rows">
  ${row('البريد المهني', MAIL, 'mailto:' + MAIL)}
  ${row('الهاتف', P.contact.professional.whatsapp, 'tel:' + P.contact.professional.whatsapp.replace(/\s/g, ''))}
  ${row('واتساب', WA_TXT, WA)}
  ${row('تيليجرام', TEL, 'https://t.me/' + TEL.replace(/^@/, ''))}
  ${row('لينكدإن', 'linkedin.com/in/engineerbelalaymanahmed', 'https://www.linkedin.com/in/engineerbelalaymanahmed')}
</ul><p class="small mut">للتصريحات والمقابلات والاستفسارات الصحفية.</p>`;
const contactEn = `<ul class="rows">
  ${row('Professional email', MAIL, 'mailto:' + MAIL)}
  ${row('Phone', P.contact.professional.whatsapp, 'tel:' + P.contact.professional.whatsapp.replace(/\s/g, ''))}
  ${row('WhatsApp', WA_TXT, WA)}
  ${row('Telegram', TEL, 'https://t.me/' + TEL.replace(/^@/, ''))}
  ${row('LinkedIn', 'linkedin.com/in/engineerbelalaymanahmed', 'https://www.linkedin.com/in/engineerbelalaymanahmed')}
</ul><p class="small mut">For statements, interviews and press enquiries.</p>`;

const body = `
<section class="phead"><div class="wrap">
  <h1><span lang="ar" dir="rtl">الملف الصحفي</span> · <span lang="en" dir="ltr">Press kit</span></h1>
  ${arBlock(`<p class="lead">بيانات وأصول جاهزة للنشر عن ${esc(NAME_AR)} وعلامته التجارية EBAA. كل بند هنا يمكن التحقق منه من صفحات الموقع، والروابط موجودة معه.</p>`)}
  ${enBlock(`<p class="lead">Ready-to-publish facts and assets for ${esc(NAME_EN)} and his brand EBAA. Each item links to the page on this site that supports it.</p>`)}
</div></section>

${sec('نبذة · Biography', `<div class="two">
  ${arBlock(`<p class="big">${esc(t(P.bio.long, 'ar'))}</p><p class="gold">${esc(t(P.bio.short, 'ar'))}</p>`)}
  ${enBlock(`<p class="big">${esc(t(P.bio.long, 'en'))}</p><p class="gold">${esc(t(P.bio.short, 'en'))}</p>`)}
</div>`)}

${sec('بيانات سريعة · At a glance', `<div class="two">${arBlock(factsAr)}${enBlock(factsEn)}</div>`)}

${sec('العمل · Work', `<div class="two">
  ${arBlock(`<p><strong>EBAA</strong> — ${pkgCount} باقات حضور رقمي في عيلتين: تأسيس لمرة واحدة، وتشغيل شهري. <a href="${R}services/">تفاصيل الباقات والبنود</a>.</p>
  <p class="mt"><strong>المشاريع</strong> — ${projCount} مشاريع محتوى وعلامات موثّقة على الموقع: <a href="${R}portfolio/">صفحة المشاريع</a>.</p>
  <ul class="tags">${projTags}</ul>
  <p class="mt"><strong>المقالات</strong> — <a href="${R}articles/">أرشيف المقالات</a>.</p>`)}
  ${enBlock(`<p><strong>EBAA</strong> — ${pkgCount} digital presence packages in two families: one-time setup and monthly operations. <a href="${R}services/">Packages and what they include</a>.</p>
  <p class="mt"><strong>Projects</strong> — ${projCount} content and brand projects documented on the site: <a href="${R}portfolio/">portfolio</a>.</p>
  <p class="mt"><strong>Articles</strong> — <a href="${R}articles/">article archive</a>.</p>`)}
</div>`)}

${sec('الشهادات · Certifications', `<div class="two">
  ${arBlock(`<p>${certCount} شهادة تدريب مسجّلة على الموقع، مع رابط تحقق عند توفره من الجهة المانحة. من الجهات: ${esc(certIssuers.join('، '))}.</p>
  <p class="mt"><a class="btn sm" href="${R}certifications/">صفحة الشهادات</a></p>`)}
  ${enBlock(`<p>${certCount} training certificates are listed on the site, each with a verification link where the issuer provides one. Issuers include ${esc(certIssuers.join(', '))}.</p>
  <p class="mt"><a class="btn sm" href="${R}certifications/">Certifications page</a></p>`)}
</div>`)}

${sec('أصول للاستخدام الصحفي · Press assets', `
  ${arBlock(`<p class="mut">الصور والشعار متاحة للاستخدام في التغطية الصحفية مع الإشارة إلى المصدر: ${esc(SITE.replace(/^https?:\/\//, ''))}.</p>`)}
  <div class="grid">
    ${asset('صورة شخصية / Headshot', 'WebP · 800×800', 'assets/profile/profile-800.webp')}
    ${asset('صورة شخصية — مقاس أصغر / Headshot (smaller)', 'WebP · 640×640', 'assets/profile/profile-640.webp')}
    ${asset('شعار EBAA / Logo', 'WebP · 900×600', 'assets/branding/logo-900.webp')}
    ${asset('صورة المشاركة / Social image', 'JPEG · 1200×630', 'assets/branding/og-identity.jpg')}
  </div>
  <div class="two mt">
    ${arBlock(`<ul class="rows">${row('الذهبي', '#C8973A')}${row('الذهبي الفاتح', '#E6C27A')}${row('الأسود', '#000000')}${row('الأبيض المكسور', '#F6F3EC')}</ul>`)}
    ${enBlock(`<ul class="rows">${row('Gold', '#C8973A')}${row('Light gold', '#E6C27A')}${row('Black', '#000000')}${row('Off-white', '#F6F3EC')}</ul>`)}
  </div>`)}

${sec('للتواصل · Contact', `<div class="two">${arBlock(contactAr)}${enBlock(contactEn)}</div>`)}

${sec(null, `<div class="cta"><a class="btn p" href="${R}contact/">${esc('تواصل / Get in touch')}</a><a class="btn" href="${R}articles/">${esc('المقالات / Articles')}</a></div>`)}
`;

const TITLE_EN = `Press kit - ${NAME_EN} (EBAA)`;
const DESC_EN = `Press kit for ${NAME_EN} (EBAA): biography in Arabic and English, work, certifications, downloadable headshot and brand assets, and press contact details.`;
const TITLE_AR = `الملف الصحفي - ${NAME_AR} (EBAA)`;
const DESC_AR = `ملف صحفي عن ${NAME_AR} (EBAA): نبذة بالعربية والإنجليزية، الأعمال، الشهادات، صورة شخصية وشعار قابلين للتحميل، وبيانات التواصل الصحفي.`;

const NAV_AR = [['', 'الرئيسية'], ['services/', 'الخدمات'], ['information/', 'المعلومات'], ['portfolio/', 'الأعمال'],
  ['articles/', 'المقالات'], ['certifications/', 'الشهادات'], ['social/', 'الحسابات'], ['contact/', 'تواصل']];
const navHtmlAr = () => NAV_AR.map(([href, label]) => `<a href="{{R}}${href}">${label}</a>`).join('');

const headerAr = `<header id="hdr"><div class="wrap bar"><a class="brand" href="{{R}}ar/"><img src="{{R}}assets/branding/crown.webp" alt="" width="100" height="68"><span>${esc(NAME_AR)}</span></a><nav aria-label="القائمة الرئيسية">${navHtmlAr()}</nav><a id="lt" class="btn sm" href="{{R}}press/" hreflang="en" lang="en">English</a></div></header>`;

const socialList = `<ul class="soc">${S.filter(x => x.featured).map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><span class="sr">${esc(x.platform)}</span><span class="soc-round" aria-hidden="true">${socSvg(x.platform)}</span></a></li>`).join('')}</ul>`;

const footerAr = `<footer id="ftr"><div class="wrap foot"><div class="plate"><img src="{{R}}assets/branding/logo-900.webp" alt="${esc(NAME_AR)}" width="900" height="600" loading="lazy" decoding="async"></div><div><strong>${esc(NAME_AR)}</strong><p class="mut small">${esc(t(P.bio.short, 'ar'))}</p><p class="mut small">© ${new Date().getFullYear()} ${esc(t(P.name, 'ar'))}. جميع الحقوق محفوظة.</p></div><nav aria-label="تذييل الصفحة">${navHtmlAr()}</nav><div>${socialList}<p class="small"><a href="mailto:${esc(MAIL)}" dir="ltr">${esc(MAIL)}</a></p></div></div></footer>`;

const ldFor = (url, title, desc, lang) => ({
  '@context': 'https://schema.org', '@graph': [
    {'@type': 'ProfilePage', '@id': url + '#page', url, name: title, description: desc,
      inLanguage: lang === 'ar' ? ['ar', 'en'] : ['en', 'ar'], isPartOf: {'@id': SITE + '#website'},
      about: {'@id': SITE + '#person'}, mainEntity: {'@id': SITE + '#person'}},
    {'@type': 'Person', '@id': SITE + '#person', name: t(P.name, 'en'), alternateName: [NAME_EN, NAME_AR, t(P.name, 'ar')],
      jobTitle: 'Digital Marketing Strategist', description: t(P.bio.medium, 'en'), url: SITE,
      image: SITE + 'assets/profile/profile-800.webp', email: MAIL, worksFor: {'@id': SITE + '#org'},
      sameAs: S.map(x => x.url).filter(Boolean)},
    {'@type': 'Organization', '@id': SITE + '#org', name: 'EBAA', url: SITE,
      logo: {'@type': 'ImageObject', url: SITE + 'assets/branding/logo-900.webp', width: 900, height: 600},
      founder: {'@id': SITE + '#person'}}
  ]
});

const page = (lang) => {
  const isAr = lang === 'ar', R_ = isAr ? '../../' : '../';
  const title = isAr ? TITLE_AR : TITLE_EN,
        desc = isAr ? DESC_AR : DESC_EN,
        url = `${SITE}${isAr ? 'ar/' : ''}press/`,
        skip = isAr ? 'تخطَّ إلى المحتوى' : 'Skip to content';
  const ld = JSON.stringify(ldFor(url, title, desc, lang));
  const html = `<!doctype html>
<html lang="${lang}" dir="${isAr ? 'rtl' : 'ltr'}" data-root="{{R}}" data-page="press">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; manifest-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; font-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(t(P.name, 'en'))}">
<meta name="theme-color" content="#000000">
<link rel="preload" href="{{R}}assets/fonts/tajawal-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{{R}}assets/fonts/tajawal-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="en" href="${esc(SITE)}press/">
<link rel="alternate" hreflang="ar" href="${esc(SITE)}ar/press/">
<link rel="alternate" hreflang="x-default" href="${esc(SITE)}press/">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="${esc(NAME_EN)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(SITE)}assets/branding/og-identity.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(NAME_EN)} - EBAA - press kit">
<meta property="og:locale" content="${isAr ? 'ar_EG' : 'en_US'}">
<meta property="og:locale:alternate" content="${isAr ? 'en_US' : 'ar_EG'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(SITE)}assets/branding/og-identity.jpg">
<link rel="icon" href="{{R}}assets/icons/favicon.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="{{R}}assets/icons/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="{{R}}site.webmanifest">
<link rel="stylesheet" href="{{R}}assets/css/main.css">
<script type="application/ld+json">${ld}</script>
</head>
<body>
<a class="skip" href="#main">${skip}</a>
${isAr ? headerAr : header}
<main id="main" tabindex="-1">${body}</main>
${isAr ? footerAr : footer}
</body>
</html>
`;
  return html.replaceAll('{{R}}', R_);
};

mkdirSync('press', {recursive: true});
mkdirSync('ar/press', {recursive: true});
const en = page('en'), ar = page('ar');
writeFileSync('press/index.html', en);
writeFileSync('ar/press/index.html', ar);
console.log(`press: press/index.html (${en.length} bytes) + ar/press/index.html (${ar.length} bytes); ${pkgCount} packages, ${certCount} certificates, ${projCount} projects, ${certIssuers.length} issuer names`);
