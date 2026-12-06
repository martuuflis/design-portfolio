/* Home "projects" cards (a sticky stack).
   - Stacked deck: as each card slides up over the previous one, the cards underneath
     sink back (shrink, tilt away, dim, fan out slightly).
   - Each card gets its own scroll entrance (instead of the whole list fading in as one
     block): it tips up in 3D, the image wipes open and settles from a zoom, and the
     title, text and "Read process" follow one after another.
   - Hover (desktop): the image tilts toward the cursor with a light sheen and a slight
     zoom; the "Read process" underline sweeps across and its arrow slides out. */
(function () {
  var work = document.getElementById('work');
  if (!work) return;
  var cards = [].slice.call(work.querySelectorAll('a.framer-ksXN2'));
  if (!cards.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // The whole list used to appear as one block: hand it over to the per-card entrance.
  cards.forEach(function (c) {
    var block = c.closest('[data-appear]');
    if (block) {
      block.removeAttribute('data-appear');
      block.style.setProperty('opacity', '1', 'important');
      block.style.setProperty('transform', 'none', 'important');
    }
  });

  var ARROW = '<svg class="pc-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  cards.forEach(function (card) {
    card.classList.add('pc-card');
    var media = card.querySelector('.framer-oxsss2, .framer-i3721');
    if (media) media.classList.add('pc-media');
    var slot = card.querySelector('.framer-kgwco4-container');
    if (slot && !slot.querySelector('.pc-arrow')) slot.innerHTML = ARROW;
    // Text lines that follow the image in.
    var lines = [card.querySelector('.framer-1pgbc9a'), card.querySelector('.framer-1kmkc64'), card.querySelector('[class*="framer-rbyx5d"], .framer-Iych2')];
    lines.filter(Boolean).forEach(function (el, i) {
      el.classList.add('pc-line');
      el.style.setProperty('--d', (0.35 + i * 0.12).toFixed(2) + 's');
    });

    // Hover tilt + sheen that follows the cursor.
    if (fine && media && !reduce) {
      var raf = 0, ev = null;
      media.addEventListener('pointermove', function (e) {
        ev = e;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = media.getBoundingClientRect();
          var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
          media.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          media.style.setProperty('--my', (y * 100).toFixed(1) + '%');
          media.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - y) * 8).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 10).toFixed(2) + 'deg)';
        });
      });
      media.addEventListener('pointerleave', function () { media.style.transform = ''; });
    }
  });

  // Stacked deck: the cards are sticky (each one sticks a bit lower than the last).
  // As the next card slides up over a card, that card sinks back: it shrinks, tilts
  // away, dims a little and fans out slightly, alternating sides.
  function visibleHolders() { // the visible layout variant can change on resize
    return cards.filter(function (c) { return c.getClientRects().length; }).map(function (c) {
      // The sticky Framer "-container" box (some cards sit in a layout-only wrapper first).
      for (var e = c.parentElement; e && e !== work; e = e.parentElement) if (/-container\b/.test(e.className)) return e;
      return c.parentElement;
    });
  }
  function deck() {
    var vh = window.innerHeight, holders = visibleHolders();
    var cover = holders.map(function (h) {
      // 0 while this card is still below the screen bottom, 1 once it reaches its sticky spot.
      var r = h.getBoundingClientRect(), stick = parseFloat(getComputedStyle(h).top) || 0;
      var span = Math.max(1, vh - stick);
      return Math.min(1, Math.max(0, (vh - r.top) / span));
    });
    holders.forEach(function (h, i) {
      var depth = 0; // how many cards (partly) lie on top of this one
      for (var j = i + 1; j < holders.length; j++) depth += cover[j];
      if (depth < 0.001) { h.style.transform = ''; h.style.filter = ''; return; }
      var side = i % 2 ? 1 : -1;
      h.style.transformOrigin = '50% 0';
      h.style.transform = 'perspective(1400px) rotateX(' + (Math.min(depth, 2) * 4).toFixed(2) + 'deg) scale(' + (1 - Math.min(depth, 3) * 0.05).toFixed(4) + ') rotate(' + (side * Math.min(depth, 1) * 1.2).toFixed(2) + 'deg)';
      h.style.filter = 'brightness(' + (1 - Math.min(depth, 2) * 0.08).toFixed(3) + ')';
    });
  }
  if (!reduce && cards.length > 1) {
    var dr = 0;
    var kickDeck = function () { if (!dr) dr = requestAnimationFrame(function () { dr = 0; deck(); }); };
    window.addEventListener('scroll', kickDeck, { passive: true });
    window.addEventListener('resize', kickDeck);
    deck();
  }

  if (reduce || !('IntersectionObserver' in window)) return;
  work.classList.add('pc-anim');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('pc-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  cards.forEach(function (c) { io.observe(c); });
})();
