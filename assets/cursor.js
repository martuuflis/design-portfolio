(function () {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var N = 6;
  var HALF = [6, 5.25, 4.5, 3.75, 3, 2.25]; // half of each dot's size for centering
  var RATE = 30; // exponential rate — same for all dots, matching worksruthi

  var wrap = document.createElement('div');
  wrap.className = 'mx-trail';

  var dots = Array.from({ length: N }, function (_, i) {
    var el = document.createElement('span');
    el.className = 'mx-trail-dot';
    el.style.transform = 'translate3d(-999px,-999px,0)';
    wrap.appendChild(el);
    return { el: el, x: -999, y: -999 };
  });

  document.body.appendChild(wrap);

  // click burst — 8 rays radiating from center (SVG 36×36, center 18,18)
  var burst = document.createElement('div');
  burst.className = 'mx-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.innerHTML = '<svg viewBox="0 0 36 36"><g>' +
    '<line x1="28" y1="18" x2="34" y2="18"/>' +
    '<line x1="25.1" y1="25.1" x2="29.3" y2="29.3"/>' +
    '<line x1="18" y1="28" x2="18" y2="34"/>' +
    '<line x1="10.9" y1="25.1" x2="6.7" y2="29.3"/>' +
    '<line x1="8" y1="18" x2="2" y2="18"/>' +
    '<line x1="10.9" y1="10.9" x2="6.7" y2="6.7"/>' +
    '<line x1="18" y1="8" x2="18" y2="2"/>' +
    '<line x1="25.1" y1="10.9" x2="29.3" y2="6.7"/>' +
    '</g></svg>';
  var burstSvgG = burst.querySelector('g');
  // style lines
  var lines = burst.querySelectorAll('line');
  lines.forEach(function (l) {
    l.style.stroke = 'var(--mx-accent, rgb(137,74,201))';
    l.style.strokeWidth = '2.5';
    l.style.strokeLinecap = 'round';
  });
  document.body.appendChild(burst);

  // hover ring — appears when over interactive elements
  var hring = document.createElement('div');
  hring.className = 'mx-hring';
  hring.setAttribute('aria-hidden', 'true');
  hring.innerHTML = '<svg viewBox="0 0 46 46">' +
    '<circle cx="23" cy="23" r="21" fill="none" style="stroke:var(--mx-accent, rgb(137,74,201))" stroke-width="4.35"/>' +
    '<circle cx="23" cy="23" r="4.35" style="fill:var(--mx-accent, rgb(137,74,201))"/>' +
    '</svg>';
  document.body.appendChild(hring);

  function isInteractive(el) {
    if (!el || !el.closest) return false;
    if (el.closest('a,button,[role="button"],input[type="button"],input[type="submit"],input[type="reset"]')) return true;
    return window.getComputedStyle(el).cursor === 'pointer';
  }

  var mx = -999, my = -999, active = false, isDown = false, clickScale = 1;

  document.addEventListener('mousemove', function (e) {
    mx = e.clientX;
    my = e.clientY;
    burst.style.setProperty('--bx', mx + 'px');
    burst.style.setProperty('--by', my + 'px');
    hring.style.setProperty('--bx', mx + 'px');
    hring.style.setProperty('--by', my + 'px');
    if (!active) {
      active = true;
      dots.forEach(function (d) { d.x = mx; d.y = my; });
    }
  });

  document.addEventListener('mousedown', function () {
    isDown = true;
    wrap.classList.add('is-down');
    hring.classList.add('is-click');
    burst.classList.add('is-on');
  });

  document.addEventListener('mouseup', function () {
    isDown = false;
    dots.forEach(function (d) { d.x = mx; d.y = my; });
    wrap.classList.remove('is-down');
    hring.classList.remove('is-click');
    burst.classList.remove('is-on');
  });

  document.addEventListener('mouseover', function (e) {
    var on = isInteractive(e.target);
    wrap.classList.toggle('is-hover', on);
    hring.classList.toggle('is-on', on);
    // white cursor over the purple footer
    var footer = e.target.closest && e.target.closest('.framer-1dimr08, .framer-1dnbmn');
    [wrap, hring, burst].forEach(function (el) {
      if (footer) el.style.setProperty('--mx-accent', '#fff');
      else el.style.removeProperty('--mx-accent');
    });
  });

  document.addEventListener('mouseleave', function () {
    active = false;
    isDown = false;
    wrap.classList.remove('is-down', 'is-hover');
    hring.classList.remove('is-on', 'is-click');
    burst.classList.remove('is-on');
  });

  var lastT = 0;
  (function loop(t) {
    var dt = Math.min((lastT ? t - lastT : 16.67) / 1000, 0.05);
    lastT = t;
    // on click: all dots race to cursor at 4× speed (collapse toward burst center)
    var rate = isDown ? RATE * 4 : RATE;
    var f = 1 - Math.exp(-rate * dt);
    // scale: fast collapse toward 0 on click, slower return
    var targetScale = isDown ? 0 : 1;
    var sf = 1 - Math.exp(-(isDown ? 30 : 8) * dt);
    clickScale += (targetScale - clickScale) * sf;
    for (var i = 0; i < N; i++) {
      // on click every dot chases the cursor directly, not the previous dot
      var tx = isDown ? mx : (i === 0 ? mx : dots[i - 1].x);
      var ty = isDown ? my : (i === 0 ? my : dots[i - 1].y);
      dots[i].x += (tx - dots[i].x) * f;
      dots[i].y += (ty - dots[i].y) * f;
      var sc = clickScale < 0.99 ? ' scale(' + clickScale.toFixed(3) + ')' : '';
      dots[i].el.style.transform = 'translate3d(' +
        (dots[i].x - HALF[i]).toFixed(2) + 'px,' +
        (dots[i].y - HALF[i]).toFixed(2) + 'px,0)' + sc;
    }
    requestAnimationFrame(loop);
  }(0));
}());
