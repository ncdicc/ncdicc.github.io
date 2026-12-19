/* NCDICC — step-by-step membership form */
(function () {
  'use strict';
  var form = document.getElementById('join-form'); if (!form) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var steps = [].slice.call(form.querySelectorAll('.jstep')), li = [].slice.call(form.querySelectorAll('.jsteps li'));
  var prev = $('#j-prev'), next = $('#j-next'), submit = $('#j-submit'), msg = $('#j-msg'), bar = $('#j-bar'), save = $('#j-save');
  var cur = 0, KEY = 'ncdicc_join_v1';
  var LBL = { name: 'নাম', class: 'শ্রেণি', roll: 'রোল', section: 'সেকশন', group: 'বিভাগ', batch: 'ব্যাচ', blood: 'রক্তের গ্রুপ', whatsapp: 'হোয়াটসঅ্যাপ', email: 'ইমেইল', facebook: 'ফেসবুক', stay: 'থাকার ধরন', area: 'এলাকা', interests: 'আগ্রহ', quran: 'তিলাওয়াত', experience: 'অভিজ্ঞতা', why: 'কেন যোগ দিতে চান', source: 'কীভাবে জানলেন' };

  function bnDigits(s) { return String(s).replace(/[০-৯]/g, function (d) { return '০১২৩৪৫৬৭৮৯'.indexOf(d); }); }
  function data() {
    var o = {}, fd = new FormData(form);
    fd.forEach(function (v, k) { if (k === 'bot-field') return; if (o[k] != null) o[k] += ', ' + v; else o[k] = v; });
    return o;
  }
  /* autosave */
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(data())); save.textContent = '✓ খসড়া সংরক্ষিত'; clearTimeout(persist.t); persist.t = setTimeout(function () { save.textContent = ''; }, 1500); } catch (e) {} }
  function restore() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return;
      [].forEach.call(form.elements, function (el) {
        if (!el.name || el.name === 'bot-field' || el.type === 'hidden' || el.name === 'agree1' || el.name === 'agree2') return;
        var v = d[el.name]; if (v == null) return;
        if (el.type === 'checkbox') el.checked = String(v).split(', ').indexOf(el.value) > -1; else el.value = v;
      });
    } catch (e) {}
  }
  restore();
  form.addEventListener('input', persist); form.addEventListener('change', persist);

  function show(n, quiet) {
    cur = n;
    steps.forEach(function (s, i) { s.classList.toggle('on', i === n); });
    li.forEach(function (l, i) { l.classList.toggle('on', i === n); l.classList.toggle('done', i < n); });
    bar.style.width = ((n + 1) / steps.length * 100) + '%';
    prev.hidden = n === 0; next.hidden = n === steps.length - 1; submit.hidden = n !== steps.length - 1;
    msg.hidden = true;
    if (n === steps.length - 1) review();
    if (!quiet) { var top = form.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo({ top: top, behavior: 'smooth' }); }
  }
  function err(t, el) { msg.textContent = t; msg.hidden = false; if (el) { el.classList.add('bad'); try { el.focus({ preventScroll: false }); } catch (e) {} } }
  function check(n) {
    var st = steps[n], els = [].slice.call(st.querySelectorAll('input,select,textarea'));
    els.forEach(function (e) { e.classList.remove('bad'); });
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.required && el.type === 'checkbox' && !el.checked) { err('অনুগ্রহ করে নিশ্চিতকরণ বক্সগুলোতে টিক দিন।', el); return false; }
      if (el.required && el.type !== 'checkbox' && !String(el.value).trim()) { err('"' + (el.closest('label').firstChild.textContent || '').replace('*', '').trim() + '" ঘরটি পূরণ করুন।', el); return false; }
    }
    var wa = st.querySelector('[name=whatsapp]');
    if (wa) { var n2 = bnDigits(wa.value).replace(/[\s-]/g, '').replace(/^\+?88/, ''); if (!/^01[3-9]\d{8}$/.test(n2)) { err('সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01712345678)।', wa); return false; } wa.value = n2; }
    var em = st.querySelector('[name=email]');
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())) { err('সঠিক ইমেইল ঠিকানা দিন।', em); return false; }
    var fb = st.querySelector('[name=facebook]');
    if (fb && fb.value.trim() && !/^https?:\/\//i.test(fb.value.trim())) { fb.value = 'https://' + fb.value.trim(); }
    return true;
  }
  function review() {
    var d = data(), html = '';
    Object.keys(LBL).forEach(function (k) { if (d[k]) html += '<div><span>' + LBL[k] + '</span><b>' + String(d[k]).replace(/</g, '&lt;') + '</b></div>'; });
    $('#j-review').innerHTML = html;
  }
  next.onclick = function () { if (check(cur)) show(cur + 1); };
  prev.onclick = function () { show(cur - 1); };
  li.forEach(function (l, i) { l.onclick = function () { if (i < cur) show(i); else if (i === cur + 1 && check(cur)) show(i); }; });
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && cur < steps.length - 1) { e.preventDefault(); next.click(); } });

  function refNo() { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return 'NC-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    for (var i = 0; i < steps.length; i++) { if (!check(i)) { show(i); check(i); return; } }
    var ref = refNo(); $('#j-ref').value = ref;
    submit.disabled = true; submit.textContent = 'পাঠানো হচ্ছে…';
    var d = data(); delete d.agree1; delete d.agree2; d.agree = 'হ্যাঁ'; d.ref = ref; d['form-name'] = 'member';
    var sheet = form.getAttribute('data-sheet'), ok = false, jobs = [];
    var body = Object.keys(d).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(d[k]); }).join('&');
    jobs.push(fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body }).then(function (r) { if (r.ok) ok = true; }).catch(function () {}));
    if (sheet) { var o = {}; Object.keys(d).forEach(function (k) { if (k !== 'form-name') o[k] = d[k]; }); o.formtype = 'member'; jobs.push(fetch(sheet, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) }).then(function () { ok = true; }).catch(function () {})); }
    Promise.all(jobs).then(function () {
      if (!ok) throw new Error('x');
      try { localStorage.removeItem(KEY); } catch (e2) {}
      $('#j-refshow').textContent = ref;
      var b = '', wa = form.getAttribute('data-wa'), fb = form.getAttribute('data-fb');
      if (wa) b += '<a class="btn primary" href="' + wa + '" target="_blank" rel="noopener">হোয়াটসঅ্যাপ গ্রুপে যুক্ত হোন</a>';
      if (fb) b += '<a class="btn light" href="' + fb + '" target="_blank" rel="noopener">ফেসবুক পেজ</a>';
      b += '<a class="btn light" href="/">হোমে ফিরুন</a>';
      $('#j-donebtns').innerHTML = b;
      form.hidden = true; $('#j-done').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function () {
      submit.disabled = false; submit.textContent = 'আবেদন জমা দিন ✔';
      err('দুঃখিত, জমা হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন — আপনার তথ্য সংরক্ষিত আছে।');
    });
  });
  show(0, true);
})();
