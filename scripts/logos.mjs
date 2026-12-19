import sharp from 'sharp';
const club='/mnt/user-data/uploads/bce9ea29-image.png', col='/mnt/user-data/uploads/5f7a95dc-image.png';
const out='static/images';
for (const [n,src] of [['club',club],['college',col]]) {
  await sharp(src).resize(512,512).webp({quality:90}).toFile(`${out}/logo-${n}.webp`);
  await sharp(src).resize(512,512).png().toFile(`${out}/logo-${n}.png`);
  await sharp(src).resize(192,192).png().toFile(`${out}/icon-${n}-192.png`);
}
await sharp(club).resize(180,180).png().toFile(`${out}/apple-touch-icon.png`);
await sharp(club).resize(48,48).png().toFile(`${out}/favicon.png`);
// OG image 1200x630
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06122e"/><stop offset="1" stop-color="#0b3aa8"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><rect x="24" y="24" width="1152" height="582" rx="24" fill="none" stroke="#e0a82e" stroke-width="4"/><circle cx="600" cy="315" r="6" fill="#e0a82e"/></svg>`);
const a = await sharp(club).resize(380,380).toBuffer();
const b = await sharp(col).resize(380,380).toBuffer();
await sharp(bg).composite([{input:a,left:120,top:125},{input:b,left:700,top:125}]).png().toFile(`${out}/og-default.png`);
console.log('done');
