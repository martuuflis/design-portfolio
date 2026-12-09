/* "Marta Gracia" on a case study goes back to the home the visitor came from (V1 or
   V2), at the same scroll position and without replaying the entrance animations.
   Loaded in <head> by both homes (with data-home) and by the case studies. */
(function () {
  var KEY = 'mx-home', FLAG = 'mx-return';
  var isHome = document.currentScript.hasAttribute('data-home');

  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function saved() { try { return JSON.parse(read(KEY)); } catch (e) { return null; } }

  if (!isHome) {
    document.addEventListener('click', function (e) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a');
      var href = a && a.getAttribute('href');
      var home = saved();
      var m = href && href.match(/^(\.\/|v2\/)(#[\w-]+)?$/);
      if (!m || !home) return;
      e.preventDefault();
      write(FLAG, '1');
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
})();
