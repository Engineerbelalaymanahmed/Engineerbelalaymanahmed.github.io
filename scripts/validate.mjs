// Content + hygiene checks. Run from repo root: node scripts/validate.mjs
import {readFileSync,writeFileSync,readdirSync,existsSync,statSync} from 'fs';import {join} from 'path';import {execFileSync} from 'child_process';import {tmpdir} from 'os';
const J=f=>JSON.parse(readFileSync(f,'utf8')),bad=[],ck=(c,m)=>c||bad.push(m);
const sets=[['certificates',['id','title']],['projects',['id','title','slug']],['social-links',['id','platform','url','category','type','icon']]];
for(const[n,req]of sets){const a=J(`data/${n}.json`),ids=new Set();
 a.forEach((x,i)=>{req.forEach(k=>ck(x[k],`${n}[${i}] missing ${k}`));ck(!ids.has(x.id),`${n}: duplicate id ${x.id}`);ids.add(x.id);
  for(const k of['image','thumbnail'])if(x[k]&&!/^https:/.test(x[k]))ck(existsSync(x[k]),`${n}[${i}] ${k} not found: ${x[k]}`);
  if(x.url)ck(/^https:\/\//.test(x.url),`${n}[${i}] url must be https`);
  if(x.credentialUrl)ck(/^https:\/\//.test(x.credentialUrl),`${n}[${i}] credentialUrl must be https`)});
 if(n==='projects')ck(new Set(a.map(p=>p.slug)).size===a.length,'projects: duplicate slug')}
const CAT=J('data/services-catalog.json'),cnums=new Set(),cids=new Set();
CAT.categories.forEach(c=>{ck(c.title?.ar&&c.title?.en,`catalog ${c.id}: missing section title`);
 c.services.forEach(x=>{ck(x.cat===c.id,`catalog ${x.id}: section mismatch`);ck(!cids.has(x.id),`catalog: duplicate id ${x.id}`);cids.add(x.id);
  ck(!cnums.has(x.n),`catalog: duplicate number ${x.n}`);cnums.add(x.n);
  for(const l of['ar','en']){ck(x.name?.[l],`catalog ${x.id}: missing name.${l}`);ck(x.desc?.[l],`catalog ${x.id}: missing desc.${l}`);ck(x.price?.[l],`catalog ${x.id}: missing price.${l}`)}
  ck(!!CAT.models[x.model],`catalog ${x.id}: unknown pricing model ${x.model}`)})});
ck(CAT.categories.length===7,`catalog: expected 7 sections, found ${CAT.categories.length}`);
ck(cnums.size===61,`catalog: expected 61 services, found ${cnums.size}`);
ck(J('data/packages.json').length===6,'packages: the six packages must stay');
const AD='content/articles';
if(existsSync(AD))for(const f of readdirSync(AD)){if(!/\.(ar|en)\.md$/.test(f))continue;const s2=readFileSync(join(AD,f),'utf8');
 ['title','summary','date','lang'].forEach(k=>ck(new RegExp('^'+k+':','m').test(s2),`content/articles/${f} missing ${k}`));
 ck(/^date:\s*\d{4}-\d{2}-\d{2}$/m.test(s2),`content/articles/${f} date must be YYYY-MM-DD`);}
const walk=d=>readdirSync(d).flatMap(f=>{const p=join(d,f);return (f==='.git'||f==='node_modules')?[]:statSync(p).isDirectory()?walk(p):[p]});
for(const f of walk('.').filter(f=>/\.(html|json|js|css)$/.test(f)&&!/^(scripts|docs)/.test(f))){const s=readFileSync(f,'utf8');
 if(/noya\.et\.team/i.test(s))bad.push(`legacy email in ${f}`);
 if(!f.includes('samples')&&/CONTENT_PENDING|PLACEHOLDER|TODO/.test(s))bad.push(`placeholder token in ${f}`)}
// app.js is an ES module; parse it through a .mjs copy so the checker uses ESM rules.
try{const t=join(tmpdir(),'validate-app.mjs');writeFileSync(t,readFileSync('assets/js/app.js'));execFileSync(process.execPath,['--check',t],{stdio:'pipe'})}
catch(e){bad.push('assets/js/app.js does not parse as an ES module: '+(String(e.stderr||e.message).split('\n').find(l=>/Error/.test(l))||'syntax error').trim())}
console.log(bad.length?bad.join('\n'):'validate: OK');process.exit(bad.length?1:0);
