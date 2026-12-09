/* "Marta Gracia" on a case study goes back to the home the visitor came from (V1 or
   V2), at the same scroll position and without replaying the entrance animations.
   Loaded in <head> by both homes (with data-home) and by the case studies. */
(function () {
  var KEY = 'mx-home', FLAG = 'mx-return', WIPE = 'mx-wipe';
  var isHome = document.currentScript.hasAttribute('data-home');

  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function saved() { try { return JSON.parse(read(KEY)); } catch (e) { return null; } }

  /* V2 only: "MARTA" returns home through a circle that grows from the top-left corner
     (like the intro's circle). It covers the case study, then opens again on the home. */
  var DUR = 330;
  var TINT = '#c7dbe4', GRID = 'rgba(255,255,255,.16)';
  /* The circle takes the case study's own accent (--mx-accent: pink on 30 Circles, blue on
     the others). header.js can override it inline with white, so read the real value. */
  function accent() {
    var r = document.documentElement, inline = r.style.getPropertyValue('--mx-accent');
    r.style.removeProperty('--mx-accent');
    var v = getComputedStyle(r).getPropertyValue('--mx-accent').trim();
    if (inline) r.style.setProperty('--mx-accent', inline);
    return v || '#c7dbe4';
  }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function curtain(tint) {
    var d = document.createElement('div');
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;background-color:' + (tint || TINT) + ';' +
      'background-image:linear-gradient(' + GRID + ' 1px,transparent 1px),' +
      'linear-gradient(90deg,' + GRID + ' 1px,transparent 1px);background-size:24px 24px';
    return d;
  }
  /* distance from the origin to the farthest corner, so the circle always covers the screen */
  function reach(ox, oy) {
    var dx = Math.max(ox, innerWidth - ox), dy = Math.max(oy, innerHeight - oy);
    return Math.sqrt(dx * dx + dy * dy) * 1.02;
  }
  function run(el, onDone, grow, o) {
    var t0 = performance.now(), R = reach(o.x, o.y), at = o.x + 'px ' + o.y + 'px';
    (function frame(now) {
      var p = Math.min(1, (now - t0) / DUR), r = ease(p) * R;
      if (grow) {
        el.style.clipPath = el.style.webkitClipPath = 'circle(' + r + 'px at ' + at + ')';
      } else {
        var hole = 'radial-gradient(circle at ' + at + ', transparent ' + Math.max(0, r - 1) + 'px, #000 ' + r + 'px)';
        el.style.webkitMaskImage = el.style.maskImage = hole;
      }
      if (p < 1) requestAnimationFrame(frame); else onDone();
    })(t0);
  }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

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
      var go = function () { location.assign(home.path + (m[2] || '')); };
      if (m[2] || reduced() || !/\/v2\//.test(home.path)) return go();
      /* the circle grows out of the link itself (as fractions, so it survives a resize) */
      var lr = a.getBoundingClientRect();
      var o = { x: lr.left + lr.width / 2, y: lr.top + lr.height / 2 };
      write(WIPE, JSON.stringify({ c: accent(), x: o.x / innerWidth, y: o.y / innerHeight }));
      var c = curtain(accent());
      c.style.clipPath = c.style.webkitClipPath = 'circle(0px at ' + o.x + 'px ' + o.y + 'px)';
      document.documentElement.appendChild(c);
      run(c, go, true, o);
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

  // Arrived through the circle: start covered, then open the circle from the top-left.
  var wipe = null;
  try { wipe = JSON.parse(read(WIPE)); } catch (e) {}
  try { sessionStorage.removeItem(WIPE); } catch (e) {}
  if (wipe && flagged && !reduced()) {
    var cover = curtain(wipe.c), wo = { x: wipe.x * innerWidth, y: wipe.y * innerHeight };
    document.documentElement.appendChild(cover);
    var open = function () {
      var started = false;
      var start = function () {
        if (started) return; started = true;
        setTimeout(function () { run(cover, function () { cover.remove(); }, false, wo); }, 60);
      };
      if (document.readyState === 'complete') start();
      else { window.addEventListener('load', start); setTimeout(start, 2500); }
    };
    open();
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
})();
