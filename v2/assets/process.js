/* "My design methodology": a pinned scroll stage.
   While you scroll through the section it stays on screen: the step text stays in
   place and swaps with a quick fade, and the step images are a deck of cards. Each
   card gets flicked away (alternating left/right) as the next one rises from the
   stack. Driven by scroll position, smoothed over time. The original Framer layout
   stays in the page and is only hidden once the stage is built. */
(function () {
  var section = document.getElementById('process');
  if (!section) return;
  var list = section.querySelector('.framer-1xtek2c');
  var host = section.querySelector('.framer-4d9we6');
  if (!list || !host) return;

  // Image for each step (Understand, Explore, Define, Develop, Deliver), by asset name.
  var STEPS = [
    { key: '95sqwNJFOwNX', pos: 'center top' },
    { key: 'E1pTAxrgsmvl', pos: 'center' },
    { key: 'lIAesMRNPJ0R', pos: 'left top' },
    { key: 'UG8cUJBokxpt', pos: 'left top' },
    { key: 'tvkogJzh496h', pos: 'left top' }
  ];
  var N = STEPS.length;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function bestSrc(key) {
    var imgs = [].filter.call(section.querySelectorAll('img'), function (i) {
      return (i.getAttribute('src') || '').indexOf('assets/' + key) === 0;
    });
    if (!imgs.length) return null;
    // Prefer the largest candidate in srcset, else src.
    var best = imgs[0].getAttribute('src'), bestW = 0;
    imgs.forEach(function (i) {
      (i.getAttribute('srcset') || '').split(',').forEach(function (c) {
        var p = c.trim().split(/\s+/), w = parseInt(p[1], 10) || 0;
        if (p[0] && w > bestW) { bestW = w; best = p[0]; }
      });
    });
    return best;
  }

  // ---- Build the stage --------------------------------------------------
  var stage = document.createElement('div');
  stage.className = 'mx';
  stage.innerHTML =
    '<div class="mx-pin"><div class="mx-grid">' +
      '<div class="mx-deck" aria-hidden="true"></div>' +
      '<div class="mx-copy"><div class="mx-steps"></div>' +
        '<div class="mx-progress" role="tablist" aria-label="Design process steps"></div>' +
      '</div>' +
    '</div></div>';
  var deck = stage.querySelector('.mx-deck');
  var stepsBox = stage.querySelector('.mx-steps');
  var progress = stage.querySelector('.mx-progress');

  var cards = [], texts = [], segs = [];
  for (var i = 0; i < N; i++) {
    var src = document.getElementById('process-' + (i + 1));
    var block = src && src.firstElementChild;
    var label = block ? (block.querySelector('[data-framer-name="category"]') || block).textContent.trim() : 'Step ' + (i + 1);

    var t = document.createElement('div');
    t.className = 'mx-step';
    t.setAttribute('role', 'tabpanel');
    if (block) t.appendChild(block.cloneNode(true));
    stepsBox.appendChild(t);
    texts.push(t);

    var card = document.createElement('div');
    card.className = 'mx-card';
    var url = bestSrc(STEPS[i].key);
    if (url) {
      var img = document.createElement('img');
      img.src = url; img.alt = ''; img.decoding = 'async';
      if (i > 1) img.loading = 'lazy';
      img.style.objectPosition = STEPS[i].pos;
      card.appendChild(img);
    }
    deck.appendChild(card);
    cards.push(card);

    var seg = document.createElement('button');
    seg.type = 'button';
    seg.className = 'mx-seg';
    seg.setAttribute('role', 'tab');
    seg.innerHTML = '<span class="mx-seg-bar"><span class="mx-seg-fill"></span></span><span class="mx-seg-label"></span>';
    seg.querySelector('.mx-seg-label').textContent = label;
    seg.addEventListener('click', jumpTo.bind(null, i));
    progress.appendChild(seg);
    segs.push(seg);
  }

  host.appendChild(stage);
  section.classList.add('mx-ready'); // hides the original Framer step list

  // ---- Scroll mapping ---------------------------------------------------
  var target = 0, cur = 0, active = -1;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function measure() {
    var r = stage.getBoundingClientRect();
    var run = stage.offsetHeight - window.innerHeight; // scroll distance while pinned
    // Hold each step for a beat before moving on: progress pauses near whole numbers.
    var raw = run > 0 ? clamp(-r.top / run, 0, 1) * (N - 1) : 0;
    var whole = Math.floor(raw), f = raw - whole;
    var hold = 0.18; // fraction of each step's scroll spent resting
    f = clamp((f - hold) / (1 - 2 * hold), 0, 1);
    target = Math.min(N - 1, whole + f);
  }

  function jumpTo(i) {
    var run = stage.offsetHeight - window.innerHeight;
    var top = stage.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (run * i) / (N - 1) + 1, behavior: reduce ? 'auto' : 'smooth' });
  }

  var narrowMQ = window.matchMedia('(max-width: 959.98px)');

  function render(p) {
    var narrow = narrowMQ.matches; // deck above the text (tablet / mobile)
    // Distance (px) that takes a card fully past the right edge of the window, including tilt.
    var dr = deck.getBoundingClientRect();
    var exitPx = window.innerWidth - dr.left + dr.width * 0.25;
    for (var i = 0; i < N; i++) {
      var d = p - i, c = cards[i], s;
      var alt = i % 2 ? 1 : -1;
      if (d >= 0) {
        // Leaving: flick off with a tilt. On desktop always to the right, away from the
        // text column; on narrow screens alternate left/right (nothing beside the deck).
        var dir = narrow ? alt : 1;
        var dd = Math.min(d, 1), e = dd * dd * (3 - 2 * dd); // smoothstep
        var y = -12 * e, rot = alt * 14 * e, sc = 1 - 0.04 * e, xs;
        if (narrow) {
          xs = (dir * 115 * e).toFixed(2) + '%';
          c.style.opacity = clamp(1 - (d - 0.35) / 0.4, 0, 1).toFixed(3);
        } else {
          // Desktop: fly all the way off the right edge of the window; stay opaque until gone.
          xs = (exitPx * e).toFixed(1) + 'px';
          c.style.opacity = d >= 1 ? '0' : '1';
        }
        s = 'translate3d(' + xs + ',' + y.toFixed(2) + '%,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      } else {
        // Waiting in the stack: further back = smaller, lower, slightly fanned.
        // Tighter on narrow screens so the stack stays inside the deck, clear of the text.
        var k = Math.min(-d, 3);
        var stepY = narrow ? 3.5 : 5, stepRot = narrow ? 1 : 2.5;
        var fan = alt * Math.min(k, 2) * stepRot;
        c.style.opacity = clamp(2.6 - k, 0, 1).toFixed(3);
        s = 'translate3d(0,' + (k * stepY).toFixed(2) + '%,0) rotate(' + fan.toFixed(2) + 'deg) scale(' + (1 - k * 0.06).toFixed(4) + ')';
      }
      if (reduce) { s = 'none'; c.style.opacity = Math.round(p) === i ? '1' : '0'; }
      c.style.transform = s;
      c.style.zIndex = String(N - i);
      var fill = clamp(p - i + 1, 0, 1);
      segs[i].querySelector('.mx-seg-fill').style.transform = 'scaleX(' + fill.toFixed(3) + ')';
    }
    // Switch text only once the scroll is clearly past the halfway point, so it doesn't
    // flick back and forth (bounce) when the scroll settles near it.
    var a = active < 0 ? Math.round(p) : (Math.abs(p - active) > 0.62 ? Math.round(p) : active);
    if (a !== active) {
      active = a;
      texts.forEach(function (t, i) { t.classList.toggle('is-active', i === a); t.setAttribute('aria-hidden', i === a ? 'false' : 'true'); });
      segs.forEach(function (s, i) { s.classList.toggle('is-active', i === a); s.setAttribute('aria-selected', i === a ? 'true' : 'false'); });
    }
  }

  // Time-based smoothing (same feel at 60Hz / 120Hz).
  var raf = 0, last = 0;
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 16;
    last = now;
    cur += (target - cur) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - cur) < 0.0005) cur = target;
    render(cur);
    if (cur !== target) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  function onScroll() { measure(); if (reduce) { cur = target; render(cur); } else kick(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  measure(); cur = target; render(cur);
})();
