/* NCDICC Photo-card maker — pure canvas, no dependencies */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var cv = $('#cv'), ctx = cv.getContext('2d');
  var SERIF = "'Noto Serif Bengali','Hind Siliguri',serif", SANS = "'Hind Siliguri',system-ui,sans-serif", ARAB = "'Amiri','Noto Serif Bengali',serif";

  var THEMES = {
    navy:   { n: 'নেভি ও গোল্ড', bg: ['#050b22', '#0d2260'], gold: '#e3a92e', gold2: '#f6d27a', text: '#ffffff', sub: '#c4d0f5', pat: 0.07, dark: 1, sw: '#0d2260' },
    cream:  { n: 'ক্রিম', bg: ['#fdf8ea', '#efe0b8'], gold: '#a9760c', gold2: '#c58f1b', text: '#0b1d52', sub: '#4a5a8c', pat: 0.09, dark: 0, sw: '#efe0b8' },
    green:  { n: 'গাঢ় সবুজ', bg: ['#03231c', '#0b5a47'], gold: '#e3b24a', gold2: '#f7dc95', text: '#ffffff', sub: '#c4e6da', pat: 0.08, dark: 1, sw: '#0b5a47' },
    royal:  { n: 'রয়্যাল ব্লু', bg: ['#071a63', '#1f55d6'], gold: '#ffd467', gold2: '#fff0b8', text: '#ffffff', sub: '#d3e0ff', pat: 0.09, dark: 1, sw: '#1f55d6' },
    custom: { n: 'কাস্টম রং', bg: ['#050b22', '#0d2260'], gold: '#e3a92e', gold2: '#f6d27a', text: '#ffffff', sub: '#c4d0f5', pat: 0.07, dark: 1, sw: '#888' },
    night:  { n: 'কালো', bg: ['#020307', '#121a33'], gold: '#d9a93b', gold2: '#f1d27f', text: '#f6f3ea', sub: '#a9b3d6', pat: 0.06, dark: 1, sw: '#121a33' }
  };
  var SIZES = { sq: ['১:১', 1080, 1080], po: ['৪:৫', 1080, 1350], st: ['স্টোরি', 1080, 1920], wi: ['কভার/লিংক', 1200, 630] };
  var MONTHS = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
  var TYPES = {
    ayah: { n: 'আয়াত / হাদিস', f: [['kind', 'শিরোনাম', 'i', 'আজকের আয়াত'], ['ar', 'আরবি (ঐচ্ছিক)', 't', 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ'], ['bn', 'বাংলা অনুবাদ', 't', 'পড়ো তোমার প্রভুর নামে, যিনি সৃষ্টি করেছেন।'], ['ref', 'সূত্র', 'i', 'সূরা আলাক, আয়াত ১']] },
    notice: { n: 'ঘোষণা / ইভেন্ট', f: [['kind', 'ট্যাগ', 'i', 'ঘোষণা'], ['title', 'শিরোনাম', 't', 'ইসলামিক কুইজ প্রতিযোগিতা ২০২৬'], ['sub', 'উপশিরোনাম', 't', 'সবার জন্য উন্মুক্ত'], ['date', 'তারিখ', 'i', '২০ ডিসেম্বর ২০২৬, শনিবার'], ['time', 'সময়', 'i', 'সকাল ১০:০০'], ['venue', 'স্থান', 'i', 'কলেজ মসজিদ'], ['extra', 'নিচের নোট', 'i', 'নিবন্ধনের জন্য যোগাযোগ করুন']] },
    quote: { n: 'উক্তি', f: [['kind', 'ট্যাগ', 'i', 'অনুপ্রেরণা'], ['text', 'উক্তি', 't', 'জ্ঞান অর্জন করা প্রত্যেক মুসলিমের জন্য আবশ্যক।'], ['by', 'কার/সূত্র', 'i', '— হাদিস, ইবনে মাজাহ']] },
    quiz: { n: 'কুইজ', f: [['kind', 'ট্যাগ', 'i', 'আজকের কুইজ'], ['q', 'প্রশ্ন', 't', 'কুরআনের প্রথম নাজিলকৃত সূরা কোনটি?'], ['a', 'ক)', 'i', 'সূরা আলাক'], ['b', 'খ)', 'i', 'সূরা ফাতিহা'], ['c', 'গ)', 'i', 'সূরা বাকারা'], ['d', 'ঘ)', 'i', 'সূরা ইখলাস'], ['note', 'নিচের নোট', 'i', 'উত্তর কমেন্টে জানান']] },
    greet: { n: 'শুভেচ্ছা', f: [['ar', 'আরবি (ঐচ্ছিক)', 'i', 'تَقَبَّلَ اللهُ مِنَّا وَمِنكُم'], ['title', 'শিরোনাম', 't', 'ঈদ মোবারক'], ['msg', 'বার্তা', 't', 'আপনাকে ও আপনার পরিবারকে জানাই ঈদের শুভেচ্ছা।'], ['from', 'প্রেরক', 'i', 'নৌবাহিনী কলেজ ঢাকা ইসলামিক কালচারাল ক্লাব']] },
    jumah: { n: 'জুমআ মোবারক', f: [['ar', 'আরবি (ঐচ্ছিক)', 'i', 'جُمُعَة مُبَارَكَة'], ['title', 'শিরোনাম', 't', 'জুমআ মোবারক'], ['msg', 'বার্তা', 't', 'জুমআর দিন সপ্তাহের শ্রেষ্ঠ দিন। আসুন, এই দিনে বেশি বেশি দরুদ পড়ি, দোয়া করি এবং সময়মতো জুমআর নামাজে যাই।'], ['time', 'জামাতের সময় (ঐচ্ছিক)', 'i', ''], ['venue', 'স্থান (ঐচ্ছিক)', 'i', ''], ['from', 'প্রেরক', 'i', 'NCDICC পরিবারের পক্ষ থেকে']] },
    custom: { n: '✦ কাস্টম (সব পরিবর্তনযোগ্য)', f: [['kind', 'ট্যাগ (খালি রাখলে থাকবে না)', 'i', ''],
      ['t1', 'লেখা ১', 't', 'আপনার শিরোনাম'], ['s1', 'সাইজ', 'r', 1.4], ['f1', 'ফন্ট', 's', 'serif', { serif: 'সেরিফ (শিরোনাম)', sans: 'সান্স (সাধারণ)', arab: 'আরবি' }], ['c1', 'রং', 's', 'text', { text: 'সাদা/মূল', gold: 'সোনালি', sub: 'হালকা' }],
      ['t2', 'লেখা ২', 't', 'এখানে মূল বার্তা লিখুন'], ['s2', 'সাইজ', 'r', 0.8], ['f2', 'ফন্ট', 's', 'sans', { serif: 'সেরিফ (শিরোনাম)', sans: 'সান্স (সাধারণ)', arab: 'আরবি' }], ['c2', 'রং', 's', 'sub', { text: 'সাদা/মূল', gold: 'সোনালি', sub: 'হালকা' }],
      ['t3', 'লেখা ৩', 't', ''], ['s3', 'সাইজ', 'r', 0.7], ['f3', 'ফন্ট', 's', 'sans', { serif: 'সেরিফ (শিরোনাম)', sans: 'সান্স (সাধারণ)', arab: 'আরবি' }], ['c3', 'রং', 's', 'gold', { text: 'সাদা/মূল', gold: 'সোনালি', sub: 'হালকা' }],
      ['t4', 'লেখা ৪', 't', ''], ['s4', 'সাইজ', 'r', 0.6], ['f4', 'ফন্ট', 's', 'sans', { serif: 'সেরিফ (শিরোনাম)', sans: 'সান্স (সাধারণ)', arab: 'আরবি' }], ['c4', 'রং', 's', 'text', { text: 'সাদা/মূল', gold: 'সোনালি', sub: 'হালকা' }],
      ['div', 'শিরোনামের পর ডিভাইডার', 'c', true]] },
    camp: { n: 'ক্যাম্পেইন', f: [['kind', 'ট্যাগ', 'i', 'ক্যাম্পেইন'], ['title', 'শিরোনাম', 't', 'শান্তির পথে, দাওয়াহর সাথে'], ['tag', 'স্লোগান', 't', 'এসো ভালো কাজে এগিয়ে আসি'], ['hash', 'হ্যাশট্যাগ', 'i', '#NCDICC #Peace #Dawah #Culture']] }
  };

  var S = { type: 'ayah', theme: 'navy', size: 'sq', vals: {}, bgImg: null, cust: { b1: '#050b22', b2: '#0d2260', gold: '#e3a92e', text: '#ffffff' } };
  try { var sv = JSON.parse(localStorage.getItem('ncdicc_card') || 'null'); if (sv) { S.type = sv.type in TYPES ? sv.type : S.type; S.theme = sv.theme in THEMES ? sv.theme : S.theme; S.size = sv.size in SIZES ? sv.size : S.size; S.vals = sv.vals || {}; if (sv.cust) S.cust = sv.cust; if (sv.foot) $('#foot').value = sv.foot; } } catch (e) {}

  var logo = new Image(); logo.src = '/images/logo-club.png';
  var logoOK = new Promise(function (r) { logo.onload = r; logo.onerror = r; });

  /* ---------- UI ---------- */
  function chips(id, obj, key, label) {
    var el = $(id); el.innerHTML = '';
    Object.keys(obj).forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button';
      if (id === '#themes') { b.className = 'sw' + (S[key] === k ? ' on' : ''); b.style.background = 'linear-gradient(135deg,' + obj[k].bg[0] + ',' + obj[k].bg[1] + ')'; b.title = obj[k].n; }
      else { b.className = 'chip' + (S[key] === k ? ' on' : ''); b.textContent = label(obj[k]); }
      b.onclick = function () { S[key] = k; if (key === 'type') buildFields(); chips(id, obj, key, label); draw(); };
      el.appendChild(b);
    });
  }
  function val(k) { var v = (S.vals[S.type] || {})[k]; return v == null ? '' : v; }
  function buildFields() {
    var box = $('#fields'); box.innerHTML = '';
    S.vals[S.type] = S.vals[S.type] || {};
    TYPES[S.type].f.forEach(function (f) {
      if (S.vals[S.type][f[0]] == null) S.vals[S.type][f[0]] = f[3];
      var kind = f[2], e;
      if (kind === 'c') {
        var lc = document.createElement('label'); lc.style.cssText = 'display:flex;gap:.5rem;align-items:center'; e = document.createElement('input'); e.type = 'checkbox'; e.style.width = 'auto'; e.checked = !!S.vals[S.type][f[0]];
        e.onchange = function () { S.vals[S.type][f[0]] = e.checked; draw(); }; lc.appendChild(e); lc.appendChild(document.createTextNode(' ' + f[1])); box.appendChild(lc); return;
      }
      var l = document.createElement('label'); l.textContent = f[1]; box.appendChild(l);
      if (kind === 'r') { e = document.createElement('input'); e.type = 'range'; e.min = 0.3; e.max = 2.5; e.step = 0.05; e.value = S.vals[S.type][f[0]]; e.oninput = function () { S.vals[S.type][f[0]] = +e.value; draw(); }; }
      else if (kind === 's') { e = document.createElement('select'); Object.keys(f[4]).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = f[4][k]; e.appendChild(o); }); e.value = S.vals[S.type][f[0]]; e.onchange = function () { S.vals[S.type][f[0]] = e.value; draw(); }; }
      else { e = document.createElement(kind === 't' ? 'textarea' : 'input'); e.value = S.vals[S.type][f[0]]; e.oninput = function () { S.vals[S.type][f[0]] = e.value; draw(); }; }
      box.appendChild(e);
    });
  }
  chips('#types', TYPES, 'type', function (t) { return t.n; });
  chips('#themes', THEMES, 'theme');
  chips('#sizes', SIZES, 'size', function (s) { return s[0] + ' (' + s[1] + '×' + s[2] + ')'; });
  buildFields();
  $('#bg').onchange = function (e) { var f = e.target.files[0]; if (!f) { S.bgImg = null; draw(); return; } var im = new Image(); im.onload = function () { S.bgImg = im; draw(); }; im.src = URL.createObjectURL(f); };
  function showCust() { $('#custbox').hidden = S.theme !== 'custom'; }
  var themeEl = $('#themes'); themeEl.addEventListener('click', function () { setTimeout(showCust, 0); }); showCust();
  [['#cb1', 'b1'], ['#cb2', 'b2'], ['#cgd', 'gold'], ['#ctx', 'text']].forEach(function (p) { $(p[0]).value = S.cust[p[1]]; $(p[0]).oninput = function () { S.cust[p[1]] = this.value; draw(); }; });
  ['#hd', '#fr', '#ft'].forEach(function (s) { $(s).onchange = draw; });
  ['#hj', '#gr', '#foot'].forEach(function (s) { $(s).oninput = $(s).onchange = draw; });
  $('#reset').onclick = function () { if (confirm('সব লেখা আগের অবস্থায় ফিরবে?')) { localStorage.removeItem('ncdicc_card'); S.vals = {}; buildFields(); draw(); } };
  $('#dl').onclick = function () {
    draw().then(function () {
      var a = document.createElement('a'); a.download = 'ncdicc-' + S.type + '-' + Date.now() + '.png';
      a.href = cv.toDataURL('image/png'); a.click();
    });
  };

  /* ---------- helpers ---------- */
  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); }
  function dates() {
    var now = new Date(), out = [];
    if ($('#hj').checked) {
      try {
        var d = new Date(now.getTime() - 86400000); // Bangladesh moon-sighting offset (-1)
        var p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Dhaka' }).formatToParts(d), g = {};
        p.forEach(function (x) { g[x.type] = x.value; });
        out.push(bn(g.day) + ' ' + MONTHS[(+g.month - 1 + 12) % 12] + ' ' + bn(g.year.replace(/\D/g, '')) + ' হিজরি');
      } catch (e) {}
    }
    if ($('#gr').checked) {
      try { out.push(new Date().toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' })); } catch (e) {}
    }
    return out.join('  ·  ');
  }
  function font(w, px, fam) { return w + ' ' + Math.round(px) + 'px ' + fam; }
  function wrap(text, maxW, f, rtl) {
    ctx.font = f; ctx.direction = rtl ? 'rtl' : 'ltr';
    var out = [];
    String(text).split('\n').forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = '';
      if (!words.length) { out.push(''); return; }
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }

  /* ---------- background ---------- */
  var patCache = {};
  function pattern(T) {
    var key = T.gold + T.pat; if (patCache[key]) return patCache[key];
    var s = 120, c = document.createElement('canvas'); c.width = c.height = s; var x = c.getContext('2d');
    x.strokeStyle = T.gold; x.globalAlpha = T.pat; x.lineWidth = 1.6;
    function star(cx, cy, r) { x.save(); x.translate(cx, cy); x.beginPath(); x.rect(-r, -r, 2 * r, 2 * r); x.stroke(); x.rotate(Math.PI / 4); x.beginPath(); x.rect(-r, -r, 2 * r, 2 * r); x.stroke(); x.restore(); }
    star(s / 2, s / 2, s * 0.3); star(0, 0, s * 0.3); star(s, 0, s * 0.3); star(0, s, s * 0.3); star(s, s, s * 0.3);
    return (patCache[key] = ctx.createPattern(c, 'repeat'));
  }
  function bg(W, H, T) {
    var g = ctx.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (S.bgImg) {
      var r = Math.max(W / S.bgImg.width, H / S.bgImg.height), w = S.bgImg.width * r, h = S.bgImg.height * r;
      ctx.drawImage(S.bgImg, (W - w) / 2, (H - h) / 2, w, h);
      var o = ctx.createLinearGradient(0, 0, 0, H); o.addColorStop(0, T.bg[0] + 'e6'); o.addColorStop(.5, T.bg[0] + 'b8'); o.addColorStop(1, T.bg[0] + 'f0');
      ctx.fillStyle = o; ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = pattern(T); ctx.fillRect(0, 0, W, H);
    }
    var v = ctx.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .8);
    v.addColorStop(0, 'rgba(255,255,255,' + (T.dark ? .07 : .35) + ')'); v.addColorStop(1, 'rgba(0,0,0,' + (T.dark ? .45 : .12) + ')');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  function frame(W, H, T, k) {
    var a = 26 * k, b = 40 * k;
    ctx.strokeStyle = T.gold; ctx.lineWidth = 3 * k; ctx.strokeRect(a, a, W - 2 * a, H - 2 * a);
    ctx.globalAlpha = .6; ctx.lineWidth = 1.2 * k; ctx.strokeRect(b, b, W - 2 * b, H - 2 * b); ctx.globalAlpha = 1;
    ctx.fillStyle = T.gold;
    [[b, b, 1, 1], [W - b, b, -1, 1], [b, H - b, 1, -1], [W - b, H - b, -1, -1]].forEach(function (c) {
      ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(c[2], c[3]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(38 * k, 0); ctx.lineTo(0, 38 * k); ctx.closePath(); ctx.globalAlpha = .9; ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(0, 0, 54 * k, 0, Math.PI / 2); ctx.lineWidth = 2 * k; ctx.strokeStyle = T.gold; ctx.stroke();
      ctx.restore();
    });
  }
  function divider(cx, y, w, T, k) {
    ctx.save(); ctx.strokeStyle = T.gold; ctx.fillStyle = T.gold; ctx.lineWidth = 1.6 * k;
    var g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, T.gold); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx - 16 * k, y); ctx.moveTo(cx + 16 * k, y); ctx.lineTo(cx + w / 2, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y - 8 * k); ctx.lineTo(cx + 8 * k, y); ctx.lineTo(cx, y + 8 * k); ctx.lineTo(cx - 8 * k, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* ---------- text block layout ---------- */
  // block: {t, fam, w, size, color, lh, rtl, minSize, maxLines, gapAfter, caps}
  function layout(blocks, maxW, maxH) {
    var scale = 1, res;
    for (var it = 0; it < 40; it++) {
      var total = 0; res = [];
      blocks.forEach(function (b) {
        if (b.gap != null) { res.push({ gap: b.gap * scale }); total += b.gap * scale; return; }
        if (b.rule) { res.push({ rule: 1, h: 28 * scale }); total += 28 * scale; return; }
        var size = b.size * scale, lines, f;
        for (var j = 0; j < 30; j++) {
          f = font(b.w, size, b.fam); lines = wrap(b.t, maxW - (b.pad || 0), f, b.rtl);
          var w = 0; lines.forEach(function (l) { w = Math.max(w, ctx.measureText(l).width); });
          if ((!b.maxLines || lines.length <= b.maxLines) && size >= (b.min || 14) * 0.6) break;
          if (size <= (b.min || 14) * 0.6) break;
          size *= .94;
        }
        var h = lines.length * size * b.lh + (b.after || 0) * scale;
        res.push({ b: b, lines: lines, size: size, f: f, h: h }); total += h;
      });
      if (total <= maxH) return { items: res, total: total };
      scale *= .94;
    }
    return { items: res, total: total };
  }
  function paint(L, cx, top, areaH, T, k, vcenter) {
    var y = top + (vcenter ? Math.max(0, (areaH - L.total) / 2) : 0);
    L.items.forEach(function (it) {
      if (it.gap != null) { y += it.gap; return; }
      if (it.rule) { divider(cx, y + it.h / 2, 300 * k, T, k); y += it.h; return; }
      var b = it.b; ctx.font = it.f; ctx.direction = b.rtl ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = b.color; ctx.shadowColor = T.dark ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.5)'; ctx.shadowBlur = b.shadow ? 10 * k : 0; ctx.shadowOffsetY = b.shadow ? 3 * k : 0;
      var lh = it.size * b.lh;
      it.lines.forEach(function (l, i) { ctx.fillText(l, cx, y + i * lh + lh * 0.78); });
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      y += it.h;
    });
  }
  function pill(text, cx, y, T, k, px) {
    ctx.font = font(700, px * k, SANS); ctx.direction = 'ltr';
    var w = ctx.measureText(text).width + 56 * k, h = px * k * 1.9, x = cx - w / 2;
    ctx.fillStyle = T.gold; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = T.dark ? '#08122e' : '#fff8e1'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, y + h / 2 + 1 * k);
    return h;
  }

  /* ---------- builders per type ---------- */
  function build(T, k) {
    var v = val, B = [], C = T.text, SU = T.sub, G = T.gold2;
    var G1 = function (n) { return { gap: n * k }; };
    var tag = v('kind');
    switch (S.type) {
      case 'ayah':
        if (v('ar')) B.push({ t: v('ar'), fam: ARAB, w: 700, size: 74 * k, color: G, lh: 1.75, rtl: 1, min: 30 * k, shadow: 1 }, G1(18), { rule: 1 }, G1(14));
        B.push({ t: v('bn'), fam: SERIF, w: 700, size: 52 * k, color: C, lh: 1.5, min: 22 * k, shadow: 1 }, G1(22));
        if (v('ref')) B.push({ t: v('ref'), fam: SANS, w: 600, size: 32 * k, color: T.gold, lh: 1.3, min: 16 * k });
        break;
      case 'notice':
        B.push({ t: v('title'), fam: SERIF, w: 800, size: 78 * k, color: C, lh: 1.35, maxLines: 4, min: 28 * k, shadow: 1 });
        if (v('sub')) B.push(G1(10), { t: v('sub'), fam: SANS, w: 500, size: 36 * k, color: SU, lh: 1.4, min: 18 * k, maxLines: 3 });
        B.push(G1(16), { rule: 1 }, G1(10));
        [['date', 'তারিখ'], ['time', 'সময়'], ['venue', 'স্থান']].forEach(function (p) {
          if (v(p[0])) B.push({ t: p[1] + ' : ' + v(p[0]), fam: SANS, w: 600, size: 40 * k, color: C, lh: 1.55, min: 20 * k, maxLines: 2 });
        });
        if (v('extra')) B.push(G1(12), { t: v('extra'), fam: SANS, w: 500, size: 30 * k, color: T.gold, lh: 1.4, min: 16 * k, maxLines: 2 });
        break;
      case 'quote':
        B.push({ t: '“', fam: SERIF, w: 800, size: 160 * k, color: T.gold, lh: .7, min: 60 * k, after: 20 * k });
        B.push({ t: v('text'), fam: SERIF, w: 700, size: 60 * k, color: C, lh: 1.5, min: 24 * k, shadow: 1 }, G1(24), { rule: 1 }, G1(10));
        if (v('by')) B.push({ t: v('by'), fam: SANS, w: 600, size: 34 * k, color: T.gold, lh: 1.3, min: 16 * k });
        break;
      case 'quiz':
        B.push({ t: v('q'), fam: SERIF, w: 800, size: 64 * k, color: C, lh: 1.45, min: 24 * k, maxLines: 5, shadow: 1 }, G1(20), { rule: 1 }, G1(8));
        [['a', 'ক'], ['b', 'খ'], ['c', 'গ'], ['d', 'ঘ']].forEach(function (p) { if (v(p[0])) B.push({ t: p[1] + ')  ' + v(p[0]), fam: SANS, w: 600, size: 42 * k, color: C, lh: 1.55, min: 20 * k, maxLines: 2 }); });
        if (v('note')) B.push(G1(14), { t: v('note'), fam: SANS, w: 500, size: 30 * k, color: T.gold, lh: 1.4, min: 16 * k, maxLines: 2 });
        break;
      case 'greet':
        if (v('ar')) B.push({ t: v('ar'), fam: ARAB, w: 700, size: 70 * k, color: G, lh: 1.7, rtl: 1, min: 30 * k, shadow: 1 }, G1(14));
        B.push({ t: v('title'), fam: SERIF, w: 800, size: 120 * k, color: C, lh: 1.3, maxLines: 3, min: 40 * k, shadow: 1 }, G1(12), { rule: 1 }, G1(10));
        if (v('msg')) B.push({ t: v('msg'), fam: SANS, w: 500, size: 40 * k, color: SU, lh: 1.5, min: 18 * k, maxLines: 4 });
        if (v('from')) B.push(G1(18), { t: v('from'), fam: SANS, w: 700, size: 32 * k, color: T.gold, lh: 1.4, min: 16 * k, maxLines: 2 });
        break;
      case 'jumah':
        if (v('ar')) B.push({ t: v('ar'), fam: ARAB, w: 700, size: 92 * k, color: G, lh: 1.7, rtl: 1, min: 34 * k, shadow: 1 }, G1(10));
        B.push({ t: v('title'), fam: SERIF, w: 800, size: 124 * k, color: C, lh: 1.3, maxLines: 3, min: 40 * k, shadow: 1 }, G1(12), { rule: 1 }, G1(10));
        if (v('msg')) B.push({ t: v('msg'), fam: SANS, w: 500, size: 42 * k, color: SU, lh: 1.55, min: 18 * k, maxLines: 5 });
        if (v('time')) B.push(G1(14), { t: 'জামাত : ' + v('time'), fam: SANS, w: 700, size: 40 * k, color: T.gold, lh: 1.5, min: 18 * k, maxLines: 2 });
        if (v('venue')) B.push({ t: 'স্থান : ' + v('venue'), fam: SANS, w: 600, size: 36 * k, color: C, lh: 1.5, min: 18 * k, maxLines: 2 });
        if (v('from')) B.push(G1(16), { t: v('from'), fam: SANS, w: 700, size: 30 * k, color: T.gold, lh: 1.4, min: 16 * k, maxLines: 2 });
        break;
      case 'custom':
        for (var i = 1; i <= 4; i++) {
          var tx = v('t' + i); if (!tx) continue;
          var fam = { serif: SERIF, sans: SANS, arab: ARAB }[v('f' + i)] || SANS, col = { text: C, gold: T.gold2, sub: SU }[v('c' + i)] || C, sz = (+v('s' + i) || 1) * 72 * k;
          B.push({ t: tx, fam: fam, w: fam === SANS ? 600 : 800, size: sz, color: col, lh: fam === ARAB ? 1.7 : 1.4, rtl: fam === ARAB, min: 14 * k, shadow: i === 1 }, G1(12));
          if (i === 1 && v('div')) B.push({ rule: 1 }, G1(6));
        }
        break;
      case 'camp':
        B.push({ t: v('title'), fam: SERIF, w: 800, size: 96 * k, color: C, lh: 1.35, maxLines: 4, min: 32 * k, shadow: 1 }, G1(14), { rule: 1 }, G1(12));
        if (v('tag')) B.push({ t: v('tag'), fam: SANS, w: 500, size: 42 * k, color: SU, lh: 1.5, min: 18 * k, maxLines: 3 });
        if (v('hash')) B.push(G1(20), { t: v('hash'), fam: SANS, w: 700, size: 32 * k, color: T.gold, lh: 1.4, min: 16 * k, maxLines: 2 });
        break;
    }
    return { blocks: B, tag: tag };
  }

  /* ---------- main draw ---------- */
  var busy = null;
  function load() {
    var jobs = [logoOK];
    ['700 40px Amiri', '700 40px "Noto Serif Bengali"', '800 40px "Noto Serif Bengali"', '400 30px "Hind Siliguri"', '500 30px "Hind Siliguri"', '600 30px "Hind Siliguri"', '700 30px "Hind Siliguri"'].forEach(function (f) {
      jobs.push(document.fonts.load(f, 'আাب').catch(function () {}));
    });
    return Promise.all(jobs);
  }
  function draw() {
    return (busy = load().then(function () {
      var dim = SIZES[S.size], W = dim[1], H = dim[2], T = THEMES[S.theme];
      if (S.theme === 'custom') {
        var c = S.cust, lum = function (x) { var n = parseInt(x.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
        var mix = function (a, b, t) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = function (s) { return Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); }; return '#' + ((1 << 24) + (m(16) << 16) + (m(8) << 8) + m(0)).toString(16).slice(1); };
        T = { n: 'কাস্টম', bg: [c.b1, c.b2], gold: c.gold, gold2: mix(c.gold, '#ffffff', 0.35), text: c.text, sub: mix(c.text, c.b2, 0.3), pat: 0.07, dark: lum(c.b1) < 0.5 ? 1 : 0 };
      }
      var showHd = $('#hd').checked, showFr = $('#fr').checked, showFt = $('#ft').checked;
      cv.width = W; cv.height = H;
      var base = Math.min(W, H), k = Math.max(base / 1080, .62), wide = W / H > 1.5, tall = H / W > 1.5;
      bg(W, H, T); if (showFr) frame(W, H, T, Math.max(k, .8));
      var cx = W / 2, padX = 110 * Math.max(k, .8);

      // header
      var headBottom, top = 78 * k, d = (wide ? 84 : 124) * k;
      if (wide) { top = 62 * k; }
      if (showHd) {
      ctx.save(); ctx.shadowColor = T.gold; ctx.shadowBlur = 28 * k;
      ctx.beginPath(); ctx.arc(cx, top + d / 2, d / 2 + 6 * k, 0, 7); ctx.fillStyle = T.gold; ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, top + d / 2, d / 2, 0, 7); ctx.clip();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - d / 2, top, d, d);
      if (logo.naturalWidth) ctx.drawImage(logo, cx - d / 2, top, d, d); ctx.restore();
      var y = top + d + 16 * k;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.direction = 'ltr';
      ctx.font = font(800, 34 * k, SERIF); ctx.fillStyle = T.text; ctx.fillText('ইসলামিক কালচারাল ক্লাব', cx, y + 30 * k);
      ctx.font = font(500, 22 * k, SANS); ctx.fillStyle = T.sub; ctx.fillText('নৌবাহিনী কলেজ, ঢাকা', cx, y + 62 * k);
      headBottom = y + 70 * k;
      } else headBottom = 62 * k;

      // footer
      var fy = H - 66 * Math.max(k, .8);
      var footTop;
      if (showFt) {
      ctx.font = font(600, 24 * k, SANS); ctx.fillStyle = T.gold; ctx.direction = 'ltr'; ctx.textAlign = 'center';
      var foot = $('#foot').value.trim(); if (foot) ctx.fillText(foot, cx, fy);
      var ds = dates(); if (ds) { ctx.font = font(500, 24 * k, SANS); ctx.fillStyle = T.sub; ctx.fillText(ds, cx, fy - (foot ? 36 * k : 0)); }
      footTop = fy - ((ds && foot) ? 36 * k : 0) - 40 * k;
      divider(cx, footTop, 360 * k, T, k);
      } else footTop = H - 90 * Math.max(k, .8);

      // body
      var B = build(T, k), by = headBottom + 12 * k, bh = footTop - 30 * k - by;
      var tagH = 0;
      if (B.tag) { tagH = pill(B.tag, cx, by + 6 * k, T, k, 26) + 22 * k; }
      var L = layout(B.blocks, W - 2 * padX, bh - tagH);
      paint(L, cx, by + tagH, bh - tagH, T, k, true);

      try { localStorage.setItem('ncdicc_card', JSON.stringify({ type: S.type, theme: S.theme, size: S.size, vals: S.vals, cust: S.cust, foot: $('#foot').value })); } catch (e) {}
    }));
  }
  window.__cardReady = function () { return draw(); };
  draw();
})();
