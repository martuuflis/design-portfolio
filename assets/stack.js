/* "My design stack": every logo visible at once, no waiting for a ticker.
   The scrolling strip (desktop) and swipe row (mobile) are replaced by one grid built
   from the same tiles. Parallax assembly: the logos start scattered around the section
   at different depths (near = big and sharp, far = small and blurred) and, as you
   scroll, fly in at different speeds and settle into the grid.
   Once assembled, they drift slightly with the pointer according to their depth. */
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
  var depth = items.map(function (_, i) { return 0.25 + 0.95 * rnd(i, 1); }); // 0.25 far … 1.2 near
  var spin = items.map(function (_, i) { return (rnd(i, 2) - 0.5) * 90; });   // starting tilt, deg
  var lift = items.map(function (_, i) { return (rnd(i, 3) - 0.35) * 1.0; }); // vertical scatter, × vh
  var scatter = [];

  function layout() {
    var g = grid.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    var gcx = g.left + g.width / 2;
    scatter = lis.map(function (li, i) {
      var r = li.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      // Push each tile outward from the grid centre, further for nearer layers, so
      // they fill the width of the screen; plus a little sideways jitter.
      var out = (cx - gcx) / Math.max(1, g.width / 2); // -1 … 1
      var dx = out * vw * (0.22 + 0.32 * depth[i]) + (rnd(i, 4) - 0.5) * vw * 0.16;
      var dy = lift[i] * vh * (0.45 + 0.55 * depth[i]);
      return [dx, dy];
    });
  }

  var target = 0, cur = 0;
  function measure() {
    var vh = window.innerHeight, r = grid.getBoundingClientRect();
    // Wait until the section is well on screen: 0 while the grid top is in the lower
    // ~10% of the screen, 1 once it is ~35% from the top.
    target = clamp((vh * 0.9 - r.top) / (vh * 0.55));
  }

  // Pointer parallax (desktop): -1 … 1, smoothed.
  var px = 0, py = 0, tpx = 0, tpy = 0;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function render(p) {
    for (var i = 0; i < n; i++) {
      var d = depth[i];
      // Near layers start first and cover more distance, so they move faster than the
      // far ones: the tiles land at different moments (parallax).
      var delay = (1.2 - d) * 0.2;
      var t = clamp((p - delay) / 0.8);
      var k = 1 - ease(t); // 1 scattered … 0 in place
      var s = scatter[i] || [0, 0];
      var x = s[0] * k + px * 14 * d;
      var y = s[1] * k + py * 10 * d;
      var rot = spin[i] * k;
      var sc = 1 + (d - 0.7) * 1.1 * k; // near ones bigger, far ones smaller while scattered
      var blur = Math.max(0, (0.7 - d)) * 10 * k;
      var el = items[i];
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      el.style.filter = blur > 0.05 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
      el.style.opacity = (0.35 + 0.65 * clamp(t * 1.6)).toFixed(3);
      el.style.zIndex = String(Math.round(d * 10));
    }
  }

  var raf = 0, last = 0;
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 16;
    last = now;
    var a = 1 - Math.exp(-dt / 140);
    cur += (target - cur) * a;
    px += (tpx - px) * a; py += (tpy - py) * a;
    var done = Math.abs(target - cur) < 0.0005 && Math.abs(tpx - px) < 0.002 && Math.abs(tpy - py) < 0.002;
    if (done) { cur = target; px = tpx; py = tpy; }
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
      if (target < 1) return;
      var r = tools.getBoundingClientRect();
      tpx = ((ev.clientX - r.left) / r.width - 0.5) * 2;
      tpy = ((ev.clientY - r.top) / r.height - 0.5) * 2;
      kick();
    });
    tools.addEventListener('pointerleave', function () { tpx = tpy = 0; kick(); });
  }
  layout(); measure(); cur = target; render(cur);
})();
