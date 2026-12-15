/* Contact form: validates, adds ad attribution, posts to the endpoint in site.config.json,
   then sends the visitor to thank-you.html (where the Meta "Lead" event fires). */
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
      showError('This form is not connected yet. Add "formEndpoint" in site.config.json and rebuild.');
      return;
    }

    var data = new FormData(form);
    data.delete('company_website');
    data.set('services', Array.prototype.filter.call(services, function (c) { return c.checked; })
      .map(function (c) { return c.value; }).join(', '));

    var eventId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    data.set('event_id', eventId); // same id is sent with the Pixel Lead event, for Conversions API dedupe
    data.set('submitted_at', new Date().toISOString());
    try {
      var attr = JSON.parse(localStorage.getItem('fbn_attribution') || '{}');
      Object.keys(attr).forEach(function (k) { if (k !== 'ts') data.set(k, attr[k]); });
    } catch (err) { /* ignore */ }

    button.disabled = true;
    button.textContent = 'Sending…';

    fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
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
