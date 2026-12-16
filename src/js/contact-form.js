/* Contact form: validates, adds ad attribution, then submits.
   formEndpoint "netlify" -> URL-encoded POST to "/" (Netlify Forms, form name "lead").
   Any other URL         -> multipart POST to that URL (Formspree, Zapier, CRM webhook…).
   On success the visitor goes to thank-you.html, where the Meta "Lead" event fires. */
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
      showError('This form is not connected yet. Set "formEndpoint" in site.config.json and rebuild.');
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

    var isNetlify = endpoint === 'netlify';
    var request = isNetlify
      ? fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() })
      : fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });

    button.disabled = true;
    button.textContent = 'Sending…';

    request
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        try { sessionStorage.setItem('fbn_lead_event_id', eventId); } catch (err) { /* ignore */ }
        window.location.href = 'thank-you.html';
      })
      .catch(function () {
        button.disabled = false;
        button.textContent = 'Send my project details';
        showError('Something went wrong sending your details. Please try again in a moment' +
          (form.getAttribute('data-email') ? ', or email ' + form.getAttribute('data-email') + '.' : '.'));
      });
  });
})();
