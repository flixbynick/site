/* Home hero reel inside the 3D phone.
   - Starts downloading only after the page has loaded (keeps first paint fast).
   - Tries to play WITH sound. Browsers block unmuted autoplay for most visitors, so it then falls
     back to muted and turns sound on at the visitor's first tap/click anywhere on the page
     (unless they've pressed Mute). The button toggles Mute / Tap for sound.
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

  var userMuted = false; // set once the visitor presses Mute: never unmute them automatically

  function setLabel() {
    var on = !video.muted && !video.paused;
    if (btn) btn.setAttribute('aria-pressed', String(on));
    if (label) label.textContent = on ? 'Mute' : 'Tap for sound';
  }
  function load() {
    if (video.src) return;
    video.src = video.getAttribute('data-src');
    if (!reduce) playWithSound();
  }
  function tryPlay() {
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* blocked: poster stays, button still works */ });
    return p;
  }
  // Ask for sound first; if the browser refuses, keep playing muted.
  function playWithSound() {
    video.muted = userMuted;
    var p = video.play();
    if (p && p.then) {
      p.then(setLabel).catch(function () { video.muted = true; tryPlay(); setLabel(); });
    } else setLabel();
  }
  function soundOn() {
    load();
    video.muted = false;
    var p = tryPlay();
    if (p && p.then) p.then(setLabel, setLabel); else setLabel();
  }

  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load);

  if (btn) {
    btn.addEventListener('click', function () {
      if (!video.muted && !video.paused) { userMuted = true; video.muted = true; setLabel(); }
      else { userMuted = false; soundOn(); }
    });
  }
  // First real tap/click/key anywhere counts as permission for sound (browsers require one).
  function firstInteraction(e) {
    if (btn && btn.contains(e.target)) return; // the button handles itself
    document.removeEventListener('click', firstInteraction, true);
    document.removeEventListener('keydown', firstInteraction, true);
    if (!userMuted && !reduce && video.muted) { video.muted = false; setLabel(); }
  }
  document.addEventListener('click', firstInteraction, true);
  document.addEventListener('keydown', firstInteraction, true);
  video.addEventListener('play', setLabel);
  video.addEventListener('volumechange', setLabel);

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
