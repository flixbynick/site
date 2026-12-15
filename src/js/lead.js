/* thank-you.html: fire the Meta Pixel "Lead" event once, only for a real form submission. */
(function () {
  var id;
  try { id = sessionStorage.getItem('fbn_lead_event_id'); } catch (e) { return; }
  if (!id) return;
  sessionStorage.removeItem('fbn_lead_event_id'); // refreshes don't double-count
  if (typeof window.fbq === 'function') window.fbq('track', 'Lead', {}, { eventID: id });
})();
