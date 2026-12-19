/* Ad landing page (/start): hide the sticky CTA while the hero buttons or the form are on screen. */
(function () {
  var cta = document.querySelector('.sticky-cta');
  var form = document.getElementById('form');
  var hero = document.querySelector('.hero__actions');
  if (!cta || !form || !('IntersectionObserver' in window)) return;
  var seen = { form: false, hero: true };
  var update = function () { cta.classList.toggle('is-hidden', seen.form || seen.hero); };
  new IntersectionObserver(function (es) { es.forEach(function (e) { seen[e.target === form ? 'form' : 'hero'] = e.isIntersecting; }); update(); },
    { threshold: 0 }).observe(form);
  if (hero) new IntersectionObserver(function (es) { seen.hero = es[0].isIntersecting; update(); }).observe(hero);
  else seen.hero = false;
  update();
})();
