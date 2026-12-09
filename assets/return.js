/* "Marta Gracia" on a case study goes back to the home the visitor came from (V1 or
   V2), at the same scroll position and without replaying the entrance animations.
   Loaded in <head> by both homes (with data-home) and by the case studies. */
(function () {
  var KEY = 'mx-home', FLAG = 'mx-return', WIPE = 'mx-wipe';
  var isHome = document.currentScript.hasAttribute('data-home');

  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function saved() { try { return JSON.parse(read(KEY)); } catch (e) { return null; } }

  /* V2 only: "MARTA" returns home through one circular reveal that grows out of the link.
     It uses cross-document View Transitions: the browser snapshots both pages and the
     home page is revealed inside the circle, with no cover and no loading gap. Browsers
     without the API (or reduced motion) just go home instantly. */
  var DUR = 700;
  var CAN = 'PageRevealEvent' in window && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function circleStyle() {
    var st = document.createElement('style');
    st.textContent = '@view-transition { navigation: auto; }' +
      '@keyframes mx-reveal { from { clip-path: circle(0px at var(--mx-x) var(--mx-y)); }' +
      ' to { clip-path: circle(var(--mx-r) at var(--mx-x) var(--mx-y)); } }' +
      '::view-transition-group(root), ::view-transition-image-pair(root) { animation: none; }' +
      '::view-transition-old(root) { animation: none; mix-blend-mode: normal; }' +
      '::view-transition-new(root) { mix-blend-mode: normal; animation: mx-reveal ' + DUR +
      'ms cubic-bezier(.76, 0, .24, 1) both; }' +
      /* held at its first frame until the home page has settled (see release() below) */
      'html.mx-hold::view-transition-new(root) { animation-play-state: paused; }';
    document.head.appendChild(st);
  }
  /* Only the MARTA -> V2 home trip animates; every other navigation stays instant. */
  function onlyWipe(e) {
    if (e.viewTransition && !read(WIPE)) e.viewTransition.skipTransition();
  }

  if (!isHome) {
    var h = saved();
    if (CAN && h && /\/v2\//.test(h.path)) {
      circleStyle();
      window.addEventListener('pageswap', onlyWipe);
    }
    document.addEventListener('click', function (e) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a');
      var href = a && a.getAttribute('href');
      var home = saved();
      var m = href && href.match(/^(\.\/|v2\/)(#[\w-]+)?$/);
      if (!m || !home) return;
      e.preventDefault();
      write(FLAG, '1');
      if (CAN && !m[2] && /\/v2\//.test(home.path)) {
        var lr = a.getBoundingClientRect();   /* the circle starts at the link itself */
        write(WIPE, JSON.stringify({ x: lr.left + lr.width / 2, y: lr.top + lr.height / 2 }));
      }
      location.assign(home.path + (m[2] || ''));
    }, true);
    return;
  }

  window.addEventListener('pagehide', function () {
    write(KEY, JSON.stringify({ path: location.pathname, y: window.scrollY }));
  });

  var nav = performance.getEntriesByType('navigation')[0];
  var flagged = read(FLAG) === '1';
  try { sessionStorage.removeItem(FLAG); } catch (e) {}
  var home = saved();
  var returning = home && home.path === location.pathname &&
    (flagged || (nav && nav.type === 'back_forward'));
  if (!returning) return;

  window.mxReturning = true; // read by v2/assets/hero.js to skip the curtain

  // Arrived through the circle: reveal this page inside it, from the link's position.
  var wipe = null, holding = false;
  try { wipe = JSON.parse(read(WIPE)); } catch (e) {}
  try { sessionStorage.removeItem(WIPE); } catch (e) {}
  if (CAN && wipe && flagged) {
    circleStyle();
    holding = true;
    document.documentElement.classList.add('mx-hold');
    window.addEventListener('pageswap', function (e) { if (e.viewTransition) e.viewTransition.skipTransition(); });
    var dx = Math.max(wipe.x, innerWidth - wipe.x), dy = Math.max(wipe.y, innerHeight - wipe.y);
    var rs = document.documentElement.style;
    rs.setProperty('--mx-x', wipe.x + 'px');
    rs.setProperty('--mx-y', wipe.y + 'px');
    rs.setProperty('--mx-r', Math.sqrt(dx * dx + dy * dy) * 1.02 + 'px');
    var clean = function () { ['--mx-x', '--mx-y', '--mx-r'].forEach(function (v) { rs.removeProperty(v); }); };
    window.addEventListener('pagereveal', function (e) {
      if (e.viewTransition) { e.viewTransition.ready.catch(function () {}); e.viewTransition.finished.then(clean, clean); } else clean();
    });
  }

  // Entrance animations jump straight to their final state while the page settles.
  var still = document.createElement('style');
  still.textContent = '*, *::before, *::after { transition-duration: 0s !important; ' +
    'transition-delay: 0s !important; animation-duration: 0s !important; ' +
    'animation-delay: 0s !important; scroll-behavior: auto !important; }';
  document.head.appendChild(still);
  setTimeout(function () { still.remove(); }, 1600);

  // The page grows while its scripts build the sections, so keep re-applying the
  // position for a moment, until the visitor scrolls themselves.
  history.scrollRestoration = 'manual';
  var stopped = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, function () { stopped = true; }, { passive: true, once: true });
  });
  // Coming from a section link (#work, #process): land on that section, not the old position.
  function restore() {
    if (stopped) return;
    var target = location.hash && document.getElementById(location.hash.slice(1));
    window.scrollTo({ top: target ? target.getBoundingClientRect().top + window.scrollY : home.y, behavior: 'instant' });
  }
  document.addEventListener('DOMContentLoaded', restore);
  window.addEventListener('load', restore);
  [100, 300, 700, 1200].forEach(function (ms) { setTimeout(restore, ms); });

  // The circle waits (the case study stays frozen) until the home has stopped changing:
  // loaded, and its height unchanged for 300 ms with the scroll position applied. The
  // scroll-driven sections keep growing the page after "load", so waiting for "load" alone
  // let the home jump while it was being revealed. After release nothing moves it again.
  function release() {
    if (!holding) return;
    holding = false;
    stopped = true;
    document.documentElement.classList.remove('mx-hold');
  }
  if (holding) {
    var t0 = performance.now();
    var settle = function () {
      var lastH = -1, since = performance.now();
      (function tick(now) {
        restore();
        var h = document.documentElement.scrollHeight;
        if (h !== lastH) { lastH = h; since = now; }
        if (now - since >= 300 || now - t0 > 2500) return release();
        requestAnimationFrame(tick);
      })(since);
    };
    if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle);
    setTimeout(release, 3000);   /* never hold longer than this */
  }
})();
