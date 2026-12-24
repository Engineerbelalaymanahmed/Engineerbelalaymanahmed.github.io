/* EBAA — matrix rain backdrop.
   A restrained layer: slow gold glyph columns behind the page, fading while the
   visitor reads. No layout impact, no scrollbar, pauses off-screen, respects
   prefers-reduced-motion. */
(function () {
  'use strict';

  var canvas = document.getElementById('mx');
  if (!canvas) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce && reduce.matches) { canvas.hidden = true; return; }
  if (!canvas.getContext) { canvas.hidden = true; return; }

  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.hidden = true; return; }

  var GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789';
  var FONT_STACK = '"Segoe UI",Tahoma,Arial,sans-serif';
  var GOLD = '181,138,69';
  var GOLD_HI = '213,183,126';

  var dpr = 1, W = 0, H = 0, colW = 0, cols = 0;
  var drops = [];      // head position in pixels per column
  var speeds = [];     // pixels per frame per column
  var raf = 0, last = 0, running = false, idleTimer = 0;

  function narrow() { return window.innerWidth < 700; }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, narrow() ? 1.5 : 2);
    // clientWidth/Height exclude the scrollbar, which is what a fixed element
    // actually spans; using innerWidth here pushed the canvas sideways in RTL.
    var root = document.documentElement;
    W = root.clientWidth || window.innerWidth;
    H = root.clientHeight || window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var fontSize = narrow() ? 14 : 16;
    colW = fontSize * 1.15;
    cols = Math.ceil(W / colW);

    ctx.font = fontSize + 'px ' + FONT_STACK;
    ctx.textBaseline = 'top';

    drops = new Array(cols);
    speeds = new Array(cols);
    for (var i = 0; i < cols; i++) {
      // phones run about half the columns so the battery and the frame rate hold
      drops[i] = narrow() && i % 3 === 2 ? -H * Math.random() : Math.random() * H;
      speeds[i] = 0.9 + Math.random() * 1.6;   // slow, uneven, never a solid wall
    }
  }

  function fade() {
    // fade the existing pixels toward transparent instead of painting black,
    // so the page background stays exactly as it was
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  function glyph() { return GLYPHS.charAt((Math.random() * GLYPHS.length) | 0); }

  function step() {
    fade();
    for (var i = 0; i < cols; i++) {
      var x = i * colW;
      var y = drops[i];

      if (y > -20 && y < H + 20) {
        // the head: brighter, and it is the only glyph redrawn each frame
        ctx.fillStyle = 'rgba(' + GOLD_HI + ',0.85)';
        ctx.fillText(glyph(), x, y);
        // one dim companion just behind the head gives the tail its first step
        ctx.fillStyle = 'rgba(' + GOLD + ',0.34)';
        ctx.fillText(glyph(), x, y - colW * 1.1);
        ctx.fillStyle = 'rgba(' + GOLD + ',0.18)';
        ctx.fillText(glyph(), x, y - colW * 2.2);
      }

      drops[i] += speeds[i];
      if (drops[i] > H + 60) {
        drops[i] = -Math.random() * H * 0.8;
        speeds[i] = 0.9 + Math.random() * 1.6;
      }
    }
  }

  function loop(now) {
    raf = window.requestAnimationFrame(loop);
    if (now - last < 33) return;          // ~30fps: enough for the effect, cheap
    last = now;
    step();
  }

  function start() {
    if (running) return;
    running = true;
    last = 0;
    raf = window.requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function dim() {
    canvas.classList.add('mx-read');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { canvas.classList.remove('mx-read'); }, 1400);
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { size(); }, 200);
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (!(reduce && reduce.matches)) start();
  });

  if (reduce && reduce.addEventListener) {
    reduce.addEventListener('change', function (e) {
      if (e.matches) { stop(); canvas.hidden = true; }
      else { canvas.hidden = false; size(); start(); }
    });
  }

  ['scroll', 'pointermove', 'keydown', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, dim, { passive: true });
  });

  size();
  start();
})();
