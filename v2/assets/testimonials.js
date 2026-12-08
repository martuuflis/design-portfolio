/* "What my teammates say about me": add an initials avatar next to each name. */
(function () {
  var box = document.getElementById('testemonials');
  if (!box) return;
  [].forEach.call(box.querySelectorAll('.framer-1rnltkk'), function (row) {
    var name = row.querySelector('h6');
    if (!name || row.querySelector('.tm-avatar')) return;
    var parts = name.textContent.trim().split(/\s+/);
    var initials = (parts[0] ? parts[0][0] : '') + (parts[1] ? parts[1][0] : '');
    var av = document.createElement('div');
    av.className = 'tm-avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = initials.toUpperCase();
    row.insertBefore(av, row.firstChild);
  });
})();

/* Pinned horizontal track: while the section is on screen, scrolling down slides the
   cards sideways; the page only continues once the last card is in view. The section
   becomes sticky inside a taller wrapper whose extra height equals the horizontal
   distance, so vertical scroll maps 1:1 to card movement (smoothed). */
(function () {
  var section = document.querySelector('.framer-1buz3he');
  var track = document.getElementById('testemonials');
  if (!section || !track) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // keep native swipe

  var wrap = document.createElement('div');
  wrap.className = 'tm-pin';
  section.parentNode.insertBefore(wrap, section);
  wrap.appendChild(section);
  document.documentElement.classList.add('tm-pinned');

  // The next block (methodology) slides up over the pinned testimonials.
  var next = document.getElementById('process');
  next = next && next.closest('.framer-1awhxet');
  if (next) next.classList.add('tm-over');

  var dist = 0, target = 0, cur = 0;

  function layout() {
    var vh = window.innerHeight;
    track.scrollLeft = 0;
    dist = Math.max(0, track.scrollWidth - track.clientWidth);
    var h = section.offsetHeight;
    // Sticky offset: centre the whole section if it fits. If it doesn't, keep the
    // heading on screen (just below the top) and let the bottom padding go first.
    var top;
    if (h <= vh) top = (vh - h) / 2;
    else {
      var head = section.firstElementChild ? section.firstElementChild.offsetTop : 0;
      top = Math.min(0, Math.max(vh - h, 12 - head));
    }
    section.style.top = Math.round(top) + 'px';
    // Plus a short rest after the last card arrives before the page moves on.
    var rest = dist ? Math.round(vh * 0.2) : 0;
    // Extra room so the section stays put while the next block rises from the bottom
    // edge and covers it; the negative margin pulls that block up over this room.
    var cover = next ? Math.round(Math.max(vh, top + h)) : 0;
    if (next) next.style.marginTop = -cover + 'px';
    wrap.style.height = Math.round((next ? vh - top + cover : h) + dist + rest) + 'px';
    measure(); cur = target; apply();
  }

  function measure() {
    var r = wrap.getBoundingClientRect();
    var start = parseFloat(section.style.top) || 0;
    // Progress 0 when the section reaches its sticky spot, 1 after `dist` px more.
    target = dist ? Math.min(1, Math.max(0, (start - r.top) / dist)) : 0;
  }

  function apply() { track.scrollLeft = cur * dist; }

  var raf = 0, last = 0;
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 16;
    last = now;
    cur += (target - cur) * (1 - Math.exp(-dt / 90));
    if (Math.abs(target - cur) < 0.0005) cur = target;
    apply();
    if (cur !== target) raf = requestAnimationFrame(tick); else last = 0;
  }
  function onScroll() { measure(); if (!raf) raf = requestAnimationFrame(tick); }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  layout();
})();
