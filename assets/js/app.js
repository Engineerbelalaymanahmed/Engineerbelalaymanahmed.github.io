import {mdToHtml,stripFm} from './md.mjs';
import {socPath} from './soc-icons.mjs';
const D=document,H=D.documentElement,R=H.dataset.root,PAGE=H.dataset.page;
const DEV=['localhost','127.0.0.1'].includes(location.hostname)&&location.search.includes('sample');
const ls=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
// Language comes from the URL the build generated (/ is English, /ar/ is Arabic),
// never from a stored preference, so a shared link always opens in the language it names.
let lang=H.dataset.lang==='ar'?'ar':'en',site,P,S,I,api=null;const C={};
// Data layer: the only place that knows where content lives. Set site.json "apiBase" to move to an API/CMS.
// Counts printed in the copy come from certificates.json, never from typed digits.
const NUMS=(a,str)=>{a=a||[];const iss=c=>((c.issuer&&(c.issuer.en||c.issuer.ar))||'').trim();
 const grp=a.filter(c=>c.group==='edraak');const specs=grp.filter(c=>String(c.id).startsWith('edraak-spec')).length;
 return String(str)
 .replace(/\{\{certCount\}\}/g,a.length)
 .replace(/\{\{edraakGroup\}\}/g,grp.length)
 .replace(/\{\{edraakCourses\}\}/g,grp.length-specs)
 .replace(/\{\{edraakSpecs\}\}/g,specs)
 .replace(/\{\{namedIssuers\}\}/g,new Set(a.map(iss).filter(Boolean)).size)
 .replace(/\{\{unspecifiedIssuers\}\}/g,a.filter(c=>!iss(c)).length)
 .replace(/\{\{hoursTotal\}\}/g,a.reduce((t,c)=>t+(Number(c.hours)||0),0))
 .replace(/\{\{verifyCount\}\}/g,a.filter(c=>c.credentialUrl).length)};
