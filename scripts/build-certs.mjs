// Build-time certificate barcodes. For every certificate that carries a
// credentialUrl, render a QR of that exact URL so the printed/scanned code and
// the "verify" link can never disagree. Certificates without a URL get nothing.
import {readFileSync, writeFileSync} from 'fs';
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const qrcode = require('./vendor/qrcode.js');

const certs = JSON.parse(readFileSync('data/certificates.json', 'utf8'));
const out = {};
let n = 0;
for (const c of certs) {
  const url = typeof c.credentialUrl === 'string' ? c.credentialUrl.trim() : '';
  if (!url || !/^https:\/\//.test(url)) continue;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  out[c.id] = {url, svg: qr.createSvgTag({cellSize: 3, margin: 2, scalable: true})};
  n++;
}
writeFileSync('data/cert-qr.json', JSON.stringify(out, null, 1) + '\n');
console.log(`cert barcodes: ${n} of ${certs.length} certificates have a verification URL`);
