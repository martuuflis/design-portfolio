/* "My design methodology" (desktop): the sticky image card next to the steps swaps to the
   image of the step being read, with a soft crossfade. Framer did this with component
   variants; the static export only kept the first image. */
(function () {
  var section = document.getElementById('process');
  if (!section) return;
  // Image for each step (Understand, Explore, Define, Develop, Deliver), by asset name.
  var KEYS = ['95sqwNJFOwNX', 'E1pTAxrgsmvl', 'lIAesMRNPJ0R', 'UG8cUJBokxpt', 'tvkogJzh496h'];
  var cards = [].slice.call(section.querySelectorAll('.framer-1q7lb7l .framer-1be85w1'));
  if (!cards.length) return;

  function findImg(key) {
    return [].filter.call(section.querySelectorAll('img'), function (i) {
      return (i.getAttribute('src') || '').indexOf('assets/' + key) === 0 && !i.closest('.framer-1q7lb7l');
    })[0] || section.querySelector('img[src^="assets/' + key + '"]');
  }

  var stacks = cards.map(function (card) {
    var base = card.querySelector('[data-framer-background-image-wrapper]');
    if (!base) return null;
    base.classList.add('px-layer', 'is-active');
    var layers = [base];
    for (var i = 1; i < KEYS.length; i++) {
      var src = findImg(KEYS[i]);
      if (!src) { layers.push(null); continue; }
      var layer = base.cloneNode(false);
      layer.classList.remove('is-active');
      var img = src.cloneNode(false);
      img.removeAttribute('sizes');
      img.setAttribute('loading', 'lazy');
      layer.appendChild(img);
      card.appendChild(layer);
      layers.push(layer);
    }
    return layers;
  }).filter(Boolean);

  // Each step id exists once per breakpoint layout; use whichever copy is showing.
  function stepEl(n) {
    return [].filter.call(section.querySelectorAll('[id="process-' + n + '"]'), function (e) { return e.offsetParent; })[0];
  }
  var current = 0;

  function update() {
    var line = window.innerHeight * 0.5, active = 0;
    KEYS.forEach(function (_, i) { var s = stepEl(i + 1); if (s && s.getBoundingClientRect().top < line) active = i; });
    if (active === current) return;
    current = active;
    stacks.forEach(function (layers) {
      layers.forEach(function (l, i) { if (l) l.classList.toggle('is-active', i === active); });
    });
  }

  window.addEventListener('scroll', update, { passive: true }); // cheap: five position reads
  window.addEventListener('resize', update);
  update();
})();
