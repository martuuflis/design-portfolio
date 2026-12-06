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
    wrap.appendChild(el);
    return { el: el, x: -999, y: -999 };
  });

  document.body.appendChild(wrap);

  var mx = -999, my = -999, active = false;

  document.addEventListener('mousemove', function (e) {
    mx = e.clientX;
    my = e.clientY;
    if (!active) {
      active = true;
      dots.forEach(function (d) { d.x = mx; d.y = my; });
    }
  });

  document.addEventListener('mouseleave', function () { active = false; });

  var lastT = 0;
  (function loop(t) {
    var dt = Math.min((lastT ? t - lastT : 16.67) / 1000, 0.05); // seconds, capped at 50ms
    lastT = t;
    var f = 1 - Math.exp(-RATE * dt); // exponential decay, frame-rate independent
    if (active) {
      for (var i = 0; i < N; i++) {
        var tx = i === 0 ? mx : dots[i - 1].x;
        var ty = i === 0 ? my : dots[i - 1].y;
        dots[i].x += (tx - dots[i].x) * f;
        dots[i].y += (ty - dots[i].y) * f;
        dots[i].el.style.transform = 'translate3d(' +
          (dots[i].x - HALF[i]).toFixed(2) + 'px,' +
          (dots[i].y - HALF[i]).toFixed(2) + 'px,0)';
      }
    }
    requestAnimationFrame(loop);
  }(0));
}());
