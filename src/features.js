/* NCDICC extra features: daily ayah, Islamic calendar, Ramadan countdown, dua library */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var TZ = 'Asia/Dhaka', D = '০১২৩৪৫৬৭৮৯';
  var bn = function (x) { return String(x).replace(/\d/g, function (d) { return D[d]; }); };
  var HM = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
  var GM = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  var WD = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি'];
  var root = $('[data-feat]'); var OFF = 0; var offEl = $('[data-hijri-offset]'); if (offEl) OFF = +offEl.getAttribute('data-hijri-offset') || 0;

  function dhakaYMD(d) { var s = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-'); return [+s[0], +s[1], +s[2]]; }
  function hijriOf(utcDate) { /* utcDate = Date at noon UTC of a civil day */
    var p = {}; try { new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(+utcDate + OFF * 86400000)).forEach(function (x) { p[x.type] = x.value; }); } catch (e) { return null; }
    return { d: +p.day, m: +p.month, y: parseInt(p.year, 10) };
  }
  var civil = function (y, m, d) { return new Date(Date.UTC(y, m - 1, d, 12)); };
  var today = function () { var t = dhakaYMD(new Date()); return civil(t[0], t[1], t[2]); };
  var add = function (d, n) { return new Date(+d + n * 86400000); };

  /* ---------- daily ayah / dua ---------- */
  var box = $('#daily-ayah');
  if (box) {
    var list = JSON.parse($('#ayah-data').textContent), t = today();
    var idx = Math.floor(+t / 86400000) % list.length, a = list[idx];
    $('.da-ar', box).textContent = a.ar; $('.da-bn', box).textContent = a.bn; $('.da-ref', box).textContent = a.ref;
    var nx = $('.da-next', box); if (nx) nx.addEventListener('click', function () { idx = (idx + 1) % list.length; a = list[idx]; $('.da-ar', box).textContent = a.ar; $('.da-bn', box).textContent = a.bn; $('.da-ref', box).textContent = a.ref; box.classList.remove('flip'); void box.offsetWidth; box.classList.add('flip'); });
    var cp = $('.da-copy', box); if (cp) cp.addEventListener('click', function () { var s = a.ar + '\n' + a.bn + '\n— ' + a.ref; (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { cp.textContent = 'কপি হয়েছে ✔'; setTimeout(function () { cp.textContent = 'কপি'; }, 1600); }, function () { }); });
  }

  /* ---------- calendar ---------- */
  var cal = $('#cal-grid');
  if (cal) {
    var T0 = today(), H0 = hijriOf(T0), first = add(T0, -(H0.d - 1));
    var EV = [[1, 1, 'হিজরি নববর্ষ'], [10, 1, 'আশুরা'], [12, 3, 'ঈদে মিলাদুন্নবী (ﷺ)'], [27, 7, 'শবে মিরাজ'], [15, 8, 'শবে বরাত'], [1, 9, 'রমজান শুরু'], [27, 9, 'শবে কদর (প্রচলিত)'], [1, 10, 'ঈদুল ফিতর'], [9, 12, 'আরাফার দিন'], [10, 12, 'ঈদুল আযহা']];
    var evOn = function (h) { for (var i = 0; i < EV.length; i++) if (EV[i][0] === h.d && EV[i][1] === h.m) return EV[i][2]; return ''; };
    var render = function () {
      var hv = hijriOf(first), cells = '', n = 0, dow = first.getUTCDay(), i;
      for (i = 0; i < dow; i++) cells += '<i class="cal-e"></i>';
      for (i = 0; i < 31; i++) { var cd = add(first, i), h2 = hijriOf(cd); if (!h2 || h2.m !== hv.m) break; n++; var e = evOn(h2), isT = +cd === +T0;
        cells += '<div class="cal-c' + (isT ? ' today' : '') + (e ? ' ev' : '') + (cd.getUTCDay() === 5 ? ' fri' : '') + '"' + (e ? ' title="' + e + '"' : '') + '><b>' + bn(h2.d) + '</b><span>' + bn(cd.getUTCDate()) + ' ' + GM[cd.getUTCMonth()].slice(0, 3) + '</span>' + (e ? '<em>' + e + '</em>' : '') + '</div>'; }
      var last = add(first, n - 1);
      $('#cal-title').textContent = HM[hv.m - 1] + ' ' + bn(hv.y) + ' হিজরি';
      $('#cal-sub').textContent = bn(first.getUTCDate()) + ' ' + GM[first.getUTCMonth()] + ' – ' + bn(last.getUTCDate()) + ' ' + GM[last.getUTCMonth()] + ' ' + bn(last.getUTCFullYear()) + ' (গ্রেগরিয়ান)';
      $('#cal-grid').innerHTML = WD.map(function (w, k) { return '<u' + (k === 5 ? ' class="fri"' : '') + '>' + w + '</u>'; }).join('') + cells;
    };
    var step = function (k) {
      if (k > 0) { var c = add(first, 28); while (hijriOf(c).d !== 1) c = add(c, 1); first = c; }
      else { var p = hijriOf(add(first, -1)); first = add(first, -p.d); }
      render();
    };
    $('#cal-prev').addEventListener('click', function () { step(-1); }); $('#cal-next').addEventListener('click', function () { step(1); });
    $('#cal-today').addEventListener('click', function () { first = add(T0, -(H0.d - 1)); render(); });
    render();

    /* upcoming events */
    var up = [], k, j;
    for (j = 0; j < 400; j++) { var dd = add(T0, j), hh = hijriOf(dd); if (!hh) break; var en = evOn(hh); if (en) up.push({ n: en, d: dd, h: hh, left: j }); }
    $('#cal-up').innerHTML = up.slice(0, 6).map(function (u) { return '<li><div><b>' + u.n + '</b><span>' + bn(u.h.d) + ' ' + HM[u.h.m - 1] + ' · ' + bn(u.d.getUTCDate()) + ' ' + GM[u.d.getUTCMonth()] + ' ' + bn(u.d.getUTCFullYear()) + '</span></div><strong>' + (u.left === 0 ? 'আজ' : bn(u.left) + ' দিন') + '</strong></li>'; }).join('');

    /* Ramadan */
    var rm = $('#ramadan'), r = null;
    for (j = 0; j < 400; j++) { var rd = add(T0, j), rh = hijriOf(rd); if (rh && rh.m === 9) { r = { d: rd, j: j, h: rh }; break; } }
    if (rm && r) {
      var inR = r.h.d > 1 || r.j === 0 && r.h.d >= 1 && hijriOf(T0).m === 9;
      if (hijriOf(T0).m === 9) {
        var hd = hijriOf(T0).d; rm.querySelector('.rm-t').textContent = 'রমজানের ' + bn(hd) + 'তম দিন'; rm.querySelector('.rm-s').textContent = 'আজকের সেহরি ও ইফতারের সময় (ঢাকা)';
        var A = window.adhan; if (A) { var o = (rm.getAttribute('data-off') || '0,0,0,0,0').split(',').map(Number), y = dhakaYMD(new Date()), c = new A.Coordinates(23.8103, 90.4125), p = A.CalculationMethod.Karachi(), tt = new A.PrayerTimes(c, new Date(y[0], y[1] - 1, y[2]), p);
          var f = function (d) { var s = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d).split(':'), h = +s[0]; return bn((h % 12 || 12) + ':' + s[1]) + ' ' + (h >= 12 ? 'PM' : 'AM'); };
          rm.querySelector('.rm-x').innerHTML = '<div><span>সেহরি শেষ (ফজর)</span><b>' + f(new Date(+tt.fajr + o[0] * 60000)) + '</b></div><div><span>ইফতার (মাগরিব)</span><b>' + f(new Date(+tt.maghrib + o[3] * 60000)) + '</b></div>'; }
      } else { rm.querySelector('.rm-t').textContent = 'রমজান আসতে বাকি ' + bn(r.j) + ' দিন'; rm.querySelector('.rm-s').textContent = 'আনুমানিক ' + bn(r.d.getUTCDate()) + ' ' + GM[r.d.getUTCMonth()] + ' ' + bn(r.d.getUTCFullYear()) + ' · চাঁদ দেখার উপর নির্ভরশীল'; }
    }
  }

  /* ---------- dua library: search + copy ---------- */
  var ds = $('#dua-search');
  if (ds) {
    var cards = [].slice.call(document.querySelectorAll('.dua-card')), none = $('#dua-none');
    ds.addEventListener('input', function () { var q = ds.value.trim().toLowerCase(), c = 0; cards.forEach(function (el) { var ok = !q || el.textContent.toLowerCase().indexOf(q) > -1; el.hidden = !ok; if (ok) c++; }); none.hidden = c > 0; });
    document.addEventListener('click', function (e) { var b = e.target.closest('.dua-copy'); if (!b) return; var cd = b.closest('.dua-card'), s = cd.querySelector('.dua-ar').textContent + '\n' + cd.querySelector('.dua-bn').textContent + '\n— ' + cd.querySelector('.dua-ref').textContent; if (navigator.clipboard) navigator.clipboard.writeText(s).then(function () { b.textContent = 'কপি হয়েছে ✔'; setTimeout(function () { b.textContent = 'কপি'; }, 1600); }, function () { }); });
  }
})();
