/* Crails Lane Capital – Hintergrund "Lanes"
   Waagerechte Haarlinien; eine langsam wandernde Linse wölbt sie auf und hellt sie auf.
   Der Mauszeiger erzeugt eine zweite, kleinere Linse. Keine Abhängigkeiten. */
(function () {
  var canvas = document.querySelector('canvas.lanes-canvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var INK = '232,223,204';
  var W = 0, H = 0, dpr = 1, step = 12, rows = [];

  var pointer = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0, last: -1e9 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 2 : 2.5);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    step = W < 768 ? 16 : 12;

    // Linien auf Gerätepixel-Mitten legen, damit sie bei jeder Skalierung (100 %, 125 %, 150 % …) scharf bleiben
    var gap = Math.max(2, Math.round(9 * dpr));
    rows = [];
    for (var yd = Math.floor(gap / 2) + 0.5; yd < canvas.height; yd += gap) rows.push(yd / dpr);
  }

  // Weiche Linse mit endlicher Reichweite: f = (1 - d²/R²)³ – läuft am Rand stetig und flach aus, kein Bruch
  function lens(cx, cy, R, k) {
    return { cx: cx, cy: cy, R: R, R2: R * R, k: k, on: k > 0.005 };
  }

  function bend(x, y0, lenses) {
    var y = y0;
    for (var i = 0; i < lenses.length; i++) {
      var L = lenses[i];
      if (!L.on) continue;
      var dx = x - L.cx;
      if (dx >= L.R || dx <= -L.R) continue;
      var dy = y0 - L.cy;
      var q = 1 - (dx * dx + dy * dy) / L.R2;
      if (q <= 0) continue;
      y += dy * q * q * q * L.k;
    }
    return y;
  }

  function glow(L, alpha) {
    var cx = L.cx * dpr, cy = L.cy * dpr;
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, L.R * 0.8 * dpr);
    g.addColorStop(0, 'rgba(' + INK + ',' + alpha + ')');
    g.addColorStop(0.5, 'rgba(' + INK + ',' + (alpha * 0.4) + ')');
    g.addColorStop(1, 'rgba(' + INK + ',0)');
    return g;
  }

  function frame(ms) {
    var t = ms / 1000;
    var m = Math.min(W, H);

    var main = lens(
      W * (0.5 + 0.34 * Math.sin(t * 0.061)),
      H * (0.5 + 0.28 * Math.sin(t * 0.097 + 1.3)),
      m * 0.62,
      0.34 + 0.06 * Math.sin(t * 0.21)
    );

    if (t * 1000 - pointer.last > 2500) pointer.ta = 0;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    pointer.a += (pointer.ta - pointer.a) * 0.04;
    var hand = lens(pointer.x, pointer.y, m * 0.32, 0.4 * pointer.a);
    var lenses = [main, hand];

    var all = new Path2D(), lit = new Path2D();
    for (var r = 0; r < rows.length; r++) {
      var y0 = rows[r], near = false, i;
      for (i = 0; i < lenses.length; i++) {
        if (lenses[i].on && Math.abs(y0 - lenses[i].cy) < lenses[i].R) { near = true; break; }
      }
      if (!near) {
        // Gerade Linie: zwei Punkte genügen und bleibt pixelgenau
        all.moveTo(0, y0 * dpr);
        all.lineTo(canvas.width, y0 * dpr);
        continue;
      }
      var first = true;
      for (var x = -step; x <= W + step; x += step) {
        var px = x * dpr, py = bend(x, y0, lenses) * dpr;
        if (first) { all.moveTo(px, py); lit.moveTo(px, py); first = false; }
        else { all.lineTo(px, py); lit.lineTo(px, py); }
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(' + INK + ',0.075)';
    ctx.stroke(all);
    ctx.strokeStyle = glow(main, 0.32);
    ctx.stroke(lit);
    if (hand.on) {
      ctx.strokeStyle = glow(hand, 0.26 * pointer.a);
      ctx.stroke(lit);
    }
  }

  var running = false, raf = 0, lastDraw = 0;
  function loop(ms) {
    if (ms - lastDraw >= 24) { frame(ms); lastDraw = ms; }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reduce) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  resize();
  window.addEventListener('resize', function () { resize(); frame(performance.now()); });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    if (pointer.a < 0.01) { pointer.x = e.clientX; pointer.y = e.clientY; }
    pointer.tx = e.clientX; pointer.ty = e.clientY;
    pointer.ta = 1; pointer.last = performance.now();
  }, { passive: true });

  document.documentElement.classList.add('has-lanes');
  frame(reduce ? 20000 : performance.now());
  if (!reduce) start();
})();
