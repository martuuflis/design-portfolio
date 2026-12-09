/* Used by the V2 home and by the project pages at the root.
   Footer reveal: scroll-linked, smoothed animation for the "Let's work together!" card.
   - the footer opens from a purple circle at the bottom of the screen and grows to
     fill it, on top of the page, which stays completely still underneath
   - heading words rise one by one from behind a mask
   - email and social links follow, staggered
   - a soft glow follows the pointer across the card */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.framer-1dimr08'));
  if (!cards.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); } // easeOutCubic
  function seg(p, start, len) { return ease(clamp((p - start) / len)); }

  function splitWords(h) {
    if (h.dataset.split) return [].slice.call(h.querySelectorAll('.fx-word > span'));
    h.dataset.split = '1';
    h.setAttribute('aria-label', h.textContent.trim());
    var words = [];
    [].slice.call(h.childNodes).forEach(function walk(node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var outer = document.createElement('span');
          outer.className = 'fx-word';
          outer.setAttribute('aria-hidden', 'true');
          var inner = document.createElement('span');
          inner.textContent = part;
          outer.appendChild(inner);
          frag.appendChild(outer);
          words.push(inner);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        [].slice.call(node.childNodes).forEach(walk);
      }
    });
    return words;
  }

  var items = cards.map(function (card) {
    var root = card.parentElement; // .framer-1obbgbi: card + social bar
    var headingWrap = card.querySelector('.framer-o98xo6');
    var emailWrap = card.querySelector('.framer-1sl1y4l');
    var social = root.querySelector('.framer-1dnbmn');
    var heading = headingWrap && headingWrap.querySelector('h1,h2,h3,h4,p');
    var glow = document.createElement('div');
    glow.className = 'fx-glow';
    card.insertBefore(glow, card.firstChild);
    var it = {
      card: card, root: root,
      view: root.parentElement, // the whole footer as one block: pinned and clipped
      box: card.closest('.framer-c2a57b-container, .framer-a2k7h0-container'), // home, projects
      words: heading ? splitWords(heading) : [],
      email: emailWrap,
      social: social,
      links: [].slice.call(root.querySelectorAll('.fx-ft-social a, .fx-ft-row, .fx-ft-barin')),
      glow: glow, cur: 0, target: 0,
      gx: 50, gy: 50, gtx: 50, gty: 50, gOn: 0, gOnT: 0
    };
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      it.gtx = ((e.clientX - r.left) / r.width) * 100;
      it.gty = ((e.clientY - r.top) / r.height) * 100;
      it.gOnT = 1; kick();
    });
    card.addEventListener('pointerleave', function () { it.gOnT = 0; kick(); });
    return it;
  });

  var circle = false; // off with reduced motion: the footer is then just there
  // Phones: the visible height changes as Safari shows and hides its bars. dvh follows it.
  var dvh = window.CSS && CSS.supports('height', '100dvh');

  /* Once the footer fills the screen, colour Safari's status and bottom bars too:
     older versions read theme-color, newer ones the page background. */
  var meta = null; // truthy while the footer tint is on
  /* Before the footer opens, follow the section at the bottom edge: Safari's bottom bar
     takes its colour from theme-color (older) or a fixed element / the page background
     (newer), so all three are kept in step. */
  var bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:8px;pointer-events:none;z-index:2147483000;background:#fff';
  document.body.appendChild(bar);
  var themeMeta = document.createElement('meta');
  themeMeta.name = 'theme-color'; themeMeta.content = '#ffffff';
  document.head.appendChild(themeMeta);
  var secColor = '', secTick = false;
  function paint(c) {
    bar.style.background = c;
    themeMeta.content = c;
    document.documentElement.style.backgroundColor = c;
  }
  function tint(on) {
    if (on === !!meta) return;
    document.documentElement.classList.toggle('fx-open', on);
    meta = on;
    if (on) paint('#572885'); else { secColor = ''; tintSection(); }
  }
  function sectionColor() {
    /* Scrolling up, Safari's bar grows back over the page: sample at the bottom of the
       visual viewport, which is what sits right behind it. */
    var vv = window.visualViewport;
    var y = Math.min(window.innerHeight, vv ? vv.offsetTop + vv.height : window.innerHeight) - 6;
    var els = document.elementsFromPoint(window.innerWidth / 2, Math.max(0, y));
    for (var i = 0; i < els.length; i++) {
      var c = getComputedStyle(els[i]).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
    }
    return '#fff';
  }
  function tintSection() {
    secTick = false;
    if (meta) return; // footer open: its own colour wins
    var c = sectionColor();
    if (c === secColor) return;
    secColor = c;
    paint(c);
  }
  /* Straight on the event (no frame wait) so it also reacts while the bars slide back in. */
  function onMove() { tintSection(); }
  window.addEventListener('scroll', onMove, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('resize', tintSection);
  if (window.visualViewport) {
    visualViewport.addEventListener('resize', tintSection);
    visualViewport.addEventListener('scroll', tintSection);
  }
  tintSection();

  function render(it) {
    var p = it.cur;
    if (circle) {
      // Radius that reaches the top corners from the middle of the bottom edge
      var full = Math.hypot(it.view.offsetWidth / 2, it.view.offsetHeight) * 1.02;
      if (shown(it)) tint(p > 0.98);
      it.view.style.clipPath = p >= 1 ? 'none' : 'circle(' + (p * full).toFixed(1) + 'px at 50% 100%)';
    }
    var landed = true;
    it.words.forEach(function (w, i) {
      var t = seg(p, 0.4 + i * 0.07, 0.35);
      if (t < 1) landed = false;
      w.style.transform = 'translate3d(0,' + ((1 - t) * 110).toFixed(2) + '%,0) rotate(' + ((1 - t) * 6).toFixed(2) + 'deg)';
    });
    it.card.classList.toggle('fx-landed', landed);
    if (it.email) {
      var te = seg(p, 0.65, 0.3);
      it.email.style.opacity = te.toFixed(3);
      it.email.style.transform = 'translate3d(0,' + ((1 - te) * 28).toFixed(2) + 'px,0)';
    }
    it.links.forEach(function (a, i) {
      var tl = seg(p, 0.6 + i * 0.018, 0.18); // up to 12 items: the last one lands exactly at p = 1
      a.style.opacity = tl.toFixed(3);
      a.style.transform = 'translate3d(0,' + ((1 - tl) * 16).toFixed(2) + 'px,0)';
    });
    it.glow.style.opacity = (it.gOn * 0.9).toFixed(3);
    it.glow.style.background = 'radial-gradient(520px circle at ' + it.gx.toFixed(2) + '% ' + it.gy.toFixed(2) + '%, rgba(255,255,255,.16), rgba(255,255,255,0) 60%)';
  }

  /* Nothing on the page may move while the circle grows over it. So every section
     that shows on the last screen is pinned where it is at that moment, not only the
     one right above the footer (which is often shorter than the screen). */
  function freeze(it, h) {
    var blocks = [].filter.call(it.box.parentElement.children, function (el) { return el !== it.box; });
    blocks.forEach(function (el) { el.classList.remove('fx-under'); el.style.top = ''; }); // measure unpinned
    var end = it.box.getBoundingClientRect().top + h; // where the page content ends
    blocks.map(function (el) { return { el: el, r: el.getBoundingClientRect(), pos: getComputedStyle(el).position }; })
      .forEach(function (b) {
        if (!b.r.height || b.pos === 'absolute' || b.pos === 'fixed' || b.r.bottom <= end - h + 1) return;
        b.el.classList.add('fx-under');
        b.el.style.top = dvh ? 'calc(100dvh - ' + (end - b.r.top) + 'px)' : (h - (end - b.r.top)) + 'px';
      });
  }

  /* The footer is one screen tall. Its wrapper is pulled up over the last screen and
     made two screens tall, so the footer can stick in place while it opens. The page
     ends up exactly as long as before. The footer gets an explicit height because
     its own is a percentage of that wrapper. */
  function shown(it) { return it.box && it.view.offsetParent; } // not a hidden breakpoint

  function layout() {
    var h = window.innerHeight;
    items.forEach(function (it) {
      if (!shown(it)) return;
      it.box.style.height = 2 * h + 'px';
      it.box.style.marginTop = -h + 'px';
      it.view.style.height = dvh ? '100dvh' : h + 'px';
      it.view.style.top = '0px';
      freeze(it, h);
    });
    alignGrid();
  }

  function measure() {
    var h = window.innerHeight;
    items.forEach(function (it) {
      if (!shown(it)) return;
      // 0 when the section above has fully scrolled in, 1 at the bottom of the page
      var raw = clamp(-it.box.getBoundingClientRect().top / h);
      // Cushion: the first part of the scroll opens nothing (the section above can be read
      // in peace), then the circle eases in slowly and only picks up speed towards the end.
      var q = clamp((raw - 0.3) / 0.7);
      it.target = q * q * (3 - 2 * q);
    });
  }

  var raf = 0, last = 0;
  // Time-based smoothing, so it feels the same at 60Hz, 120Hz or on a slow device.
  function follow(dt, tau) { return 1 - Math.exp(-dt / tau); }
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 16;
    last = now;
    var moving = false;
    var k = follow(dt, 190);  // scroll smoothing (ms): lower = snappier, higher = silkier
    var kg = follow(dt, 100); // glow position
    var ko = follow(dt, 160); // glow fade
    items.forEach(function (it) {
      if (!it.card.offsetParent) return;
      it.cur += (it.target - it.cur) * k;
      it.gx += (it.gtx - it.gx) * kg;
      it.gy += (it.gty - it.gy) * kg;
      it.gOn += (it.gOnT - it.gOn) * ko;
      if (Math.abs(it.target - it.cur) < 0.0005) it.cur = it.target; else moving = true;
      if (Math.abs(it.gtx - it.gx) > 0.05 || Math.abs(it.gty - it.gy) > 0.05 || Math.abs(it.gOnT - it.gOn) > 0.005) moving = true;
      render(it);
    });
    if (moving) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  /* Shift the grid so one of its lines runs exactly along the top of the dark bar,
     whatever the screen height, instead of cutting through a row of squares. */
  function alignGrid() {
    items.forEach(function (it) {
      if (it.social && it.social.offsetParent) {
        it.root.style.setProperty('--fx-grid-y', (it.social.offsetTop % 24) + 'px');
      }
    });
  }

  if (reduce) {
    alignGrid();
    window.addEventListener('resize', alignGrid);
    window.addEventListener('load', alignGrid);
    items.forEach(function (it) { it.cur = it.target = 1; render(it); it.glow.remove(); });
    return;
  }
  document.documentElement.classList.add('fx-footer');
  circle = true;
  items.forEach(function (it) {
    if (!it.box) return;
    it.box.classList.add('fx-circle');
    it.view.classList.add('fx-view');
    // overflow:hidden on any wrapper would stop the sticking; clip looks the same
    for (var el = it.box.parentElement; el && el !== document.body; el = el.parentElement) {
      if (getComputedStyle(el).overflowY === 'hidden') el.style.overflow = 'clip';
    }
  });
  layout();
  measure();
  items.forEach(function (it) { it.cur = it.target; render(it); });
  window.addEventListener('scroll', function () { measure(); kick(); }, { passive: true });
  function relayout() { layout(); measure(); kick(); }
  window.addEventListener('resize', relayout);
  window.addEventListener('load', relayout);
  // images or fonts arriving late change section heights: pin them again
  if (window.ResizeObserver) {
    var again = new ResizeObserver(relayout);
    items.forEach(function (it) {
      if (it.box) [].forEach.call(it.box.parentElement.children, function (el) { if (el !== it.box) again.observe(el); });
    });
  }
})();
