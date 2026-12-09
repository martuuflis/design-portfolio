/* "Marta Gracia" on a case study goes back to the home the visitor came from (V1 or
   V2), at the same scroll position and without replaying the entrance animations.
   Loaded in <head> by both homes (with data-home) and by the case studies. */
(function () {
  var KEY = 'mx-home', FLAG = 'mx-return', WIPE = 'mx-wipe';
  var isHome = document.currentScript.hasAttribute('data-home');

  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function saved() { try { return JSON.parse(read(KEY)); } catch (e) { return null; } }

  /* V2 only: "MARTA" returns home through a black circle that grows out of the link,
     covers the case study, and then opens again on the home page, from the same point. */
  var DUR = 420;
  var EASE = 'cubic-bezier(.65,0,.35,1)';  /* ease in-out; ease() below is the same curve */
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  /* distance from the origin to the farthest corner, so the circle always covers the screen */
  function reach(ox, oy) {
    var dx = Math.max(ox, innerWidth - ox), dy = Math.max(oy, innerHeight - oy);
    return Math.sqrt(dx * dx + dy * dy) * 1.02;
  }
  /* The same black grid as the intro curtain. */
  var BG = 'background-color:#000;background-image:linear-gradient(rgba(255,255,255,.09) 1px,transparent 1px),' +
    'linear-gradient(90deg,rgba(255,255,255,.09) 1px,transparent 1px);background-size:24px 24px;';
  function layer() {
    var d = document.createElement('div');
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;will-change:clip-path,mask-image;' + BG;
    document.documentElement.appendChild(d);
    return d;
  }
  /* Both directions are driven by the Web Animations API (the browser's own frame clock)
     over a layer that is painted once, rather than repainting it from a script each frame. */
  var PROP = false;
  try { CSS.registerProperty({ name: '--mx-r', syntax: '<length>', inherits: false, initialValue: '0px' }); PROP = true; } catch (e) {
    PROP = !!(window.CSS && CSS.registerProperty && /already/i.test(String(e)));
  }
  function grow(o, onDone) {
    var R = reach(o.x, o.y), d = layer(), at = ' at ' + o.x + 'px ' + o.y + 'px)';
    d.style.clipPath = d.style.webkitClipPath = 'circle(0px' + at;
    d.animate([{ clipPath: 'circle(0px' + at }, { clipPath: 'circle(' + R + 'px' + at }],
      { duration: DUR, easing: EASE, fill: 'forwards' }).onfinish = onDone;
  }
  function cover() { return layer(); }
  function open(el, o, onDone) {
    var R = reach(o.x, o.y), at = o.x + 'px ' + o.y + 'px';
    if (PROP) {
      el.style.webkitMaskImage = el.style.maskImage =
        'radial-gradient(circle at ' + at + ', transparent var(--mx-r), #000 calc(var(--mx-r) + 1px))';
      el.animate([{ '--mx-r': '0px' }, { '--mx-r': R + 'px' }],
        { duration: DUR, easing: EASE, fill: 'forwards' }).onfinish = onDone;
      return;
    }
    var t0 = 0;
    requestAnimationFrame(function frame(now) {
      if (!t0) t0 = now;
      var p = Math.min(1, (now - t0) / DUR), r = ease(p) * R;
      el.style.webkitMaskImage = el.style.maskImage =
        'radial-gradient(circle at ' + at + ', transparent ' + Math.max(0, r - 1) + 'px, #000 ' + r + 'px)';
      if (p < 1) requestAnimationFrame(frame); else onDone();
    });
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
      write(WIPE, JSON.stringify({ x: o.x / innerWidth, y: o.y / innerHeight }));
      grow(o, go);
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

  // Arrived through the circle: start covered, then open the circle from the link.
  var wipe = null;
  try { wipe = JSON.parse(read(WIPE)); } catch (e) {}
  try { sessionStorage.removeItem(WIPE); } catch (e) {}
  if (wipe && flagged && !reduced()) {
    var veil = cover(), wo = { x: wipe.x * innerWidth, y: wipe.y * innerHeight };
    var arm = function () {
      var started = false;
      var start = function () {
        if (started) return; started = true;
        /* wait until the page has settled, so the opening isn't competing with loading work */
        setTimeout(function () { requestAnimationFrame(function () { open(veil, wo, function () { veil.remove(); }); }); }, 150);
      };
      if (document.readyState === 'complete') start();
      else { window.addEventListener('load', start); setTimeout(start, 2500); }
    };
    arm();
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
