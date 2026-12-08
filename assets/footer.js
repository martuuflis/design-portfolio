/* Footer reveal: scroll-linked, smoothed animation for the "Let's work together!" card.
   - card grows from 94% and its corners soften as it scrolls in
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
      words: heading ? splitWords(heading) : [],
      email: emailWrap,
      social: social,
      links: social ? [].slice.call(social.querySelectorAll('a')) : [],
      glow: glow, cur: 0, target: 0, pinned: false,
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

  function render(it) {
    var p = it.cur;
    var s = 0.94 + 0.06 * seg(p, 0, 0.6);
    var radius = 32 + 48 * (1 - seg(p, 0, 0.6));
    it.card.style.transform = 'scale(' + s.toFixed(4) + ')';
    if (!it.pinned) {
      it.card.style.borderTopLeftRadius = it.card.style.borderTopRightRadius = radius.toFixed(1) + 'px';
      if (it.social) { it.social.style.borderBottomLeftRadius = it.social.style.borderBottomRightRadius = '32px'; }
    }
    var landed = true;
    it.words.forEach(function (w, i) {
      var t = seg(p, 0.2 + i * 0.09, 0.4);
      if (t < 1) landed = false;
      w.style.transform = 'translate3d(0,' + ((1 - t) * 110).toFixed(2) + '%,0) rotate(' + ((1 - t) * 6).toFixed(2) + 'deg)';
    });
    it.card.classList.toggle('fx-landed', landed);
    if (it.email) {
      var te = seg(p, 0.5, 0.4);
      it.email.style.opacity = te.toFixed(3);
      it.email.style.transform = 'translate3d(0,' + ((1 - te) * 28).toFixed(2) + 'px,0)';
    }
    it.links.forEach(function (a, i) {
      var tl = seg(p, 0.55 + i * 0.07, 0.3);
      a.style.opacity = tl.toFixed(3);
      a.style.transform = 'translate3d(0,' + ((1 - tl) * 16).toFixed(2) + 'px,0)';
    });
    it.glow.style.opacity = (it.gOn * 0.9).toFixed(3);
    it.glow.style.background = 'radial-gradient(520px circle at ' + it.gx.toFixed(2) + '% ' + it.gy.toFixed(2) + '%, rgba(255,255,255,.16), rgba(255,255,255,0) 60%)';
  }

  function measure() {
    var vh = window.innerHeight;
    var maxScroll = document.documentElement.scrollHeight - vh;
    items.forEach(function (it) {
      if (!it.card.offsetParent) return; // hidden breakpoint variant
      var r = it.card.getBoundingClientRect();
      // Where the card's top sits when the page is scrolled all the way down.
      var topAtEnd = r.top - (maxScroll - window.scrollY);
      // 0 when the card's top reaches the bottom of the screen; 1 after ~85% of a screen,
      // or at the very bottom of the page if that comes first, so it always finishes.
      var distance = Math.max(1, Math.min(vh * 0.85, vh - topAtEnd));
      it.target = clamp((vh - r.top) / distance);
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
    var k = follow(dt, 130);  // scroll smoothing (ms): lower = snappier, higher = silkier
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
      // Fire CSS transition once card is fully revealed; reset if user scrolls away
      if (!it.pinned && it.target >= 1 && it.cur >= 0.98) {
        it.pinned = true;
        var easing = 'cubic-bezier(.22,1,.36,1)';
        it.card.style.transition = 'border-top-left-radius .7s ' + easing + ', border-top-right-radius .7s ' + easing;
        it.card.style.borderTopLeftRadius = it.card.style.borderTopRightRadius = '0px';
        if (it.social) {
          it.social.style.transition = 'border-bottom-left-radius .7s ' + easing + ', border-bottom-right-radius .7s ' + easing;
          it.social.style.borderBottomLeftRadius = it.social.style.borderBottomRightRadius = '0px';
        }
      } else if (it.pinned && it.target < 0.9) {
        it.pinned = false;
        it.card.style.transition = '';
        if (it.social) it.social.style.transition = '';
      }
      render(it);
    });
    if (moving) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  if (reduce) {
    items.forEach(function (it) { it.cur = it.target = 1; render(it); it.glow.remove(); });
    return;
  }
  document.documentElement.classList.add('fx-footer');
  measure();
  items.forEach(function (it) { it.cur = it.target; render(it); });
  window.addEventListener('scroll', function () { measure(); kick(); }, { passive: true });
  window.addEventListener('resize', function () { measure(); kick(); });
})();
