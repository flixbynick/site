/* Home hero reel inside the 3D phone.
   - Starts downloading only after the page has loaded (keeps first paint fast).
   - Plays muted on loop; "Tap for sound" toggles audio.
   - Pauses when scrolled off screen or the tab is hidden.
   - Reduced motion: no autoplay; the poster shows and tapping the sound button plays it. */
(function () {
  var video = document.querySelector('.phone__video');
  if (!video) return;
  var btn = document.querySelector('.phone__sound');
  var label = btn && btn.querySelector('span');
  var bar = document.querySelector('.phone__bar--live span');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var visible = true;

  function load() {
    if (video.src) return;
    video.src = video.getAttribute('data-src');
    if (!reduce) tryPlay();
  }
  function tryPlay() {
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay blocked: poster stays, button still works */ });
  }

  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load);

  if (btn) {
    btn.addEventListener('click', function () {
      load();
      var turnOn = video.muted || video.paused;
      video.muted = !turnOn;
      if (turnOn) { if (video.paused) tryPlay(); }
      btn.setAttribute('aria-pressed', String(turnOn));
      if (label) label.textContent = turnOn ? 'Sound on' : 'Tap for sound';
    });
  }

  if (bar) {
    video.addEventListener('timeupdate', function () {
      if (video.duration) bar.style.transform = 'scaleX(' + (video.currentTime / video.duration) + ')';
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (!video.src) return;
      if (!visible) video.pause();
      else if (!reduce || !video.muted) tryPlay();
    }, { threshold: 0.2 }).observe(video);
  }
  document.addEventListener('visibilitychange', function () {
    if (!video.src) return;
    if (document.hidden) video.pause();
    else if (visible && (!reduce || !video.muted)) tryPlay();
  });
})();
