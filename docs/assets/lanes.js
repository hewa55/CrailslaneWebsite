/* Crails Lane Capital – Hintergrund "Lanes"
   Waagerechte Haarlinien; eine langsam wandernde Linse biegt sie auf und hellt sie auf.
   Der Mauszeiger erzeugt eine zweite, kleinere Linse. Keine Abhängigkeiten. */
(function () {
  var canvas = document.querySelector('canvas.lanes-canvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var INK = '232,223,204';
  var GAP = 9;      // Linienabstand in CSS-px
  var STEP = 12;    // Segmentlänge in CSS-px (mobil 16)
  var W = 0, H = 0, dpr = 1;

  var pointer = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0, last: -1e9 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
    W = canvas.clientWidth;
    STEP = W < 768 ? 16 : 12;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function lens(cx, cy, r, k) {
    return { cx: cx, cy: cy, r2: r * r, r: r, k: k };
  }

  // Verschiebung eines Punktes; Linsen nur in ihrer Nähe rechnen
  function displace(x, y0, base, lenses) {
    var y = y0 + base;
    for (var i = 0; i < lenses.length; i++) {
      var L = lenses[i];
      if (!L.on) continue;
      var dx = x - L.cx;
      if (dx > L.reach || dx < -L.reach) continue;
      var dy = y0 - L.cy;
      y += dy * Math.exp(-(dx * dx + dy * dy) / L.r2) * L.k;
    }
    return y;
  }

  function glow(L, alpha) {
    var g = ctx.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, L.r * 1.25);
    g.addColorStop(0, 'rgba(' + INK + ',' + alpha + ')');
    g.addColorStop(0.55, 'rgba(' + INK + ',' + (alpha * 0.35) + ')');
    g.addColorStop(1, 'rgba(' + INK + ',0)');
    return g;
  }

  function frame(ms) {
    var t = ms / 1000;
    var m = Math.min(W, H);

    // Hauptlinse auf einer langsamen Lissajous-Bahn
    var main = lens(
      W * (0.5 + 0.36 * Math.sin(t * 0.061)),
      H * (0.5 + 0.30 * Math.sin(t * 0.097 + 1.3)),
      m * 0.30,
      0.5 + 0.1 * Math.sin(t * 0.21)
    );

    // Zeigerlinse: folgt der Maus mit Verzögerung, blendet nach 2,5 s aus
    if (t * 1000 - pointer.last > 2500) pointer.ta = 0;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    pointer.a += (pointer.ta - pointer.a) * 0.04;
    var hand = lens(pointer.x, pointer.y, m * 0.16, 0.55 * pointer.a);

    var lenses = [main, hand];

    var reach = 2.2;
    for (var j = 0; j < lenses.length; j++) {
      var Lj = lenses[j];
      Lj.reach = Lj.r * reach;
      Lj.on = Lj.k > 0.01;
    }

    var all = new Path2D(), lit = new Path2D();
    var gx0 = main.cx - main.r * 1.3, gx1 = main.cx + main.r * 1.3;
    var gy0 = main.cy - main.r * 1.3, gy1 = main.cy + main.r * 1.3;
    if (hand.k > 0.01) {
      gx0 = Math.min(gx0, hand.cx - hand.r * 1.3); gx1 = Math.max(gx1, hand.cx + hand.r * 1.3);
      gy0 = Math.min(gy0, hand.cy - hand.r * 1.3); gy1 = Math.max(gy1, hand.cy + hand.r * 1.3);
    }
    var ph = t * 0.22;
    for (var y0 = GAP / 2; y0 < H + GAP; y0 += GAP) {
      var near = false;
      for (var q = 0; q < lenses.length; q++) {
        var Lq = lenses[q];
        if (Lq.on && Math.abs(y0 - Lq.cy) < Lq.reach) { near = true; break; }
      }
      var inLit = y0 > gy0 - 20 && y0 < gy1 + 20;
      var litOpen = false;
      var yPhase = y0 * 0.012 + ph;
      for (var x = -STEP; x <= W + STEP; x += STEP) {
        var base = 2.5 * Math.sin(x * 0.0045 + yPhase);
        var y = near ? displace(x, y0, base, lenses) : y0 + base;
        if (x === -STEP) all.moveTo(x, y); else all.lineTo(x, y);
        if (inLit && x >= gx0 - STEP && x <= gx1 + STEP) {
          if (!litOpen) { lit.moveTo(x, y); litOpen = true; } else lit.lineTo(x, y);
        }
      }
    }

    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(' + INK + ',0.085)';
    ctx.stroke(all);
    ctx.strokeStyle = glow(main, 0.42);
    ctx.stroke(lit);
    if (hand.k > 0.01) {
      ctx.strokeStyle = glow(hand, 0.30 * pointer.a);
      ctx.stroke(lit);
    }
  }

  var running = false, raf = 0;
  var lastDraw = 0;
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
  window.addEventListener('resize', function () { resize(); if (!running) frame(performance.now()); });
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
