/* Home hero load intro: a short, choreographed entrance instead of every element
   fading in at once. Header first, then the photo opens from a rounded window while
   the image settles from a zoom, then the title rises word by word, then the text. */
(function () {
  var hero = document.querySelector('.framer-9h7oje');
  if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;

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
  }
  var ready = img && img.decode ? img.decode().catch(function () {}) : Promise.resolve();
  ready.then(function () { setTimeout(go, 60); });
  setTimeout(go, 900);
})();
