(function () {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var N = 8;
  var HALF = [6, 5.25, 4.5, 3.75, 3, 2.25, 1.5, 0.75]; // half of each dot's size for centering
  var LERP = [0.35, 0.22, 0.14, 0.09, 0.06, 0.04, 0.025, 0.015]; // chain: each dot chases the previous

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

  (function loop() {
    if (active) {
      for (var i = 0; i < N; i++) {
        var tx = i === 0 ? mx : dots[i - 1].x;
        var ty = i === 0 ? my : dots[i - 1].y;
        dots[i].x += (tx - dots[i].x) * LERP[i];
        dots[i].y += (ty - dots[i].y) * LERP[i];
        dots[i].el.style.transform = 'translate3d(' +
          (dots[i].x - HALF[i]).toFixed(2) + 'px,' +
          (dots[i].y - HALF[i]).toFixed(2) + 'px,0)';
      }
    }
    requestAnimationFrame(loop);
  }());
}());
