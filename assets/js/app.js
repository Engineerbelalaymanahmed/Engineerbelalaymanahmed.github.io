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
const logo=(eager)=>h('div',{class:'plate'},img('assets/branding/logo-900.webp',t(P.professionalName)+' logo',eager?{width:900,height:600,loading:'eager',decoding:'sync',fetchpriority:'high'}:{width:900,height:600}));
const socials=()=>h('ul',{class:'soc'},S.filter(s=>s.featured).map(s=>h('li',{},ext(s.url,null,h('span',{class:'sr'},s.platform),h('span',{class:'mono','aria-hidden':'true'},s.icon)))));
const copy=(txt,label,txt0)=>{const base=txt0||ui('copy'),b=h('button',{class:'btn sm','aria-label':`${base} ${label}`,onclick:async()=>{try{await navigator.clipboard.writeText(txt);b.textContent=ui('copied');D.getElementById('st').textContent=ui('copied')}catch{b.textContent='!'}setTimeout(()=>{b.textContent=base;D.getElementById('st').textContent=''},1600)}},base);return b};
const NAV=['home','services','information','portfolio','articles','certifications','social','contact'];
const fmtDate=(d,l=lang)=>{try{return new Date(d+'T00:00:00Z').toLocaleDateString(l==='ar'?'ar-EG':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}catch{return d}};
const uiL=(k,l)=>I?.[l]?.[k]??I?.en?.[k]??k;
const header=()=>h('div',{class:'wrap bar'},h('a',{class:'brand',href:path('home')},t(P.professionalName)),
 h('nav',{'aria-label':'Main'},NAV.map(p=>h('a',{href:path(p),'aria-current':p===PAGE?'page':null},ui(p)))),
 h('a',{id:'lt',class:'btn sm',href:otherLangPath(PAGE),hreflang:lang==='ar'?'en':'ar',lang:lang==='ar'?'en':'ar'},lang==='ar'?'English':'العربية'));
const footer=()=>h('div',{class:'wrap foot'},logo(),h('div',{},h('strong',{},t(P.professionalName)),h('p',{class:'mut small'},t(P.bio.short)),h('p',{class:'mut small'},`© ${new Date().getFullYear()} ${t(P.name)}. ${ui('rights')}.`),h('p',{class:'small'},`${t(P.contact.address.line1)} · ${t(P.contact.address.line2)}`)),
 h('nav',{'aria-label':'Footer'},[...NAV,'privacy'].map(p=>h('a',{href:path(p)},ui(p)))),h('div',{},socials(),h('p',{class:'small'},h('a',{href:'mailto:'+P.contact.professional.email,dir:'ltr'},P.contact.professional.email))));
const cta=()=>sec(ui('ctaTitle'),h('div',{class:'cta'},btn(path('contact'),ui('contactCta'),1),btn(path('social'),ui('social'))),'center');
const grid=a=>h('div',{class:'grid'},a);
const svGrid=sv=>grid(sv.map(s=>h('article',{class:'card'},h('h3',{},t(s.title)),h('p',{class:'mut'},t(s.text)))));
const skGrid=sk=>grid(sk.map(g=>h('div',{class:'card'},h('h3',{},t(g.group)),chips(g.items))));
const pkCard=p=>{const f=(p.features[lang]||p.features.en||[]),wa='https://wa.me/201026531399?text='+encodeURIComponent((lang==='ar'?'مرحبًا، أريد الاستفسار عن باقة ':'Hello, I am interested in the ')+t(p.name)+'.');return h('article',{class:'card pk'},p.image?ext(asset(p.image),'pk-img',img(p.image,t(p.name))):null,h('h3',{},t(p.name)),h('p',{class:'price'},p.price.toLocaleString('en-US')+' '+ui('egp')),h('p',{class:'bill mut small'},ui(p.billing)),h('ul',{class:'feat'},f.map(x=>h('li',{},x))),p.adBudget?h('p',{class:'small mut'},ui('adBudget')+': '+p.adBudget.toLocaleString('en-US')+' '+ui('egp')+(p.adBudgetPeriod==='monthly'?' '+ui('monthly'):'')):null,p.estReach?h('p',{class:'small mut'},ui('estReach')+': '+p.estReach.map(n=>n.toLocaleString('en-US')).join(' - ')+' · '+ui('estImpr')+': '+p.estImpr.map(n=>n.toLocaleString('en-US')).join(' - ')):null,p.outcome?h('p',{class:'small mut'},ui('outcomeLbl')+': '+t(p.outcome)):null,p.audience?h('p',{class:'small mut'},ui('audienceLbl')+': '+t(p.audience)):null,ext(wa,'btn sm',ui('orderWhats')))};
const tl=a=>h('ol',{class:'tl'},a.map(x=>h('li',{},h('b',{},t(x.title)),' ',h('span',{class:'mut'},t(x.period)),h('p',{},t(x.text)))));
const paged=(a,card,el,n=24)=>{const go=()=>el.replaceChildren(...a.slice(0,n).map(card),...(a.length>n?[h('button',{class:'btn more',onclick:()=>{n+=24;go()}},ui('more'))]:[]));go()};
const pcard=p=>h('a',{class:'card',href:`${path('portfolio')}?p=${encodeURIComponent(p.slug)}`},img(p.thumbnail,t(p.title),p.type==='channel'?{class:'sq'}:{}),h('h3',{},t(p.title)),h('p',{class:'mut'},t(p.shortDescription)),p.technologies?.length?chips(p.technologies.slice(0,4)):null);
// Work card: the shape that makes the previous-work section read as real work - media, title,
// role and year as metadata, one sentence, and the one link that exists for that item.
const wcard=p=>{
 const media=p.thumbnail?img(p.thumbnail,t(p.title),p.type==='channel'?{class:'sq'}:{}):h('div',{class:'work-tile','aria-hidden':'true'},h('span',{},t(p.title)));
 const body=h('div',{class:'work-body'},h('h3',{},t(p.title)),h('p',{class:'work-meta'},[p.role,p.year].filter(Boolean).join(' · ')),h('p',{class:'mut'},t(p.shortDescription)));
 const inner=[h('div',{class:'work-media'},media),body];
 if(p.links&&p.links.length)return h('a',{class:'card work',href:p.links[0].url,target:'_blank',rel:'noopener noreferrer'},...inner,h('span',{class:'work-link'},t(p.links[0].label)));
 if(p.type==='project')return h('a',{class:'card work',href:`${path('portfolio')}?p=${encodeURIComponent(p.slug)}`},...inner,h('span',{class:'work-link'},ui('overview')));
 return h('article',{class:'card work'},...inner)};
const WORKGROUPS=[
 {id:'channels',type:'channel',h:{en:'Nine Arabic YouTube channels',ar:'تسع قنوات يوتيوب عربية'},n:{en:'Owned and produced inside the EBAA network: idea, script, voice, illustration and publishing.',ar:'ملكي ومن إنتاج شبكة EBAA: الفكرة والكتابة والصوت والرسم والنشر.'}},
 {id:'client-work',type:'project',h:{en:'Client work',ar:'شغل لعملاء'},n:{en:'Brand identity design, delivered and published for the client.',ar:'تصميم هوية بصرية، اتسلّم واتنشر للعميل.'}},
 {id:'platform',type:'platform',h:{en:'Own platform',ar:'منصة خاصة'},n:{en:'Built and run for my own work.',ar:'بناها وبدير عليها شغله.'}}];

// ---------- second pass: graphic layers, live dashboard, motion ----------
// Marquee of the channels actually in data/projects.json (duplicated once so the loop is
// seamless). It is decoration: aria-hidden, the same names are read out in the work grid.
const marquee=items=>items.length?h('div',{class:'marquee','aria-hidden':'true'},h('div',{class:'mq-track'},
 [...items,...items].map(p=>h('span',{class:'mq-item'},p.thumbnail?img(p.thumbnail,'',{class:'mq-logo',loading:'lazy'}):null,h('b',{},t(p.title)))))):null;

const tabBar=(groups,prefix,all)=>h('div',{class:'tabs',role:'tablist','data-tabs':''},
 all?h('button',{class:'tab',type:'button',role:'tab','data-all':'','aria-selected':'true'},ui('tabAll')):null,
 groups.map((g,i)=>h('button',{class:'tab',type:'button',role:'tab',id:'tab-'+g.id,'aria-controls':prefix+'-'+g.id,'aria-selected':(!all&&i===0)?'true':'false'},t(g.h))));

// Counts come from data/stats.json, which scripts/stats.mjs generates by counting the real
// data files and the pages actually built. No figure on the page is typed by hand.
const STATROWS=[['channels','statChannels'],['hours','statHours'],['certificates','statCerts'],['pages','statPages']];
function dashboard(projects,st){
 const groups=WORKGROUPS.map(g=>({...g,items:projects.filter(p=>p.type===g.type)})).filter(g=>g.items.length);
 if(!groups.length||!st)return null;
 const stats=h('div',{class:'dash'},STATROWS.filter(([k])=>st[k]!=null).map(([k,l])=>
  h('div',{class:'stat'},h('b',{class:'count','data-count':st[k]},Number(st[k]).toLocaleString('en-US')),h('span',{},ui(l)))));
 return sec(ui('dashTitle'),h('div',{},h('p',{class:'lead'},ui('dashLead')),stats,tabBar(groups,'work',1),
  groups.map((g,i)=>h('div',{class:'grid work-grid',id:'work-'+g.id,role:'tabpanel','aria-labelledby':'tab-'+g.id,hidden:i>0},g.items.map(wcard))),
  h('p',{class:'small mut mt'},ui('dashNote')),
  h('p',{class:'mt'},btn(path('portfolio'),ui('portfolio')))))
}

async function home(){
 const [pr,sv,sk,st]=await Promise.all([get('projects'),get('services'),get('skills'),get('stats')]),
  tg=P.tagline[lang]||P.tagline.en, chans=(pr||[]).filter(p=>p.type==='channel');
 return[h('section',{class:'hero'},h('div',{class:'grain','aria-hidden':'true'}),h('div',{class:'wrap'},
  h('div',{},h('p',{class:'gold'},t(P.bio.short)),h('h1',{},tg[0],h('br'),tg[1]),h('p',{class:'lead'},t(P.bio.medium)),
   h('div',{class:'cta'},btn(path('contact'),ui('contactCta'),1),btn(path('portfolio'),ui('portfolio'))),socials()),
  h('div',{class:'portrait'},img('assets/profile/profile-800.webp',t(P.professionalName),{loading:'eager',fetchpriority:'high',width:800,height:800}),chips(['p1','p2','p3'].map(ui))))),
  marquee(chans),
  dashboard(pr||[],st),
 sec(ui('who'),h('div',{class:'two'},h('p',{class:'big'},t(P.bio.long)),logo(1))),
 sec(ui('do'),svGrid(sv||[])),
 sec(ui('learn'),skGrid(sk||[])),
 sec(ui('going'),h('div',{},h('p',{class:'big'},t(P.journeyStatement)),h('div',{class:'cta mt'},btn(path('information'),ui('information')),btn(rootPath('press'),ui('press')),btn(path('social'),ui('social')))))]}

async function information(){
 const [sv,sk]=await Promise.all([get('services'),get('skills')]);
 const A=(P.about&&(P.about[lang]||P.about.en))||null;
 if(!A)return[head(ui('information')),sec(ui('about'),h('p',{class:'big'},t(P.bio.long))),sec(ui('services'),svGrid(sv||[]))];
 const meta=A.sections.find(s=>s.meta&&s.meta.length)?.meta||[];
 const profiles=A.sections.find(s=>s.profiles&&s.profiles.length)?.profiles||[];
 const blocks=A.sections.filter(s=>s.p&&s.p.length);
 const aside=rv(h('aside',{class:'about-aside'},
  h('figure',{class:'portrait'},img('assets/profile/profile-800.webp',t(P.professionalName),{loading:'eager',width:800,height:800})),
  meta.length?h('dl',{class:'about-meta'},meta.map(m=>h('div',{},h('dt',{},m.label),h('dd',{},/^https?:/.test(m.value)?h('a',{href:m.value,dir:'ltr'},m.value.replace(/^https?:\/\//,'')):/@/.test(m.value)?h('a',{href:'mailto:'+m.value,dir:'ltr'},m.value):m.value)))):null,
  profiles.length?h('div',{class:'about-profiles'},h('h2',{class:'small'},A.sections.find(s=>s.profiles&&s.profiles.length).h),h('ul',{},profiles.map(x=>h('li',{},h('a',{href:x.url,target:'_blank',rel:'noopener noreferrer'},x.label))))):null,
  h('p',{class:'mt'},btn(rootPath('press'),ui('press')))));
 const body=rv(h('div',{class:'about-body'},A.intro.map(x=>h('p',{class:'lead'},x)),blocks.map(s=>h('section',{class:'about-block'},h('h2',{},s.h),s.p.map(x=>h('p',{},x))))));
 return[head(A.heading),h('section',{class:'sec about'},h('div',{class:'wrap about-in'},aside,body)),
  sec(ui('skills'),skGrid(sk||[])),sec(ui('services'),svGrid(sv||[])),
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
 if(!all.length)return[head(ui('portfolio')),sec(null,empty(ui('soon')))];
 const groups=WORKGROUPS.map(g=>({...g,items:all.filter(p=>p.type===g.type)})).filter(g=>g.items.length);
 const nav=tabBar(groups,'pg',1);
 return[head(ui('portfolio')),
  sec(null,h('div',{class:'work-intro'},h('p',{class:'lead'},t({en:'Work I own and work I was commissioned for. Every item below is mine or was delivered by me; nothing here is a sample.',ar:'شغل أملكه وشغل اتعملت عليه. كل حاجة تحت دي شغلي أو سلّمتها بنفسي، ومفيش نماذج وهمية.'})),nav)),
  ...groups.map((g,i)=>rv(h('section',{class:'sec work-group',id:'pg-'+g.id,role:'tabpanel','aria-labelledby':'tab-'+g.id,hidden:i>0},h('div',{class:'wrap'},
   h('div',{class:'group-head'},h('h2',{},t(g.h)),h('p',{class:'mut'},t(g.n))),
   h('div',{class:'grid work-grid'},g.items.map(wcard))))))]}

async function certifications(){
 const escH=x=>String(x).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const [all,CG,QR]=await Promise.all([get('certificates'),get('certificate-groups'),get('cert-qr')]);
 if(!all||!all.length)return[head(ui('certifications')),sec(null,empty(ui('emptyCerts')))];
 const num=n=>Number(n).toLocaleString('en-US');
 const link=c=>typeof c.credentialUrl==='string'&&/^https:\/\//.test(c.credentialUrl);
 const qrOf=c=>QR&&QR[c.id]?QR[c.id]:null;
 const qrEl=q=>{const s=D.createElement('span');s.className='cert-qr';s.innerHTML=q.svg;return s};
 const CATK={'Cybersecurity':'catCybersecurity','Business and entrepreneurship':'catBusiness','Digital Marketing':'catDigitalMarketing','Edraak':'catEdraak'};
 const catLabel=c=>CATK[c]?ui(CATK[c]):c;
 const yr=c=>String(c.date||'').slice(0,4);
 const issuers=[...new Set(all.map(c=>t(c.issuer)).filter(Boolean))];
 const years=all.map(yr).filter(Boolean).sort();
 const totalHours=all.reduce((s,c)=>s+(Number(c.hours)||0),0);
 const linked=all.filter(link).length;
 const star=all.find(c=>c.featured)||all[0];
 const fact=(k,v)=>v?h('div',{},h('dt',{},k),h('dd',{},v)):null;
 const stat=(v,l,note)=>h('li',{class:'cert-stat'},h('b',{},v),h('span',{},l),note?h('small',{class:'mut'},note):null);

 const hero=rv(h('section',{class:'cert-hero'},h('div',{class:'wrap cert-hero-in'},
  h('figure',{class:'cert-portrait'},img('assets/profile/profile-800.webp',ui('certPortrait'),{loading:'eager',width:800,height:800}),h('figcaption',{},ui('certPortrait'))),
  h('div',{class:'cert-hero-txt'},
   h('p',{class:'gold small'},ui('certifications')),
   h('h1',{},ui('certifications')),
   h('p',{class:'lead'},lang==='ar'
     ? `${num(all.length)} شهادة من ${num(issuers.length)} جهة مانحة، بين ${years[0]} و${years[years.length-1]}. أكبرها مسار الأمن السيبراني من المعهد القومي للاتصالات: ${num(star.hours)} ساعة.`
     : `${num(all.length)} certificates from ${num(issuers.length)} issuing bodies, between ${years[0]} and ${years[years.length-1]}. The largest is the cybersecurity track from Egypt's National Telecommunication Institute: ${num(star.hours)} hours.`),
   h('ul',{class:'cert-stats'},
    stat(num(all.length),ui('certStatCerts')),
    stat(num(issuers.length),ui('certStatIssuers')),
    stat(h('span',{dir:'ltr'},`${years[0]}–${years[years.length-1]}`),ui('certStatSpan')),
    stat(num(totalHours),ui('certStatHours'),ui('certHoursNote'))),
   CG?.verifyNote?h('p',{class:'small mut'},t(CG.verifyNote)):null))));

 const flag=rv(h('section',{class:'sec cert-flag-sec'},h('div',{class:'wrap'},
  h('div',{class:'cert-flag'},
   h('figure',{class:'cert-flag-img'},star.image?img(star.image,t(star.title),{loading:'eager'}):null,h('figcaption',{},ui('certScan'))),
   h('div',{class:'cert-flag-body'},
    h('span',{class:'badge'},ui('certFlagship')),
    h('h2',{},t(star.title)),
    t(star.issuer)?h('p',{class:'gold'},t(star.issuer)):null,
    t(star.organizer)?h('p',{class:'mut small'},t(star.organizer)):null,
    h('dl',{class:'cert-facts'},
     fact(ui('certPeriod'),t(star.period)),
     fact(ui('certHours'),Number(star.hours)?num(star.hours):null),
     fact(ui('certScore'),star.score),
     fact(ui('certVerifyShort'),link(star)?ext(star.credentialUrl,'btn sm',ui('certVerifyYes')):ui('certVerifyNo'))),
    star.description?h('p',{},t(star.description)):null,
    star.skills?.length?chips(star.skills):null)))));
 flag.classList.add('in');

 const dlg=h('dialog',{'aria-label':ui('certifications')});
 dlg.addEventListener('click',e=>e.target===dlg&&dlg.close());
 const open=c=>{
  const q=qrOf(c);
  dlg.replaceChildren(
   h('div',{class:'dlg-head'},h('h2',{},t(c.title)),h('button',{class:'btn sm',onclick:()=>dlg.close()},ui('close'))),
   h('dl',{class:'cert-facts'},
    fact(ui('issuer'),t(c.issuer)),fact(ui('organizer'),t(c.organizer)),
    fact(ui('date'),c.date?fmtDate(c.date):ui('certNoDate')),
    fact(ui('certHours'),Number(c.hours)?num(c.hours)+' '+ui('certHours'):null),
    fact(ui('certScore'),c.score),fact(ui('category'),catLabel(c.category)),
    fact(ui('credentialId'),c.credentialId)),
   c.description?h('p',{},t(c.description)):null,
   c.skills?.length?chips(c.skills):null,
   c.image?img(c.image,t(c.title),{loading:'eager'}):null,
   link(c)?h('div',{class:'cert-verify'},q?qrEl(q):null,ext(c.credentialUrl,'btn p',ui('certVerifyYes')))
          :h('p',{class:'cert-noverify small'},ui('certVerifyNo')),
   c.image?h('div',{class:'cta mt'},ext(asset(c.image),'btn',ui('fullView'))):null);
  dlg.showModal();
 };
 const card=c=>{const el=h('article',{class:'card cert-card',tabindex:'0',role:'button','aria-label':t(c.title),
   onclick:()=>open(c),onkeydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(c)}}},
   h('div',{class:'cert-thumb'},c.image?img(c.image,t(c.title)):null),
   h('div',{class:'cert-card-body'},
    h('h3',{},t(c.title)),
    h('p',{class:'mut small'},[t(c.issuer)||t(c.organizer),c.date?fmtDate(c.date):ui('certNoDate')].filter(Boolean).join(' · ')),
    c.description?h('p',{class:'cert-scope small'},t(c.description)):null,
    h('p',{class:'cert-meta'},
     Number(c.hours)?h('span',{class:'pill'},num(c.hours)+' '+ui('certHoursShort')):null,
     link(c)?h('span',{class:'pill ok'},ui('certVerifyShort')):h('span',{class:'pill dim'},ui('certVerifyNo')))));return el};

 const groups=(CG?.groups)||[];
 const boxes=groups.map(gr=>{const g=h('div',{class:'cert-grid'}),cnt=h('p',{class:'mut small cert-count'});
  const s=rv(h('section',{class:'sec cert-group'},h('div',{class:'wrap'},
   h('div',{class:'cert-group-head'},h('h2',{},t(gr.title)),h('p',{class:'gold small'},t(gr.level)),cnt),
   gr.lead?h('p',{class:'lead'},t(gr.lead)):null,
   gr.details?h('details',{class:'cert-details'},h('summary',{},ui('certAboutIssuer')),h('p',{class:'small mut'},t(gr.details))):null,
   g)));
  s.classList.add('in');return{id:gr.id,g,s,cnt}});

 const st={q:'',cat:'',sort:'featured'};
 const d=(x,y)=>String(y.date||'').localeCompare(String(x.date||''));
 const srt={featured:(x,y)=>(!!y.featured-!!x.featured)||d(x,y),new:d,old:(x,y)=>d(y,x),title:(x,y)=>t(x.title).localeCompare(t(y.title))};
 const n=h('p',{class:'mut small','aria-live':'polite'});
 const msg=h('div',{});
 const draw=()=>{const q=st.q.toLowerCase(),a=all.filter(c=>(!st.cat||c.category===st.cat)&&(!q||[t(c.title),t(c.issuer),t(c.organizer),catLabel(c.category),c.credentialId,...(c.skills||[])].map(t).join(' ').toLowerCase().includes(q))).sort(srt[st.sort]);
  n.textContent=all.length?`${a.length} / ${all.length}`:'';
  let shown=0;
  boxes.forEach(b=>{const items=a.filter(c=>c.group===b.id);shown+=items.length;b.s.style.display=items.length?'':'none';
   b.cnt.textContent=items.length?(lang==='ar'?`${num(items.length)} شهادة`:`${num(items.length)} certificate${items.length>1?'s':''}`):'';
   if(items.length)paged(items,card,b.g,12);else b.g.replaceChildren()});
  msg.replaceChildren(...(all.length&&!shown?[empty(ui('noResults'))]:[]))};
 const cats=[...new Set(all.map(c=>c.category).filter(Boolean))];
 const bar=h('div',{class:'tools'},h('input',{type:'search','aria-label':ui('search'),placeholder:ui('search'),oninput:e=>{st.q=e.target.value;draw()}}),
  h('select',{'aria-label':ui('category'),onchange:e=>{st.cat=e.target.value;draw()}},h('option',{value:''},ui('all')),cats.map(c=>h('option',{value:c},catLabel(c)))),
  h('select',{'aria-label':ui('sortBy'),onchange:e=>{st.sort=e.target.value;draw()}},[['featured','featured'],['new','newest'],['old','oldest'],['title','title']].map(([v,k])=>h('option',{value:v},ui(k)))));
 draw();

 return[hero,flag,sec(null,h('div',{class:'cert-tools-row'},bar,n)),...boxes.map(b=>b.s),msg,
  CG?.outro?sec(null,h('p',{class:'mut small'},t(CG.outro))):null,dlg]}


async function marketingAlexandria(){
 const m=(await get('marketing-alexandria-page'))?.[lang]||{};
 const cards=a=>grid((a||[]).map(s=>h('article',{class:'card'},h('h3',{},s.t),h('p',{class:'mut'},s.d))));
 const steps=a=>h('ol',{class:'tl'},(a||[]).map(s=>h('li',{},h('b',{},s.t),h('p',{},s.d))));
 const faq=a=>grid((a||[]).map(q=>h('details',{class:'card'},h('summary',{},h('strong',{},q.q)),h('p',{class:'mut mt'},q.a))));
 const wa='https://wa.me/201026531399?text='+encodeURIComponent(lang==='ar'?'مرحبًا، عايز أعرف أكتر عن التسويق الإلكتروني في الإسكندرية':'Hello, I would like to know more about digital marketing in Alexandria');
 return[head(m.h1),sec(null,h('div',{},h('p',{class:'lead'},m.lead),h('div',{class:'two'},(m.intro||[]).map(x=>h('p',{class:'big'},x))),h('div',{class:'cta mt'},ext(wa,'btn p',m.ctaBtn),btn(path('services'),m.packagesBtn)))),
  sec(m.servicesTitle,cards(m.services)),sec(m.processTitle,steps(m.process)),sec(m.localTitle,h('p',{class:'big'},m.local)),
  sec(m.packagesTitle,h('div',{},h('p',{class:'big'},m.packages),h('div',{class:'cta mt'},btn(path('services'),m.packagesBtn),btn(path('articles'),ui('articles'))))),
  sec(m.faqTitle,faq(m.faq))]}

// ---------- motion layer ----------
// CSS owns every animation. JS only observes, flips classes and writes --sp/--tx/--ty/--pg,
// so the site stays readable with JS off and static under prefers-reduced-motion.
const RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function initMotion(){
 const num=n=>n.toLocaleString('en-US');
 // First images in the main column load eagerly: they are on screen at once, and a lazy
 // logo that arrives late leaves an empty disc where a brand mark should be.
 [...D.querySelectorAll('#main .work-media img')].forEach(im=>{im.loading='eager'})
 D.querySelectorAll('.rv:not(.in)').forEach((e,i)=>{e.style.setProperty('--d',(i%5)*70+'ms');io?io.observe(e):e.classList.add('in')});
 const cs=D.querySelectorAll('[data-count]');
 if(cs.length){
  const run=el=>{const to=+el.dataset.count||0;
   if(RM()){el.textContent=num(to);return}
   const t0=performance.now(),dur=1500;
   const step=n=>{const p=Math.min(1,(n-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=num(Math.round(to*e));if(p<1)requestAnimationFrame(step)};
   requestAnimationFrame(step)};
  const co=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){run(e.target);co.unobserve(e.target)}}),{threshold:.35});
  cs.forEach(el=>co.observe(el))}
 D.querySelectorAll('[data-tabs]').forEach(box=>{
  const btns=[...box.querySelectorAll('[role=tab]')];
  const ids=btns.filter(b=>!b.hasAttribute('data-all')).map(b=>b.getAttribute('aria-controls'));
  const panels=ids.map(id=>D.getElementById(id)).filter(Boolean);
  const show=id=>{btns.forEach(b=>b.setAttribute('aria-selected',String(b.hasAttribute('data-all')?id==='*':b.getAttribute('aria-controls')===id)));
   panels.forEach(p=>{const on=id==='*'||p.id===id;p.hidden=!on;
    if(on){p.classList.remove('panel-in');void p.offsetWidth;p.classList.add('panel-in');
     [...p.querySelectorAll('.card')].forEach((cd,i)=>cd.style.setProperty('--d',Math.min(i,9)*28+'ms'))}})};
  btns.forEach(b=>b.addEventListener('click',()=>{const id=b.hasAttribute('data-all')?'*':b.getAttribute('aria-controls');show(id);try{history.replaceState(null,'','#'+(id==='*'?'work':id))}catch{}}));
  const h0=location.hash.slice(1);if(h0&&ids.includes(h0))show(h0)});
 if(!RM()&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  D.querySelectorAll('.btn,.card.work,.stat').forEach(el=>{el.classList.add('mag');
   el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),
    x=(e.clientX-r.left-r.width/2)/r.width,y=(e.clientY-r.top-r.height/2)/r.height;
    el.style.setProperty('--tx',(x*6).toFixed(1)+'px');el.style.setProperty('--ty',(y*6).toFixed(1)+'px')},{passive:true});
   el.addEventListener('pointerleave',()=>{el.style.setProperty('--tx','0px');el.style.setProperty('--ty','0px')},{passive:true})})}
 const hero=D.querySelector('.hero');
 if(hero&&!RM()){let r=0;const up=()=>{const b=hero.getBoundingClientRect();
   hero.style.setProperty('--sp',Math.max(0,Math.min(1,-b.top/Math.max(1,b.height))).toFixed(3));r=0};
  addEventListener('scroll',()=>{if(!r)r=requestAnimationFrame(up)},{passive:true});up()}
 const pg=D.createElement('div');pg.className='prog';pg.setAttribute('aria-hidden','true');D.body.append(pg);
 const pup=()=>{const m=D.documentElement.scrollHeight-innerHeight;
  pg.style.setProperty('--pg',String(m>0?Math.min(1,Math.max(0,scrollY/m)):0))};
 addEventListener('scroll',pup,{passive:true});addEventListener('resize',pup);pup();
}

// Only pages with a client renderer live here. The rest keep the HTML prerendered at build
// time (scripts/prerender.mjs), so render() must not wipe it for a page with no entry.
const pages={home,information,portfolio,certifications,'marketing-alexandria':marketingAlexandria};
async function render(){
 H.lang=lang;H.dir=lang==='ar'?'rtl':'ltr';const $=i=>D.getElementById(i);
 if(!pages[PAGE])return;
 $('hdr').replaceChildren(header());
 try{$('main').replaceChildren(...(await pages[PAGE]()).filter(Boolean),...(PAGE==='contact'?[]:[cta()]))}catch{$('main').replaceChildren(empty(ui('loadErr')))}
 $('ftr').replaceChildren(footer())}
(async()=>{try{
 site=await fetch(R+'data/site.json').then(r=>r.json());api=site.apiBase;
 [P,S,I]=await Promise.all(['profile','social-links','i18n'].map(n=>get(n)));S??=[];if(!P)throw 0;
 if(!site.languages.includes(lang))lang=site.defaultLang;await render();initMotion();
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){let r=0;addEventListener('pointermove',e=>{if(r)return;r=requestAnimationFrame(()=>{H.style.setProperty('--mx',e.clientX+'px');H.style.setProperty('--my',e.clientY+'px');r=0})},{passive:true})}
}catch{D.getElementById('main').textContent='Content failed to load. Refresh the page to try again.'}})();
