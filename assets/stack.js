/* "My design stack": every logo visible at once, no waiting for a ticker.
   The scrolling strip (desktop) and swipe row (mobile) are replaced by one grid built
   from the same tiles. Parallax assembly: the logos start scattered around the section
   at different depths (near = big and sharp, far = small and blurred) and, as you
   scroll, fly in at different speeds and settle into the grid.
   Once assembled (desktop): mouse drift. All cards slide with the cursor by depth, and
   the ones near it lean toward it, tilt to face it and grow slightly. */
(function () {
  var tools = document.querySelector('.framer-1sv6mr3');
  if (!tools) return;
  var ticker = tools.querySelector('section[style*="mask-image"] ul');
  if (!ticker) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Original tiles only (the ticker script appends aria-hidden clones).
  var tiles = [].filter.call(ticker.children, function (li) { return !li.hasAttribute('aria-hidden'); })
    .map(function (li) { return li.querySelector('a') || li.firstElementChild; })
    .filter(Boolean);
  if (!tiles.length) return;

  var grid = document.createElement('ul');
  grid.className = 'sk-grid';
  grid.setAttribute('aria-label', 'Design stack');
  var lis = [];
  var items = tiles.map(function (tile) {
    var li = document.createElement('li');
    li.className = 'sk-item';
    var inner = document.createElement('div');
    inner.className = 'sk-inner';
    var clone = tile.cloneNode(true);
    // Some tiles are wrapped in an extra Framer "-container" div: unwrap them.
    if (/-container\b/.test(clone.className) && clone.firstElementChild) clone = clone.firstElementChild;
    clone.removeAttribute('tabindex');
    clone.classList.add('sk-card');
    // Tag the parts so the CSS can size every tile the same way.
    var box = clone.querySelector('div[style*="background-color"]');
    if (box) {
      box.classList.add('sk-tile');
      var logo = box.firstElementChild;
      if (logo) logo.classList.add('sk-logo');
    }
    var label = clone.querySelector('[data-framer-component-type="RichTextContainer"]');
    if (label) label.classList.add('sk-label');
    inner.appendChild(clone);
    li.appendChild(inner);
    grid.appendChild(li);
    lis.push(li);
    return inner;
  });
  tools.appendChild(grid);
  tools.classList.add('sk-ready'); // hides the ticker and the mobile swipe row

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } // easeInOutCubic

  // Fixed pseudo-random layout per tile (same every visit).
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  var n = items.length;
  // Depths spread evenly (not random), so no tile ends up tiny and barely moving.
  var DEPTHS = [1.1, 0.6, 0.95, 1.2, 0.75, 1.0, 0.65, 1.15, 0.85, 0.9];
  var depth = items.map(function (_, i) { return DEPTHS[i % DEPTHS.length]; }); // 0.6 far … 1.2 near
  // Every tile starts clearly tilted (alternating direction, 18–45°).
  var spin = items.map(function (_, i) { return (i % 2 ? 1 : -1) * (18 + 27 * rnd(i, 2)); });
  var scatter = [];

  function layout() {
    var g = grid.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    var gcx = g.left + g.width / 2, gcy = g.top + g.height / 2;
    scatter = lis.map(function (li, i) {
      var r = li.getBoundingClientRect();
      var ox = (r.left + r.width / 2 - gcx) / Math.max(1, g.width / 2);   // -1 … 1
      var oy = (r.top + r.height / 2 - gcy) / Math.max(1, g.height / 2); // -1 … 1
      // Outward from the grid centre; centre tiles pick a side. Every tile travels at
      // least ~25% of the width and ~15% of the height; nearer layers a bit further.
      var ux = Math.abs(ox) > 0.25 ? (ox > 0 ? 1 : -1) : (rnd(i, 4) > 0.5 ? 1 : -1);
      var uy = Math.abs(oy) > 0.25 ? (oy > 0 ? 1 : -1) : (rnd(i, 3) > 0.5 ? 1 : -1);
      var reach = 0.65 + 0.25 * depth[i];
      var dx = ux * (0.25 + 0.22 * Math.abs(ox) + 0.1 * rnd(i, 5)) * vw * reach;
      var dy = uy * (0.15 + 0.2 * rnd(i, 6)) * vh * reach;
      return [dx, dy];
    });
  }

  var target = 0, cur = 0;
  var section = tools.closest('#experience') || tools;
  function measure() {
    var vh = window.innerHeight, r = grid.getBoundingClientRect();
    // Starts once the grid is on screen (top in the lower 5%) and settles exactly when
    // the section (one full screen tall) fills the window, so the footer never shows
    // while the tiles are still flying in.
    var end = r.top - section.getBoundingClientRect().top; // grid top when the section top hits 0
    target = clamp((vh * 0.95 - r.top) / Math.max(vh * 0.3, vh * 0.95 - end));
  }

  // Mouse drift (desktop). Pointer position in viewport px and an "engaged" amount
  // (1 while the cursor is over the section), all smoothed in tick().
  var mx = 0, my = 0, tmx = 0, tmy = 0, eng = 0, teng = 0;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clampS(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }

  function render(p) {
    // The drift fades in as the tiles finish assembling.
    var w = eng * clamp((p - 0.85) / 0.15);
    var sr = w > 0.001 ? tools.getBoundingClientRect() : null;
    var gx = sr ? clampS((mx - sr.left) / sr.width * 2 - 1) : 0;
    var gy = sr ? clampS((my - sr.top) / sr.height * 2 - 1) : 0;
    for (var i = 0; i < n; i++) {
      var d = depth[i];
      // Near layers start first and cover more distance, so they move faster than the
      // far ones: the tiles land at different moments (parallax).
      var delay = (1.2 - d) * 0.2;
      var t = clamp((p - delay) / 0.8);
      var k = 1 - ease(t); // 1 scattered … 0 in place
      var s = scatter[i] || [0, 0];
      var x = s[0] * k, y = s[1] * k;
      var rot = spin[i] * k;
      var sc = 1 + (d - 0.7) * 1.1 * k; // near ones bigger, far ones smaller while scattered
      var rx = 0, ry = 0;
      if (w > 0.001) {
        // 1) Group drift: every card slides with the cursor, nearer layers further.
        x += gx * 26 * d * w;
        y += gy * 16 * d * w;
        // 2) Cards close to the cursor lean toward it, tilt to face it and grow a bit.
        var c = lis[i].getBoundingClientRect();
        var dx = mx - (c.left + c.width / 2), dy = my - (c.top + c.height / 2);
        var f = Math.exp(-(dx * dx + dy * dy) / (2 * 160 * 160)) * w; // 0 … 1 by distance
        x += dx * 0.16 * f;
        y += dy * 0.16 * f;
        ry = clampS(dx / 110) * 16 * f;
        rx = -clampS(dy / 110) * 16 * f;
        sc += 0.07 * f;
      }
      var blur = Math.max(0, (0.9 - d)) * 12 * k;
      var el = items[i];
      el.style.transform = 'perspective(700px) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      el.style.filter = blur > 0.05 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
      el.style.opacity = clamp(t * 2.2).toFixed(3); // hidden until it starts moving in
      el.style.zIndex = String(Math.round(d * 10));
    }
  }

  var raf = 0, last = 0;
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 16;
    last = now;
    var a = 1 - Math.exp(-dt / 220);
    cur += (target - cur) * a;
    // The drift follows the cursor faster than the scroll assembly, with a soft lag.
    var b = 1 - Math.exp(-dt / 120);
    mx += (tmx - mx) * b; my += (tmy - my) * b; eng += (teng - eng) * b;
    var done = Math.abs(target - cur) < 0.0005 && Math.abs(tmx - mx) < 0.3 && Math.abs(tmy - my) < 0.3 && Math.abs(teng - eng) < 0.002;
    if (done) { cur = target; mx = tmx; my = tmy; eng = teng; }
    render(cur);
    if (!done) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  if (reduce) return; // static grid, no motion

  function onScroll() { measure(); kick(); }
  function onResize() {
    items.forEach(function (el) { el.style.transform = 'none'; });
    layout(); measure(); render(cur); kick();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  if (fine) {
    tools.addEventListener('pointermove', function (ev) {
      if (teng === 0) { mx = ev.clientX; my = ev.clientY; } // no jump on first entry
      tmx = ev.clientX; tmy = ev.clientY; teng = 1;
      kick();
    });
    tools.addEventListener('pointerleave', function () { teng = 0; kick(); });
    // Scrolling moves the cards under a still cursor: keep the effect in step.
    window.addEventListener('scroll', function () { if (teng) kick(); }, { passive: true });
  }
  layout(); measure(); cur = target; render(cur);
})();
