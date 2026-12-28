/* Contact form: validates, adds ad attribution, then POSTs the form (multipart) to
   formEndpoint from site.config.json (Web3Forms, Formspree, Zapier/Make webhook, CRM…).
   On success the visitor goes to /thank-you, where the Meta "Lead" event fires. */
(function () {
  var form = document.getElementById('lead-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('[type="submit"]');
  var endpoint = form.getAttribute('data-endpoint');

  function showError(msg) {
    status.textContent = msg;
    status.hidden = false;
    status.focus();
  }

  // Package interest: from /contact?package=Growth, or a [data-package] link on the same page (/start)
  var pkgNote = form.querySelector('.form__package');
  function setPackage(name) {
    if (!name || !form.elements['package']) return;
    form.elements['package'].value = name;
    if (pkgNote) { pkgNote.querySelector('strong').textContent = name; pkgNote.hidden = false; }
  }
  try { setPackage(new URLSearchParams(location.search).get('package')); } catch (err) { /* ignore */ }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-package]');
    if (a && a.getAttribute('href') === '#form') setPackage(a.getAttribute('data-package'));
  });

  // Require at least one service checkbox
  var services = form.querySelectorAll('input[name="services"]');
  function checkServices() {
    var any = Array.prototype.some.call(services, function (c) { return c.checked; });
    services[0].setCustomValidity(any ? '' : 'Pick at least one option.');
  }
  services.forEach(function (c) { c.addEventListener('change', checkServices); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.hidden = true;
    checkServices();
    if (!form.reportValidity()) return;
    if (form.elements.company_website && form.elements.company_website.value) return; // honeypot

    if (!endpoint) {
      // Form service not connected yet: point visitors to a direct way to reach Nick instead.
      var phone = form.getAttribute('data-phone'), email = form.getAttribute('data-email');
      showError('Online requests are temporarily unavailable. Please ' +
        (phone ? 'call or text ' + phone : '') + (phone && email ? ', or ' : '') +
        (email ? 'email ' + email : '') + ' and I\'ll get right back to you.');
      return;
    }

    var eventId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    var extra = { event_id: eventId, submitted_at: new Date().toISOString() }; // event_id is reused by the Pixel Lead event (CAPI dedupe)
    try {
      var attr = JSON.parse(localStorage.getItem('fbn_attribution') || '{}');
      Object.keys(attr).forEach(function (k) { if (k !== 'ts') extra[k] = attr[k]; });
    } catch (err) { /* ignore */ }
    Object.keys(extra).forEach(function (k) { if (form.elements[k]) form.elements[k].value = extra[k]; });

    var data = new FormData(form);
    data.delete('company_website');
    data.set('services', Array.prototype.filter.call(services, function (c) { return c.checked; })
      .map(function (c) { return c.value; }).join(', '));

    var request = fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });

    button.disabled = true;
    button.textContent = 'Sending…';

    request
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        try { sessionStorage.setItem('fbn_lead_event_id', eventId); } catch (err) { /* ignore */ }
        window.location.href = '/thank-you';
      })
      .catch(function () {
        button.disabled = false;
        button.textContent = 'Get my game plan';
        showError('Something went wrong sending your details. Please try again in a moment' +
          (form.getAttribute('data-email') ? ', or email ' + form.getAttribute('data-email') + '.' : '.'));
      });
  });
})();
