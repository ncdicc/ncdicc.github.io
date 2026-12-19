// NCDICC static site generator — no framework, just Node.
// Reads /content (edited through /admin) and /src, writes the finished site to /dist.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import matter from 'gray-matter';
import { marked } from 'marked';
import sharp from 'sharp';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const STATIC = path.join(ROOT, 'static');
const CONTENT = path.join(ROOT, 'content');
const SRC = path.join(ROOT, 'src');

/* ───────────────────────── helpers ───────────────────────── */
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s = '') => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const addr = (s = '') => esc(s).replace(/\r?\n/g, '<br>');
const bnNum =(n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const toDate = (d) => { const x = d instanceof Date ? d : new Date(d); return isNaN(x) ? new Date(0) : x; };
const fmtDate = (d) => new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' }).format(toDate(d));
const iso = (d) => toDate(d).toISOString();
const arr = (v) => (Array.isArray(v) ? v.flat(Infinity).filter(Boolean) : v ? [v] : []);
const strip = (md = '') => md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*_`~\-]+/g, ' ').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);
const readMin = (md) => Math.max(1, Math.round(strip(md).split(/\s+/).length / 150));
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const hash = (s, n = 8) => crypto.createHash('md5').update(s).digest('hex').slice(0, n);
const slugOf = (item) => {
  const s = (item.slug || '').toString().trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return s || item.id;
};
const write = (rel, data) => { const f = path.join(DIST, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };

/* ───────────────────────── settings ───────────────────────── */
const defaults = {
  club_bn: 'ইসলামিক কালচারাল ক্লাব',
  college_bn: 'নৌবাহিনী কলেজ, ঢাকা',
  club_en: 'Noubahini College Dhaka Islamic Cultural Club',
  short: 'NCDICC',
  hero_text: 'জ্ঞানচর্চা, নৈতিকতা ও সংস্কৃতির সমন্বয়ে আলোকিত ও দায়িত্বশীল শিক্ষার্থী গড়ার একটি প্ল্যাটফর্ম।',
  about_short: 'নৌবাহিনী কলেজ ঢাকা ইসলামিক কালচারাল ক্লাব (NCDICC) কলেজের শিক্ষার্থীদের একটি জ্ঞানচর্চা ও সাংস্কৃতিক সংগঠন। কুরআন-সুন্নাহর আলোকে নৈতিক মূল্যবোধ, সৃজনশীলতা ও সেবার মানসিকতা গড়ে তোলাই আমাদের লক্ষ্য।',
  about_long: 'আমরা বিশ্বাস করি, শিক্ষা কেবল পরীক্ষার ফলাফলে সীমাবদ্ধ নয় — চরিত্র, চিন্তা ও আচরণের পরিশীলনও শিক্ষার অংশ।\n\nএই ক্লাবের মাধ্যমে শিক্ষার্থীরা নিয়মিত আলোচনা, পাঠচক্র, প্রতিযোগিতা, সেবামূলক কার্যক্রম ও সাংস্কৃতিক আয়োজনে অংশ নেয়। ইসলামের সৌন্দর্য, ইতিহাস ও ঐতিহ্যকে নতুন প্রজন্মের কাছে সহজ ও আকর্ষণীয়ভাবে তুলে ধরাই আমাদের প্রচেষ্টা।\n\nক্লাবের দরজা কলেজের সকল আগ্রহী শিক্ষার্থীর জন্য খোলা।',
  objectives: [
    { title: 'জ্ঞানচর্চা', text: 'কুরআন, হাদিস, সিরাত ও ইসলামি সাহিত্যের নিয়মিত পাঠ ও আলোচনা।' },
    { title: 'চরিত্র গঠন', text: 'সততা, শৃঙ্খলা ও দায়িত্ববোধ — নৈতিক মূল্যবোধের চর্চা।' },
    { title: 'সেবা ও সহমর্মিতা', text: 'সমাজের পাশে দাঁড়াতে সেবামূলক ও সচেতনতামূলক কার্যক্রম।' },
    { title: 'সৃজনশীল সংস্কৃতি', text: 'লেখালেখি, কিরাত, হামদ-নাত, বক্তৃতা ও প্রতিযোগিতার মঞ্চ।' }
  ],
  pillars: [
    { en: 'Peace', bn: 'শান্তি', text: 'ইসলামের শান্তি, সহনশীলতা ও মানবিকতার বার্তা নিজের জীবনে ও সমাজে ছড়িয়ে দেওয়া।' },
    { en: 'Dawah', bn: 'দাওয়াহ', text: 'সুন্দর আচরণ, প্রজ্ঞা ও উত্তম উপস্থাপনার মাধ্যমে ইসলামের সঠিক পরিচয় তুলে ধরা।' },
    { en: 'Culture', bn: 'সংস্কৃতি', text: 'কিরাত, হামদ-নাত, লেখালেখি ও বক্তৃতার মাধ্যমে সুস্থ ও সৃজনশীল ইসলামি সংস্কৃতির চর্চা।' }
  ],
  notices: [], google_verification: '',
  prayer_fajr: 0, prayer_dhuhr: 0, prayer_asr: 0, prayer_maghrib: 0, prayer_isha: 0, asr_madhab: 'hanafi', hijri_offset: -1, form_script_url: '',
  email: '', phone: '', address: 'নৌবাহিনী কলেজ, ঢাকা\nঢাকা ক্যান্টনমেন্ট',
  facebook: '', youtube: '', instagram: '', whatsapp: '', whatsapp_group: '', site_url: '',
  developer_name: 'Saimun Islam', developer_link: 'https://www.linkedin.com/search/results/all/?keywords=Saimun%20Islam',
  show_hijri_card: true, show_prayer: true, show_ayah: true, show_write: true, show_quiz: true, show_calendar: true, show_dua: true, show_gallery: true, show_newsletter: true, footer_sketch: true,
  join_intro: '', join_interests: ['কুরআন তিলাওয়াত','নাশিদ / হামদ-নাত','লেখালেখি','ক্যালিগ্রাফি','গ্রাফিক ডিজাইন','ভিডিও / ফটোগ্রাফি','কুইজ ও বিতর্ক','ইভেন্ট ম্যানেজমেন্ট','দাওয়াহ ও সমাজসেবা','সোশ্যাল মিডিয়া'],
  write_intro: 'আপনার লেখা, কবিতা বা ভাবনা আমাদের ব্লগে প্রকাশ করতে পাঠিয়ে দিন। সম্পাদনা শেষে প্রকাশ করা হবে ইনশাআল্লাহ।',
  write_categories: ['প্রবন্ধ', 'গল্প', 'কবিতা', 'অভিজ্ঞতা / ভ্রমণ', 'দ্বীনি আলোচনা', 'অন্যান্য'],
  newsletter_text: 'ক্লাবের নতুন কার্যক্রম, লেখা ও ঘোষণা সবার আগে ইমেইলে পেতে সাবস্ক্রাইব করুন।'
};
let S = { ...defaults };
for (const f of ['site.json', 'features.json']) {
  try { S = { ...S, ...JSON.parse(fs.readFileSync(path.join(CONTENT, 'settings', f), 'utf8')) }; } catch { /* use defaults */ }
}
if (!S.pillars?.length) S.pillars = defaults.pillars;
for (const k of ['join_interests', 'write_categories']) { S[k] = (Array.isArray(S[k]) ? S[k] : []).map((x) => (typeof x === 'object' && x ? x.name || x.value || '' : x)).filter(Boolean); if (!S[k].length) S[k] = defaults[k]; }
const on = (k) => S[k] !== false && S[k] !== 'false';
const SITE_URL = (process.env.URL || S.site_url || 'https://ncdicc.github.io').replace(/\/$/, '');
const abs = (p) => (/^https?:/.test(p) ? p : SITE_URL + p);

/* ───────────────────────── content ───────────────────────── */
function readDir(dir) {
  const d = path.join(CONTENT, dir);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => /\.(md|markdown)$/i.test(f)).map((f) => {
    const { data, content } = matter(fs.readFileSync(path.join(d, f), 'utf8'));
    return { ...data, id: f.replace(/\.(md|markdown)$/i, ''), body: content };
  }).filter((x) => x.draft !== true);
}
const posts = readDir('posts').sort((a, b) => toDate(b.date) - toDate(a.date));
const activities = readDir('activities').sort((a, b) => toDate(b.date) - toDate(a.date));
const members = readDir('panel');
const mentors = readDir('mentors');
const noticesC = readDir('notices').sort((a, b) => toDate(b.date) - toDate(a.date));
const eventsC = readDir('events').sort((a, b) => toDate(a.date) - toDate(b.date));
const duasC = readDir('duas').sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
const ayahsC = readDir('ayahs').sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
const sessions = [...new Set([...members, ...mentors].map((m) => String(m.session)))].sort().reverse();
members.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
mentors.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));

/* ───────────────────────── images ───────────────────────── */
const IMG = new Map();
const RASTER = /\.(jpe?g|png|webp|avif|tiff?)$/i;
async function processImages() {
  const dir = path.join(STATIC, 'uploads');
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter((f) => !f.startsWith('.'));
  const jobs = files.map((f) => async () => {
    const src = path.join(dir, f);
    const key = '/uploads/' + f;
    if (!RASTER.test(f)) { fs.mkdirSync(path.join(DIST, 'uploads'), { recursive: true }); fs.copyFileSync(src, path.join(DIST, 'uploads', f)); return; }
    try {
      const m = await sharp(src).metadata();
      let [w, h] = [m.width, m.height];
      if (m.orientation >= 5) [w, h] = [h, w];
      const id = hash(key);
      const widths = [480, 960, 1600].filter((x) => x < w);
      widths.push(Math.min(w, 1600));
      const outW = widths[widths.length - 1];
      for (const x of widths) {
        await sharp(src).rotate().resize({ width: x, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(DIST, 'media', `${id}-${x}.webp`));
      }
      await sharp(src).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toFile(path.join(DIST, 'media', `${id}-og.jpg`));
      const info = { id, widths, w: outW, h: Math.round((h / w) * outW), url: (x) => `/media/${id}-${x}.webp`, og: `/media/${id}-og.jpg` };
      IMG.set(key, info);
    } catch (e) { console.warn('! image skipped:', f, e.message); }
  });
  fs.mkdirSync(path.join(DIST, 'media'), { recursive: true });
  for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((j) => j()));
}
const lookup = (src) => IMG.get(src) || IMG.get(decodeURI(src || ''));

function img(src, alt = '', { sizes = '100vw', cls = '', eager = false } = {}) {
  if (!src) return '';
  const i = lookup(src);
  if (!i) return `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" loading="lazy" decoding="async">`;
  const srcset = i.widths.map((w) => `${i.url(w)} ${w}w`).join(', ');
  const mid = i.widths[Math.min(1, i.widths.length - 1)];
  return `<img src="${i.url(mid)}" srcset="${srcset}" sizes="${sizes}" width="${i.w}" height="${i.h}" alt="${esc(alt)}" class="${cls}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
const largest = (src) => { const i = lookup(src); return i ? i.url(i.widths[i.widths.length - 1]) : src; };
const ogOf = (src) => { const i = lookup(src); return i ? i.og : null; };

function md(src) {
  return marked.parse(src || '', { gfm: true, breaks: false }).replace(/<img src="([^"]+)" alt="([^"]*)"(?: title="[^"]*")?\s*\/?>/g, (m, s, a) => img(s, unesc(a), { sizes: '(min-width:900px) 760px, 100vw' }));
}

/* ───────────────────────── layout ───────────────────────── */
const NAV_TOP = [
  ['home', '/', 'হোম'], ['about', '/about/', 'আমাদের সম্পর্কে'], ['activities', '/activities/', 'কার্যক্রম'], ['blog', '/blog/', 'ব্লগ'],
  on('show_write') && ['write', '/write/', 'লেখা পাঠান'], ['panel', '/panel/', 'কমিটি'], on('show_gallery') && ['gallery', '/gallery/', 'গ্যালারি'],
  ['know', '#', 'জ্ঞানকেন্দ্র', [on('show_quiz') && ['quiz', '/quiz/', 'ইসলামিক কুইজ'], on('show_calendar') && ['calendar', '/calendar/', 'ইসলামিক ক্যালেন্ডার'], on('show_dua') && ['dua', '/dua/', 'দোয়া সংকলন']].filter(Boolean)],
  ['contact', '/contact/', 'যোগাযোগ']
].filter(Boolean).filter((x) => !x[3] || x[3].length);
const NAV = NAV_TOP.flatMap((x) => (x[3] ? x[3] : [x]));


/* ───────────── notices (admin: নোটিশ ও সংবাদ) ───────────── */
const isoD = (v) => { if (!v) return ''; const d = toDate(v); return d.getTime() ? d.toISOString().slice(0, 10) : ''; };
const NOTICES = noticesC.filter((n) => n.text || n.title);
const nAttr = (n) => `data-nid="${esc(n.id)}"${isoD(n.start) ? ` data-start="${isoD(n.start)}"` : ''}${isoD(n.end) ? ` data-end="${isoD(n.end)}"` : ''}`;
const nLink = (n, cls) => (n.link ? `<a class="${cls}" href="${esc(n.link)}">${esc(n.link_text || 'বিস্তারিত')} →</a>` : '');
function noticeBlocks() {
  const tick = [...(S.notices || []).filter((n) => n && n.text).map((n) => ({ text: n.text, link: n.link })), ...NOTICES.filter((n) => (n.kind || 'ticker') === 'ticker').map((n) => ({ text: n.text || n.title, link: n.link, attr: nAttr(n) }))];
  const one = (n) => (n.link ? `<a href="${esc(n.link)}" ${n.attr || ''}>${esc(n.text)}</a>` : `<span ${n.attr || ''}>${esc(n.text)}</span>`);
  const ticker = tick.length ? `<div class="notice"><span class="notice-label">নোটিশ</span><div class="ticker"><div class="ticker-track">${[0, 1].map(() => tick.map(one).join('')).join('')}</div></div></div>` : '';
  const hl = NOTICES.filter((n) => n.kind === 'highlight').slice(0, 2).map((n) => `<aside class="hl hl-${esc(n.tone || 'info')}" ${nAttr(n)}><span class="hl-ic" aria-hidden="true">${n.tone === 'urgent' ? '🔔' : n.tone === 'good' ? '🌙' : '📢'}</span><div class="hl-b"><strong>${esc(n.title || 'নোটিশ')}</strong>${n.text ? `<span>${esc(n.text)}</span>` : ''}</div>${nLink(n, 'hl-a')}<button type="button" data-close aria-label="বন্ধ করুন">×</button></aside>`).join('');
  const pop = NOTICES.filter((n) => n.kind === 'popup').slice(0, 1).map((n) => `<div class="npop" ${nAttr(n)} data-once role="dialog" aria-modal="true"><div class="npop-c"><button type="button" data-close aria-label="বন্ধ করুন">×</button><p class="npop-k">${n.tone === 'urgent' ? '🔔 জরুরি নোটিশ' : '📢 নোটিশ'}</p><h3>${esc(n.title || '')}</h3>${n.text ? `<p>${esc(n.text)}</p>` : ''}${nLink(n, 'btn primary')}</div></div>`).join('');
  return { ticker, hl, pop };
}

const sheetAttr = () => (S.form_script_url ? ` data-sheet="${esc(S.form_script_url)}"` : '');
const newsForm = (cls = '') => `<form class="nl ${cls}" name="newsletter" method="POST" action="/thanks/" data-netlify="true" netlify-honeypot="bot-field" data-ajax data-quiet data-type="newsletter" data-ok="✔ সাবস্ক্রাইব হয়েছে, জাযাকাল্লাহ খাইরান!"${sheetAttr()}><input type="hidden" name="form-name" value="newsletter"><p class="hp"><label>এটি পূরণ করবেন না: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p><div class="nl-row"><input name="email" type="email" required placeholder="আপনার ইমেইল" aria-label="ইমেইল" autocomplete="email"><button class="btn primary" type="submit">সাবস্ক্রাইব</button></div><p class="form-msg" role="status" aria-live="polite" hidden></p></form>`;
const banner = (k, h1, sub) => `<section class="join-banner"><div class="container jb-in"><div class="jb-text"><p class="jb-k"><img src="/images/icon-club-192.png" alt="" width="46" height="46">${k}</p><h1>${h1}</h1><p class="jb-sub">${sub}</p></div></div></section>`;

const cssFile = Buffer.concat([fs.readFileSync(path.join(SRC, 'fonts.css')), fs.readFileSync(path.join(SRC, 'main.css'))]);
const jsFile = fs.readFileSync(path.join(SRC, 'main.js'));
const CSS = `/assets/main.${hash(cssFile)}.css`;
const JS = `/assets/main.${hash(jsFile)}.js`;

const PRELOADER_CSS = `#preloader{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6rem;background:radial-gradient(circle at 50% 38%,#10337f 0%,#071a45 55%,#030a1c 100%);clip-path:circle(150% at 50% 50%);transition:clip-path 1s cubic-bezier(.7,0,.2,1),opacity .9s ease .1s,visibility 0s linear 1s;color:#fff;font-family:'Hind Siliguri',system-ui,sans-serif}
.pl-skip #preloader,.no-js #preloader{display:none}#preloader.done{opacity:0;visibility:hidden;clip-path:circle(0% at 50% 50%)}
.pl-stage,.pl-text,.pl-words,.pl-bar{animation:pl-in 1s cubic-bezier(.2,.8,.2,1) both}.pl-text{animation-delay:.15s}.pl-words{animation-delay:.2s}.pl-bar{animation-delay:.25s}
@keyframes pl-in{from{opacity:0;transform:translateY(18px) scale(.96)}to{opacity:1;transform:none}}
.pl-text,.pl-words,.pl-bar{animation-name:pl-in2}@keyframes pl-in2{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#preloader{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}@media(min-width:900px){.pl-text strong{font-size:1.45rem}.pl-text span{font-size:1.15rem}.pl-words{font-size:1.2rem}.pl-stage{width:min(300px,72vw)}}
.pl-stage{position:relative;width:min(270px,72vw);aspect-ratio:1}
.pl-ring,.pl-orbit,.pl-sat,.pl-core{will-change:transform}.pl-ring{position:absolute;inset:0;width:100%;height:100%;animation:pl-spin 2.6s linear infinite}
.pl-track{fill:none;stroke:rgba(224,168,46,.2);stroke-width:2.5}
.pl-arc{fill:none;stroke:url(#plg);stroke-width:4;stroke-linecap:round;stroke-dasharray:190 400;animation:pl-dash 2.6s ease-in-out infinite}
.pl-orbit{position:absolute;inset:0;animation:pl-spin 7s linear infinite}
.pl-sat{position:absolute;left:50%;top:4%;width:27%;aspect-ratio:1;border-radius:50%;background:#fff;padding:2px;box-shadow:0 0 0 3px rgba(224,168,46,.9),0 8px 30px rgba(0,0,0,.45);animation:pl-sat 7s linear infinite}
.pl-sat img,.pl-core img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover}
.pl-core{position:absolute;left:50%;top:50%;width:58%;aspect-ratio:1;border-radius:50%;background:#fff;padding:3px;box-shadow:0 0 0 4px rgba(224,168,46,.95),0 0 60px rgba(31,92,230,.55);animation:pl-pulse 2.6s ease-in-out infinite}
.pl-text{text-align:center;line-height:1.5}.pl-text strong{display:block;font-size:1.15rem}.pl-text span{font-size:.92rem;color:#f1cf75}
.pl-words{display:flex;gap:.55rem;align-items:center;justify-content:center;font:600 1.05rem/1 'Hind Siliguri',system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;min-height:1.4rem;color:#fff}
.pl-words span{opacity:0;animation:pl-word .9s cubic-bezier(.2,.7,.2,1) forwards}.pl-words span:nth-child(1){animation-delay:.35s}.pl-words span:nth-child(3){animation-delay:1.2s}.pl-words span:nth-child(5){animation-delay:2.05s}
.pl-words .d{color:#e0a82e;letter-spacing:0;animation-name:pl-dot}.pl-words .d:nth-child(2){animation-delay:.9s}.pl-words .d:nth-child(4){animation-delay:1.75s}
@keyframes pl-word{0%{opacity:0;transform:translateY(14px);filter:blur(6px)}100%{opacity:1;transform:none;filter:none}}
@keyframes pl-dot{from{opacity:0}to{opacity:.9}}
.pl-bar{width:140px;height:3px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.pl-bar i{display:block;height:100%;width:100%;border-radius:3px;background:linear-gradient(90deg,#e0a82e,#f1cf75);transform-origin:left;transform:scaleX(0);animation:pl-bar 3s cubic-bezier(.45,0,.2,1) .2s forwards}
@keyframes pl-spin{to{transform:rotate(360deg)}}
@keyframes pl-sat{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(-360deg)}}
@keyframes pl-dash{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-590}}
@keyframes pl-pulse{0%,100%{transform:translate(-50%,-50%) scale(.97)}50%{transform:translate(-50%,-50%) scale(1.035)}}
@keyframes pl-bar{to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.pl-words span{animation:none;opacity:1}.pl-ring,.pl-orbit,.pl-arc,.pl-core,.pl-bar i{animation:none;transform:none}.pl-sat{animation:none;transform:translate(-50%,-50%)}}`;

const PRELOADER = `<div id="preloader" role="status" aria-live="polite" aria-label="লোড হচ্ছে">
  <div class="pl-stage">
    <svg class="pl-ring" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="plg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0a82e"/><stop offset="1" stop-color="#4f86ff"/></linearGradient></defs><circle class="pl-track" cx="100" cy="100" r="92"/><circle class="pl-arc" cx="100" cy="100" r="92"/></svg>
    <div class="pl-orbit"><div class="pl-sat"><img src="/images/logo-college.webp" width="512" height="512" alt="নৌবাহিনী কলেজ ঢাকা লোগো"></div></div>
    <div class="pl-core"><img src="/images/logo-club.webp" width="512" height="512" alt="NCDICC লোগো" fetchpriority="high"></div>
  </div>
  <div class="pl-text"><strong>নৌবাহিনী কলেজ ঢাকা</strong><span>ইসলামিক কালচারাল ক্লাব</span></div>
  <div class="pl-words" aria-label="Peace, Dawah, Culture"><span>Peace</span><span class="d">•</span><span>Dawah</span><span class="d">•</span><span>Culture</span></div>
  <div class="pl-bar" aria-hidden="true"><i></i></div>
</div>
<script>(function(){var p=document.getElementById('preloader');if(!p||getComputedStyle(p).display==='none'){document.documentElement.classList.add('ready');return}var t0=Date.now(),done=false;function hide(){if(done)return;done=true;p.classList.add('done');setTimeout(function(){document.documentElement.classList.add('ready')},450);setTimeout(function(){if(p.parentNode)p.parentNode.removeChild(p)},1000)}function ready(){setTimeout(hide,Math.max(0,3100-(Date.now()-t0)))}if(document.readyState==='complete')ready();else window.addEventListener('load',ready);setTimeout(hide,7000)})();</script>`;

const ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', activities: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  blog: '<path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M8 13h8M8 17h6"/>', quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 3.5M12 17h.01"/>', panel: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M16 5.5a3 3 0 010 5M18 14.5c1.7.8 3 2.7 3 5.5"/>',
  more: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};
const BOTTOM = [['home', '/', 'হোম'], ['activities', '/activities/', 'কার্যক্রম'], ['blog', '/blog/', 'ব্লগ'], ['panel', '/panel/', 'কমিটি']];

function layout({ title, desc, url, image, nav, body, ld = [], type = 'website', noindex = false, scripts = '' }) {
  const NB = noticeBlocks();
  const full = title ? `${title} | ${S.short}` : `${S.short} — ${S.college_bn} ${S.club_bn}`;
  const d = desc || S.about_short;
  const og = image ? abs(image) : abs('/images/og-default.png');
  const social = ['facebook', 'youtube', 'instagram'].filter((k) => S[k]);
  return `<!doctype html>
<html lang="bn" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(clip(d, 160))}">
<link rel="canonical" href="${abs(url)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta name="theme-color" content="#071a45">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(S.club_en)}"><meta property="og:locale" content="bn_BD">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(clip(d, 200))}">
<meta property="og:url" content="${abs(url)}"><meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/images/icon-32.png"><link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192.png"><link rel="apple-touch-icon" href="/images/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
${S.google_verification ? `<meta name="google-site-verification" content="${esc(S.google_verification)}">` : ''}
<link rel="alternate" type="application/rss+xml" title="${esc(S.short)} ব্লগ" href="/feed.xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/hind-siliguri-bengali-400-normal.woff2"><link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/hind-siliguri-bengali-600-normal.woff2"><link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/noto-serif-bengali-bengali-800-normal.woff2">
<link rel="preload" as="image" href="/images/logo-club.webp"><link rel="preload" as="image" href="/images/logo-college.webp">
<script>document.documentElement.className='js';try{var n=performance.getEntriesByType('navigation')[0],t=n&&n.type,r=document.referrer,internal=r&&new URL(r).origin===location.origin;if(t==='back_forward'||(t!=='reload'&&internal))document.documentElement.classList.add('pl-skip')}catch(e){}</script>
<style>${PRELOADER_CSS}</style>
<link rel="stylesheet" href="${CSS}">
${jsonLd({ '@context': 'https://schema.org', '@type': 'Organization', name: S.club_en, alternateName: [S.short, `${S.college_bn} ${S.club_bn}`], url: SITE_URL, logo: abs('/images/logo-club.png'), parentOrganization: { '@type': 'CollegeOrUniversity', name: S.college_bn }, ...(social.length ? { sameAs: social.map((k) => S[k]) } : {}) })}
${ld.map(jsonLd).join('\n')}
</head>
<body class="page-${nav || 'x'}">
${PRELOADER}
<a class="skip" href="#main">মূল অংশে যান</a>
<div id="progress" aria-hidden="true"></div>
${NB.ticker}
<header class="site-header">
  <div class="container header-in">
    <a class="brand" href="/" aria-label="${esc(S.short)} হোম">
      <span class="brand-logos"><img src="/images/icon-club-192.png" width="46" height="46" alt=""></span>
      <span class="brand-text"><strong>${esc(S.short)}</strong><small>${esc(S.club_bn)}</small></span>
    </a>
    <nav id="nav" class="nav" aria-label="প্রধান মেনু">
      ${NAV_TOP.map(([k, h, l, ch]) => (ch ? `<div class="dd${ch.some((c) => c[0] === nav) ? ' active' : ''}"><button type="button" class="dd-b" aria-expanded="false">${l} <i aria-hidden="true">▾</i></button><div class="dd-m">${ch.map(([ck, ch2, cl]) => `<a href="${ch2}"${ck === nav ? ' class="active" aria-current="page"' : ''}>${cl}</a>`).join('')}</div></div>` : `<a href="${h}"${k === nav ? ' class="active" aria-current="page"' : ''}>${l}</a>`)).join('')}
    </nav>
    <button class="nav-toggle" aria-label="মেনু খুলুন" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
  </div>
</header>
${NB.hl}
<main id="main">
${body}
</main>
<footer class="site-footer${on('footer_sketch') ? ' has-sketch' : ''}">
  <div class="container foot-grid">
    <div class="foot-brand">
      <div class="brand-logos big"><img src="/images/icon-club-192.png" width="64" height="64" alt="NCDICC লোগো" loading="lazy"></div>
      <h3>${esc(S.college_bn)}<br>${esc(S.club_bn)}</h3>
      <p class="muted-light">${esc(S.club_en)}</p>
      <p class="motto">“পড়ো তোমার প্রভুর নামে”</p>
    </div>
    <div><h4>দ্রুত লিংক</h4><ul>${NAV.map(([, h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div>
    <div><h4>যোগাযোগ</h4><ul class="contact-list">
      <li>${addr(S.address)}</li>
      ${S.email ? `<li><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li>` : ''}
      ${S.facebook ? `<li><a href="${esc(S.facebook)}" target="_blank" rel="noopener me">ফেসবুক পেজ</a></li>` : ''}
    </ul>
    <div class="socials">${[['facebook', 'Facebook'], ['youtube', 'YouTube'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp']].filter(([k]) => S[k]).map(([k, l]) => `<a href="${esc(S[k])}" target="_blank" rel="noopener me">${l}</a>`).join('')}</div></div>
  </div>
  ${on('show_newsletter') ? `<div class="container foot-news"><div><h4>নিউজলেটার</h4><p>${esc(S.newsletter_text)}</p></div>${newsForm('nl-f')}</div>` : ''}
  <div class="container foot-bottom"><span>© ${bnNum(new Date().getFullYear())} ${esc(S.short)} · সর্বস্বত্ব সংরক্ষিত</span><span class="foot-r">শিক্ষাই প্রগতি · <a href="/admin/" rel="nofollow">অ্যাডমিন</a>${S.developer_name ? `<small class="dev">Developed by ${S.developer_link ? `<a href="${esc(S.developer_link)}" target="_blank" rel="noopener">${esc(S.developer_name)}</a>` : esc(S.developer_name)}</small>` : ''}</span></div>
</footer>
<nav class="bottom-nav" aria-label="দ্রুত মেনু">${BOTTOM.map(([k, h, l]) => `<a href="${h}"${k === nav ? ' class="active"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${l}</span></a>`).join('')}<button type="button" class="bn-more" aria-label="আরও মেনু"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON.more}</svg><span>আরও</span></button></nav>
${NB.pop}
${scripts}<script src="${JS}" defer></script>
</body>
</html>`;
}

const pageHead = (kicker, title, sub = '') => `<section class="page-head"><div class="container"><p class="kicker">${kicker}</p><h1>${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}</div></section>`;
const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(u) })) });

/* ───────────────────────── components ───────────────────────── */
const fallbackCover = (label) => `<div class="cover-fallback" aria-hidden="true"><svg viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="1.4"><rect x="22" y="22" width="56" height="56"/><rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="12"/></g></svg><span>${esc(label || S.short)}</span></div>`;

function postCard(p) {
  const url = `/blog/${slugOf(p)}/`;
  const sum = p.summary || clip(strip(p.body), 130);
  return `<article class="card post-card reveal" data-cat="${esc(p.category || '')}" data-text="${esc((p.title + ' ' + sum + ' ' + (p.author || '')).toLowerCase())}">
  <a class="card-media" href="${url}" tabindex="-1" aria-hidden="true">${p.image ? img(p.image, p.title, { sizes: '(min-width:900px) 360px, 100vw' }) : fallbackCover(p.category)}</a>
  <div class="card-body"><div class="meta">${p.category ? `<span class="chip">${esc(p.category)}</span>` : ''}<time datetime="${iso(p.date)}">${fmtDate(p.date)}</time></div>
  <h3><a href="${url}">${esc(p.title)}</a></h3><p>${esc(sum)}</p>
  <div class="card-foot"><span>${p.author ? '✍ ' + esc(p.author) : ''}</span><a class="more" href="${url}">পড়ুন →</a></div></div></article>`;
}
function actCard(a) {
  const url = `/activities/${slugOf(a)}/`;
  const sum = a.summary || clip(strip(a.body), 130);
  const n = arr(a.gallery).length;
  return `<article class="card act-card reveal" data-cat="${esc(a.category || '')}">
  <a class="card-media" href="${url}" tabindex="-1" aria-hidden="true">${a.image ? img(a.image, a.title, { sizes: '(min-width:900px) 360px, 100vw' }) : fallbackCover(a.category)}${n ? `<span class="badge">📷 ${bnNum(n)}</span>` : ''}</a>
  <div class="card-body"><div class="meta">${a.category ? `<span class="chip gold">${esc(a.category)}</span>` : ''}<time datetime="${iso(a.date)}">${fmtDate(a.date)}</time></div>
  <h3><a href="${url}">${esc(a.title)}</a></h3>${a.location ? `<p class="loc">📍 ${esc(a.location)}</p>` : ''}<p>${esc(sum)}</p>
  <div class="card-foot"><span></span><a class="more" href="${url}">বিস্তারিত →</a></div></div></article>`;
}
function memberCard(m, lead = false) {
  return `<article class="member${lead ? ' lead' : ''} reveal">
  <div class="member-photo">${m.photo ? img(m.photo, m.name, { sizes: '(min-width:900px) 280px, 50vw' }) : `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="18"/><path d="M14 92c4-22 20-32 36-32s32 10 36 32z"/></svg>`}</div>
  <h3>${esc(m.name)}</h3><p class="role">${esc(m.designation)}</p>${m.batch ? `<p class="batch">${esc(m.batch)}</p>` : ''}
  ${m.facebook ? `<a class="fb" href="${esc(m.facebook)}" target="_blank" rel="noopener">Facebook ↗</a>` : ''}</article>`;
}
function mentorCard(m) {
  return `<article class="mentor reveal"><div class="mentor-photo">${m.photo ? img(m.photo, m.name, { sizes: '(min-width:900px) 260px, 50vw' }) : `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="18"/><path d="M14 92c4-22 20-32 36-32s32 10 36 32z"/></svg>`}</div>
  <span class="role-badge">${esc(m.role || 'মেন্টর')}</span><h3>${esc(m.name)}</h3>${m.designation ? `<p>${esc(m.designation)}</p>` : ''}</article>`;
}
const sessionLabel = (s) => bnNum(s);
const pager = (id) => `<div class="more-wrap"><button class="btn ghost" type="button" data-more="${id}" hidden>আরও দেখুন</button></div>`;

/* ───────────────────────── pages ───────────────────────── */

/* ───────────── Islamic features data (Quranic texts only) ───────────── */
const AYAHS = [
  { ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', bn: 'নিশ্চয়ই কষ্টের সঙ্গে স্বস্তি রয়েছে।', ref: 'সূরা আল-ইনশিরাহ ৯৪:৫' },
  { ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ', bn: 'তোমরা আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করব।', ref: 'সূরা আল-বাকারা ২:১৫২' },
  { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', bn: 'জেনে রাখো, আল্লাহর স্মরণেই অন্তর প্রশান্তি লাভ করে।', ref: 'সূরা আর-রা’দ ১৩:২৮' },
  { ar: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', bn: 'যে আল্লাহর ওপর ভরসা করে, তার জন্য তিনিই যথেষ্ট।', ref: 'সূরা আত-তালাক ৬৫:৩' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', bn: 'আল্লাহ কারও ওপর তার সাধ্যের বাইরে বোঝা চাপান না।', ref: 'সূরা আল-বাকারা ২:২৮৬' },
  { ar: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', bn: 'নিশ্চয়ই আল্লাহ ধৈর্যশীলদের সঙ্গে আছেন।', ref: 'সূরা আল-বাকারা ২:১৫৩' },
  { ar: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', bn: 'আর বলো, “হে আমার রব, আমার জ্ঞান বাড়িয়ে দিন।”', ref: 'সূরা ত্বহা ২০:১১৪' },
  { ar: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', bn: 'পড়ো তোমার প্রভুর নামে, যিনি সৃষ্টি করেছেন।', ref: 'সূরা আল-আলাক ৯৬:১' }
];
const DUAS = [
  { t: 'দুনিয়া ও আখিরাতের কল্যাণ', ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', bn: 'হে আমাদের রব, আমাদের দুনিয়াতে কল্যাণ দিন, আখিরাতেও কল্যাণ দিন এবং জাহান্নামের আযাব থেকে রক্ষা করুন।', ref: 'সূরা আল-বাকারা ২:২০১' },
  { t: 'জ্ঞান বৃদ্ধির দোয়া', ar: 'رَبِّ زِدْنِي عِلْمًا', bn: 'হে আমার রব, আমার জ্ঞান বাড়িয়ে দিন।', ref: 'সূরা ত্বহা ২০:১১৪' },
  { t: 'কাজ সহজ হওয়ার দোয়া', ar: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي', bn: 'হে আমার রব, আমার বক্ষ প্রশস্ত করে দিন এবং আমার কাজ সহজ করে দিন।', ref: 'সূরা ত্বহা ২০:২৫-২৬' },
  { t: 'ভুল-ত্রুটি ক্ষমার দোয়া', ar: 'رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا', bn: 'হে আমাদের রব, আমরা যদি ভুলে যাই বা ভুল করি, আমাদের পাকড়াও করবেন না।', ref: 'সূরা আল-বাকারা ২:২৮৬' },
  { t: 'তাওবার দোয়া', ar: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ', bn: 'হে আমাদের রব, আমরা নিজেদের ওপর জুলুম করেছি; আপনি ক্ষমা ও দয়া না করলে আমরা ক্ষতিগ্রস্তদের অন্তর্ভুক্ত হব।', ref: 'সূরা আল-আ’রাফ ৭:২৩' },
  { t: 'বিপদ থেকে মুক্তির দোয়া', ar: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ', bn: 'আপনি ছাড়া কোনো ইলাহ নেই, আপনি পবিত্র; নিশ্চয়ই আমি জালিমদের অন্তর্ভুক্ত ছিলাম।', ref: 'সূরা আল-আম্বিয়া ২১:৮৭' },
  { t: 'ভরসার দোয়া', ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', bn: 'আল্লাহই আমাদের জন্য যথেষ্ট এবং তিনি কতই না উত্তম কর্মবিধায়ক।', ref: 'সূরা আলে ইমরান ৩:১৭৩' },
  { t: 'পরিবারের জন্য দোয়া', ar: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ', bn: 'হে আমাদের রব, আমাদের স্ত্রী ও সন্তানদের মধ্য থেকে আমাদের চোখের শীতলতা দান করুন।', ref: 'সূরা আল-ফুরকান ২৫:৭৪' },
  { t: 'পিতা-মাতার জন্য দোয়া', ar: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا', bn: 'হে আমার রব, তাদের প্রতি দয়া করুন, যেমন শৈশবে তাঁরা আমাকে লালন-পালন করেছেন।', ref: 'সূরা বনী ইসরাঈল ১৭:২৪' }
];

const AYAH_LIST = ayahsC.length ? ayahsC.filter((a) => a.ar && a.bn).map((a) => ({ ar: a.ar, bn: a.bn, ref: a.ref || '' })) : AYAHS;
const DUA_LIST = duasC.length ? duasC.filter((d) => d.ar).map((d) => ({ t: d.title || '', ar: d.ar, bn: d.bn || '', ref: d.ref || '' })) : DUAS;

function evHtml() {
  const t0 = new Date(Date.now() - 86400000);
  const ev = eventsC.filter((e) => e.title && toDate(e.date) >= t0).slice(0, 6);
  if (!ev.length) return '';
  return `<div class="cal-upc club-ev"><h3>ক্লাবের আসন্ন কর্মসূচি</h3><ul>${ev.map((e) => { const d = toDate(e.date); return `<li data-end="${isoD(e.date)}"><div><b>${esc(e.title)}</b><span>${bnNum(d.getUTCDate())} ${['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'][d.getUTCMonth()]} ${bnNum(d.getUTCFullYear())}${e.time ? ' · ' + esc(e.time) : ''}${e.place ? ' · ' + esc(e.place) : ''}</span></div>${e.link ? `<a class="hl-a" href="${esc(e.link)}">বিস্তারিত →</a>` : ''}</li>`; }).join('')}</ul></div>`;
}

function featurePages() {
  const off = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => Number(S['prayer_' + k]) || 0).join(',');
  const calBody = `${pageHead('সময় ও তারিখ', 'ইসলামিক ক্যালেন্ডার', 'হিজরি মাস, গুরুত্বপূর্ণ ইসলামি দিবস ও রমজানের প্রস্তুতি এক জায়গায়।')}
<section class="section"><div class="container cal-wrap" data-feat data-hijri-offset="${Number(S.hijri_offset) || 0}">
  <div class="cal-main"><div class="cal-head"><button type="button" id="cal-prev" aria-label="আগের মাস">‹</button><div><h2 id="cal-title">…</h2><p id="cal-sub"></p></div><button type="button" id="cal-next" aria-label="পরের মাস">›</button></div>
  <div class="cal-grid" id="cal-grid"><p class="empty">লোড হচ্ছে…</p></div>
  <div class="cal-foot"><button type="button" class="btn light" id="cal-today">আজকের মাসে ফিরুন</button><small>চাঁদ দেখার উপর ভিত্তি করে বাংলাদেশে তারিখ ১ দিন ভিন্ন হতে পারে।</small></div></div>
  <aside class="cal-side">${evHtml()}<div class="ramadan" id="ramadan" data-off="${off}"><span class="rm-k">রমজান</span><h3 class="rm-t">…</h3><p class="rm-s"></p><div class="rm-x"></div></div>
  <div class="cal-upc"><h3>আসন্ন ইসলামি দিবস</h3><ul id="cal-up"></ul></div></aside>
</div></section>`;
  write('calendar/index.html', layout({ title: 'ইসলামিক ক্যালেন্ডার', url: '/calendar/', nav: 'calendar', body: calBody, desc: 'হিজরি ক্যালেন্ডার, আশুরা, শবে বরাত, রমজান ও ঈদের তারিখ — NCDICC ইসলামিক ক্যালেন্ডার।', scripts: '<script src="/vendor/adhan.umd.min.js" defer></script>\n<script src="/assets/features.js" defer></script>', ld: [crumbs([['হোম', '/'], ['ক্যালেন্ডার', '/calendar/']])] }));
  const duaBody = `${pageHead('জ্ঞানভান্ডার', 'কুরআনের দোয়া সংকলন', 'প্রতিদিনের জীবনে পড়ার মতো কুরআনে বর্ণিত কিছু দোয়া — অর্থসহ।')}
<section class="section"><div class="container narrow" data-feat>
  <input id="dua-search" class="dua-search" type="search" placeholder="🔍 দোয়া খুঁজুন (যেমন: জ্ঞান, তাওবা)" aria-label="দোয়া খুঁজুন">
  <div class="dua-list">${DUA_LIST.map((d) => `<article class="dua-card"><h3>${esc(d.t)}</h3><p class="dua-ar" lang="ar" dir="rtl">${d.ar}</p><p class="dua-bn">${esc(d.bn)}</p><div class="dua-f"><span class="dua-ref">${esc(d.ref)}</span><button type="button" class="dua-copy">কপি</button></div></article>`).join('')}</div>
  <p class="empty" id="dua-none" hidden>কোনো দোয়া পাওয়া যায়নি।</p>
</div></section>`;
  write('dua/index.html', layout({ title: 'দোয়া সংকলন', url: '/dua/', nav: 'dua', body: duaBody, desc: 'কুরআনে বর্ণিত দৈনন্দিন দোয়া অর্থসহ — NCDICC দোয়া সংকলন।', scripts: '<script src="/assets/features.js" defer></script>', ld: [crumbs([['হোম', '/'], ['দোয়া', '/dua/']])] }));
}

function home() {
  const cur = sessions[0];
  const curMembers = members.filter((m) => String(m.session) === cur);
  const galleryCount = activities.reduce((n, a) => n + arr(a.gallery).length + (a.image ? 1 : 0), 0);
  const stats = [[activities.length, 'কার্যক্রম'], [posts.length, 'প্রকাশিত লেখা'], [curMembers.length, 'বর্তমান কমিটির সদস্য'], [galleryCount, 'গ্যালারির ছবি']];
  const body = `
<section class="hero">
  <div class="hero-pattern" aria-hidden="true"></div>
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow" style="--i:0">${esc(S.college_bn)}</p>
      <h1 style="--i:1">${esc(S.club_bn)} <span class="accent">${esc(S.short)}</span></h1>
      <p class="hero-text" style="--i:2">${esc(S.hero_text)}</p>
      <div class="hero-cta" style="--i:3"><a class="btn primary" href="/activities/">আমাদের কার্যক্রম</a><a class="btn light" href="/join/">ক্লাবে যোগ দিন</a></div>
      <figure class="verse" style="--i:4"><blockquote>পড়ো তোমার প্রভুর নামে</blockquote><figcaption>— সূরা আলাক, আয়াত ১</figcaption></figure>
    </div>
    <div class="hero-art">
      <svg class="hero-star" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#e0a82e" stroke-width="1.2"><rect x="40" y="40" width="120" height="120"/><rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)"/><circle cx="100" cy="100" r="86" stroke-dasharray="2 6"/></g></svg>
      <div class="logo-wrap"><i class="hero-ring r1" aria-hidden="true"></i><i class="hero-ring r2" aria-hidden="true"></i><img class="hero-logo main" src="/images/logo-club.webp" width="512" height="512" alt="" fetchpriority="high"></div>
      ${on('show_hijri_card') ? `<div class="hijri-card" id="hijri-card" data-hijri-offset="${Number(S.hijri_offset) || 0}">
        <svg class="hj-star" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2"><rect x="20" y="20" width="60" height="60"/><rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)"/></g></svg>
        <div class="hj-top"><span class="hj-ar" lang="ar" dir="rtl">السلام عليكم ورحمة الله</span><span class="hj-wel" id="hj-greet">আসসালামু আলাইকুম · স্বাগতম</span></div>
        <div class="hj-main"><div class="hj-day" id="hj-day">··</div><div class="hj-mon"><b id="hj-month">হিজরি তারিখ</b><span id="hj-month-ar" lang="ar" dir="rtl"></span><em id="hj-year"></em></div></div>
        <div class="hj-sep"></div>
        <div class="hj-greg" id="hj-greg"></div>
        <div class="hj-now" id="hj-now"></div>
      </div>` : ''}
    </div>
  </div>
</section>

<section class="strip"><div class="container strip-grid">
  <div class="stats">${stats.map(([n, l]) => `<div class="stat"><strong data-count="${n}">${bnNum(n)}</strong><span>${l}</span></div>`).join('')}</div>
  ${on('show_prayer') ? `<div class="prayer" id="prayer" data-madhab="${esc(S.asr_madhab)}" data-off="${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => Number(S['prayer_' + k]) || 0).join(',')}">
    <div class="prayer-head"><strong>নামাজের সময় · ঢাকা</strong><span id="prayer-date"></span></div>
    <div class="prayer-now"><span class="pn-label" id="pn-label">চলমান ওয়াক্ত</span><b id="pn-name">—</b><span class="pn-left" id="pn-left"></span></div>
    <div class="prayer-bar"><i id="pn-fill"></i></div>
    <div class="pn-next" id="pn-next"></div>
    <div class="prayer-list" id="prayer-list">${['ফজর', 'সূর্যোদয়', 'যোহর', 'আসর', 'মাগরিব', 'এশা'].map((n) => `<div><b>${n}</b><span>··:··</span></div>`).join('')}</div>
    <small>ঢাকার জন্য গণনা · স্থানীয় জামাত/ইসলামিক ফাউন্ডেশনের সময়সূচির সঙ্গে সামান্য পার্থক্য হতে পারে</small>
  </div>` : ''}
</div></section>

${on('show_ayah') ? `<section class="section ayah-sec"><div class="container"><div class="daily-ayah" id="daily-ayah" data-feat><p class="kicker">আজকের আয়াত</p><p class="da-ar" lang="ar" dir="rtl"></p><p class="da-bn"></p><div class="da-f"><span class="da-ref"></span><span><button type="button" class="da-copy">কপি</button><button type="button" class="da-next">পরের ›</button></span></div><script type="application/json" id="ayah-data">${JSON.stringify(AYAH_LIST)}</script></div></div></section>` : ''}

<section class="section pillars-sec"><div class="container">
  <div class="sec-head center-head"><div><p class="kicker">আমাদের মূলমন্ত্র</p><h2>শান্তি · দাওয়াহ · সংস্কৃতি</h2></div></div>
  <div class="pillars snap">${S.pillars.map((x, i) => `<article class="pillar reveal" style="--d:${i * 0.12}s"><svg class="pillar-ico" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="24" y="24" width="52" height="52"/><rect x="24" y="24" width="52" height="52" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="${10 + i * 2}"/></g></svg><span class="pillar-en">${esc(x.en)}</span><h3>${esc(x.bn)}</h3><p>${esc(x.text)}</p></article>`).join('')}</div>
</div></section>

<section class="section tint"><div class="container about-grid">
  <div><p class="kicker">আমাদের পরিচয়</p><h2>জ্ঞান, চরিত্র ও সংস্কৃতির এক মিলনমেলা</h2><p>${esc(S.about_short)}</p><a class="btn outline" href="/about/">আরও জানুন</a></div>
  <div class="obj-grid">${S.objectives.map((o, i) => `<div class="obj reveal"><span class="obj-n">${bnNum(i + 1)}</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></div>`).join('')}</div>
</div></section>

<section class="section tint"><div class="container">
  <div class="sec-head"><div><p class="kicker">সাম্প্রতিক</p><h2>আমাদের কার্যক্রম</h2></div><a class="more" href="/activities/">সব কার্যক্রম →</a></div>
  ${activities.length ? `<div class="grid snap">${activities.slice(0, 3).map(actCard).join('')}</div>` : '<p class="empty">শীঘ্রই কার্যক্রম যুক্ত হবে।</p>'}
</div></section>

<section class="section"><div class="container">
  <div class="sec-head"><div><p class="kicker">লেখালেখি</p><h2>ব্লগ থেকে</h2></div><a class="more" href="/blog/">সব লেখা →</a></div>
  ${posts.length ? `<div class="grid snap">${posts.slice(0, 3).map(postCard).join('')}</div>` : '<p class="empty">শীঘ্রই লেখা প্রকাশিত হবে।</p>'}
</div></section>

${cur ? `<section class="section dark"><div class="container">
  <div class="sec-head"><div><p class="kicker">নেতৃত্ব</p><h2>কার্যনির্বাহী কমিটি ${sessionLabel(cur)}</h2></div><a class="more" href="/panel/">পূর্ণ কমিটি →</a></div>
  <div class="member-grid">${curMembers.slice(0, 4).map((m) => memberCard(m, false)).join('')}</div>
</div></section>` : ''}

<section class="cta"><div class="container cta-in">
  <div><h2>আপনিও হতে পারেন আমাদের পথচলার সঙ্গী</h2><p>সদস্য হতে চান, কিছু লিখতে চান কিংবা পরামর্শ দিতে চান — আমরা শুনতে চাই।</p></div>
  <div class="cta-btns"><a class="btn primary" href="/join/">সদস্য হতে চাই</a><a class="btn light" href="/contact/?subject=write">লেখা পাঠান</a></div>
</div></section>`;
  write('index.html', layout({ title: '', url: '/', nav: 'home', body, desc: S.about_short, scripts: '<script src="/vendor/adhan.umd.min.js" defer></script>\n<script src="/assets/features.js" defer></script>' }));
}

function about() {
  const body = `${pageHead('আমাদের সম্পর্কে', `${esc(S.college_bn)} ${esc(S.club_bn)}`, esc(S.club_en))}
<section class="section"><div class="container narrow prose">${md(S.about_long)}</div></section>
<section class="section tint"><div class="container"><div class="sec-head"><div><p class="kicker">আমাদের লক্ষ্য</p><h2>কী নিয়ে কাজ করি</h2></div></div>
<div class="obj-grid four">${S.objectives.map((o, i) => `<div class="obj reveal"><span class="obj-n">${bnNum(i + 1)}</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></div>`).join('')}</div></div></section>
<section class="section"><div class="container narrow center"><div class="duo"><img src="/images/logo-club.webp" width="140" height="140" alt="NCDICC লোগো" loading="lazy"></div>
<h2>${esc(S.college_bn)}</h2><p class="muted">“শিক্ষাই প্রগতি”</p><a class="btn primary" href="/panel/">কার্যনির্বাহী কমিটি দেখুন</a></div></section>`;
  write('about/index.html', layout({ title: 'আমাদের সম্পর্কে', url: '/about/', nav: 'about', body, desc: S.about_short, ld: [crumbs([['হোম', '/'], ['আমাদের সম্পর্কে', '/about/']])] }));
}

const ACT_TYPES = [['কুরআন ও হাদিস চর্চা', '📖'], ['ইসলামিক কুইজ', '🧠'], ['ক্যাম্পেইন', '📣'], ['সেমিনার ও আলোচনা', '🎙'], ['প্রতিযোগিতা', '🏆'], ['সেবামূলক', '🤝'], ['ধর্মীয় অনুষ্ঠান', '🕌'], ['সাংস্কৃতিক', '🎨']];
function activitiesPages() {
  const cats = [...new Set(activities.map((a) => a.category).filter(Boolean))];
  const body = `${pageHead('কার্যক্রম', 'আমাদের কার্যক্রম', 'সেমিনার, প্রতিযোগিতা, সেবামূলক কাজ ও আয়োজনের ছবি ও বিবরণ।')}
<section class="section"><div class="container">
  <div class="types">${ACT_TYPES.map(([c, ic]) => { const n = activities.filter((a) => a.category === c).length; return `<a class="type" href="/activities/?cat=${encodeURIComponent(c)}" data-cat-link="${esc(c)}"><span class="type-ico" aria-hidden="true">${ic}</span><strong>${esc(c)}</strong><small>${n ? bnNum(n) + 'টি' : 'শীঘ্রই'}</small></a>`; }).join('')}</div>
  ${cats.length ? `<div class="filters" role="group" aria-label="ফিল্টার"><button class="chip-btn active" data-filter="">সব</button>${cats.map((c) => `<button class="chip-btn" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
  ${activities.length ? `<div class="grid" id="act-grid" data-page="9">${activities.map(actCard).join('')}</div>${pager('act-grid')}` : '<p class="empty">এখনো কোনো কার্যক্রম যুক্ত হয়নি।</p>'}
</div></section>`;
  write('activities/index.html', layout({ title: 'কার্যক্রম', url: '/activities/', nav: 'activities', body, desc: 'NCDICC-এর সেমিনার, প্রতিযোগিতা, সেবামূলক কাজ ও অন্যান্য আয়োজনের ছবি ও বিবরণ।', ld: [crumbs([['হোম', '/'], ['কার্যক্রম', '/activities/']])] }));

  for (const a of activities) {
    const url = `/activities/${slugOf(a)}/`;
    const gal = arr(a.gallery).map((g) => (typeof g === 'string' ? { image: g } : g)).filter((g) => g.image);
    const all = [...(a.image ? [{ image: a.image }] : []), ...gal];
    const rel = activities.filter((x) => x !== a).slice(0, 3);
    const b = `${pageHead(`<a href="/activities/">কার্যক্রম</a> / ${esc(a.category || 'আয়োজন')}`, esc(a.title), '')}
<section class="section"><div class="container narrow">
  <div class="meta big"><time datetime="${iso(a.date)}">📅 ${fmtDate(a.date)}</time>${a.location ? `<span>📍 ${esc(a.location)}</span>` : ''}${a.category ? `<span class="chip gold">${esc(a.category)}</span>` : ''}</div>
  ${a.image ? `<figure class="cover">${img(a.image, a.title, { eager: true, sizes: '(min-width:900px) 900px, 100vw' })}</figure>` : ''}
  <div class="prose">${md(a.body) || `<p>${esc(a.summary || '')}</p>`}</div>
</div>
${gal.length ? `<div class="container"><h2 class="gal-title">ফটো গ্যালারি</h2><div class="masonry">${gal.map((g) => `<a href="${largest(g.image)}" data-lightbox="${esc(a.id)}" data-caption="${esc(g.caption || a.title)}">${img(g.image, g.caption || a.title, { sizes: '(min-width:900px) 33vw, 50vw' })}</a>`).join('')}</div></div>` : ''}
</section>
${rel.length ? `<section class="section tint"><div class="container"><div class="sec-head"><div><h2>আরও কার্যক্রম</h2></div></div><div class="grid">${rel.map(actCard).join('')}</div></div></section>` : ''}`;
    write(`activities/${slugOf(a)}/index.html`, layout({
      title: a.title, url, nav: 'activities', body: b, desc: a.summary || strip(a.body), type: 'article', image: ogOf(a.image) || (a.image && !lookup(a.image) ? a.image : null),
      ld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: a.title, datePublished: iso(a.date), image: all.map((x) => abs(ogOf(x.image) || x.image)), author: { '@type': 'Organization', name: S.club_en }, mainEntityOfPage: abs(url) }, crumbs([['হোম', '/'], ['কার্যক্রম', '/activities/'], [a.title, url]])]
    }));
  }
}

function blogPages() {
  const cats = [...new Set(posts.map((p) => p.category).filter(Boolean))];
  const body = `${pageHead('ব্লগ', 'লেখালেখি', 'ক্লাবের সদস্য ও শুভানুধ্যায়ীদের চিন্তা, গবেষণা ও অভিজ্ঞতার সংকলন।')}
<section class="section"><div class="container">
  <div class="toolbar"><input type="search" id="post-search" placeholder="লেখা খুঁজুন…" aria-label="লেখা খুঁজুন"><a class="btn outline sm" href="/contact/?subject=write">✍ লেখা জমা দিন</a></div>
  ${cats.length ? `<div class="filters" role="group" aria-label="বিভাগ"><button class="chip-btn active" data-filter="">সব</button>${cats.map((c) => `<button class="chip-btn" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
  ${posts.length ? `<div class="grid" id="post-grid" data-page="9">${posts.map(postCard).join('')}</div><p class="empty" id="no-result" hidden>কোনো লেখা পাওয়া যায়নি।</p>${pager('post-grid')}` : '<p class="empty">এখনো কোনো লেখা প্রকাশিত হয়নি।</p>'}
</div></section>`;
  write('blog/index.html', layout({ title: 'ব্লগ', url: '/blog/', nav: 'blog', body, desc: 'NCDICC ব্লগ — ইসলামি জীবনদর্শন, শিক্ষা, সমাজ ও সংস্কৃতি নিয়ে শিক্ষার্থীদের লেখা।', ld: [crumbs([['হোম', '/'], ['ব্লগ', '/blog/']])] }));

  for (const p of posts) {
    const url = `/blog/${slugOf(p)}/`;
    const full = abs(url);
    const rel = (posts.filter((x) => x !== p && x.category && x.category === p.category).concat(posts.filter((x) => x !== p))).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
    const b = `<article>
<header class="post-head"><div class="container narrow"><p class="kicker"><a href="/blog/">ব্লগ</a>${p.category ? ` / ${esc(p.category)}` : ''}</p><h1>${esc(p.title)}</h1>
<div class="meta big"><time datetime="${iso(p.date)}">📅 ${fmtDate(p.date)}</time>${p.author ? `<span>✍ ${esc(p.author)}</span>` : ''}<span>⏱ ${bnNum(readMin(p.body))} মিনিটের পাঠ</span></div></div></header>
<div class="container narrow">
${p.image ? `<figure class="cover">${img(p.image, p.title, { eager: true, sizes: '(min-width:900px) 900px, 100vw' })}</figure>` : ''}
<div class="prose">${md(p.body)}</div>
${arr(p.tags).length ? `<div class="tags">${arr(p.tags).map((t) => `<span class="chip">#${esc(t)}</span>`).join('')}</div>` : ''}
<div class="share"><strong>শেয়ার করুন:</strong>
<a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(full)}" target="_blank" rel="noopener">Facebook</a>
<a href="https://wa.me/?text=${encodeURIComponent(p.title + ' ' + full)}" target="_blank" rel="noopener">WhatsApp</a>
<button type="button" data-copy="${esc(full)}">লিংক কপি</button></div>
</div></article>
${rel.length ? `<section class="section tint"><div class="container"><div class="sec-head"><div><h2>আরও পড়ুন</h2></div></div><div class="grid">${rel.map(postCard).join('')}</div></div></section>` : ''}`;
    write(`blog/${slugOf(p)}/index.html`, layout({
      title: p.title, url, nav: 'blog', body: b, desc: p.summary || strip(p.body), type: 'article', image: ogOf(p.image),
      ld: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.summary || clip(strip(p.body), 160), datePublished: iso(p.date), dateModified: iso(p.date), image: p.image ? [abs(ogOf(p.image) || p.image)] : undefined, author: { '@type': 'Person', name: p.author || S.club_en }, publisher: { '@type': 'Organization', name: S.club_en, logo: { '@type': 'ImageObject', url: abs('/images/logo-club.png') } }, mainEntityOfPage: full, inLanguage: 'bn' }, crumbs([['হোম', '/'], ['ব্লগ', '/blog/'], [p.title, url]])]
    }));
  }
}

const quiz = readDir('quiz');
function quizPage() {
  const data = quiz.map((q) => ({ question: q.question, a: q.a, b: q.b, c: q.c, d: q.d, answer: String(q.answer || 'a').toLowerCase(), explanation: q.explanation || '' })).filter((q) => q.question && q.a && q.b);
  const body = `${pageHead('জ্ঞানের আসর', 'ইসলামিক কুইজ', 'নিজের ইসলামি জ্ঞান যাচাই করুন — প্রতিটি প্রশ্নের পর সঠিক উত্তর ও ব্যাখ্যা দেখুন।')}
<section class="section"><div class="container narrow"><div id="quiz" class="quiz"><p class="empty">কুইজ লোড হচ্ছে…</p></div>
<script type="application/json" id="quiz-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<noscript><p class="empty">কুইজ খেলতে JavaScript চালু থাকা প্রয়োজন।</p></noscript></div></section>`;
  write('quiz/index.html', layout({ title: 'ইসলামিক কুইজ', url: '/quiz/', nav: 'quiz', body, desc: 'NCDICC ইসলামিক কুইজ — নিজের ইসলামি জ্ঞান যাচাই করুন, প্রতিটি প্রশ্নের ব্যাখ্যাসহ।', scripts: '<script src="/assets/quiz.js" defer></script>\n', ld: [crumbs([['হোম', '/'], ['কুইজ', '/quiz/']])] }));
}

function panelPage() {
  const tabs = sessions.map((s) => `<button class="tab${s === sessions[0] ? ' active' : ''}" role="tab" data-session="${esc(s)}" aria-selected="${s === sessions[0]}">${sessionLabel(s)}</button>`).join('');
  const secs = sessions.map((s, i) => {
    const ms = members.filter((m) => String(m.session) === s);
    const mt = mentors.filter((m) => String(m.session) === s);
    return `<section class="panel-session" id="session-${esc(s)}" data-session="${esc(s)}" role="tabpanel"><h2 class="session-title">কার্যনির্বাহী কমিটি <span>${sessionLabel(s)}</span></h2>
    <div class="member-grid">${ms.map((m, j) => memberCard(m, j < 2)).join('')}</div>
    ${mt.length ? `<h3 class="sub-title center">ক্লাব মডারেটর</h3><div class="mentor-grid">${mt.slice(0, 1).map(mentorCard).join('')}</div>` : ''}</section>`;
  }).join('');
  const body = `${pageHead('নেতৃত্ব', 'কার্যনির্বাহী কমিটি', 'যাঁরা ক্লাবের পথচলাকে এগিয়ে নিচ্ছেন — কার্যনির্বাহী কমিটি ও ক্লাব মডারেটর।')}
<section class="section"><div class="container">${sessions.length ? `<div class="tabs" role="tablist" aria-label="সেশন">${tabs}</div>${secs}` : '<p class="empty">কমিটির তথ্য শীঘ্রই যুক্ত হবে।</p>'}</div></section>`;
  write('panel/index.html', layout({ title: 'কার্যনির্বাহী কমিটি', url: '/panel/', nav: 'panel', body, desc: `NCDICC কার্যনির্বাহী কমিটি ${sessions.map(bnNum).join(', ')} — সভাপতি, সাধারণ সম্পাদকসহ সকল সদস্যের তালিকা।`, ld: [crumbs([['হোম', '/'], ['কমিটি', '/panel/']])] }));
}

function galleryPage() {
  const items = [];
  for (const a of activities) {
    const list = [...(a.image ? [{ image: a.image }] : []), ...arr(a.gallery).map((g) => (typeof g === 'string' ? { image: g } : g))].filter((g) => g.image);
    for (const g of list) if (!items.find((x) => x.image === g.image)) items.push({ ...g, title: a.title, url: `/activities/${slugOf(a)}/` });
  }
  const body = `${pageHead('গ্যালারি', 'ফটো গ্যালারি', 'আমাদের বিভিন্ন আয়োজনের মুহূর্ত।')}
<section class="section"><div class="container">${items.length ? `<div class="masonry">${items.map((g) => `<a href="${largest(g.image)}" data-lightbox="all" data-caption="${esc(g.caption || g.title)}" data-link="${g.url}">${img(g.image, g.caption || g.title, { sizes: '(min-width:900px) 33vw, 50vw' })}</a>`).join('')}</div>` : '<p class="empty">কার্যক্রমে ছবি যুক্ত করলে এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।</p>'}</div></section>`;
  write('gallery/index.html', layout({ title: 'ফটো গ্যালারি', url: '/gallery/', nav: 'gallery', body, desc: 'NCDICC-এর বিভিন্ন কার্যক্রম ও আয়োজনের ফটো গ্যালারি।', ld: [crumbs([['হোম', '/'], ['গ্যালারি', '/gallery/']])] }));
}

function contactPages() {
  const body = `${pageHead('যোগাযোগ', 'আমাদের সঙ্গে যোগাযোগ করুন', 'প্রশ্ন, পরামর্শ বা যেকোনো বার্তা — আমরা শুনতে আগ্রহী।')}
<section class="section"><div class="container contact-grid">
  <form name="contact" method="POST" action="/thanks/" data-netlify="true" netlify-honeypot="bot-field" data-ajax data-type="contact"${sheetAttr()} class="form">
    <input type="hidden" name="form-name" value="contact"><p class="hp"><label>এটি পূরণ করবেন না: <input name="bot-field"></label></p>
    <label>আপনার নাম<input name="name" required autocomplete="name"></label>
    <label>ইমেইল<input name="email" type="email" required autocomplete="email"></label>
    <label>বিষয়<select name="subject"><option value="question">প্রশ্ন / পরামর্শ</option><option value="feedback">মতামত</option><option value="other">অন্যান্য</option></select></label>
    <label>বার্তা<textarea name="message" rows="5" required></textarea></label>
    <button class="btn primary" type="submit">পাঠিয়ে দিন</button>
    <p class="form-msg" role="status" aria-live="polite" hidden></p>
  </form>
  <aside class="info"><h3>যোগাযোগের তথ্য</h3><ul>
    <li><strong>ঠিকানা</strong><span>${addr(S.address)}</span></li>
    ${S.email ? `<li><strong>ইমেইল</strong><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li>` : ''}
    ${S.facebook ? `<li><strong>ফেসবুক পেজ</strong><a href="${esc(S.facebook)}" target="_blank" rel="noopener">পেজ দেখুন ↗</a></li>` : ''}
  </ul>
  <div class="info-links"><a class="btn outline" href="/join/">সদস্য হতে চাই</a>${on('show_write') ? '<a class="btn outline" href="/write/">লেখা পাঠান</a>' : ''}</div></aside>
</div>
${on('show_newsletter') ? `<div class="container"><div class="news-sec"><div><p class="kicker">নিউজলেটার</p><h2>নতুন খবর সরাসরি ইনবক্সে</h2><p>${esc(S.newsletter_text)}</p></div>${newsForm('nl-big')}</div></div>` : ''}
</section>`;
  write('contact/index.html', layout({ title: 'যোগাযোগ', url: '/contact/', nav: 'contact', body, desc: 'NCDICC-এর সঙ্গে যোগাযোগ করুন — সদস্য হতে, লেখা পাঠাতে বা প্রশ্ন করতে।', ld: [crumbs([['হোম', '/'], ['যোগাযোগ', '/contact/']])] }));
  write('thanks/index.html', layout({ title: 'ধন্যবাদ', url: '/thanks/', nav: 'contact', noindex: true, body: `${pageHead('ধন্যবাদ', 'আপনার বার্তা পাঠানো হয়েছে', 'আমরা শীঘ্রই যোগাযোগ করব ইনশাআল্লাহ।')}<section class="section"><div class="container narrow center"><a class="btn primary" href="/">হোমে ফিরে যান</a></div></section>` }));
  write('404.html', layout({ title: 'পাতাটি পাওয়া যায়নি', url: '/404.html', noindex: true, body: `${pageHead('৪০৪', 'পাতাটি খুঁজে পাওয়া যায়নি', 'লিংকটি ভুল হতে পারে বা পাতাটি সরিয়ে ফেলা হয়েছে।')}<section class="section"><div class="container narrow center"><a class="btn primary" href="/">হোমে ফিরে যান</a></div></section>` }));
}


function writePage() {
  const cats = S.write_categories.map((c) => `<option>${esc(c)}</option>`).join('');
  const body = `${banner('ইসলামিক কালচারাল ক্লাব', 'আপনার <em>লেখা</em><br>পাঠান', `${esc(S.college_bn)} · ব্লগে প্রকাশের জন্য`)}
<section class="section"><div class="container join-wrap">
<form name="write" method="POST" action="/thanks/" data-netlify="true" netlify-honeypot="bot-field" data-ajax data-type="write"${sheetAttr()} class="form wform"
 data-ok="✔ লেখা পেয়েছি, জাযাকাল্লাহ! সম্পাদনা শেষে ব্লগে প্রকাশ করা হবে ইনশাআল্লাহ।">
  <input type="hidden" name="form-name" value="write"><p class="hp"><label>এটি পূরণ করবেন না: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
  <p class="wintro">${esc(S.write_intro)}</p>
  <label>আপনার নাম *<input name="name" required autocomplete="name"></label>
  <div class="two"><label>শ্রেণি / ব্যাচ<input name="batch" placeholder="যেমন: একাদশ, ২০২৫-২৬"></label><label>রোল<input name="roll" inputmode="numeric"></label></div>
  <div class="two"><label>ইমেইল *<input name="email" type="email" required autocomplete="email"></label><label>হোয়াটসঅ্যাপ<input name="whatsapp" type="tel" inputmode="tel" placeholder="01XXXXXXXXX"></label></div>
  <div class="two"><label>ধরন<select name="category">${cats}</select></label><label>লেখার শিরোনাম *<input name="title" required></label></div>
  <label>লেখা *<span class="muted"> (সরাসরি এখানে লিখুন, অথবা নিচে Google Docs/Drive লিংক দিন)</span><textarea name="body" rows="9" placeholder="আপনার লেখা…"></textarea></label>
  <label>Google Docs / Drive লিংক (ঐচ্ছিক)<input name="doc_link" type="url" placeholder="https://"></label>
  <label class="chk"><input type="checkbox" name="original" value="yes" required><span>লেখাটি আমার নিজের এবং এটি ব্লগে প্রকাশে আমার সম্মতি আছে।</span></label>
  <button class="btn primary" type="submit">লেখা জমা দিন</button>
  <p class="form-msg" role="status" aria-live="polite" hidden></p>
</form>
<aside class="jinfo"><h3>লেখার নিয়ম</h3><ul><li>ইসলামি আদর্শ ও শিষ্টাচার মেনে লিখুন।</li><li>অন্যের লেখা কপি করবেন না; উৎস থাকলে উল্লেখ করুন।</li><li>সম্পাদনার প্রয়োজনে আমরা যোগাযোগ করতে পারি।</li><li>লেখা নির্বাচিত হলে ব্লগে আপনার নামসহ প্রকাশ হবে।</li></ul><a class="btn outline" href="/blog/">ব্লগ পড়ুন</a></aside>
</div></section>`;
  write('write/index.html', layout({ title: 'লেখা পাঠান', url: '/write/', nav: 'write', body, desc: 'NCDICC ব্লগে আপনার লেখা পাঠান — প্রবন্ধ, কবিতা, গল্প ও অভিজ্ঞতা।', ld: [crumbs([['হোম', '/'], ['লেখা পাঠান', '/write/']])] }));
}

function joinPage() {
  const chip = (n, v) => `<label class="chipx"><input type="checkbox" name="${n}" value="${v}"><span>${v}</span></label>`;
  const interests = S.join_interests.map((v) => chip('interests', esc(v))).join('');
  const body = `<section class="join-banner"><div class="container jb-in"><div class="jb-text"><p class="jb-k"><img src="/images/icon-club-192.png" alt="" width="46" height="46">ইসলামিক কালচারাল ক্লাব</p><h1><em>NCDICC</em>-তে<br>স্বাগতম</h1><p class="jb-sub">${esc(S.college_bn)} · শান্তি • দাওয়াহ • সংস্কৃতি${S.join_intro ? `<br>${esc(S.join_intro)}` : ''}</p></div></div></section>
<section class="section"><div class="container join-wrap">
<form name="member" method="POST" action="/thanks/" data-netlify="true" netlify-honeypot="bot-field" id="join-form" class="jform form"${S.form_script_url ? ` data-sheet="${esc(S.form_script_url)}"` : ''} data-wa="${esc(S.whatsapp_group || '')}" data-fb="${esc(S.facebook || '')}" novalidate>
  <input type="hidden" name="form-name" value="member"><input type="hidden" name="formtype" value="member"><input type="hidden" name="ref" id="j-ref"><p class="hp"><label>এটি পূরণ করবেন না: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
  <ol class="jsteps" aria-label="ধাপ"><li class="on"><b>১</b><span>পরিচয়</span></li><li><b>২</b><span>যোগাযোগ</span></li><li><b>৩</b><span>আগ্রহ</span></li><li><b>৪</b><span>নিশ্চিত করুন</span></li></ol>
  <div class="jbar"><i id="j-bar"></i></div>

  <fieldset class="jstep on" data-step="1"><legend>আপনার পরিচয়</legend>
    <label>পুরো নাম *<input name="name" required autocomplete="name" placeholder="যেমন: মোহাম্মদ আব্দুল্লাহ"></label>
    <div class="two"><label>শ্রেণি *<select name="class" required><option value="">বাছাই করুন</option><option>একাদশ</option><option>দ্বাদশ</option><option>অন্যান্য</option></select></label><label>রোল নম্বর *<input name="roll" required inputmode="numeric" placeholder="যেমন: ১২৩৪"></label></div>
    <div class="two"><label>সেকশন *<input name="section" required placeholder="যেমন: ক / A"></label><label>বিভাগ<select name="group"><option value="">বাছাই করুন</option><option>বিজ্ঞান</option><option>ব্যবসায় শিক্ষা</option><option>মানবিক</option></select></label></div>
    <div class="two"><label>ব্যাচ / সেশন<input name="batch" placeholder="যেমন: ২০২৫-২৬"></label><label>রক্তের গ্রুপ<select name="blood"><option value="">জানি না / বলতে চাই না</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>O+</option><option>O-</option><option>AB+</option><option>AB-</option></select></label></div>
  </fieldset>

  <fieldset class="jstep" data-step="2"><legend>যোগাযোগের মাধ্যম</legend>
    <div class="two"><label>হোয়াটসঅ্যাপ নম্বর *<input name="whatsapp" type="tel" inputmode="tel" required placeholder="01XXXXXXXXX" autocomplete="tel"></label><label>ইমেইল *<input name="email" type="email" required autocomplete="email" placeholder="you@example.com"></label></div>
    <label>ফেসবুক প্রোফাইল লিংক <span class="muted">(ঐচ্ছিক)</span><input name="facebook" type="url" placeholder="https://facebook.com/…"></label>
    <div class="two"><label>থাকার ধরন<select name="stay"><option value="">বাছাই করুন</option><option>বাসা থেকে আসি</option><option>কলেজ হোস্টেল / আবাসিক</option></select></label><label>এলাকা / জেলা<input name="area" placeholder="যেমন: মিরপুর, ঢাকা"></label></div>
  </fieldset>

  <fieldset class="jstep" data-step="3"><legend>আপনার আগ্রহ ও দক্ষতা</legend>
    <p class="jq">কোন কোন কাজে আগ্রহী? <span class="muted">(একাধিক বাছাই করা যাবে)</span></p><div class="chipsx">${interests}</div>
    <div class="two"><label>কুরআন তিলাওয়াত<select name="quran"><option value="">বাছাই করুন</option><option>শিখছি</option><option>নাজেরা পারি</option><option>তাজবীদসহ পারি</option></select></label><label>পূর্বের অভিজ্ঞতা<select name="experience"><option value="">বাছাই করুন</option><option>নতুন, শিখতে চাই</option><option>কিছুটা অভিজ্ঞ</option><option>অভিজ্ঞ</option></select></label></div>
    <label>ক্লাবে কেন যোগ দিতে চান? *<textarea name="why" required rows="4" placeholder="দুই-তিন লাইনে লিখুন…"></textarea></label>
    <label>আমাদের সম্পর্কে কীভাবে জানলেন?<select name="source"><option value="">বাছাই করুন</option><option>বন্ধুর মাধ্যমে</option><option>ফেসবুক পেজ</option><option>ক্লাবের ইভেন্ট</option><option>শিক্ষকের মাধ্যমে</option><option>অন্যান্য</option></select></label>
  </fieldset>

  <fieldset class="jstep" data-step="4"><legend>পর্যালোচনা ও নিশ্চিতকরণ</legend>
    <div class="jreview" id="j-review"></div>
    <label class="chk"><input type="checkbox" name="agree1" required> আমি দেওয়া তথ্য সঠিক বলে নিশ্চিত করছি।</label>
    <label class="chk"><input type="checkbox" name="agree2" required> আমি ক্লাবের নিয়ম ও আদবকায়দা মেনে চলব ইনশাআল্লাহ।</label>
  </fieldset>

  <p class="jmsg" id="j-msg" role="alert" hidden></p>
  <div class="jnav"><button type="button" class="btn light" id="j-prev" hidden>← আগের ধাপ</button><span class="jsave" id="j-save"></span><button type="button" class="btn primary" id="j-next">পরের ধাপ →</button><button type="submit" class="btn primary" id="j-submit" hidden>আবেদন জমা দিন ✔</button></div>
</form>

<div class="jdone" id="j-done" hidden><div class="jdone-in"><div class="jdone-ic">✔</div><h2>জাযাকাল্লাহু খাইরান!</h2><p>আপনার আবেদন পৌঁছেছে। আমরা শীঘ্রই হোয়াটসঅ্যাপ বা ইমেইলে যোগাযোগ করব ইনশাআল্লাহ।</p><p class="jref">আপনার রেফারেন্স নম্বর: <b id="j-refshow"></b></p><div class="jdone-btns" id="j-donebtns"></div></div></div>

<aside class="jinfo"><h3>সদস্য হলে কী পাবেন?</h3><ul><li>🕌 সাপ্তাহিক হালাকা ও আলোচনা</li><li>🧠 কুইজ, বিতর্ক ও প্রতিযোগিতা</li><li>✍ লেখালেখি ও ক্যালিগ্রাফির সুযোগ</li><li>🤝 দাওয়াহ ও সমাজসেবামূলক কাজ</li><li>🎓 শিক্ষক ও সিনিয়রদের দিকনির্দেশনা</li></ul><p class="muted">আবেদন পর্যালোচনার পর ক্লাব কমিটি আপনাকে জানাবে। তথ্য শুধু ক্লাবের কাজে ব্যবহৃত হবে।</p></aside>
</div></section>`;
  write('join/index.html', layout({ title: 'সদস্য হোন', url: '/join/', nav: 'contact', body, desc: 'NCDICC-এর সদস্য হতে অনলাইনে আবেদন করুন — ধাপে ধাপে সহজ ফর্ম।', scripts: '<script src="/assets/join.js" defer></script>' }));
}

function seoFiles() {
  const urls = [['/', new Date()], ['/about/'], ['/activities/'], ['/blog/'], ['/panel/'], ['/gallery/'], ['/quiz/'], ['/join/'], ['/write/'], ['/calendar/'], ['/dua/'], ['/contact/'],
    ...activities.map((a) => [`/activities/${slugOf(a)}/`, a.date]), ...posts.map((p) => [`/blog/${slugOf(p)}/`, p.date])];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${abs(u)}</loc>${d ? `<lastmod>${iso(d).slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  const x = (s) => esc(s);
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${x(S.short)} ব্লগ</title><link>${SITE_URL}/blog/</link><description>${x(S.club_en)}</description><language>bn</language>\n${posts.slice(0, 20).map((p) => `<item><title>${x(p.title)}</title><link>${abs(`/blog/${slugOf(p)}/`)}</link><guid>${abs(`/blog/${slugOf(p)}/`)}</guid><pubDate>${toDate(p.date).toUTCString()}</pubDate><description>${x(p.summary || clip(strip(p.body), 200))}</description></item>`).join('\n')}\n</channel></rss>\n`);
}

/* ───────────────────────── run ───────────────────────── */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.cpSync(STATIC, DIST, { recursive: true, filter: (s) => !s.startsWith(path.join(STATIC, 'uploads')) });
// admin: put the GitHub repo (from static/admin/repo.js) into the CMS config, so it never needs hand-editing in config.yml
try {
  const rj = fs.readFileSync(path.join(STATIC, 'admin/repo.js'), 'utf8');
  const m = rj.match(/NCDICC_REPO\s*=\s*['"]([^'"]+)['"]/);
  const cfgPath = path.join(DIST, 'admin/config.yml');
  if (m && !m[1].startsWith('YOUR_') && fs.existsSync(cfgPath)) {
    fs.writeFileSync(cfgPath, fs.readFileSync(cfgPath, 'utf8').replace(/^(\s*repo:\s*).*$/m, `$1${m[1]}`));
  }
} catch (e) { /* ignore */ }
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.writeFileSync(path.join(DIST, CSS), cssFile);
fs.writeFileSync(path.join(DIST, JS), jsFile);
fs.writeFileSync(path.join(DIST, 'assets/site.css'), cssFile); // un-hashed copy used by the admin live preview
fs.copyFileSync(path.join(SRC, 'quiz.js'), path.join(DIST, 'assets/quiz.js'));
fs.copyFileSync(path.join(SRC, 'join.js'), path.join(DIST, 'assets/join.js'));
fs.copyFileSync(path.join(SRC, 'features.js'), path.join(DIST, 'assets/features.js'));
try { fs.writeFileSync(path.join(DIST, 'version.txt'), fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim() + '\n'); } catch { /* optional */ }
await processImages();
home(); about(); activitiesPages(); blogPages(); quizPage(); panelPage(); galleryPage(); contactPages(); joinPage(); if (on('show_write')) writePage(); featurePages(); seoFiles();
console.log(`✔ built: ${posts.length} posts, ${activities.length} activities, ${members.length} members, ${IMG.size} images → dist/ (${SITE_URL})`);
