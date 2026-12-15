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
