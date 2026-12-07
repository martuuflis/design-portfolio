/* Home hero load intro: a short, choreographed entrance instead of every element
   fading in at once. Header first, then the photo opens from a rounded window while
   the image settles from a zoom, then the title rises word by word, then the text. */
(function () {
  var hero = document.querySelector('.framer-9h7oje');
  if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;
  // Track the cursor from the start, so the tilt can pick it up as soon as it's live
  // (no need to move, click or re-enter the photo first).
  var ptr = null;
  window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') ptr = [e.clientX, e.clientY]; }, { passive: true });

  var els = [].slice.call(hero.querySelectorAll('[data-appear]'));
  var parts = [];
  els.forEach(function (el) {
    el.removeAttribute('data-appear'); // the generic appear effect no longer drives these
    var heading = el.querySelector('h1, h2');
    if (el.querySelector('img')) { el.setAttribute('data-intro', 'photo'); parts.push({ el: el, kind: 'photo' }); }
    else if (heading) { el.setAttribute('data-intro', 'title'); parts.push({ el: el, kind: 'title', heading: heading }); }
    else {
      var ps = el.querySelectorAll(':scope > p');
      if (ps.length > 1) { // stagger each paragraph
        el.style.setProperty('opacity', '1', 'important');
        el.style.setProperty('transform', 'none', 'important');
        [].forEach.call(ps, function (p) { p.setAttribute('data-intro', 'fade'); parts.push({ el: p, kind: 'fade' }); });
      } else { el.setAttribute('data-intro', 'fade'); parts.push({ el: el, kind: 'fade' }); }
    }
  });
  // The paragraphs and the email line have no data-appear of their own in some layouts.
  [].forEach.call(hero.querySelectorAll('a[href^="mailto:"]'), function (a) {
    var box = a.closest('[data-framer-component-type="RichTextContainer"]') || a;
    if (!box.hasAttribute('data-intro') && !box.closest('[data-intro]')) { box.setAttribute('data-intro', 'fade'); parts.push({ el: box, kind: 'fade' }); }
  });
  // Fallback: if Framer didn't mark any element with data-appear, find the visible photo img.
  if (!parts.some(function (p) { return p.kind === 'photo'; })) {
    var imgEl = null;
    [].forEach.call(hero.querySelectorAll('img'), function (i) {
      if (!imgEl && i.offsetParent !== null) imgEl = i;
    });
    if (imgEl) {
      var wrap = imgEl.parentElement;
      while (wrap && wrap !== hero) {
        var r = wrap.getBoundingClientRect();
        if (r.width > 100 && r.height > 100) break;
        wrap = wrap.parentElement;
      }
      if (wrap && wrap !== hero) {
        wrap.setAttribute('data-intro', 'photo');
        parts.push({ el: wrap, kind: 'photo' });
      }
    }
  }

  // Split the title into words wrapped in masks.
  parts.forEach(function (p) {
    if (p.kind !== 'title') return;
    var walker = document.createTreeWalker(p.heading, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    p.words = [];
    nodes.forEach(function (t) {
      var frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
        var mask = document.createElement('span'); mask.className = 'intro-w';
        var inner = document.createElement('span'); inner.textContent = w;
        mask.appendChild(inner); frag.appendChild(mask); p.words.push(inner);
      });
      t.parentNode.replaceChild(frag, t);
    });
  });

  root.classList.add('intro');

  // Delays follow the order things sit on screen (top to bottom, then left to right).
  var visible = parts.filter(function (p) { return p.el.getClientRects().length; });
  visible.sort(function (a, b) {
    var ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
    return Math.abs(ra.top - rb.top) > 24 ? ra.top - rb.top : ra.left - rb.left;
  });
  var t = 0.1;
  visible.forEach(function (p) {
    if (p.kind === 'photo') { p.el.style.setProperty('--d', t.toFixed(2) + 's'); t += 0.35; }
    else if (p.kind === 'title') {
      p.words.forEach(function (w, i) { w.style.setProperty('--d', (t + i * 0.07).toFixed(2) + 's'); });
      t += 0.25 + p.words.length * 0.07;
    } else { p.el.style.setProperty('--d', t.toFixed(2) + 's'); t += 0.12; }
  });

  // Start once the photo is ready (or after a short cap), so the reveal isn't empty.
  var img = hero.querySelector('[data-intro="photo"] img');
  var started = false;
  function go() {
    if (started) return; started = true;
    void hero.offsetWidth; // commit the start state
    root.classList.add('intro-go'); // final state; the classes stay so it holds
    setTimeout(function () { root.classList.add('intro-done'); }, (t + 1.9) * 1000);
    // Hand the photo over to the tilt as soon as its own reveal has finished (not after
    // the whole intro), so hovering it early already works.
    var photo = visible.filter(function (p) { return p.kind === 'photo'; })[0];
    if (photo) setTimeout(function () {
      photo.el.classList.add('hp-live');
      tilt(photo.el);
    }, ((parseFloat(photo.el.style.getPropertyValue('--d')) || 0) + 1.5) * 1000);
  }
  var ready = img && img.decode ? img.decode().catch(function () {}) : Promise.resolve();
  ready.then(function () { setTimeout(go, 60); });
  setTimeout(go, 900);

  /* Hero photo tilt.
     Desktop: tilts toward the cursor, with a soft light that follows and a shadow that
     shifts. Mobile: follows the finger while touching; otherwise the phone's tilt (where
     the browser allows it without a permission prompt), plus a gentle tilt with scroll. */
  function tilt(photo) {
    // Keep the photo's own rounded corners (from the Framer CSS) while it's transformed.
    var radius = getComputedStyle(photo).borderRadius;
    if (!parseFloat(radius)) radius = '16px';
    if (getComputedStyle(photo).position === 'static') photo.style.position = 'relative';
    photo.style.setProperty('--hp-r', radius);
    var sheen = document.createElement('div');
    sheen.className = 'hp-sheen';
    photo.appendChild(sheen);

    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var tx = 0, ty = 0, tg = 0;   // target: x/y in -1…1, glow 0…1
    var x = 0, y = 0, g = 0, sc = 0, tsc = 0; // smoothed; sc = scroll tilt (deg)
    var touching = false, gyro = false, base = null;

    function clampS(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
    function fromPoint(cx, cy) {
      var r = photo.getBoundingClientRect();
      tx = clampS(((cx - r.left) / r.width) * 2 - 1);
      ty = clampS(((cy - r.top) / r.height) * 2 - 1);
    }

    var raf = 0, tmr = 0, last = 0;
    function frame(now) {
      if (raf) cancelAnimationFrame(raf);
      if (tmr) clearTimeout(tmr);
      raf = tmr = 0;
      now = now || performance.now();
      var dt = last ? Math.min(now - last, 100) : 16; last = now;
      var a = 1 - Math.exp(-dt / 140);
      x += (tx - x) * a; y += (ty - y) * a; g += (tg - g) * a; sc += (tsc - sc) * a;
      var rx = -y * 9 + sc, ry = x * 12;
      photo.style.setProperty('--tilt', 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + (1 + 0.025 * g).toFixed(4) + ')');
      photo.style.boxShadow = (-x * 18).toFixed(1) + 'px ' + (14 + y * 10).toFixed(1) + 'px 40px -18px rgba(35, 20, 60, ' + (0.18 + 0.17 * g).toFixed(3) + ')';
      sheen.style.setProperty('--mx', ((x + 1) * 50).toFixed(1) + '%');
      sheen.style.setProperty('--my', ((y + 1) * 50).toFixed(1) + '%');
      sheen.style.setProperty('--glow', g.toFixed(3));
      var moving = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tg - g) + Math.abs(tsc - sc) > 0.002;
      if (moving) kick(); else last = 0;
    }
    // Some browsers pause requestAnimationFrame until the page gets focus (it then
    // only reacted after a click): a timer fallback keeps it moving either way.
    function kick() {
      if (raf || tmr) return;
      raf = requestAnimationFrame(frame);
      tmr = setTimeout(function () { frame(); }, 34);
    }

    if (fine) {
      // Listen on the window (not just the photo), so it reacts to wherever the cursor is.
      var over = false;
      function follow(cx, cy) {
        var r = photo.getBoundingClientRect();
        var inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
        if (inside) { fromPoint(cx, cy); tg = 1; over = true; kick(); }
        else if (over) { tx = ty = 0; tg = 0; over = false; kick(); }
      }
      window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') follow(e.clientX, e.clientY); }, { passive: true });
      document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && over) { tx = ty = 0; tg = 0; over = false; kick(); } });
      // Scrolling moves the photo under a still cursor.
      window.addEventListener('scroll', function () { if (ptr) follow(ptr[0], ptr[1]); }, { passive: true });
      if (ptr) follow(ptr[0], ptr[1]); // cursor already resting on the photo
      return;
    }

    // Touch: follow the finger (scrolling still works; nothing is blocked).
    photo.addEventListener('touchstart', function (e) { touching = true; var t0 = e.touches[0]; fromPoint(t0.clientX, t0.clientY); tg = 1; kick(); }, { passive: true });
    photo.addEventListener('touchmove', function (e) { var t0 = e.touches[0]; fromPoint(t0.clientX, t0.clientY); kick(); }, { passive: true });
    function release() { touching = false; if (!gyro) { tx = ty = 0; } tg = gyro ? 0.5 : 0; kick(); }
    photo.addEventListener('touchend', release, { passive: true });
    photo.addEventListener('touchcancel', release, { passive: true });

    // Phone tilt, only where no permission prompt is needed (e.g. Android Chrome).
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', function (e) {
        if (e.beta == null || e.gamma == null || touching) return;
        if (base === null) base = e.beta; // the way the phone is held when the page opens
        gyro = true;
        tx = clampS(e.gamma / 25);
        ty = clampS((e.beta - base) / 25);
        tg = 0.5;
        kick();
      });
    }

    // Gentle tilt with scroll: the photo leans back as it moves up the screen.
    function onScroll() {
      var r = photo.getBoundingClientRect(), vh = window.innerHeight;
      var off = (r.top + r.height / 2 - vh / 2) / vh; // -0.5 … 0.5 around the middle
      tsc = Math.max(-8, Math.min(8, off * 14));
      kick();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();

/* Fallback tilt: activates on the visible hero photo when intro.js finds no [data-appear]
   elements (some Framer layout variants omit them). Runs after full hydration. */
(function () {
  function activateTilt() {
    if (document.querySelector('.hp-live')) return; // already active
    var hero = document.querySelector('.framer-9h7oje');
    if (!hero) return;
    var imgEl = null;
    [].forEach.call(hero.querySelectorAll('img'), function (i) {
      if (!imgEl && i.offsetParent !== null && i.offsetWidth > 10) imgEl = i;
    });
    if (!imgEl) return;
    var wrap = imgEl.parentElement;
    while (wrap && wrap !== hero) {
      if (wrap.offsetWidth > 100 && wrap.offsetHeight > 100) break;
      wrap = wrap.parentElement;
    }
    if (!wrap || wrap === hero) return;
    // Add CSS hook needed by intro.css (.hp-live applies the tilt transform)
    wrap.setAttribute('data-intro', 'photo');
    wrap.classList.add('hp-live');
    // Minimal tilt: shared logic without depending on the IIFE above
    var sheen = document.createElement('div');
    sheen.className = 'hp-sheen';
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    wrap.appendChild(sheen);
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var tx = 0, ty = 0, tg = 0, x = 0, y = 0, g = 0, raf = 0, tmr = 0, last = 0, over = false;
    function clampS(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
    function fromPoint(cx, cy) {
      var r = wrap.getBoundingClientRect();
      tx = clampS(((cx - r.left) / r.width) * 2 - 1);
      ty = clampS(((cy - r.top) / r.height) * 2 - 1);
    }
    function frame(now) {
      if (raf) cancelAnimationFrame(raf); if (tmr) clearTimeout(tmr); raf = tmr = 0;
      now = now || performance.now();
      var dt = last ? Math.min(now - last, 100) : 16; last = now;
      var a = 1 - Math.exp(-dt / 140);
      x += (tx - x) * a; y += (ty - y) * a; g += (tg - g) * a;
      var rx = -y * 9, ry = x * 12;
      wrap.style.setProperty('--tilt', 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + (1 + 0.025 * g).toFixed(4) + ')');
      wrap.style.boxShadow = (-x * 18).toFixed(1) + 'px ' + (14 + y * 10).toFixed(1) + 'px 40px -18px rgba(35,20,60,' + (0.18 + 0.17 * g).toFixed(3) + ')';
      sheen.style.setProperty('--mx', ((x + 1) * 50).toFixed(1) + '%');
      sheen.style.setProperty('--my', ((y + 1) * 50).toFixed(1) + '%');
      sheen.style.setProperty('--glow', g.toFixed(3));
      var moving = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tg - g) > 0.002;
      if (moving) kick(); else last = 0;
    }
    function kick() { if (raf || tmr) return; raf = requestAnimationFrame(frame); tmr = setTimeout(frame, 34); }
    if (fine) {
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = wrap.getBoundingClientRect();
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (inside) { fromPoint(e.clientX, e.clientY); tg = 1; over = true; kick(); }
        else if (over) { tx = ty = 0; tg = 0; over = false; kick(); }
      }, { passive: true });
    }
  }
  if (document.readyState === 'complete') { activateTilt(); }
  else { window.addEventListener('load', activateTilt); }
})();

