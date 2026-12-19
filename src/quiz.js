/* NCDICC — Islamic knowledge quiz (questions come from /admin → কুইজ প্রশ্ন) */
(function () {
  'use strict';
  var root = document.getElementById('quiz'), dataEl = document.getElementById('quiz-data');
  if (!root || !dataEl) return;
  var bn = function (s) { return String(s).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); };
  var all = []; try { all = JSON.parse(dataEl.textContent); } catch (e) { }
  var LET = ['ক', 'খ', 'গ', 'ঘ'], KEYS = ['a', 'b', 'c', 'd'];
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var qs, i, score, locked;
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function swap(node) { root.classList.add('out'); setTimeout(function () { root.innerHTML = ''; root.appendChild(node); root.classList.remove('out'); window.scrollTo({ top: root.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); }, 220); }

  function start() {
    if (!all.length) { root.innerHTML = '<p class="empty">কুইজের প্রশ্ন শীঘ্রই যুক্ত হবে।</p>'; return; }
    var box = h('div', 'q-start');
    box.innerHTML = '<div class="q-ico" aria-hidden="true">?</div><h2>প্রস্তুত তো?</h2><p>মোট প্রশ্ন ' + bn(all.length) + 'টি। প্রতিটি প্রশ্নের চারটি উত্তর — একটি সঠিক। উত্তর দেওয়ার পরই সঠিক উত্তর ও ব্যাখ্যা দেখতে পাবেন।</p><div class="q-count"></div>';
    var cnt = box.querySelector('.q-count'), opts = [5, 10, 20].filter(function (n) { return n < all.length; }); opts.push(all.length);
    opts.filter(function (n, k) { return opts.indexOf(n) === k; }).forEach(function (n) {
      var b = h('button', 'btn primary', n === all.length ? 'সব প্রশ্ন (' + bn(n) + ')' : bn(n) + 'টি প্রশ্ন'); b.type = 'button';
      b.onclick = function () { run(n); }; cnt.appendChild(b);
    });
    root.innerHTML = ''; root.appendChild(box);
  }
  function run(n) { qs = shuffle(all).slice(0, n); i = 0; score = 0; show(true); }
  function show(first) {
    var q = qs[i]; locked = false;
    var opts = shuffle(KEYS.filter(function (k) { return q[k]; }));
    var box = h('div', 'q-card');
    box.innerHTML = '<div class="q-top"><span>প্রশ্ন ' + bn(i + 1) + ' / ' + bn(qs.length) + '</span><span>স্কোর: ' + bn(score) + '</span></div><div class="q-bar"><i style="width:' + (i / qs.length * 100) + '%"></i></div><h2 class="q-text">' + esc(q.question) + '</h2><div class="q-opts"></div><div class="q-fb" aria-live="polite"></div>';
    var list = box.querySelector('.q-opts'), fb = box.querySelector('.q-fb');
    opts.forEach(function (k, idx) {
      var b = h('button', 'q-opt', '<span class="q-l">' + LET[idx] + '</span><span>' + esc(q[k]) + '</span>'); b.type = 'button';
      b.onclick = function () {
        if (locked) return; locked = true;
        var ok = k === q.answer; if (ok) score++;
        $$(list).forEach(function (x) { x.disabled = true; });
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) { var idx2 = opts.indexOf(q.answer); if (idx2 > -1) list.children[idx2].classList.add('right'); }
        fb.innerHTML = '<p class="' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? '✓ মাশাআল্লাহ, সঠিক!' : '✗ উত্তর সঠিক হয়নি') + '</b>' + (q.explanation ? ' ' + esc(q.explanation) : '') + '</p>';
        var nx = h('button', 'btn primary', i + 1 < qs.length ? 'পরের প্রশ্ন →' : 'ফলাফল দেখুন'); nx.type = 'button';
        nx.onclick = function () { i++; i < qs.length ? show() : finish(); }; fb.appendChild(nx); nx.focus({ preventScroll: true });
      };
      list.appendChild(b);
    });
    first ? (root.innerHTML = '', root.appendChild(box)) : swap(box);
  }
  function $$(el) { return Array.prototype.slice.call(el.children); }
  function finish() {
    var pct = Math.round(score / qs.length * 100), msg = pct === 100 ? 'মাশাআল্লাহ! পূর্ণ নম্বর 🎉' : pct >= 70 ? 'অসাধারণ! আরও একটু চর্চায় পূর্ণ নম্বর।' : pct >= 40 ? 'ভালো চেষ্টা! আরেকবার খেলে দেখুন।' : 'চালিয়ে যান — জ্ঞানার্জনের পথ চলতেই থাকে।';
    var box = h('div', 'q-end'), C = 2 * Math.PI * 54;
    box.innerHTML = '<svg class="q-ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="none" stroke="#e5e1d3" stroke-width="9"/><circle class="arc" cx="60" cy="60" r="54" fill="none" stroke="#e0a82e" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" transform="rotate(-90 60 60)"/></svg><div class="q-score"><b>' + bn(score) + '</b><span>/ ' + bn(qs.length) + '</span></div><h2>' + msg + '</h2><p>আপনি ' + bn(pct) + '% প্রশ্নের সঠিক উত্তর দিয়েছেন।</p><div class="q-count"></div>';
    var c = box.querySelector('.q-count');
    var again = h('button', 'btn primary', 'আবার খেলুন'); again.type = 'button'; again.onclick = start;
    var text = 'আমি NCDICC ইসলামিক কুইজে ' + qs.length + 'টির মধ্যে ' + score + 'টি সঠিক উত্তর দিয়েছি! তুমিও চেষ্টা করো: ' + location.href.split('#')[0];
    var sh = h('a', 'btn light-dark', 'WhatsApp-এ শেয়ার'); sh.href = 'https://wa.me/?text=' + encodeURIComponent(text); sh.target = '_blank'; sh.rel = 'noopener';
    c.appendChild(again); c.appendChild(sh);
    swap(box);
    setTimeout(function () { var a = root.querySelector('.arc'); if (a) { a.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.2,.7,.2,1)'; a.style.strokeDashoffset = C * (1 - score / qs.length); } }, 500);
  }
  start();
})();
