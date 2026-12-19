/* NCDICC — small vanilla JS: nav, reveal, filters, paging, lightbox, tabs, prayer times */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var bn = function (s) { return String(s).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); };

  /* top progress bar + back-to-top */
  var bar = $('#progress'), top = document.createElement('button');
  top.className = 'to-top'; top.type = 'button'; top.setAttribute('aria-label', 'উপরে যান'); top.textContent = '↑'; document.body.appendChild(top);
  top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  var tick = false;
  window.addEventListener('scroll', function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      var h = document.documentElement.scrollHeight - innerHeight, y = scrollY;
      if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
      top.classList.toggle('show', y > 700); tick = false;
    });
  }, { passive: true });

  /* count-up for stats */
  var counts = $$('[data-count]');
  if (counts.length && 'IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; co.unobserve(e.target);
        var el = e.target, n = +el.getAttribute('data-count'), t0 = null;
        if (!n || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        (function step(ts) { t0 = t0 || ts; var k = Math.min(1, (ts - t0) / 1200), v = Math.round(n * (1 - Math.pow(1 - k, 3))); el.textContent = bn(v); if (k < 1) requestAnimationFrame(step); })(performance.now());
      });
    }, { threshold: .6 });
    counts.forEach(function (c) { co.observe(c); });
  }

  /* header shadow, image fade-in, card stagger */
  var hd = $('.site-header');
  var onS = function () { if (hd) hd.classList.toggle('scrolled', scrollY > 10); }; onS(); window.addEventListener('scroll', onS, { passive: true });
  $$('img').forEach(function (im) {
    var ok = function () { im.classList.add('is-loaded'); };
    if (im.complete && im.naturalWidth) ok(); else { im.addEventListener('load', ok); im.addEventListener('error', ok); }
  });
  setTimeout(function () { $$('img').forEach(function (im) { im.classList.add('is-loaded'); }); }, 4000);
  $$('.grid, .member-grid, .mentor-grid, .obj-grid').forEach(function (g) { $$('.reveal', g).forEach(function (el, i) { el.style.setProperty('--d', ((i % 3) * 0.09) + 's'); }); });

  /* ajax forms (contact / newsletter / write): send in the background, no page jump */
  [].forEach.call(document.querySelectorAll('form[data-ajax]'), function (form) {
    if (!window.fetch) return;
    var msg = $('.form-msg', form), btn = $('button[type=submit]', form), okText = form.getAttribute('data-ok') || '✔ ধন্যবাদ! আপনার তথ্য পাঠানো হয়েছে। আমরা শীঘ্রই যোগাযোগ করব ইনশাআল্লাহ।';
    form.addEventListener('submit', function (e) {
      e.preventDefault(); btn.disabled = true; var old = btn.textContent; btn.textContent = 'পাঠানো হচ্ছে…';
      var fd = new FormData(form), body = new URLSearchParams(fd).toString(), sheet = form.getAttribute('data-sheet'), jobs = [], okAny = false;
      jobs.push(fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body }).then(function (r) { if (r.ok) okAny = true; }).catch(function () {}));
      if (sheet) {
        var obj = {}; fd.forEach(function (v, k) { if (k !== 'bot-field' && k !== 'form-name') obj[k] = v; }); obj.formtype = form.getAttribute('data-type') || 'contact';
        jobs.push(fetch(sheet, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(obj) }).then(function () { okAny = true; }).catch(function () {}));
      }
      Promise.all(jobs)
        .then(function () { if (!okAny) throw new Error('fail'); msg.className = 'form-msg ok'; msg.textContent = okText; msg.hidden = false; form.reset(); })
        .catch(function () { msg.className = 'form-msg err'; msg.textContent = 'দুঃখিত, পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা সরাসরি ফেসবুক পেজে মেসেজ দিন।'; msg.hidden = false; })
        .then(function () { btn.disabled = false; btn.textContent = old; if (!form.hasAttribute('data-quiet')) msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    });
  });

  /* dropdown menu (desktop tap) */
  [].forEach.call(document.querySelectorAll('.dd-b'), function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); var d = b.parentNode, o = d.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  });
  document.addEventListener('click', function () { [].forEach.call(document.querySelectorAll('.dd.open'), function (d) { d.classList.remove('open'); }); });

  /* notices: expiry + dismiss + popup */
  (function () {
    var now = Date.now(), seen = {}; try { seen = JSON.parse(localStorage.getItem('ncdicc_notice') || '{}'); } catch (e) {}
    var mark = function (id) { seen[id] = 1; try { localStorage.setItem('ncdicc_notice', JSON.stringify(seen)); } catch (e) {} };
    [].forEach.call(document.querySelectorAll('[data-nid]'), function (el) {
      var s = el.getAttribute('data-start'), en = el.getAttribute('data-end'), id = el.getAttribute('data-nid');
      if ((s && now < Date.parse(s)) || (en && now > Date.parse(en) + 86399000)) { el.remove(); return; }
      if (seen[id] && el.hasAttribute('data-once')) { el.remove(); return; }
      var x = el.querySelector('[data-close]'); if (x) x.addEventListener('click', function () { mark(id); el.classList.add('out'); setTimeout(function () { el.remove(); }, 350); });
      if (el.classList.contains('npop')) { setTimeout(function () { el.classList.add('show'); }, 3800); el.addEventListener('click', function (e) { if (e.target === el) { mark(id); el.classList.remove('show'); } }); }
    });
  })();

  /* mobile nav */
  var tg = $('.nav-toggle'), nav = $('#nav');
  if (tg && nav) {
    tg.addEventListener('click', function () {
      var o = nav.classList.toggle('open');
      tg.setAttribute('aria-expanded', o); tg.setAttribute('aria-label', o ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন');
    });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') { nav.classList.remove('open'); tg.setAttribute('aria-expanded', false); } });
  }

  /* scroll reveal */
  var rv = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* filter + search + "show more" for card grids */
  function grid(id, searchId) {
    var g = document.getElementById(id); if (!g) return;
    var cards = $$('.card', g), per = parseInt(g.getAttribute('data-page'), 10) || 9, shown = per, cat = '', q = '';
    var btn = $('[data-more="' + id + '"]'), none = $('#no-result');
    function render() {
      var match = cards.filter(function (c) {
        var okc = !cat || c.getAttribute('data-cat') === cat;
        var okq = !q || (c.getAttribute('data-text') || c.textContent).toLowerCase().indexOf(q) > -1;
        return okc && okq;
      });
      cards.forEach(function (c) { c.setAttribute('data-hide', ''); });
      match.slice(0, shown).forEach(function (c) { c.removeAttribute('data-hide'); c.classList.add('in'); });
      if (btn) btn.hidden = match.length <= shown;
      if (none) none.hidden = match.length > 0;
    }
    $$('.filters .chip-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.filters .chip-btn').forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active');
        cat = b.getAttribute('data-filter'); shown = per; render();
      });
    });
    var pc = decodeURIComponent((/[?&]cat=([^&]+)/.exec(location.search) || [])[1] || '');
    if (pc) { cat = pc; $$('.filters .chip-btn').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-filter') === pc); }); }
    var s = searchId && document.getElementById(searchId);
    if (s) s.addEventListener('input', function () { q = s.value.trim().toLowerCase(); shown = per; render(); });
    if (btn) btn.addEventListener('click', function () { shown += per; render(); });
    render();
  }
  grid('post-grid', 'post-search'); grid('act-grid');

  /* panel session tabs */
  var tabs = $$('.tab'), secs = $$('.panel-session');
  if (tabs.length) {
    var show = function (s) {
      tabs.forEach(function (t) { var on = t.getAttribute('data-session') === s; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
      secs.forEach(function (p) { p.classList.toggle('show', p.getAttribute('data-session') === s); });
      $$('.member', $('.panel-session.show')).forEach(function (m) { m.classList.add('in'); });
    };
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-session')); history.replaceState(null, '', '#' + t.getAttribute('data-session')); }); });
    var h = decodeURIComponent(location.hash.slice(1));
    show(tabs.some(function (t) { return t.getAttribute('data-session') === h; }) ? h : tabs[0].getAttribute('data-session'));
  }

  /* lightbox */
  var links = $$('a[data-lightbox]');
  if (links.length) {
    var lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button class="x" aria-label="বন্ধ করুন">×</button><button class="p" aria-label="আগের ছবি">‹</button><button class="n" aria-label="পরের ছবি">›</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(lb);
    var li = $('img', lb), cap = $('figcaption', lb), cur = 0, list = links;
    var open = function (i) {
      cur = (i + list.length) % list.length; var a = list[cur];
      li.src = a.getAttribute('href'); li.alt = a.getAttribute('data-caption') || '';
      var l = a.getAttribute('data-link');
      cap.innerHTML = ''; cap.appendChild(document.createTextNode(a.getAttribute('data-caption') || ''));
      if (l) { var x = document.createElement('a'); x.href = l; x.textContent = ' — কার্যক্রম দেখুন →'; cap.appendChild(x); }
      lb.classList.add('open'); document.body.style.overflow = 'hidden';
    };
    var close = function () { lb.classList.remove('open'); document.body.style.overflow = ''; };
    links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i); }); });
    $('.x', lb).onclick = close; $('.p', lb).onclick = function () { open(cur - 1); }; $('.n', lb).onclick = function () { open(cur + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') open(cur - 1); if (e.key === 'ArrowRight') open(cur + 1); });
  }

  /* copy link */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = b.getAttribute('data-copy'), done = function () { var t = b.textContent; b.textContent = 'কপি হয়েছে ✓'; setTimeout(function () { b.textContent = t; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(done); else { var i = document.createElement('input'); i.value = u; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); done(); }
    });
  });

  /* contact: preselect subject from ?subject= */
  var sub = $('#subject'); if (sub) { var m = /[?&]subject=([a-z]+)/.exec(location.search); if (m) sub.value = m[1]; }

  /* mobile bottom bar "আরও" opens the full menu */
  var more = $('.bn-more');
  if (more && tg && nav) more.addEventListener('click', function () { tg.click(); });

  /* instant-feel navigation: prefetch a page when the finger/mouse gets near */
  var seen = {};
  var pre = function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target || a.origin !== location.origin || seen[a.href] || a.hash && a.pathname === location.pathname) return;
    seen[a.href] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l);
  };
  document.addEventListener('mouseover', pre, { passive: true }); document.addEventListener('touchstart', pre, { passive: true });

  /* ── Dhaka prayer times + Hijri welcome card (calculated in the browser: no API, always on time) ── */
  var TZ = 'Asia/Dhaka', pr = $('#prayer'), hc = $('#hijri-card');
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var dhakaYMD = function (d) { var s = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-'); return [+s[0], +s[1], +s[2]]; };
  var clock = function (d) { var s = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d).split(':'), h = +s[0]; return bn((h % 12 || 12) + ':' + s[1]) + ' ' + (h >= 12 ? 'PM' : 'AM'); };
  var left = function (ms) { var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); m = m % 60; return (h ? bn(h) + ' ঘণ্টা ' : '') + bn(m) + ' মিনিট'; };
  var HM = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
  var HA = ['مُحَرَّم', 'صَفَر', 'رَبِيع الأوّل', 'رَبِيع الآخِر', 'جُمَادى الأولى', 'جُمَادى الآخرة', 'رَجَب', 'شَعْبان', 'رَمَضان', 'شَوّال', 'ذو القَعدة', 'ذو الحِجّة'];
  var DAYS = [['ফজর', 'fajr'], ['সূর্যোদয়', 'sunrise'], ['যোহর', 'dhuhr'], ['আসর', 'asr'], ['মাগরিব', 'maghrib'], ['এশা', 'isha']];

  function timesFor(ymd, off, madhab) {
    var A = window.adhan; if (!A) return null;
    var c = new A.Coordinates(23.8103, 90.4125), prm = A.CalculationMethod.Karachi();
    prm.madhab = madhab === 'shafi' ? A.Madhab.Shafi : A.Madhab.Hanafi;
    var t = new A.PrayerTimes(c, new Date(ymd[0], ymd[1] - 1, ymd[2]), prm), add = function (d, m) { return new Date(d.getTime() + m * 60000); };
    return { fajr: add(t.fajr, off[0]), sunrise: t.sunrise, dhuhr: add(t.dhuhr, off[1]), asr: add(t.asr, off[2]), maghrib: add(t.maghrib, off[3]), isha: add(t.isha, off[4]) };
  }
  function state() {
    var off = (pr.getAttribute('data-off') || '0,0,0,0,0').split(',').map(Number), mad = pr.getAttribute('data-madhab') || 'hanafi';
    var now = new Date(), y = dhakaYMD(now), day = function (k) { var d = new Date(Date.UTC(y[0], y[1] - 1, y[2] + k)); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
    var T = timesFor(y, off, mad), Y = timesFor(day(-1), off, mad), N = timesFor(day(1), off, mad); if (!T) return null;
    var n = +now, cur, from, to, nx, nxAt, MAK = 15 * 60000;
    if (n < +T.fajr) { cur = 'isha'; from = Y.isha; to = T.fajr; nx = 'fajr'; nxAt = T.fajr; }
    else if (n < +T.sunrise) { cur = 'fajr'; from = T.fajr; to = T.sunrise; nx = 'sunrise'; nxAt = T.sunrise; }
    else if (n < +T.sunrise + MAK) { cur = 'sunrise'; from = T.sunrise; to = new Date(+T.sunrise + MAK); nx = 'duha'; nxAt = to; }
    else if (n < +T.dhuhr) { cur = 'duha'; from = new Date(+T.sunrise + MAK); to = T.dhuhr; nx = 'dhuhr'; nxAt = T.dhuhr; }
    else if (n < +T.asr) { cur = 'dhuhr'; from = T.dhuhr; to = T.asr; nx = 'asr'; nxAt = T.asr; }
    else if (n < +T.maghrib) { cur = 'asr'; from = T.asr; to = T.maghrib; nx = 'maghrib'; nxAt = T.maghrib; }
    else if (n < +T.isha) { cur = 'maghrib'; from = T.maghrib; to = T.isha; nx = 'isha'; nxAt = T.isha; }
    else { cur = 'isha'; from = T.isha; to = N.fajr; nx = 'fajr'; nxAt = N.fajr; }
    return { T: T, now: now, n: n, cur: cur, from: from, to: to, next: nx, nextAt: nxAt, fri: new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(now) === 'Fri' };
  }
  function nameOf(k, fri) { if (k === 'sunrise') return 'সূর্যোদয় (নামাজ মাকরূহ সময়)'; if (k === 'duha') return 'ইশরাক/চাশতের সময় (নফল)'; if (k === 'dhuhr' && fri) return 'জুমআ / যোহর'; for (var i = 0; i < DAYS.length; i++) if (DAYS[i][1] === k) return DAYS[i][0]; return ''; }

  function paintPrayer() {
    var s = state(); if (!s) { if (pr) pr.style.display = 'none'; return; }
    if (pr) {
      $('#prayer-list').innerHTML = DAYS.map(function (d) {
        return '<div' + (d[1] === s.cur ? ' class="active"' : '') + '><b>' + (d[1] === 'dhuhr' && s.fri ? 'জুমআ' : d[0]) + '</b><span>' + clock(s.T[d[1]]) + '</span></div>';
      }).join('');
      var fard = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].indexOf(s.cur) > -1;
      $('#pn-label').textContent = fard ? 'চলমান ওয়াক্ত' : 'এখন'; $('#pn-name').textContent = nameOf(s.cur, s.fri);
      $('#pn-left').textContent = (fard ? 'ওয়াক্ত শেষ হতে বাকি ' : (s.cur === 'duha' ? 'যোহরের ওয়াক্ত শুরু হতে বাকি ' : 'মাকরূহ সময় শেষ হতে বাকি ')) + left(s.to - s.n);
      var nxEl = $('#pn-next'); if (nxEl) nxEl.textContent = 'পরবর্তী: ' + (s.next === 'duha' ? 'ইশরাক/চাশত' : s.next === 'sunrise' ? 'সূর্যোদয়' : nameOf(s.next, s.fri)) + ' · ' + clock(s.nextAt) + ' (আর ' + left(s.nextAt - s.n) + ')';
      $('#pn-fill').style.transform = 'scaleX(' + Math.min(1, Math.max(0, (s.n - s.from) / (s.to - s.from))) + ')';
    }
    var nowEl = $('#hj-now'); if (nowEl) nowEl.innerHTML = (['fajr','dhuhr','asr','maghrib','isha'].indexOf(s.cur) > -1) ? '<span class="dot"></span>এখন ' + nameOf(s.cur, s.fri) + ' এর ওয়াক্ত' : '<span class="dot idle"></span>এখন ' + nameOf(s.cur, s.fri);
  }
  function paintHijri() {
    if (!hc) return;
    var off = +hc.getAttribute('data-hijri-offset') || 0, now = new Date(), d = new Date(now.getTime() + off * 86400000), parts = {};
    try {
      new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: TZ }).formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) { hc.style.display = 'none'; return; }
    var day = +parts.day, mon = +parts.month, yr = parts.year.replace(/\D/g, '');
    $('#hj-day').textContent = bn(day); $('#hj-month').textContent = HM[mon - 1]; $('#hj-month-ar').textContent = HA[mon - 1]; $('#hj-year').textContent = bn(yr) + ' হিজরি';
    $('#hj-greg').textContent = new Intl.DateTimeFormat('bn-BD', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }).format(now);
    var fri = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(now) === 'Fri', g = $('#hj-greet');
    g.textContent = mon === 9 ? 'রমজান মুবারক 🌙' : (mon === 10 && day <= 3) ? 'ঈদ মুবারক 🌙' : (mon === 12 && day >= 10 && day <= 13) ? 'ঈদুল আযহা মুবারক 🌙' : fri ? 'জুমআ মুবারক 🕌' : 'আসসালামু আলাইকুম · স্বাগতম';
    var pd = $('#prayer-date'); if (pd) pd.textContent = bn(day) + ' ' + HM[mon - 1] + ' ' + bn(yr);
  }
  var hw = $('#hd-welcome');
  function paintHeader() {
    if (!hw) return;
    var off = +hw.getAttribute('data-hijri-offset') || 0, now = new Date(), d = new Date(now.getTime() + off * 86400000), parts = {};
    try { new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: TZ }).formatToParts(d).forEach(function (p) { parts[p.type] = p.value; }); } catch (e) { hw.style.display = 'none'; return; }
    var day = +parts.day, mon = +parts.month, yr = parts.year.replace(/\D/g, '');
    var wd = new Intl.DateTimeFormat('bn-BD', { weekday: 'long', timeZone: TZ }).format(now);
    $('#hw-date').textContent = bn(day) + ' ' + HM[mon - 1] + ' ' + bn(yr) + ' হিজরি · ' + wd;
  }
  if (hw) { var goH = function () { paintHeader(); }; goH(); }
  if (pr || hc) {
    var go = function () { paintHijri(); paintPrayer(); setInterval(paintPrayer, 20000); };
    if (window.adhan) go(); else window.addEventListener('load', function () { window.adhan ? go() : paintHijri(); });
  }
})();
