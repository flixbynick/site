/* Motion layer (every page): scroll reveals, 3D pointer tilt, header state.
   Everything here is progressive: with reduced motion or no JS the page is fully static and visible. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Header gets a stronger shadow once the page scrolls
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 12); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Scroll reveal: elements below the fold spring up into place, siblings staggered.
  var REVEAL = '.section-head, .card, .steps li, .work-card, .values li, .split > *, .form-card, .contact-aside, .cta-card, .ig-follow, .center-block, .prose';
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('is-in');
        io.unobserve(el);
        // Once settled, drop the reveal classes so hover/tilt transforms work again
        setTimeout(function () {
          el.classList.remove('reveal', 'is-in');
          el.style.removeProperty('--reveal-delay');
        }, 1000 + (parseFloat(el.style.getPropertyValue('--reveal-delay')) || 0));
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    var fold = window.innerHeight;
    document.querySelectorAll(REVEAL).forEach(function (el) {
      if (el.getBoundingClientRect().top < fold) return; // already on screen: never hide it
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--reveal-delay', Math.min(i, 4) * 80 + 'ms');
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  // Floating 3D objects behind sections, with scroll parallax. Layouts cycle per section;
  // each item: [shape, side ('l'|'r'), top %, depth (parallax strength), extra class].
  var LAYOUTS = [
    [['cube', 'r', 8, 0.18], ['orb', 'l', 70, 0.32, 'sm-hide']],
    [['orb-pink', 'r', 64, 0.3], ['ring', 'l', 70, 0.22, 'sm-hide']],
    [['play', 'r', 14, 0.2], ['cube', 'l', 62, 0.12, 'sm-hide']],
    [['orb', 'r', 58, 0.28], ['ring', 'l', 74, 0.16, 'sm-hide']]
  ];
  function shapeHtml(kind) {
    if (kind === 'cube') return '<span class="deco__cube"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
    if (kind === 'orb') return '<span class="deco__orb"></span>';
    if (kind === 'orb-pink') return '<span class="deco__orb deco__orb--pink" style="--s:96px"></span>';
    if (kind === 'ring') return '<span class="deco__ring-wrap"><span class="deco__ring"></span></span>';
    return '<span class="deco__play"></span>';
  }
  var decoItems = [];
  document.querySelectorAll('main > .section:not(.cta-band), main > .page-hero').forEach(function (sec, n) {
    if (sec.querySelector('.deco')) return;
    var layout = sec.classList.contains('page-hero') ? [['play', 'r', 18, 0.15, 'sm-hide']] : LAYOUTS[n % LAYOUTS.length];
    var wrap = document.createElement('div');
    wrap.className = 'deco';
    wrap.setAttribute('aria-hidden', 'true');
    layout.forEach(function (it, k) {
      var item = document.createElement('span');
      item.className = 'deco__item' + (it[4] ? ' deco__item--hide-sm' : '');
      item.style.top = it[2] + '%';
      item.style[it[1] === 'l' ? 'left' : 'right'] = '-1%';
      item.innerHTML = '<span class="deco__shape" style="--d:' + (-k * 3 - n) + 's">' + shapeHtml(it[0]) + '</span>';
      item._depth = it[3];
      wrap.appendChild(item);
      decoItems.push({ el: item, sec: sec });
    });
    sec.insertBefore(wrap, sec.firstChild);
  });
  if (!reduce && decoItems.length) {
    var ticking = false;
    var parallax = function () {
      ticking = false;
      var vh = window.innerHeight;
      decoItems.forEach(function (d) {
        var r = d.sec.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var off = (r.top + r.height / 2 - vh / 2) * d.el._depth;
        d.el.style.setProperty('--py', (-off).toFixed(1) + 'px');
      });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
    window.addEventListener('resize', parallax);
    parallax();
  }

  // 3D tilt: [data-tilt] follows the pointer (desktop only). data-tilt="12" sets max degrees.
  if (!reduce && finePointer) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 6;
      var frame = 0;
      el.addEventListener('pointermove', function (e) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(function () {
          var r = el.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5;
          var y = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty('--ry', (x * max * 2).toFixed(2) + 'deg');
          el.style.setProperty('--rx', (-y * max * 2).toFixed(2) + 'deg');
          el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
          el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
          el.classList.add('is-tilting');
        });
      });
      el.addEventListener('pointerleave', function () {
        cancelAnimationFrame(frame);
        el.classList.remove('is-tilting');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }
})();
