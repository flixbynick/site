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