const get=n=>C[n]??=fetch(api?`${api}/${n}`:`${R}data/${DEV&&/^(certificates|projects)$/.test(n)?'samples/':''}${n}.json`).then(r=>r.ok?r.json():null).catch(()=>null);
const t=v=>v&&typeof v==='object'?v[lang]??v.en??'':v??'';
const ui=k=>I?.[lang]?.[k]??I?.en?.[k]??k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
const safe=u=>/^(https?:|mailto:|tel:|\/|\.|\?|#)/i.test(u)?u:'#';
// Inline brand marks are SVG: they must be created in the SVG namespace, or the
// browser treats <svg> as an unknown HTML tag and paints nothing.
const SVGNS='http://www.w3.org/2000/svg';
const h=(tag,a={},...k)=>{const svg=tag==='svg'||tag==='path',e=svg?D.createElementNS(SVGNS,tag):D.createElement(tag);for(const[n,v]of Object.entries(a)){if(v==null||v===false)continue;if(n==='class'){if(svg)e.setAttribute('class',v);else e.className=v}else if(n.startsWith('on'))e.addEventListener(n.slice(2),v);else e.setAttribute(n,n==='href'?safe(v):v===true?'':v)}e.append(...k.flat(9).filter(c=>c!=null&&c!==false));return e};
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
const sec=(title,body,cls='')=>rv(h('section',{class:'sec '+cls},h('div',{class:'wrap'},title&&h('h2',{'data-scramble':''},title),body)));
const head=x=>h('section',{class:'phead'},h('div',{class:'wrap'},h('h1',{},x)));
const empty=m=>h('p',{class:'empty'},m);
const btn=(href,txt,p)=>h('a',{class:'btn'+(p?' p':''),href},txt);
const chips=a=>h('ul',{class:'tags'},a.map(x=>h('li',{class:'tag'},t(x))));
const logo=(eager)=>h('div',{class:'plate'},img('assets/branding/logo-900.webp',t(P.professionalName)+' logo',eager?{width:900,height:600,loading:'eager',decoding:'sync',fetchpriority:'high'}:{width:900,height:600}));
const socIco=(platform,cls='soc-ico')=>{const d=socPath(platform);return d?h('svg',{class:cls,viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'},h('path',{d})):h('span',{class:cls});};
const socials=()=>h('ul',{class:'soc'},S.filter(s=>s.featured).map(s=>h('li',{},ext(s.url,null,h('span',{class:'sr'},s.platform),h('span',{class:'soc-round','aria-hidden':'true'},socIco(s.platform))))));
const setSt=v=>{const el=D.getElementById('st');if(el)el.textContent=v};
const copyText=async txt=>{
 try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt);return true}}catch{}
 try{const ta=D.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.top='-1000px';D.body.appendChild(ta);ta.select();const ok=D.execCommand('copy');D.body.removeChild(ta);return ok}catch{return false}};
const copy=(txt,label,txt0)=>{const base=txt0||ui('copy'),b=h('button',{class:'btn sm','aria-label':`${base} ${label}`,onclick:async()=>{const ok=await copyText(txt);b.textContent=ok?ui('copied'):ui('copyFail');setSt(ok?ui('copied'):ui('copyFail'));setTimeout(()=>{b.textContent=base;setSt('')},1600)}},base);return b};
const NAV=['home','services','information','portfolio','articles','certifications','social','contact','portal'];
const fmtDate=(d,l=lang)=>{try{return new Date(d+'T00:00:00Z').toLocaleDateString(l==='ar'?'ar-EG':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}catch{return d}};
const uiL=(k,l)=>I?.[l]?.[k]??I?.en?.[k]??k;
const header=()=>h('div',{class:'wrap bar'},h('a',{class:'brand',href:path('home')},img('assets/branding/crown.webp','',{width:100,height:68,loading:'eager'}),h('span',{},t(P.professionalName))),
 h('nav',{'aria-label':'Main'},NAV.map(p=>h('a',{href:p==='portal'?R+'portal/?lang='+lang:path(p),'aria-current':p===PAGE?'page':null},ui(p)))),
 h('a',{id:'lt',class:'btn sm',href:otherLangPath(PAGE),hreflang:lang==='ar'?'en':'ar',lang:lang==='ar'?'en':'ar'},lang==='ar'?'English':'العربية'));
const footer=()=>h('div',{class:'wrap foot'},logo(),h('div',{},h('strong',{},t(P.professionalName)),h('p',{class:'mut small'},t(P.bio.short)),h('p',{class:'mut small'},`© ${new Date().getFullYear()} ${t(P.name)}. ${ui('rights')}.`),h('p',{class:'small'},`${t(P.contact.address.line1)} · ${t(P.contact.address.line2)}`)),
 h('nav',{'aria-label':'Footer'},[...NAV,'privacy'].map(p=>h('a',{href:p==='portal'?R+'portal/?lang='+lang:path(p)},ui(p)))),h('div',{},socials(),h('p',{class:'small'},h('a',{href:'mailto:'+P.contact.professional.email,dir:'ltr'},P.contact.professional.email))));
const cta=()=>sec(ui('ctaTitle'),h('div',{class:'cta'},btn(path('contact'),ui('contactCta'),1),btn(path('social'),ui('social'))),'center');
const grid=a=>h('div',{class:'grid'},a);
const svGrid=sv=>grid(sv.map(s=>h('article',{class:'card'},h('h3',{},t(s.title)),h('p',{class:'mut'},t(s.text)))));
const skGrid=sk=>grid(sk.map(g=>h('div',{class:'card'},h('h3',{},t(g.group)),chips(g.items))));
const pkCard=p=>{const f=(p.features[lang]||p.features.en||[]),wa='https://wa.me/201026531399?text='+encodeURIComponent((lang==='ar'?'مرحبًا، أريد الاستفسار عن باقة ':'Hello, I am interested in the ')+t(p.name)+'.');return h('article',{class:'card pk'},p.image?ext(asset(p.image),'pk-img',img(p.image,t(p.name))):null,h('h3',{},t(p.name)),h('p',{class:'price'},p.price.toLocaleString('en-US')+' '+ui('egp')),h('p',{class:'bill mut small'},ui(p.billing)),h('ul',{class:'feat'},f.map(x=>h('li',{},x))),p.adBudget?h('p',{class:'small mut'},ui('adBudget')+': '+p.adBudget.toLocaleString('en-US')+' '+ui('egp')+(p.adBudgetPeriod==='monthly'?' '+ui('monthly'):'')):null,p.outcome?h('p',{class:'small mut'},ui('outcomeLbl')+': '+t(p.outcome)):null,p.audience?h('p',{class:'small mut'},ui('audienceLbl')+': '+t(p.audience)):null,ext(wa,'btn sm',ui('orderWhats')))};
const tl=a=>h('ol',{class:'tl'},a.map(x=>h('li',{},h('b',{},t(x.title)),' ',h('span',{class:'mut'},t(x.period)),h('p',{},t(x.text)))));
const paged=(a,card,el,n=24)=>{const go=()=>el.replaceChildren(...a.slice(0,n).map(card),...(a.length>n?[h('button',{class:'btn more',onclick:()=>{n+=24;go()}},ui('more'))]:[]));go()};
const pcard=p=>h('a',{class:'card',href:`${path('portfolio')}?p=${encodeURIComponent(p.slug)}`},img(p.thumbnail,t(p.title),p.type==='channel'?{class:'sq'}:{}),h('h3',{},t(p.title)),h('p',{class:'mut'},t(p.shortDescription)),p.technologies?.length?chips(p.technologies.slice(0,4)):null);
// Work card: the shape that makes the previous-work section read as real work - media, title,
// role and year as metadata, one sentence, and the one link that exists for that item.
const wcard=(p,onDetails)=>{
 const media=p.banner?h('div',{class:'work-media chan'},img(p.banner,t(p.title),{class:'chan-banner'})):p.thumbnail?img(p.thumbnail,t(p.title),p.type==='channel'?{class:'sq'}:{}):h('div',{class:'work-tile','aria-hidden':'true'},h('span',{},t(p.title)));
 const body=h('div',{class:'work-body'},h('h3',{},t(p.title)),h('p',{class:'work-meta'},[p.role,p.year].filter(Boolean).join(' · ')),h('p',{class:'mut'},t(p.shortDescription)));
 const link=p.links&&p.links.length
  ?h('a',{class:'work-link',href:p.links[0].url,target:'_blank',rel:'noopener noreferrer'},t(p.links[0].label))
  :p.type==='project'?h('a',{class:'work-link',href:`${path('portfolio')}?p=${encodeURIComponent(p.slug)}`},ui('overview')):null;
 return h('article',{class:'card work'},p.banner?media:h('div',{class:'work-media'},media),body,
  h('div',{class:'work-foot'},link,onDetails?h('button',{class:'work-more',type:'button','aria-label':ui('details')+' — '+t(p.title),onclick:()=>onDetails(p)},ui('details')):null))};
const WORKGROUPS=[
 {id:'channels',type:'channel',h:{en:'Nine Arabic YouTube channels',ar:'تسع قنوات يوتيوب عربية'},n:{en:'Owned and produced inside the EBAA network: idea, script, voice, illustration and publishing.',ar:'ملكي ومن إنتاج شبكة EBAA: الفكرة والكتابة والصوت والرسم والنشر.'}},
 {id:'client-work',type:'project',h:{en:'Client work',ar:'شغل لعملاء'},n:{en:'Brand identity design, delivered and published for the client.',ar:'تصميم هوية بصرية، اتسلّم واتنشر للعميل.'}},
 {id:'platform',type:'platform',h:{en:'Own platform',ar:'منصة خاصة'},n:{en:'Built and run for my own work.',ar:'بناها وبدير عليها شغله.'}}];

// ---------- third pass: scene, rail, live dashboard, local security tool ----------
const railCard=p=>{
 const link=p.links&&p.links.length?{href:p.links[0].url,target:'_blank',rel:'noopener noreferrer'}:{href:`${path('portfolio')}?p=${encodeURIComponent(p.slug)}`};
 return h('a',{class:'rail-card',...link},
  h('div',{class:'rail-media'+(p.banner?' chan':'')},p.banner?img(p.banner,t(p.title),{class:'chan-banner'}):p.thumbnail?img(p.thumbnail.replace(/\.webp$/, '-rail.webp'),t(p.title),{class:'sq',width:156,height:156}):h('div',{class:'work-tile'},h('span',{},t(p.title)))),
  h('h3',{},t(p.title)),h('p',{class:'mut small'},t(p.shortDescription)))};
const rail=chans=>chans.length?h('section',{class:'rail-sec','data-rail':'',id:'channels'},
 h('div',{class:'rail-sticky'},h('div',{class:'wrap rail-head'},h('h2',{'data-scramble':''},ui('railTitle')),h('p',{class:'mut small'},ui('railLead')),h('a',{class:'rail-jump',href:'#work-explorer'},ui('workJump'),h('span',{'aria-hidden':'true'},' ↓'))),
  h('div',{class:'rail-track'},chans.map(railCard)))):null;

const toolSection=()=>sec(ui('toolTitle'),h('div',{class:'tool-wrap'},h('p',{class:'lead'},ui('toolLead')),
 h('div',{class:'tool-mount','data-tool':''},h('p',{class:'small mut'},ui('toolNote')))),'local-tool');

// Counts come from data/stats.json, which scripts/stats.mjs generates by counting the real
// data files and the pages actually built. No figure on the page is typed by hand.
// <dialog>.showModal() only exists from iOS Safari 15.4 / Chrome 37. Older phones
// (and some in-app WebViews) get a fixed overlay instead of a dead button.
const canModal=typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function';
const openDlg=d=>{if(canModal){d.showModal();return}
 d.setAttribute('open','');d.classList.add('dlg-fb');D.body.classList.add('dlg-open');
 const esc=e=>{if(e.key==='Escape'){closeDlg(d);D.removeEventListener('keydown',esc)}};
 D.addEventListener('keydown',esc);d._esc=esc};
const closeDlg=d=>{if(canModal){d.close();return}
 d.removeAttribute('open');d.classList.remove('dlg-fb');D.body.classList.remove('dlg-open');
 if(d._esc){D.removeEventListener('keydown',d._esc);d._esc=null}};
const STATROWS=[['channels','statChannels'],['hours','statHours'],['certificates','statCerts'],['pages','statPages']];
function dashboard(projects,st){
 if(!projects||!projects.length)return null;
 const groups=WORKGROUPS.map(g=>({...g,items:projects.filter(p=>p.type===g.type)})).filter(g=>g.items.length&&g.type!=='channel');
 const dlg=h('dialog',{class:'drawer',id:'pdlg','aria-labelledby':'drawer-title'});
 const open=p=>{dlg.replaceChildren(h('div',{class:'drawer-in'},
   h('button',{class:'btn sm drawer-x',type:'button',onclick:()=>closeDlg(dlg)},ui('close')),h('h2',{id:'drawer-title'},t(p.title)),detail(p)));openDlg(dlg)};
 const stats=st?h('div',{class:'dash',id:'work-explorer'},STATROWS.filter(([k])=>st[k]!=null).map(([k,l])=>
  h('div',{class:'stat'},h('b',{class:'count','data-count':st[k]},Number(st[k]).toLocaleString('en-US')),h('span',{},ui(l))))):null;
 const state={q:'',group:'all',sort:'featured'};
 const count=h('p',{class:'dash-count','aria-live':'polite'});
 const grid=h('div',{class:'grid work-grid',id:'work-grid'});
 const chips=h('div',{class:'tabs','data-filter':''},[{id:'all',l:ui('tabAll')},...groups.map(g=>({id:g.id,l:t(g.h)}))]
  .map((c,i)=>h('button',{class:'tab',type:'button','data-group':c.id,'aria-pressed':i===0?'true':'false'},c.l)));
 const q=h('input',{type:'search',id:'wq',placeholder:ui('searchPlaceholder'),'aria-label':ui('searchPlaceholder'),autocomplete:'off'});
 const sel=h('select',{'aria-label':ui('sortBy')},[['featured',ui('featured')],['new',ui('newest')],['old',ui('oldest')],['title',ui('title')]]
  .map(([v,l])=>h('option',{value:v},l)));
 const match=p=>{
  if(state.group!=='all'){const g=WORKGROUPS.find(x=>x.id===state.group);if(!g||p.type!==g.type)return false}
  if(!state.q)return true;
  const hay=[t(p.title),t(p.shortDescription),p.role,p.year,(p.technologies||[]).join(' ')].join(' ').toLowerCase();
  return state.q.split(/\s+/).filter(Boolean).every(w=>hay.includes(w))};
 const order=(a,b)=>state.sort==='featured'?Number(!!b.featured)-Number(!!a.featured):state.sort==='new'?(b.year||0)-(a.year||0):state.sort==='old'?((a.year||0)-(b.year||0)):state.sort==='title'?t(a.title).localeCompare(t(b.title)):0;
 const draw=()=>{const items=projects.filter(match).sort(order);
  grid.replaceChildren(...items.map(p=>wcard(p,open)),...(items.length?[]:[h('p',{class:'empty'},ui('noResults'))]));
  count.textContent=items.length+' '+ui('resultsLbl');
  grid.classList.remove('panel-in');void grid.offsetWidth;grid.classList.add('panel-in');
  if(typeof tilt==='function')tilt()};
 q.addEventListener('input',()=>{state.q=q.value.trim().toLowerCase();draw()});
 chips.addEventListener('click',e=>{const b=e.target.closest('[data-group]');if(!b)return;
  state.group=b.dataset.group;[...chips.children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw()});
 sel.addEventListener('change',()=>{state.sort=sel.value;draw()});
 draw();
 return sec(ui('dashTitle'),h('div',{},h('p',{class:'lead'},ui('dashLead')),stats,
  h('div',{class:'dash-tools'},q,chips,sel),count,grid,
  h('p',{class:'small mut mt'},ui('dashNote')),
  h('p',{class:'mt'},btn(path('portfolio'),ui('portfolio'))),dlg),'work-explorer')
}

async function home(){
 const [pr,sv,sk,st]=await Promise.all([get('projects'),get('services'),get('skills'),get('stats')]),
  tg=P.tagline[lang]||P.tagline.en, chans=(pr||[]).filter(p=>p.type==='channel');
 return[h('section',{class:'hero'},h('canvas',{class:'hero-canvas','aria-hidden':'true'}),h('div',{class:'grain','aria-hidden':'true'}),h('div',{class:'wrap'},
  h('div',{},h('p',{class:'gold'},t(P.bio.short)),h('h1',{},tg[0],h('br'),tg[1]),h('p',{class:'lead'},t(P.bio.medium)),
   h('div',{class:'cta'},btn(path('contact'),ui('contactCta'),1),btn(path('portfolio'),ui('portfolio'))),socials()),
  h('div',{class:'portrait'},img('assets/profile/profile-800.webp',t(P.professionalName),{loading:'eager',fetchpriority:'high',width:800,height:800}),chips(['p1','p2','p3'].map(ui))))),
 rail(chans),
 dashboard(pr||[],st),
 toolSection(),
 sec(ui('who'),h('div',{class:'two'},h('p',{class:'big'},t(P.bio.long)),logo())),
 sec(ui('do'),svGrid(sv||[])),
 sec(ui('learn'),skGrid(sk||[])),
 sec(ui('going'),h('div',{},h('p',{class:'big'},t(P.journeyStatement)),h('div',{class:'cta mt'},btn(path('information'),ui('information')),btn(rootPath('press'),ui('press')),btn(path('social'),ui('social')))))]}

async function information(){
 const [sv,sk,CFi]=await Promise.all([get('services'),get('skills'),get('certificates')]);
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
 const body=rv(h('div',{class:'about-body'},A.intro.map(x=>h('p',{class:'lead'},x)),blocks.map(s=>h('section',{class:'about-block'},h('h2',{},s.h),s.p.map(x=>h('p',{},NUMS(CFi,x)))))));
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
 const qrEl=q=>{const s=D.createElement('span');s.className='cert-qr';try{const svg=new DOMParser().parseFromString(q.svg,'image/svg+xml').documentElement;if(svg&&svg.nodeName.toLowerCase()==='svg')s.appendChild(D.adoptNode(svg))}catch(e){}return s};
 const CATK={'Cybersecurity':'catCybersecurity','Business and entrepreneurship':'catBusiness','Digital Marketing':'catDigitalMarketing','Edraak':'catEdraak'};
 const catLabel=c=>CATK[c]?ui(CATK[c]):c;
 const yr=c=>String(c.date||'').slice(0,4);
 const issuers=[...new Set(all.map(c=>t(c.issuer)).filter(Boolean))];
 const years=all.map(yr).filter(Boolean).sort();
 const totalHours=all.reduce((s,c)=>s+(Number(c.hours)||0),0);
 const linked=all.filter(link).length;
 const star=all.find(c=>c.featured)||all[0];

 const big=all.reduce((m,c)=>Number(c.hours||0)>Number(m.hours||0)?c:m,all[0]);
 const fact=(k,v)=>v?h('div',{},h('dt',{},k),h('dd',{},v)):null;
 const stat=(v,l,note)=>h('li',{class:'cert-stat'},h('b',{},v),h('span',{},l),note?h('small',{class:'mut'},note):null);

 const hero=rv(h('section',{class:'cert-hero'},h('div',{class:'wrap cert-hero-in'},
  h('figure',{class:'cert-portrait'},img('assets/profile/profile-800.webp',ui('certPortrait'),{loading:'eager',width:800,height:800}),h('figcaption',{},ui('certPortrait'))),
  h('div',{class:'cert-hero-txt'},
   h('p',{class:'gold small'},ui('certifications')),
   h('h1',{},ui('certifications')),
   h('p',{class:'lead'},!years.length?null:lang==='ar'
     ? `${num(all.length)} شهادة من ${num(issuers.length)} جهة مانحة، بين ${years[0]} و${years[years.length-1]}. أكبرها ${t(big.title)}: ${num(big.hours)} ساعة.`
     : `${num(all.length)} certificates from ${num(issuers.length)} issuing bodies, between ${years[0]} and ${years[years.length-1]}. The largest is ${t(big.title)}: ${num(big.hours)} hours.`),
   h('ul',{class:'cert-stats'},
    stat(num(all.length),ui('certStatCerts')),
    stat(num(issuers.length),ui('certStatIssuers')),
    years.length?stat(h('span',{dir:'ltr'},`${years[0]}–${years[years.length-1]}`),ui('certStatSpan')):null,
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
 dlg.addEventListener('click',e=>e.target===dlg&&closeDlg(dlg));
 const open=c=>{
  const q=qrOf(c);
  const parts=[
   h('div',{class:'dlg-head'},h('h2',{},t(c.title)),h('button',{class:'btn sm',onclick:()=>closeDlg(dlg)},ui('close'))),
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
   c.image?h('div',{class:'cta mt'},ext(asset(c.image),'btn',ui('fullView'))):null];
  dlg.replaceChildren(...parts.filter(Boolean));
  openDlg(dlg);
 };
 const card=c=>{const el=h('article',{class:'card cert-card',tabindex:'0',role:'button',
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
 // Specialisations and courses are two separate blocks on the page, never one list
 // with a label: a finished track is a different claim from a finished course.
 const kindOf=c=>c.kind||'course';
 const boxes=[],sections=[];
 const kinds=(CG?.kinds&&CG.kinds.length)?CG.kinds:[{id:null,grouped:true}];
 kinds.forEach(k=>{
  if(k.grouped){
   if(k.title){const hd=rv(h('section',{class:'sec cert-kind'},h('div',{class:'wrap'},h('h2',{class:'cert-kind-title'},t(k.title)),k.lead?h('p',{class:'lead'},t(k.lead)):null)));hd.classList.add('in');sections.push(hd)}
   groups.forEach(gr=>{const g=h('div',{class:'cert-grid'}),cnt=h('p',{class:'mut small cert-count'});
    const s=rv(h('section',{class:'sec cert-group'},h('div',{class:'wrap'},
     h('div',{class:'cert-group-head'},h('h2',{},t(gr.title)),h('p',{class:'gold small'},t(gr.level)),cnt),
     gr.lead?h('p',{class:'lead'},NUMS(all,t(gr.lead))):null,
     gr.details?h('details',{class:'cert-details'},h('summary',{},ui('certAboutIssuer')),h('p',{class:'small mut'},t(gr.details))):null,
     g)));
    s.classList.add('in');sections.push(s);boxes.push({kind:k.id,group:gr.id,g,s,cnt})});
  }else{
   const g=h('div',{class:'cert-grid'});
   const s=rv(h('section',{class:'sec cert-kind-block'},h('div',{class:'wrap'},h('h2',{class:'cert-kind-title'},t(k.title)),k.lead?h('p',{class:'lead'},t(k.lead)):null,g)));
   s.classList.add('in');sections.push(s);boxes.push({kind:k.id,group:null,g,s,cnt:null});
  }
 });

 const st={q:'',cat:'',sort:'featured'};
 const d=(x,y)=>String(y.date||'').localeCompare(String(x.date||''));
 const srt={featured:(x,y)=>(!!y.featured-!!x.featured)||d(x,y),new:d,old:(x,y)=>d(y,x),title:(x,y)=>t(x.title).localeCompare(t(y.title))};
 const n=h('p',{class:'mut small','aria-live':'polite'});
 const msg=h('div',{});
 const draw=()=>{const q=st.q.toLowerCase(),a=all.filter(c=>(!st.cat||c.category===st.cat)&&(!q||[t(c.title),t(c.issuer),t(c.organizer),catLabel(c.category),c.credentialId,...(c.skills||[])].map(t).join(' ').toLowerCase().includes(q))).sort(srt[st.sort]);
  n.textContent=all.length?`${a.length} / ${all.length}`:'';
  let shown=0;
  boxes.forEach(b=>{const items=a.filter(c=>(b.kind===null||kindOf(c)===b.kind)&&(!b.group||c.group===b.group));shown+=items.length;b.s.style.display=items.length?'':'none';
   if(b.cnt)b.cnt.textContent=items.length?(lang==='ar'?`${num(items.length)} شهادة`:`${num(items.length)} certificate${items.length>1?'s':''}`):'';
   if(items.length)paged(items,card,b.g,12);else b.g.replaceChildren()});
  msg.replaceChildren(...(all.length&&!shown?[empty(ui('noResults'))]:[]))};
 const cats=[...new Set(all.map(c=>c.category).filter(Boolean))];
 const bar=h('div',{class:'tools'},h('input',{type:'search','aria-label':ui('search'),placeholder:ui('search'),oninput:e=>{st.q=e.target.value;draw()}}),
  h('select',{'aria-label':ui('category'),onchange:e=>{st.cat=e.target.value;draw()}},h('option',{value:''},ui('all')),cats.map(c=>h('option',{value:c},catLabel(c)))),
  h('select',{'aria-label':ui('sortBy'),onchange:e=>{st.sort=e.target.value;draw()}},[['featured','featured'],['new','newest'],['old','oldest'],['title','title']].map(([v,k])=>h('option',{value:v},ui(k)))));
 draw();

 return[hero,flag,sec(null,h('div',{class:'cert-tools-row'},bar,n)),...sections,msg,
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
  D.querySelectorAll('.btn').forEach(el=>{el.classList.add('mag');
   el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),
    x=(e.clientX-r.left-r.width/2)/r.width,y=(e.clientY-r.top-r.height/2)/r.height;
    el.style.setProperty('--tx',(x*6).toFixed(1)+'px');el.style.setProperty('--ty',(y*6).toFixed(1)+'px')},{passive:true});
   el.addEventListener('pointerleave',()=>{el.style.setProperty('--tx','0px');el.style.setProperty('--ty','0px')},{passive:true})})}
 const hero=D.querySelector('.hero');
 if(hero&&!RM()){let r=0;const up=()=>{const b=hero.getBoundingClientRect();
   hero.style.setProperty('--sp',Math.max(0,Math.min(1,-b.top/Math.max(1,b.height))).toFixed(3));r=0};
  addEventListener('scroll',()=>{if(!r)r=requestAnimationFrame(up)},{passive:true});up()}
 if(!RM()){const pg=D.createElement('div');pg.className='prog';pg.setAttribute('aria-hidden','true');D.body.append(pg);
  let frame=0;const pup=()=>{frame=0;const m=H.scrollHeight-innerHeight;pg.style.setProperty('--pg',String(m>0?Math.min(1,Math.max(0,scrollY/m)):0))};
  const plan=()=>{if(!frame)frame=requestAnimationFrame(pup)};
  addEventListener('scroll',plan,{passive:true});addEventListener('resize',plan,{passive:true});plan();}
 const cvs=D.querySelector('.hero-canvas');
 if(cvs){
  const scene=()=>import('./hero-scene.js').then(m=>m.initHeroScene(cvs)).catch(()=>{});
  if(matchMedia('(max-width: 760px)').matches){
   const launch=()=>{if('requestIdleCallback'in window)requestIdleCallback(scene,{timeout:1200});else setTimeout(scene,160)};
   const portrait=hero.querySelector('.portrait img');
   if(portrait?.decode)portrait.decode().catch(()=>{}).then(launch);else launch();
  }else scene();
 }
 const mount=D.querySelector('[data-tool]');
 if(mount)import('./security-tool.js').then(m=>m.initSecurityTool(mount,{
  label:ui('toolLab'),placeholder:ui('toolPlaceholder'),show:ui('toolShow'),hide:ui('toolHide'),
  note:ui('toolNote'),
  labels:[ui('lbl0'),ui('lbl1'),ui('lbl2'),ui('lbl3'),ui('lbl4')],
  hCommon:ui('hCommon'),hRepeat:ui('hRepeat'),hSeq:ui('hSeq'),hShort:ui('hShort')})).catch(()=>{});
 initRail();scramble();tilt();cursor();smoothScroll();
}


// ---------- third pass: opening, cursor, decrypt headings, tilt, lerp, rail ----------
// Opening curtain: drawn once per session, skipped for reduced motion and for a
// returning visit, and removed from the DOM when it finishes so nothing stays on top.
function intro(){
 let seen=false;try{seen=sessionStorage.getItem('ebaa-intro')==='1'}catch{}
 if(seen||RM()||!matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches)return;
 try{sessionStorage.setItem('ebaa-intro','1')}catch{}
 const el=D.createElement('div');el.className='intro';el.setAttribute('aria-hidden','true');
 el.append(h('div',{class:'intro-mark'},img('assets/branding/crown.webp','',{width:100,height:68,loading:'eager'}),h('i')));
 D.body.append(el);
 requestAnimationFrame(()=>el.classList.add('go'));
 setTimeout(()=>el.remove(),1500);
}

// Custom pointer: a dot that follows exactly and a ring that trails it.
// Fine pointers only; touch and reduced motion keep the native cursor.
function cursor(){
 if(RM()||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
 const dot=D.createElement('div'),ring=D.createElement('div');
 dot.className='cur-dot';ring.className='cur-ring';
 dot.setAttribute('aria-hidden','true');ring.setAttribute('aria-hidden','true');
 D.body.append(dot,ring);H.classList.add('has-cur');
 D.addEventListener('pointerleave',()=>H.classList.remove('cur-live'));
 addEventListener('blur',()=>H.classList.remove('cur-live'));
 let x=innerWidth/2,y=innerHeight/2,rx=x,ry=y,raf=0;
 const loop=()=>{rx+=(x-rx)*.18;ry+=(y-ry)*.18;
  ring.style.transform='translate3d('+rx.toFixed(1)+'px,'+ry.toFixed(1)+'px,0)';
  if(Math.abs(x-rx)>.3||Math.abs(y-ry)>.3)raf=requestAnimationFrame(loop);else raf=0};
 addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;H.classList.add('cur-live');
  dot.style.transform='translate3d('+x+'px,'+y+'px,0)';if(!raf)raf=requestAnimationFrame(loop)},{passive:true});
 D.addEventListener('pointerover',e=>{const hot=e.target.closest('a,button,.card,.stat,input,select,summary,.rail-card');
  ring.classList.toggle('hot',!!hot)},{passive:true});
 D.addEventListener('pointerdown',()=>ring.classList.add('down'),{passive:true});
 D.addEventListener('pointerup',()=>ring.classList.remove('down'),{passive:true});
}

// Section headings decode into place when they arrive. The real text stays in the
// markup for crawlers and for anyone without JS.
function scramble(){
 const els=D.querySelectorAll('[data-scramble]');
 if(!els.length||RM())return;
 const G=lang==='ar'?'٠١٢٣٤٥٦٧٨٩#*+=':'▚▞░▒▓#%&@$*+=<>/|01';
 const run=el=>{
  if(el.dataset.done)return;el.dataset.done='1';
  const final=el.textContent,t0=performance.now(),dur=480;
  const real=h('span',{},final),fx=h('span',{class:'scramble-fx','aria-hidden':'true'});
  el.replaceChildren(real,fx);el.classList.add('scrambling');
  const tick=n=>{const p=Math.min(1,(n-t0)/dur),keep=Math.floor(final.length*p);
   fx.textContent=final.slice(0,keep)+[...final.slice(keep)].map(ch=>ch===' '?' ':G[Math.random()*G.length|0]).join('');
   if(p<1)requestAnimationFrame(tick);else {el.classList.remove('scrambling');el.textContent=final}};
  requestAnimationFrame(tick)};
 const ob=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){run(e.target);ob.unobserve(e.target)}}),{threshold:.4});
 els.forEach(e=>ob.observe(e));
}

// Cards tilt toward the pointer (max 6deg) and carry a gold sheen at the same spot.
function tilt(){
 if(RM()||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
 D.querySelectorAll('.card.work:not([data-tilt]),.stat:not([data-tilt]),.rail-card:not([data-tilt])').forEach(el=>{
  el.dataset.tilt='1';
  el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),
   px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;
   el.style.setProperty('--ry',(Math.max(-6,Math.min(6,(px-.5)*12))).toFixed(2)+'deg');
   el.style.setProperty('--rx',(Math.max(-6,Math.min(6,(.5-py)*12))).toFixed(2)+'deg');
   el.style.setProperty('--mx',(px*100).toFixed(1)+'%');
   el.style.setProperty('--my',(py*100).toFixed(1)+'%');
   el.classList.add('tilting')},{passive:true});
  el.addEventListener('pointerleave',()=>{el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg');el.classList.remove('tilting')},{passive:true})})}

// Wheel smoothing: the page eases toward the wheel target instead of jumping.
// Native scrolling, keyboard and touch are untouched, and reduced motion opts out.
function smoothScroll(){
 if(RM()||matchMedia('(pointer:coarse)').matches)return;
 let target=scrollY,cur=scrollY,raf=0;
 const maxY=()=>Math.max(0,D.documentElement.scrollHeight-innerHeight);
 const loop=()=>{cur+=(target-cur)*.16;
  if(Math.abs(target-cur)<.6){cur=target;scrollTo({top:cur,behavior:'instant'});raf=0;return}
  scrollTo({top:cur,behavior:'instant'});raf=requestAnimationFrame(loop)};
 addEventListener('wheel',e=>{
  if(RM()||e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.target.closest('dialog,select,input,textarea'))return;
  e.preventDefault();
  const d=e.deltaMode===1?e.deltaY*18:e.deltaMode===2?e.deltaY*innerHeight:e.deltaY;
  const base=raf?target:scrollY;
  target=Math.max(0,Math.min(maxY(),base+d));
  if(!raf)raf=requestAnimationFrame(loop)},{passive:false});
 addEventListener('scroll',()=>{if(!raf)target=cur=scrollY},{passive:true});
}

// Pinned rail: the nine channels travel horizontally while the section is held.
// Below 900px, under reduced motion, or without JS it stays a normal stacked grid.
function initRail(){
 const host=D.querySelector('[data-rail]');if(!host)return;
 const track=host.querySelector('.rail-track');if(!track)return;
 const off=()=>{host.classList.remove('rail-on');host.style.height='';track.style.transform=''};
 host.classList.add('rail-on');
 const sticky=host.querySelector('.rail-sticky');let total=0;
 const dist=()=>Math.max(0,track.offsetWidth-host.clientWidth);
 const size=()=>{total=Math.max(1,dist()*.72);host.style.height=(total+sticky.offsetHeight)+'px'};
 const upd=()=>{if(!host.classList.contains('rail-on'))return;const r=host.getBoundingClientRect();
  const p=Math.min(1,Math.max(0,-r.top/total));
  track.style.transform='translate3d('+((lang==='ar'?1:-1)*p*dist()).toFixed(1)+'px,0,0)'};
 const resize=()=>{if(innerWidth<900||innerHeight<520||RM()){off();return}host.classList.add('rail-on');size();upd()};
 resize();addEventListener('resize',resize,{passive:true});matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',resize);
 addEventListener('scroll',upd,{passive:true});
 track.addEventListener('focusin',e=>{const card=e.target.closest('.rail-card');if(!card||!host.classList.contains('rail-on'))return;
  const kids=[...track.children],i=kids.indexOf(card);
  scrollTo({top:host.getBoundingClientRect().top+scrollY+(i/Math.max(1,kids.length-1))*total,behavior:'instant'});upd()});
}

// Only pages with a client renderer live here. The rest keep the HTML prerendered at build
// time (scripts/prerender.mjs), so render() must not wipe it for a page with no entry.
// The services page is prerendered in full, catalog included, so it reads with JS off.
// This only wires the catalog's search and filters over that markup.
function servicesEnhance(){
 const root=D.getElementById('catalog');if(!root)return;
 const q=root.querySelector('[data-cat-q]'),pick=root.querySelector('[data-cat-section]'),mdl=root.querySelector('[data-cat-model]'),
  cnt=root.querySelector('[data-cat-count]'),none=root.querySelector('[data-cat-empty]');
 if(!q||!pick||!mdl||!cnt)return;
 const cards=[...root.querySelectorAll('[data-svc]')],groups=[...root.querySelectorAll('[data-cat-group]')],
  hay=cards.map(c=>(c.dataset.search||'').toLowerCase());
 const apply=()=>{const words=q.value.toLowerCase().split(/\s+/).filter(Boolean);let n=0;
  cards.forEach((c,i)=>{const ok=(!pick.value||c.dataset.cat===pick.value)&&(!mdl.value||c.dataset.model===mdl.value)&&words.every(w=>hay[i].includes(w));c.hidden=!ok;if(ok)n++});
  groups.forEach(g=>{g.hidden=!g.querySelector('[data-svc]:not([hidden])')});
  cnt.textContent=n+' / '+cards.length;if(none)none.hidden=n>0};
 q.addEventListener('input',apply);pick.addEventListener('change',apply);mdl.addEventListener('change',apply);
 apply();
 // Phone: seven sections of eight services is a very long page, so each section folds.
 // The markup stays prerendered and readable; this only adds the fold on small screens.
 const narrow=()=>matchMedia('(max-width:760px)').matches;
 const heads=[...root.querySelectorAll('.cat-h')];
 heads.forEach((hd,i)=>{const g=hd.closest('[data-cat-group]');if(!g)return;
  hd.setAttribute('role','button');hd.setAttribute('tabindex','0');hd.setAttribute('aria-expanded',i===0?'true':'false');
  if(i!==0)g.setAttribute('data-fold','1');
 });
 // One delegated handler, so a tap or Enter/Space on a section heading flips that section.
 const flipFrom=hd=>{if(!narrow()||!hd||!root.contains(hd))return;const g=hd.closest('[data-cat-group]');if(!g)return;
  const openNow=g.getAttribute('data-fold')!=='1';g.setAttribute('data-fold',openNow?'1':'0');hd.setAttribute('aria-expanded',openNow?'false':'true')};
 document.addEventListener('click',e=>{const hd=e.target.closest&&e.target.closest('.cat-h');if(hd)flipFrom(hd)},true);
 document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const hd=e.target.closest&&e.target.closest('.cat-h');if(hd){e.preventDefault();flipFrom(hd)}},true);
 const sync=()=>{root.classList.toggle('cat-narrow',narrow())};
 sync();addEventListener('resize',sync);
}
const pages={home,information,portfolio,certifications,'marketing-alexandria':marketingAlexandria};
async function render(){
 H.lang=lang;H.dir=lang==='ar'?'rtl':'ltr';const $=i=>D.getElementById(i);
 if(PAGE==='services'){servicesEnhance();return}
 if(!pages[PAGE])return;
 const main=$('main'), parts=(await pages[PAGE]()).filter(Boolean);
 const hero=PAGE==='home'&&main.querySelector(':scope > .hero');
 if(hero){
  hero.prepend(...parts[0].querySelectorAll('.hero-canvas,.grain'));
  const replacement=new Map([['.rail-sec',parts[1]],['.work-explorer',parts[2]],['.local-tool',parts[3]]]);
  for(const [selector,part] of replacement){const current=main.querySelector(selector);if(current&&part)current.replaceWith(part);else if(part)main.append(part);}
 }else{
  $('hdr').replaceChildren(header());main.replaceChildren(...parts,cta());$('ftr').replaceChildren(footer());
 }}
(async()=>{try{
 intro();
 site=await fetch(R+'data/site.json').then(r=>r.json());api=site.apiBase;
 [P,S,I]=await Promise.all(['profile','social-links','i18n'].map(n=>get(n)));S??=[];if(!P)throw 0;
 if(!site.languages.includes(lang))lang=site.defaultLang;await render();initMotion();
}catch{/* Keep the prerendered page if enhancement fails. */}})();
