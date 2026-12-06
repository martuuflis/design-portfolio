(function () {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var N = 6;
  var HALF = [6, 5.25, 4.5, 3.75, 3, 2.25]; // half of each dot's size for centering
  var LERP = [0.84, 0.72, 0.60, 0.50, 0.42, 0.34]; // chain: each dot chases the previous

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
    var dt = lastT ? Math.min(t - lastT, 50) : 16.67;
    lastT = t;
    if (active) {
      for (var i = 0; i < N; i++) {
        // frame-rate independent lerp: same feel at 60 Hz and 120 Hz
        var f = 1 - Math.pow(1 - LERP[i], dt / 16.67);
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
