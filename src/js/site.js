/* Loaded on every page: mobile nav + ad attribution capture. */
(function () {
  // Mobile nav toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
    });
  }

  // Services submenu: click/tap to open (desktop also opens on hover via CSS)
  var groups = document.querySelectorAll('.nav-group');
  function setGroup(g, open) {
    g.classList.toggle('is-open', open);
    g.querySelector('.nav-group__toggle').setAttribute('aria-expanded', String(open));
  }
  groups.forEach(function (g) {
    g.querySelector('.nav-group__toggle').addEventListener('click', function () {
      setGroup(g, !g.classList.contains('is-open'));
    });
    g.addEventListener('focusout', function (e) {
      if (!g.contains(e.relatedTarget)) setGroup(g, false);
    });
  });
  document.addEventListener('click', function (e) {
    groups.forEach(function (g) { if (!g.contains(e.target)) setGroup(g, false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    groups.forEach(function (g) {
      if (g.classList.contains('is-open')) { setGroup(g, false); g.querySelector('.nav-group__toggle').focus(); }
    });
  });

  // Attribution: remember where a visitor came from (Meta ad, UTM links) for 30 days,
  // so a lead who lands on Home and later fills the Contact form still carries the ad data.
  var KEY = 'fbn_attribution';
  var TTL = 30 * 24 * 60 * 60 * 1000;
  var FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  try {
    var params = new URLSearchParams(location.search);
    var stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (stored && Date.now() - stored.ts > TTL) stored = null;
    var fresh = FIELDS.some(function (f) { return params.get(f); });
    if (fresh || !stored) {
      var data = { ts: Date.now(), landing_page: location.pathname + location.search, referrer: document.referrer || '' };
      FIELDS.forEach(function (f) { if (params.get(f)) data[f] = params.get(f); });
      localStorage.setItem(KEY, JSON.stringify(data));
    }
  } catch (e) { /* storage blocked — fine, form still works */ }

  // Direct-contact taps (Text me / Call / Email) count as Meta "Contact" events, so ads can learn
  // from people who skip the form. fbq only exists on the live domain (see partials/pixel.html).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-track]');
    if (a && typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: a.getAttribute('data-track') });
  });
})();
