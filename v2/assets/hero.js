/* Editorial hero: cinematic curtain intro + Screen 2 scroll reveal. */
(function () {

  /* A reload starts at the top so the intro is seen; back/forward keeps its position. */
  var nav = performance.getEntriesByType('navigation')[0];
  var reloaded = nav && nav.type === 'reload';
  history.scrollRestoration = reloaded || window.mxReturning ? 'manual' : 'auto';
  if (reloaded) {
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Skills: fade in while blurred, then snap into focus (timing as on worksruthi.com).
     Phones: no blur, each line just rises in like the quote above it (see hero.css). ── */
  (function () {
    var els = document.querySelectorAll('.hero-s2-skills-track span');
    if (!els.length || reduced) return;
    var queued = false;
    var mobile = window.matchMedia('(max-width: 767px)'); /* same breakpoint as hero.css */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
        });
      }, { threshold: 0.2 });
      [].forEach.call(els, function (el) { el.classList.add('skill-rise'); io.observe(el); });
    }
    function update() {
      queued = false;
      if (mobile.matches) {
        [].forEach.call(els, function (el) { el.style.opacity = el.style.filter = ''; });
        return;
      }
      var vh = window.innerHeight;
      [].forEach.call(els, function (el) {
        /* Fade starts at 80% of the viewport and spans 3.5 lines, so 3 are blurred at a time */
        var p = (vh * 0.8 - el.getBoundingClientRect().top) / (parseFloat(getComputedStyle(el).fontSize) * 1.23 * 3.5);
        p = p < 0 ? 0 : p > 1 ? 1 : p;
        el.style.opacity = p.toFixed(3);
        /* 3px blur held until 85%, gone by 87%; the CSS transition smooths the snap */
        var blur = 3 * Math.min(1, Math.max(0, (0.87 - p) / 0.02));
        el.style.filter = 'blur(' + blur.toFixed(2) + 'px)';
      });
    }
    function queue() {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    update();
  })();

  /* ── Screen 2 scroll reveal ── */
  function setupReveal() {
    var els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return;
    if (reduced) {
      [].forEach.call(els, function (el) { el.classList.add('is-visible'); });
      return;
    }
    [].forEach.call(els, function (el, i) {
      el.style.setProperty('--hero-delay', (i * 0.15) + 's');
    });
    if (!('IntersectionObserver' in window)) {
      [].forEach.call(els, function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.2 });
    [].forEach.call(els, function (el) { io.observe(el); });
  }

  var s1 = document.querySelector('.hero-s1');
  if (!s1) { setupReveal(); return; }

  if (reduced) { s1.classList.add('hero-ready'); setupReveal(); return; }

  /* Back from a case study (see assets/return.js): final state, no curtain. */
  if (window.mxReturning) {
    s1.classList.add('hero-ready');
    [].forEach.call(document.querySelectorAll('[data-reveal]'), function (el) { el.classList.add('is-visible'); });
    var live = s1.querySelector('[data-h="photo"] .hero-photo-wrap');
    if (live) { live.classList.add('hp-live'); tilt(live); }
    return;
  }

  /* Hero sits in its final state under the curtain: no entrance of its own */
  s1.classList.add('hero-ready');
  var live = s1.querySelector('[data-h="photo"] .hero-photo-wrap');
  if (live) { live.classList.add('hp-live'); tilt(live); }

  /* ─────────────────────────────────────────────────────────────
     CURTAIN — two phases:
     Phase 1  Hello (pause) → meet (small) → Marta (immediately)
     Phase 2  "a product designer who" + rolling designs/builds/ships
     Then zoom through the dot of the "i" into the hero.
     ───────────────────────────────────────────────────────────── */
  var SPRING = 'cubic-bezier(.16,1,.3,1)';
  var SNAP   = 'cubic-bezier(0.4,0,1,1)';

  /* Content overrides from admin tool */
  var _c = JSON.parse(localStorage.getItem('pf_content') || '{}');
  function _t(key, fallback) { return _c[key] !== undefined ? _c[key] : fallback; }

  var curtain = document.createElement('div');
  curtain.className = 'hero-curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.innerHTML =
    '<div class="hc-stage">'                             +
    '<div class="hc-phase1">'                            +
      '<div class="hc-word hc-hello">Hello,</div>'       +
      '<div class="hc-word hc-meet">meet</div>'          +
      '<div class="hc-word hc-marta">Marta</div>'        +
    '</div>'                                             +
    '<div class="hc-phase2">'                            +
      '<div class="hc-phrase">' + _t('curtain_phrase', 'a senior product designer who') + '</div>' +
      '<div class="hc-roller-wrap">'                     +
        '<span class="hc-rv">' + _t('curtain_w1', 'designs') + '</span>'  +
        '<span class="hc-rv">' + _t('curtain_w2', 'builds')  + '</span>'  +
        '<span class="hc-rv">' + _t('curtain_w3', 'ships')   + '</span>'  +
      '</div>'                                           +
    '</div>'                                             +
    '</div>';
  document.body.appendChild(curtain);
  document.documentElement.classList.remove('hc-boot'); /* the curtain takes over the black */

  var p1 = curtain.querySelector('.hc-phase1');
  var p2 = curtain.querySelector('.hc-phase2');
  var words = p1.querySelectorAll('.hc-word');
  var rvs   = p2.querySelectorAll('.hc-rv');

  /* all three start hidden below */
  rvs[0].style.transform = 'translateY(110%)';
  rvs[0].style.opacity   = '0';
  rvs[1].style.transform = 'translateY(110%)';
  rvs[1].style.opacity   = '0';
  rvs[2].style.transform = 'translateY(110%)';
  rvs[2].style.opacity   = '0';

  /* ── Phase 1: Hello (pause) → meet → Marta right after ── */
  setTimeout(function () { words[0].classList.add('hc-in'); }, 150);  /* Hello, */
  setTimeout(function () { words[1].classList.add('hc-in'); }, 650);  /* meet   */
  setTimeout(function () { words[2].classList.add('hc-in'); }, 800);  /* Marta  */

  /* ── Roller helpers ── */
  function enterRv(el) {
    el.style.transition = 'none';
    el.style.transform  = 'translateY(110%)';
    el.style.opacity    = '0';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.style.transition = 'transform 0.4s ' + SPRING + ', opacity 0.3s ease';
        el.style.transform  = 'translateY(0)';
        el.style.opacity    = '1';
      });
    });
  }
  function exitRv(el) {
    el.style.transition = 'transform 0.3s ' + SNAP + ', opacity 0.25s ease';
    el.style.transform  = 'translateY(-110%)';
    el.style.opacity    = '0';
  }

  /* ── Phase 2 transition ──
     Timeline (ms from load):
       1500  Phase 1 fades out
       1800  Phase 2 fades in
       2800  designs rolls in
       3800  builds replaces designs
       4800  ships replaces builds
       5600  zoom into the dot of the "i" (0.5s), which opens onto the hero
  ── */
  setTimeout(function () {
    p1.style.transition = 'opacity 0.3s ease';
    p1.style.opacity    = '0';
  }, 1500);

  setTimeout(function () {
    p1.style.visibility = 'hidden';
    p2.style.transition = 'opacity 0.35s ease';
    p2.style.opacity    = '1';

    setTimeout(function () { enterRv(rvs[0]); }, 1000);                 /* designs 2800ms */
    setTimeout(function () { exitRv(rvs[0]); enterRv(rvs[1]); }, 2000); /* builds  3800ms */
    setTimeout(function () { exitRv(rvs[1]); enterRv(rvs[2]); }, 3000); /* ships   4800ms */
  }, 1800);

  /* ── Zoom into the dot of the "i": it is a window onto the hero, and it grows until
     the window is the whole screen ── */
  var ZOOM = 500;

  /* Where the dot sits and how big it is, in px relative to the glyph's origin and
     baseline. Found by drawing the letter large and reading its topmost blob of ink. */
  function findDot(font) {
    var S = 400, c = document.createElement('canvas');
    c.width = c.height = S * 1.5;
    var ctx = c.getContext('2d');
    ctx.font = font.weight + ' ' + S + 'px ' + font.family;
    ctx.fillText('i', S / 2, S);
    var data = ctx.getImageData(0, 0, c.width, c.height).data;
    var top = -1, bottom = -1, left = c.width, right = 0;
    for (var y = 0; y < c.height; y++) {
      var ink = false;
      for (var x = 0; x < c.width; x++) {
        if (data[(y * c.width + x) * 4 + 3] > 127) {
          ink = true;
          if (x < left) left = x;
          if (x > right) right = x;
        }
      }
      if (ink) { if (top < 0) top = y; bottom = y; } else if (top >= 0) break;
    }
    var k = parseFloat(font.size) / S;
    return {
      x: ((left + right + 1) / 2 - S / 2) * k,
      y: ((top + bottom + 1) / 2 - S) * k,
      r: Math.min(right - left + 1, bottom - top + 1) / 2 * k
    };
  }

  /* Viewport position and radius of that dot in the last word. A word without an "i"
     (edited in admin) opens the window from its middle instead. */
  function dotTarget(el) {
    var text = el.textContent, at = text.indexOf('i');
    if (at < 0) {
      var box = el.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2, r: 4 };
    }
    var base = document.createElement('span');
    base.style.cssText = 'display:inline-block;width:0;height:0'; /* its top is the baseline */
    var ch = document.createElement('span');
    ch.textContent = 'i';
    el.textContent = text.slice(0, at);
    el.appendChild(base);
    el.appendChild(ch);
    el.appendChild(document.createTextNode(text.slice(at + 1)));

    var cs = getComputedStyle(el);
    var dot = findDot({ weight: cs.fontWeight, size: cs.fontSize, family: cs.fontFamily });
    /* The window takes the dot's place: drop the painted dot (dotless i), or its blur
       would leave a glow around the circle */
    ch.textContent = '\u0131';
    return {
      x: ch.getBoundingClientRect().left + dot.x,
      y: base.getBoundingClientRect().top + dot.y,
      r: dot.r
    };
  }

  function zoom() {
    var stage = curtain.querySelector('.hc-stage');
    /* A slow or background tab can run the word roll late: settle on the last word
       before measuring where its dot is */
    [].forEach.call(rvs, function (rv, i) {
      rv.style.transition = 'none';
      rv.style.transform = i === 2 ? 'translateY(0)' : 'translateY(-110%)';
      rv.style.opacity = i === 2 ? '1' : '0';
    });
    var t = dotTarget(rvs[2]);
    var vw = window.innerWidth, vh = window.innerHeight;
    var end = 1.03 * Math.sqrt(vw * vw + vh * vh) / 2 / t.r; /* circle reaches the corners */
    stage.style.transformOrigin = t.x + 'px ' + t.y + 'px';

    var start = 0;
    function frame(now) {
      if (!start) start = now;
      var p = Math.min(1, (now - start) / ZOOM);
      /* Ease in only (cubic) on the zoom level itself: it keeps gathering speed until
         the circle has swallowed the screen, with no braking. The drift to the centre
         keeps in step. */
      var e = p * p * p;
      var s = Math.pow(end, e);
      var dx = (vw / 2 - t.x) * e, dy = (vh / 2 - t.y) * e;
      stage.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')';
      /* The letters fade out on the zoom's own curve, so both speed up together; they
         are gone at 0.42s. The grid behind stays put. */
      var seen = Math.max(0, 1 - e / Math.pow(420 / ZOOM, 3)); /* cubed, as e is */
      stage.style.opacity = seen;
      /* ...and blur as they go, up to 14px on screen. The filter is applied before the
         zoom scales the stage, hence the division. */
      stage.style.filter = 'blur(' + (14 * (1 - seen) / s) + 'px)';
      stage.style.visibility = seen ? 'visible' : 'hidden';
      /* Cut the same circle out of the whole curtain, so the hero shows through it */
      var r = t.r * s * 1.02;
      var hole = 'radial-gradient(circle at ' + (t.x + dx) + 'px ' + (t.y + dy) + 'px, ' +
        'transparent ' + r + 'px, #000 ' + (r + 1) + 'px)';
      curtain.style.webkitMaskImage = curtain.style.maskImage = hole;
      if (p < 1) requestAnimationFrame(frame); else curtain.remove();
    }
    requestAnimationFrame(frame);
  }

  setTimeout(zoom, 5600);

  setupReveal();

  /* ── Hero photo tilt ────────────────────────────────────────────
     Desktop : tilts toward the cursor with a soft light + shadow.
     Mobile  : follows the finger while touching; gyro where available.
     ─────────────────────────────────────────────────────────────── */
  function tilt(photo) {
    var radius = getComputedStyle(photo).borderRadius;
    if (!parseFloat(radius)) radius = '12px';
    if (getComputedStyle(photo).position === 'static') photo.style.position = 'relative';
    photo.style.setProperty('--hp-r', radius);
    var sheen = document.createElement('div');
    sheen.className = 'hp-sheen';
    photo.appendChild(sheen);

    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var tx = 0, ty = 0, tg = 0;
    var x  = 0, y  = 0, g  = 0, sc = 0, tsc = 0;
    var touching = false, gyro = false, base = null;

    function clampS(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
    function fromPoint(cx, cy) {
      var r = photo.getBoundingClientRect();
      tx = clampS(((cx - r.left) / r.width)  * 2 - 1);
      ty = clampS(((cy - r.top)  / r.height) * 2 - 1);
    }

    var raf = 0, tmr = 0, last = 0;
    function frame(now) {
      if (raf) cancelAnimationFrame(raf); if (tmr) clearTimeout(tmr); raf = tmr = 0;
      now = now || performance.now();
      var dt = last ? Math.min(now - last, 100) : 16; last = now;
      var a = 1 - Math.exp(-dt / 140);
      x += (tx - x) * a; y += (ty - y) * a; g += (tg - g) * a; sc += (tsc - sc) * a;
      var rx = -y * 9 + sc, ry = x * 12;
      photo.style.setProperty('--tilt',
        'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + (1 + 0.025 * g).toFixed(4) + ')');
      photo.style.boxShadow =
        (-x * 18).toFixed(1) + 'px ' + (14 + y * 10).toFixed(1) + 'px 40px -18px rgba(35,20,60,' + (0.18 + 0.17 * g).toFixed(3) + ')';
      sheen.style.setProperty('--mx',   ((x + 1) * 50).toFixed(1) + '%');
      sheen.style.setProperty('--my',   ((y + 1) * 50).toFixed(1) + '%');
      sheen.style.setProperty('--glow', g.toFixed(3));
      var moving = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tg - g) + Math.abs(tsc - sc) > 0.002;
      if (moving) kick(); else last = 0;
    }
    function kick() {
      if (raf || tmr) return;
      raf = requestAnimationFrame(frame);
      tmr = setTimeout(function () { frame(); }, 34);
    }

    if (fine) {
      var over = false, ptr2 = null;
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        ptr2 = [e.clientX, e.clientY];
        var r = photo.getBoundingClientRect();
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (inside) { fromPoint(e.clientX, e.clientY); tg = 1; over = true; kick(); }
        else if (over) { tx = ty = 0; tg = 0; over = false; kick(); }
      }, { passive: true });
      document.addEventListener('mouseout', function (e) {
        if (!e.relatedTarget && over) { tx = ty = 0; tg = 0; over = false; kick(); }
      });
      window.addEventListener('scroll', function () {
        if (ptr2) {
          var r = photo.getBoundingClientRect();
          var inside = ptr2[0] >= r.left && ptr2[0] <= r.right && ptr2[1] >= r.top && ptr2[1] <= r.bottom;
          if (inside) { fromPoint(ptr2[0], ptr2[1]); tg = 1; over = true; kick(); }
          else if (over) { tx = ty = 0; tg = 0; over = false; kick(); }
        }
      }, { passive: true });
      return;
    }

    photo.addEventListener('touchstart', function (e) { touching = true; var t0 = e.touches[0]; fromPoint(t0.clientX, t0.clientY); tg = 1; kick(); }, { passive: true });
    photo.addEventListener('touchmove',  function (e) { var t0 = e.touches[0]; fromPoint(t0.clientX, t0.clientY); kick(); }, { passive: true });
    function release() { touching = false; if (!gyro) { tx = ty = 0; } tg = gyro ? 0.5 : 0; kick(); }
    photo.addEventListener('touchend',   release, { passive: true });
    photo.addEventListener('touchcancel', release, { passive: true });

    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', function (e) {
        if (e.beta == null || e.gamma == null || touching) return;
        if (base === null) base = e.beta;
        gyro = true; tx = clampS(e.gamma / 25); ty = clampS((e.beta - base) / 25); tg = 0.5; kick();
      });
    }

    window.addEventListener('scroll', function () {
      var r = photo.getBoundingClientRect(), vh = window.innerHeight;
      tsc = Math.max(-8, Math.min(8, ((r.top + r.height / 2 - vh / 2) / vh) * 14)); kick();
    }, { passive: true });
  }
})();
