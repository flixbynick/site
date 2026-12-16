/* Portfolio: category filter + click-to-load embeds (YouTube/Vimeo load only when played). */
(function () {
  var chips = document.querySelectorAll('[data-filter]');
  var cards = document.querySelectorAll('.work-card');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      cards.forEach(function (card) {
        card.hidden = f !== 'all' && card.getAttribute('data-category') !== f;
      });
    });
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-embed]');
    if (!btn) return;
    var src = btn.getAttribute('data-embed');
    if (!/^https:\/\/(www\.)?(youtube(-nocookie)?\.com|player\.vimeo\.com)\//.test(src)) return;
    var frame = document.createElement('iframe');
    frame.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
    frame.title = btn.getAttribute('aria-label') || 'Video';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    var wrap = document.createElement('div');
    wrap.className = btn.className.replace('media--embed', '');
    wrap.appendChild(frame);
    btn.replaceWith(wrap);
  });
})();

/* Instagram embeds report their content height with postMessage; size each iframe to fit. */
(function () {
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://www.instagram.com') return;
    var msg;
    try { msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    if (!msg || msg.type !== 'MEASURE' || !msg.details || !msg.details.height) return;
    document.querySelectorAll('.ratio-instagram iframe').forEach(function (frame) {
      if (frame.contentWindow !== e.source) return;
      var box = frame.parentNode;
      box.style.paddingBottom = '0';
      box.style.height = Math.ceil(msg.details.height) + 'px';
    });
  });
})();
