// Site-wide social card from the approved transparent brand mark.
import sharp from 'sharp';
const W=1200,H=630;
const bg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="a"><stop stop-color="#211b13"/><stop offset="1" stop-color="#0d0d0d"/></radialGradient></defs><rect width="1200" height="630" fill="url(#a)"/><rect x="26" y="26" width="1148" height="578" rx="18" fill="none" stroke="#5d492b"/></svg>`);
const mark=await sharp('assets/branding/logo-900.webp').resize(760,490,{fit:'inside'}).png().toBuffer();
const {width,height}=await sharp(mark).metadata();
await sharp(bg).composite([{input:mark,left:Math.round((W-width)/2),top:Math.round((H-height)/2)}]).jpeg({quality:90,mozjpeg:true}).toFile('assets/branding/og-identity.jpg');
