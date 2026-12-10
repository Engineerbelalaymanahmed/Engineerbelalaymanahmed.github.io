// Single source of truth for the dashboard numbers.
// Every value is counted from the real data files or from the pages actually built,
// so the site can never display a figure that is not backed by content.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const projects = read('data/projects.json');
const certs = read('data/certificates.json');
const profile = read('data/profile.json');

const channels = projects.filter(p => p.type === 'channel').length;
// Training hours stated in the approved bio (NTI cybersecurity track).
const hours = Number((JSON.stringify(profile.about || {}).match(/(\d{3,4})\s*hours/i) || [])[1]) || null;

let pages = 0;
const walk = d => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (/^(assets|data|scripts|node_modules|\.git)$/.test(e.name)) continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else if (e.name === 'index.html') pages++;
  }
};
walk(root);

const stats = { channels, hours, certificates: certs.length, pages, projects: projects.length, generated: new Date().toISOString().slice(0, 10) };
fs.writeFileSync(path.join(root, 'data/stats.json'), JSON.stringify(stats, null, 2) + '\n');
console.log('stats:', JSON.stringify(stats));
