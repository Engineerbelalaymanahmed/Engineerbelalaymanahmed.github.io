import {mdToHtml,stripFm} from './md.mjs';
const D=document,H=D.documentElement,R=H.dataset.root,PAGE=H.dataset.page;
const DEV=['localhost','127.0.0.1'].includes(location.hostname)&&location.search.includes('sample');
const ls=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
// Language comes from the URL the build generated (/ is English, /ar/ is Arabic),
// never from a stored preference, so a shared link always opens in the language it names.
let lang=H.dataset.lang==='ar'?'ar':'en',site,P,S,I,api=null;const C={};
// Data layer: the only place that knows where content lives. Set site.json "apiBase" to move to an API/CMS.
const get=n=>C[n]??=fetch(api?`${api}/${n}`:`${R}data/${DEV&&/^(certificates|projects)$/.test(n)?'samples/':''}${n}.json`).then(r=>r.ok?r.json():null).catch(()=>null);
const t=v=>v&&typeof v==='object'?v[lang]??v.en??'':v??'';
const ui=k=>I?.[lang]?.[k]??I?.en?.[k]??k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
const safe=u=>/^(https?:|mailto:|tel:|\/|\.|\?|#)/i.test(u)?u:'#';
const h=(tag,a={},...k)=>{const e=D.createElement(tag);for(const[n,v]of Object.entries(a)){if(v==null||v===false)continue;if(n==='class')e.className=v;else if(n.startsWith('on'))e.addEventListener(n.slice(2),v);else e.setAttribute(n,n==='href'?safe(v):v===true?'':v)}e.append(...k.flat(9).filter(c=>c!=null&&c!==false));return e};
const ext=(u,c,...k)=>h('a',{href:u,class:c,target:'_blank',rel:'noopener noreferrer'},...k);
const path=p=>R+(lang==='ar'?'ar/':'')+(p==='home'?'':p+'/');
const otherLangPath=p=>R+(lang==='ar'?'':'ar/')+(p==='home'?'':p+'/');
// The press kit is one bilingual page at the site root, not under /ar/.
const rootPath=p=>R+(p==='home'?'':p+'/');
const asset=p=>/^https:/.test(p)?p:R+p;
const ph=alt=>h('div',{class:'ph',role:'img','aria-label':alt},ui('imgMissing'));
const img=(p,alt,a={})=>p?h('img',{src:asset(p),alt,loading:'lazy',decoding:'async',...a,onerror(){this.replaceWith(ph(alt))}}):ph(alt);
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:0,rootMargin:'0px 0px -40px 0px'}):null;
const rv=e=>{e.classList.add('rv');io?io.observe(e):e.classList.add('in');return e};
const sec=(title,body,cls='')=>rv(h('section',{class:'sec '+cls},h('div',{class:'wrap'},title&&h('h2',{},title),body)));
const head=x=>h('section',{class:'phead'},h('div',{class:'wrap'},h('h1',{},x)));
const empty=m=>h('p',{class:'empty'},m);
const btn=(href,txt,p)=>h('a',{class:'btn'+(p?' p':''),href},txt);
const chips=a=>h('ul',{class:'tags'},a.map(x=>h('li',{class:'tag'},t(x))));
const logo=()=>h('div',{class:'plate'},img('assets/branding/logo-900.webp',t(P.professionalName)+' logo',{width:900,height:600}));
const socials=()=>h('ul',{class:'soc'},S.filter(s=>s.featured).map(s=>h('li',{},ext(s.url,null,h('span',{class:'sr'},s.platform),h('span',{class:'mono','aria-hidden':'true'},s.icon)))));
const copy=(txt,label,txt0)=>{const base=txt0||ui('copy'),b=h('button',{class:'btn sm','aria-label':`${base} ${label}`,onclick:async()=>{try{await navigator.clipboard.writeText(txt);b.textContent=ui('copied');D.getElementById('st').textContent=ui('copied')}catch{b.textContent='!'}setTimeout(()=>{b.textContent=base;D.getElementById('st').textContent=''},1600)}},base);return b};
const NAV=['home','services','information','portfolio','articles','certifications','social','contact'];
const fmtDate=(d,l=lang)=>{try{return new Date(d+'T00:00:00Z').toLocaleDateString(l==='ar'?'ar-EG':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}catch{return d}};
const uiL=(k,l)=>I?.[l]?.[k]??I?.en?.[k]??k;
const header=()=>h('div',{class:'wrap bar'},h('a',{class:'brand',href:path('home')},t(P.professionalName)),
 h('nav',{'aria-label':'Main'},NAV.map(p=>h('a',{href:path(p),'aria-current':p===PAGE?'page':null},ui(p)))),
 h('a',{id:'lt',class:'btn sm',href:otherLangPath(PAGE),hreflang:lang==='ar'?'en':'ar',lang:lang==='ar'?'en':'ar'},lang==='ar'?'English':'العربية'));
const footer=()=>h('div',{class:'wrap foot'},logo(),h('div',{},h('strong',{},t(P.professionalName)),h('p',{class:'mut small'},t(P.bio.short)),h('p',{class:'mut small'},`© ${new Date().getFullYear()} ${t(P.name)}. ${ui('rights')}.`)),
 h('nav',{'aria-label':'Footer'},NAV.map(p=>h('a',{href:path(p)},ui(p)))),h('div',{},socials(),h('p',{class:'small'},h('a',{href:'mailto:'+P.contact.professional.email,dir:'ltr'},P.contact.professional.email))));
const cta=()=>sec(ui('ctaTitle'),h('div',{class:'cta'},btn(path('contact'),ui('contactCta'),1),btn(path('social'),ui('social'))),'center');
const grid=a=>h('div',{class:'grid'},a);
const svGrid=sv=>grid(sv.map(s=>h('article',{class:'card'},h('h3',{},t(s.title)),h('p',{class:'mut'},t(s.text)))));
const skGrid=sk=>grid(sk.map(g=>h('div',{class:'card'},h('h3',{},t(g.group)),chips(g.items))));
const pkCard=p=>{const f=(p.features[lang]||p.features.en||[]),wa='https://wa.me/201026531399?text='+encodeURIComponent((lang==='ar'?'مرحبًا، أريد الاستفسار عن باقة ':'Hello, I am interested in the ')+t(p.name)+'.');return h('article',{class:'card pk'},p.image?ext(asset(p.image),'pk-img',img(p.image,t(p.name))):null,h('h3',{},t(p.name)),h('p',{class:'price'},p.price.toLocaleString('en-US')+' '+ui('egp')),h('p',{class:'bill mut small'},ui(p.billing)),h('ul',{class:'feat'},f.map(x=>h('li',{},x))),p.adBudget?h('p',{class:'small mut'},ui('adBudget')+': '+p.adBudget.toLocaleString('en-US')+' '+ui('egp')+(p.adBudgetPeriod==='monthly'?' '+ui('monthly'):'')):null,p.estReach?h('p',{class:'small mut'},ui('estReach')+': '+p.estReach.map(n=>n.toLocaleString('en-US')).join(' - ')+' · '+ui('estImpr')+': '+p.estImpr.map(n=>n.toLocaleString('en-US')).join(' - ')):null,p.outcome?h('p',{class:'small mut'},ui('outcomeLbl')+': '+t(p.outcome)):null,p.audience?h('p',{class:'small mut'},ui('audienceLbl')+': '+t(p.audience)):null,ext(wa,'btn sm',ui('orderWhats')))};
const tl=a=>h('ol',{class:'tl'},a.map(x=>h('li',{},h('b',{},t(x.title)),' ',h('span',{class:'mut'},t(x.period)),h('p',{},t(x.text)))));
const paged=(a,card,el,n=24)=>{const go=()=>el.replaceChildren(...a.slice(0,n).map(card),...(a.length>n?[h('button',{class:'btn more',onclick:()=>{n+=24;go()}},ui('more'))]:[]));go()};
const pcard=p=>h('a',{class:'card',href:`${path('portfolio')}?p=${encodeURIComponent(p.slug)}`},img(p.thumbnail,t(p.title),p.type==='channel'?{class:'sq'}:{}),h('h3',{},t(p.title)),h('p',{class:'mut'},t(p.shortDescription)),p.technologies?.length?chips(p.technologies.slice(0,4)):null);

async function home(){
 const [pr,sv,sk]=await Promise.all([get('projects'),get('services'),get('skills')]),feat=(pr||[]).filter(p=>p.featured),tg=P.tagline[lang]||P.tagline.en;
 return[h('section',{class:'hero'},h('div',{class:'wrap'},
  h('div',{},h('p',{class:'gold'},t(P.bio.short)),h('h1',{},tg[0],h('br'),tg[1]),h('p',{class:'lead'},t(P.bio.medium)),
   h('div',{class:'cta'},btn(path('contact'),ui('contactCta'),1),btn(path('portfolio'),ui('portfolio'))),socials()),
  h('div',{class:'portrait'},img('assets/profile/profile-800.webp',t(P.professionalName),{loading:'eager',fetchpriority:'high',width:800,height:800}),chips(['p1','p2','p3'].map(ui))))),
 sec(ui('who'),h('div',{class:'two'},h('p',{class:'big'},t(P.bio.long)),logo())),
 sec(ui('do'),svGrid(sv||[]),'paper'),
 sec(ui('learn'),skGrid(sk||[]),'paper'),
 sec(ui('going'),h('div',{},h('p',{class:'big'},t(P.journeyStatement)),h('div',{class:'cta mt'},btn(path('information'),ui('information')),btn(rootPath('press'),ui('press')),btn(path('social'),ui('social')))))]}

async function information(){
 const [sv,sk]=await Promise.all([get('services'),get('skills')]);
 return[head(ui('information')),sec(ui('about'),h('div',{class:'two'},h('div',{class:'portrait',style:'max-width:300px;margin:auto'},img('assets/profile/4-about-800.webp',P.fullNameAr||t(P.professionalName),{loading:'eager',width:800,height:800})),h('div',{},h('p',{class:'gold'},P.fullNameAr||''),h('p',{class:'big'},t(P.bio.long)),h('p',{class:'mt'},h('strong',{},ui('birthdate')+': '),t(P.birthDate)),h('p',{class:'mt'},btn(rootPath('press'),ui('press')))))),sec(ui('skills'),skGrid(sk||[]),'paper'),sec(ui('services'),svGrid(sv||[])),
  P.journey?.length?sec(ui('journey'),tl(P.journey)):null,P.experience?.length?sec(ui('experience'),tl(P.experience)):null]}

const CS=['problem','research','strategy','planning','execution','technology','result','lessons'];
function detail(p){
 const f=(k,v)=>!v||(Array.isArray(v)&&!v.length)?null:h('section',{class:'fld'},h('h3',{},ui(k)),Array.isArray(v)?(typeof v[0]==='object'&&v[0].url?h('ul',{},v.map(l=>h('li',{},ext(l.url,null,t(l.label||l.url))))):h('ul',{},v.map(x=>h('li',{},t(x))))):h('p',{},t(v)));
 return h('article',{},img(p.thumbnail,t(p.title),{loading:'eager'}),h('p',{class:'mut'},[p.role,p.year,p.client].filter(Boolean).join(' · ')),
  f('overview',p.fullDescription),f('technologies',p.technologies),f('tools',p.tools),f('challenges',p.challenges),f('solution',p.solution),f('results',p.results),f('lessonsLearned',p.lessonsLearned),
  ...CS.map(k=>f(k,p.caseStudy?.[k])),f('links',p.links),(p.gallery||[]).length?h('div',{class:'grid fld'},p.gallery.map(g=>img(g,t(p.title)))):null)}

async function portfolio(){
 const all=(await get('projects'))||[],slug=new URLSearchParams(location.search).get('p');
 if(slug){const p=all.find(x=>x.slug===slug);if(p)D.title=`${t(p.title)} - ${t(P.professionalName)}`;return[head(p?t(p.title):ui('notFound')),sec(null,h('div',{},p?detail(p):empty(ui('notFound')),h('p',{class:'mt'},btn(path('portfolio'),ui('back')))))]}
 const cats=[...new Set(all.map(p=>p.category).filter(Boolean))],g=grid([]),sel=h('select',{'aria-label':ui('category'),onchange:()=>draw()},h('option',{value:''},ui('all')),cats.map(c=>h('option',{value:c},c)));
 const draw=()=>paged(all.filter(p=>!sel.value||p.category===sel.value),pcard,g);draw();
 return[head(ui('portfolio')),sec(null,all.length?h('div',{},cats.length>1?h('div',{class:'tools'},sel):null,g):empty(ui('soon')))]}

async function certifications(){
 
const escH=x=>String(x).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const mdIntroHtml=s=>{const re=/\*\*(.+?)\*\*/g,items=[];let lead='',last=0,m;
while((m=re.exec(s))){const chunk=s.slice(last,m.index),num=/(\d+)\.\s*$/.exec(chunk);
if(!items.length)lead=num?chunk.replace(/\s*\d+\.\s*$/,''):chunk;else items[items.length-1].body+=num?chunk.replace(/\s*\d+\.\s*$/,''):chunk;
items.push({name:m[1],body:'',num:num?Number(num[1]):null});last=re.lastIndex;}
if(!items.length)return `<p class="mut">${escH(s.trim())}</p>`;
items[items.length-1].body+=s.slice(last);
const clean=x=>x.replace(/\s*[-–]\s*$/,'').trim();lead=clean(lead);
const lis=items.map(it=>`<li><strong>${escH(it.name)}</strong>${escH(clean(it.body))}</li>`);
if(items.length===1)return `<p class="mut">${lead?escH(lead)+' ':''}<strong>${escH(items[0].name)}</strong>${escH(clean(items[0].body))}</p>`;
const tag=items.every(it=>it.num!==null)?'ol':'ul';
return `${lead?`<p class="mut">${escH(lead)}</p>`:''}<${tag} class="fld mut">${lis.join('')}</${tag}>`;};
const introEl=s=>{const d=document.createElement('div');d.className='cert-intro';d.innerHTML=mdIntroHtml(s);return d;};
const qrOf=c=>QR&&QR[c.id]?QR[c.id]:null;
const qrBox=(c,quiet)=>{const q=qrOf(c);if(!q)return null;const s=document.createElement('span');s.className='cert-qr';if(quiet)s.setAttribute('aria-hidden','true');s.innerHTML=q.svg+(quiet?'':`<span class="cert-qr-lab">${escH(ui('verifyScan'))}</span>`);return s};
const qrLink=c=>{const q=qrOf(c);if(!q)return null;const a=document.createElement('a');a.className='cert-qr link';a.href=q.url;a.target='_blank';a.rel='noopener noreferrer';a.innerHTML=q.svg+`<span class="cert-qr-lab">${escH(ui('verifyScan'))}</span>`;return a};
const [all,CG,QR]=await Promise.all([get('certificates'),get('certificate-groups'),get('cert-qr')]),st={q:'',cat:'',sort:'featured'};
 const CATK={'Cybersecurity':'catCybersecurity','Business and entrepreneurship':'catBusiness','Digital Marketing':'catDigitalMarketing','Edraak':'catEdraak'},catLabel=c=>CATK[c]?ui(CATK[c]):c;
 const d=(x,y)=>String(y.date||'').localeCompare(String(x.date||'')),srt={featured:(x,y)=>(!!y.featured-!!x.featured)||d(x,y),new:d,old:(x,y)=>d(y,x),title:(x,y)=>t(x.title).localeCompare(t(y.title))};
 const n=h('p',{class:'mut small','aria-live':'polite'}),dlg=h('dialog',{'aria-label':ui('certifications')});
 dlg.addEventListener('click',e=>e.target===dlg&&dlg.close());
 const open=c=>{dlg.replaceChildren(h('button',{class:'btn sm',onclick:()=>dlg.close()},ui('close')),...(c.image?[img(c.image,t(c.title)+', '+t(c.issuer),{loading:'eager'})]:[]),h('h2',{},t(c.title)),
  h('dl',{},[['issuer',t(c.issuer)],['organizer',t(c.organizer)],['date',c.date],['category',catLabel(c.category)],['credentialId',c.credentialId]].filter(x=>x[1]).flatMap(([k,v])=>[h('dt',{},ui(k)),h('dd',{},v)])),
  c.description?h('p',{},t(c.description)):null,c.skills?.length?chips(c.skills):null,
  qrLink(c),h('div',{class:'cta mt'},c.credentialUrl?ext(c.credentialUrl,'btn p',ui('verify')):null,c.image?ext(asset(c.image),'btn',ui('fullView')):null));dlg.showModal()};
 const card=c=>h('button',{class:'card',onclick:()=>open(c)},...(c.image?[img(c.image,t(c.title)+', '+t(c.issuer))]:[]),c.featured?h('span',{class:'badge'},ui('featured')):null,h('h3',{},t(c.title)),h('p',{class:'mut small'},[t(c.issuer),c.date].filter(Boolean).join(' · ')),c.description?h('p',{class:'mut small clamp3'},t(c.description)):null,qrBox(c,true));
 const groups=(CG?.groups)||[],boxes=groups.map(gr=>{const g=grid([]),s=rv(h('section',{class:'sec'},h('div',{class:'wrap'},h('h2',{},t(gr.title)),gr.level?h('p',{class:'gold small'},t(gr.level)):null,gr.intro?introEl(t(gr.intro)):null,g)));s.classList.add('in');return{id:gr.id,g,s}});
 const msg=h('div',{});
 const draw=()=>{const q=st.q.toLowerCase(),a=all.filter(c=>(!st.cat||c.category===st.cat)&&(!q||[t(c.title),t(c.issuer),t(c.organizer),catLabel(c.category),c.credentialId,...(c.skills||[])].map(t).join(' ').toLowerCase().includes(q))).sort(srt[st.sort]);
  n.textContent=all.length?`${a.length} / ${all.length}`:'';
  let shown=0;
  boxes.forEach(b=>{const items=a.filter(c=>c.group===b.id);shown+=items.length;b.s.style.display=items.length?'':'none';items.length?paged(items,card,b.g):b.g.replaceChildren()});
  msg.replaceChildren(...(all.length&&!shown?[empty(ui('noResults'))]:[]))};
 const cats=[...new Set(all.map(c=>c.category).filter(Boolean))];
 const bar=h('div',{class:'tools'},h('input',{type:'search','aria-label':ui('search'),placeholder:ui('search'),oninput:e=>{st.q=e.target.value;draw()}}),
  h('select',{'aria-label':ui('category'),onchange:e=>{st.cat=e.target.value;draw()}},h('option',{value:''},ui('all')),cats.map(c=>h('option',{value:c},catLabel(c)))),
  h('select',{'aria-label':ui('sortBy'),onchange:e=>{st.sort=e.target.value;draw()}},[['featured','featured'],['new','newest'],['old','oldest'],['title','title']].map(([v,k])=>h('option',{value:v},ui(k)))));
 draw();return[head(ui('certifications')),CG?.intro?sec(null,h('p',{class:'lead'},t(CG.intro))):null,sec(null,h('div',{},all.length?bar:null,n)),...boxes.map(b=>b.s),msg,CG?.outro?sec(null,h('p',{class:'mut small'},t(CG.outro))):null,dlg]}


const L=(v,l)=>v&&typeof v==='object'?(v[l]??v.en??''):(v??'');
const artPick=a=>a.langs[lang]||a.langs[a.primary]||a.langs.en||a.langs.ar||{};
const artCard=a=>{const x=artPick(a);return h('a',{class:'art-card'+(a.cover?' has-cover':''),href:`${R}articles/${a.slug}/`},
 a.cover?h('span',{class:'art-thumb'},img(a.cover,x.title,{width:1600,height:900})):null,
 h('div',{class:'art-body'},
 h('p',{class:'art-meta'},h('time',{datetime:a.date},fmtDate(a.date)),h('span',{class:'dot'},'·'),h('span',{},`${x.minutes} ${ui('minRead')}`),a.draft?h('span',{class:'badge'},ui('draftNote')):null),
 h('h3',{dir:'auto'},x.title),h('p',{class:'mut',dir:'auto'},x.summary),(x.tags||a.tags)?.length?chips(x.tags||a.tags):null))};
const artUrl=a=>((site?.siteUrl)||location.origin+'/').replace(/\/$/,'')+`/articles/${a.slug}/`;
const shareRow=(a,v)=>{const u=artUrl(a),tx=v.title,
 links=[['whatsapp','WhatsApp',`https://wa.me/?text=${encodeURIComponent(tx+' '+u)}`],
  ['facebook','Facebook',`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`],
  ['x','X',`https://x.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(tx)}`],
  ['linkedin','LinkedIn',`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`],
  ['telegram','Telegram',`https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(tx)}`]];
 return h('div',{class:'share'},h('span',{class:'share-lab'},ui('share')),
  links.map(([k,label,url])=>ext(url,'btn sm',label)),copy(u,ui('copyLink'),ui('copyLink')));};
const byline=(a,v)=>h('div',{class:'byline'},
 img('assets/profile/4-about-800.webp',L(P.professionalName,v.lang),{class:'avatar',loading:'eager'}),
 h('div',{class:'byline-txt'},h('a',{class:'byline-name',href:path('information')},L(P.professionalName,v.lang)),
  h('p',{class:'small mut'},v.byline||L(P.bio.short,v.lang)),
  h('p',{class:'art-meta'},h('time',{datetime:a.date},fmtDate(a.date,v.lang)),h('span',{class:'dot'},'·'),h('span',{},`${v.minutes} ${uiL('minRead',v.lang)}`),a.draft?h('span',{class:'badge'},uiL('draftNote',v.lang)):null)));
const authorCard=v=>h('aside',{class:'card author'},
 img('assets/profile/4-about-800.webp',L(P.professionalName,v.lang),{class:'avatar lg'}),
 h('div',{},h('p',{class:'gold small'},ui('writtenBy')),h('h3',{},L(P.professionalName,v.lang)),
  h('p',{class:'mut small'},L(P.bio.official,v.lang)),
  h('div',{class:'cta'},btn(path('information'),ui('about')),btn(path('contact'),ui('contactCta'),1)),
  socials()));

async function articles(){
 const all=(await get('articles'))||[];
 return[head(ui('articles')),sec(null,h('div',{},h('p',{class:'lead'},ui('articlesIntro')),all.length?h('div',{class:'art-list'},all.map(artCard)):empty(ui('noArticles'))))]}

async function article(){
 const all=(await get('articles'))||[],forced=new URLSearchParams(location.search).get('lang'),
  slug=decodeURIComponent(location.pathname.replace(/\/+$/,'').split('/').pop()),a=all.find(x=>x.slug===slug);
 if(!a)return[head(ui('notFound')),sec(null,h('div',{},empty(ui('notFound')),h('p',{class:'mt'},btn(path('articles'),ui('allArticles')))))];
 const v=a.langs[forced]||a.langs[lang]||a.langs[a.primary]||a.langs.en||a.langs.ar,other=Object.keys(a.langs).find(k=>k!==v.lang),
  raw=await fetch(R+v.file).then(r=>r.ok?r.text():'').catch(()=>''),
  body=h('div',{class:'prose',lang:v.lang,dir:v.lang==='ar'?'rtl':'ltr'});
 body.innerHTML=mdToHtml(stripFm(raw));
 const rel=all.filter(x=>x.slug!==a.slug).slice(0,3);
 const wrap=h('div',{class:'art-head',lang:v.lang,dir:v.lang==='ar'?'rtl':'ltr'},
  a.cover?h('figure',{class:'art-cover'},img(R+a.cover,v.title,{width:1600,height:900,loading:'eager'})):null,
  byline(a,v),
  h('p',{class:'lead'},v.summary),
  shareRow(a,v),body,
  a.platforms?.length?h('p',{class:'small mut mt'},ui('alsoOn')+': '+a.platforms.map(p=>p.label).join(' · ')):null,
  authorCard(v),
  h('div',{class:'art-lang'},
   other?h('a',{class:'btn sm',href:`${R}articles/${a.slug}/?lang=${other}`},ui(other==='ar'?'readInAr':'readInEn')):null,
   h('a',{class:'btn',href:path('articles')},ui('allArticles'))));
 return[head(v.title),sec(null,wrap),rel.length?sec(ui('moreArticles'),h('div',{class:'art-list'},rel.map(artCard))):null]}

async function social(){
 const order=['Professional','Personal','Technical','Content','Communication'],g={};S.forEach(s=>(g[s.type==='personal'?'Personal':s.category]??=[]).push(s));
 return[head(ui('social')),...[...order,...Object.keys(g).filter(k=>!order.includes(k))].filter(k=>g[k]).map(k=>sec(ui(k.toLowerCase()),grid(g[k].map(s=>ext(s.url,'card soc-card',h('span',{class:'mono','aria-hidden':'true'},s.icon),h('strong',{},s.platform),h('span',{class:'mut',dir:'ltr'},s.username),s.description?h('span',{class:'small'},t(s.description)):null))),k==='Personal'?'paper':''))]}

async function contact(){
 const c=P.contact,row=(l,v,href)=>h('li',{class:'row'},h('span',{class:'lab'},ui(l)),h('a',{href,dir:'ltr'},v),copy(v,ui(l)));
 const blk=(title,o,cls)=>h('div',{class:'card '+cls},h('h2',{class:'h3'},title),h('ul',{class:'rows'},row('email',o.email,'mailto:'+o.email),row('phone',o.phone,'tel:'+o.whatsapp.replace(/\s/g,'')),row('whatsapp',o.whatsapp,o.whatsappUrl),o.telegram?row('telegram',o.telegram,'https://t.me/'+o.telegram.slice(1)):null));
 const pRow=(l,v)=>h('li',{class:'row'},h('span',{class:'lab'},ui(l)),h('span',{dir:'ltr'},v),copy(v,ui(l))),pBlk=(title,o)=>h('div',{class:'card pay'},h('h2',{class:'h3'},title),h('ul',{class:'rows'},o.vodafoneCash?pRow('vodafoneCash',o.vodafoneCash):null,o.instapay?pRow('instapay',o.instapay):null));
 return[head(ui('contact')),sec(null,h('div',{class:'two'},blk(ui('professional'),c.professional,'pro'),...(c.personal?[blk(ui('personal'),c.personal,'pers')]:[]),...(c.payment?[pBlk(ui('paymentMethods'),c.payment)]:[]))),sec(ui('social'),h('div',{},socials(),h('p',{class:'mt'},btn(path('social'),ui('social')))))]}

async function services(){
 const [sv,pk,tm]=await Promise.all([get('services'),get('packages'),get('terms')]);
 const grp=(g,tk,ik,nk)=>h('div',{class:'pkgroup'},h('h3',{class:'mt'},ui(tk)),h('p',{class:'mut'},ui(ik)),h('p',{class:'small mut'},ui(nk)),grid((pk||[]).filter(p=>p.group===g).map(pkCard)));
 const tBlk=g=>tm&&tm[g]?h('div',{class:'card'},h('h3',{},ui(g==='foundation'?'pkFndTitle':'pkOpsTitle')),h('ul',{class:'feat'},(tm[g][lang]||tm[g].en||[]).map(x=>h('li',{},x)))):null;
 return[head(ui('services')),sec(null,svGrid(sv||[])),sec(ui('packages'),h('div',{},grp('foundation','pkFndTitle','pkFndIntro','pkFndNote'),grp('operations','pkOpsTitle','pkOpsIntro','pkOpsNote'),h('p',{class:'small mut mt'},ui('estNote')))),tm?sec(ui('termsTitle'),h('div',{class:'two'},tBlk('foundation'),tBlk('operations'))):null]}

const pages={home,services,information,portfolio,articles,article,certifications,social,contact};
async function render(){
 H.lang=lang;H.dir=lang==='ar'?'rtl':'ltr';const $=i=>D.getElementById(i);
 $('hdr').replaceChildren(header());
 try{$('main').replaceChildren(...(await pages[PAGE]()).filter(Boolean),...(PAGE==='contact'?[]:[cta()]))}catch{$('main').replaceChildren(empty(ui('loadErr')))}
 $('ftr').replaceChildren(footer())}
(async()=>{try{
 site=await fetch(R+'data/site.json').then(r=>r.json());api=site.apiBase;
 [P,S,I]=await Promise.all(['profile','social-links','i18n'].map(n=>get(n)));S??=[];if(!P)throw 0;
 if(!site.languages.includes(lang))lang=site.defaultLang;await render();
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){let r=0;addEventListener('pointermove',e=>{if(r)return;r=requestAnimationFrame(()=>{H.style.setProperty('--mx',e.clientX+'px');H.style.setProperty('--my',e.clientY+'px');r=0})},{passive:true})}
}catch{D.getElementById('main').textContent='Content failed to load. Refresh the page to try again.'}})();
