/* NCDICC admin extras: floating shortcuts (works with Sveltia CMS / Decap) */
(function () {
  // Floating shortcuts: home hub + photo card maker
  function bar() {
    if (document.getElementById('ncd-fab')) return;
    var s = document.createElement('style');
    s.textContent = '#ncd-fab{position:fixed;right:14px;bottom:14px;z-index:9999;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}' +
      '#ncd-fab a{background:#0a1a44;color:#f3c25b;border:1px solid #e3a92e;padding:10px 14px;border-radius:999px;font:600 14px system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.25)}' +
      '#ncd-fab a:hover{background:#e3a92e;color:#0a1a44}';
    document.head.appendChild(s);
    var d = document.createElement('div'); d.id = 'ncd-fab';
    d.innerHTML = '<a href="/admin/hub.html" target="_blank">🏠 হাব</a><a href="/admin/card/" target="_blank">🎨 ফটোকার্ড</a><a href="/" target="_blank">🌐 সাইট দেখুন</a>';
    document.body.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
})();
