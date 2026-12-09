/* Case-study header: hides while scrolling down, returns on scroll up, and keeps the
   name legible: white by default, dark when the backdrop is light enough that dark
   text has more contrast (measured from the image/colour under the name). */
(function () {
  var root = document.documentElement, last = window.scrollY, ticking = false;

  var heroWhite = root.hasAttribute('data-hero-white');
  var DARK = [35, 47, 52];               /* #232f34, the dark text colour */
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(r, g, b) { return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
  var DARK_L = lum(DARK[0], DARK[1], DARK[2]);
  /* true when white text has more contrast than dark text on a background of luminance L */
  function whiteWins(L) { return 1.05 / (L + 0.05) >= (L + 0.05) / (DARK_L + 0.05); }

  function parse(c) {
    var m = c.match(/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/);
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  }

  /* Average luminance of the part of an image that sits under `t` (a viewport rect). */
  var cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  cv.width = 32; cv.height = 32;
  function pct(v) { return /%$/.test(v) ? parseFloat(v) / 100 : 0.5; }
  function sample(img, nw, nh, box, fit, posX, posY, t, median) {
    if (!nw || !nh || !box.width || !box.height) return null;
    var sx = box.width / nw, sy = box.height / nh;
    if (fit === 'cover') sx = sy = Math.max(sx, sy);
    else if (fit === 'contain') sx = sy = Math.min(sx, sy);
    else if (fit === 'none') sx = sy = 1;
    var dw = nw * sx, dh = nh * sy;
    var ox = (box.width - dw) * posX, oy = (box.height - dh) * posY;
    var x0 = (t.left - box.left - ox) / sx, y0 = (t.top - box.top - oy) / sy;
    var w = t.width / sx, h = t.height / sy;
    var cx0 = Math.max(0, x0), cy0 = Math.max(0, y0);
    var cx1 = Math.min(nw, x0 + w), cy1 = Math.min(nh, y0 + h);
    if (cx1 - cx0 < 1 || cy1 - cy0 < 1) return null;
    try {
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, cx0, cy0, cx1 - cx0, cy1 - cy0, 0, 0, cv.width, cv.height);
      var d = cx.getImageData(0, 0, cv.width, cv.height).data, n = 0, L = 0, all = [];
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        var v = lum(d[i], d[i + 1], d[i + 2]);
        L += v; n++; all.push(v);
      }
      if (!n) return null;
      if (median) { all.sort(function (a, b) { return a - b; }); return all[n >> 1]; }
      return L / n;
    } catch (e) { return null; }   /* tainted canvas: unknown */
  }
  /* Average luminance of a whole image (cached), used for the cursor / underline. */
  var wholeCache = {};
  function wholeLum(img, nw, nh) {
    var key = img.currentSrc || img.src;
    if (key in wholeCache) return wholeCache[key];
    var L = sample(img, nw, nh, { left: 0, top: 0, width: nw, height: nh }, 'fill', 0.5, 0.5,
      { left: 0, top: 0, width: nw, height: nh }, true);  /* median: the dominant tone, not the bright UI mockups */
    wholeCache[key] = L;
    return L;
  }
  var bgCache = {};
  function bgImage(url) {
    if (!bgCache[url]) { var im = new Image(); im.src = url; bgCache[url] = im; }
    return bgCache[url];
  }

  /* Luminance of what is under a viewport rect (default: the header name), or null. */
  function headerRect() {
    var links = document.querySelectorAll('.framer-8r9qg > a'), link = null;
    for (var k = 0; k < links.length; k++) if (links[k].offsetWidth) { link = links[k]; break; }
    if (!link) return null;
    var lr = link.getBoundingClientRect();
    /* measure where the name sits when shown, even while the bar is slid out of view */
    var shift = link.parentElement.getBoundingClientRect().top;
    return { left: lr.left, top: lr.top - shift, width: lr.width, height: lr.height };
  }
  function backdropLum(t, whole) {
    t = t || headerRect();
    if (!t) return null;
    var els = document.elementsFromPoint(t.left + t.width / 2, t.top + t.height / 2);
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.closest('.framer-8r9qg')) continue;
      var cs = getComputedStyle(e);
      /* data-hero-white pages: everything over the hero image is white (name, underline, cursor) */
      if (e.tagName === 'IMG' && heroWhite && e.getBoundingClientRect().top + window.scrollY < 900 &&
          e.closest('[data-framer-name="hero-section"]')) return 0;
      if (e.tagName === 'IMG' && e.complete && e.naturalWidth) {
        var p = (cs.objectPosition || '50% 50%').split(' ');
        var L = whole ? wholeLum(e, e.naturalWidth, e.naturalHeight) :
          sample(e, e.naturalWidth, e.naturalHeight, e.getBoundingClientRect(),
            cs.objectFit, pct(p[0]), pct(p[1] || p[0]), t);
        if (L !== null) return L;
        continue;
      }
      var m = cs.backgroundImage && cs.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
      if (m) {
        var im = bgImage(m[1]);
        if (im.complete && im.naturalWidth) {
          var bp = (cs.backgroundPosition || '50% 50%').split(' ');
          var L2 = whole ? wholeLum(im, im.naturalWidth, im.naturalHeight) :
            sample(im, im.naturalWidth, im.naturalHeight, e.getBoundingClientRect(),
              /cover|contain/.test(cs.backgroundSize) ? cs.backgroundSize : 'none', pct(bp[0]), pct(bp[1] || bp[0]), t);
          if (L2 !== null) return L2;
        }
        continue;
      }
      var c = parse(cs.backgroundColor);
      if (c && c.a > 0.5) return lum(c.r, c.g, c.b);
    }
    return null;
  }
  /* Same rule as the reference site: look only at the distance moved since the previous
     scroll event. More than 4px in one event slides the bar away (down) or back (up), so a
     slow scroll leaves it where it is. Always shown near the top. Runs on the event itself
     (not on the next frame) so the slide starts the instant the scroll does. */
  function direction() {
    var y = window.scrollY;
    if (y < 10) root.classList.remove('hdr-hidden');
    else if (y > last + 4) root.classList.add('hdr-hidden');
    else if (y < last - 4) root.classList.remove('hdr-hidden');
    last = y;
  }
  function update() {
    var L = backdropLum();
    /* Pages with data-header-dark keep the name black on anything but a really dark
       backdrop (e.g. the purple footer), where white is the only legible option. */
    var pinned = root.hasAttribute('data-header-dark');
    root.classList.toggle('hdr-on-light', L !== null && (pinned ? L >= 0.18 : !whiteWins(L)));
    if (L !== null) root.classList.add('hdr-ready');
    ticking = false;
  }
  /* The cursor and the hover underline share --mx-accent: white over dark backdrops. */
  var px = -1, py = -1, pTick = false;
  function pointerUpdate() {
    pTick = false;
    if (px < 0) return;
    /* whole-image brightness, so the colour doesn't shift while moving across one image */
    var L = backdropLum({ left: px - 12, top: py - 12, width: 24, height: 24 }, true);
    if (L !== null && L < 0.2) root.style.setProperty('--mx-accent', '#fff');
    else root.style.removeProperty('--mx-accent');
  }
  function queuePointer() { if (!pTick) { pTick = true; requestAnimationFrame(pointerUpdate); } }
  document.addEventListener('mousemove', function (e) { px = e.clientX; py = e.clientY; queuePointer(); }, { passive: true });
  window.addEventListener('scroll', queuePointer, { passive: true });

  window.addEventListener('scroll', function () {
    direction();
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('load', update);
  document.addEventListener('load', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, true); /* lazy images */
  window.addEventListener('resize', update);
  update();
  /* never leave the name hidden if the backdrop can't be measured */
  setTimeout(function () { root.classList.add('hdr-ready'); }, 1500);
})();
