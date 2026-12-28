/* Three demonstrations, one keynote mode, and a filter.
   Without this file every page is complete: each demo falls back to a picture of itself. */
(function () {
  'use strict';
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, paused = still;
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (k) { return k * k * (3 - 2 * k); };
  function random(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  var TAU = Math.PI * 2;

  /* ---- 1. Pain. A signal that builds until the specialist arrives, then settles. ---- */
  function Wave(el) {
    var input = el.querySelector('input'), tag = el.querySelector('.tag'), rnd = random(41), N = 320;
    var noise = [], phase = [], h = [], s = 0.16, touched = !input, demo = -1, t = 0;
    for (var i = 0; i < N; i++) { var r = rnd(); noise.push(0.22 + 0.78 * Math.pow(r, 1.7)); phase.push(rnd() * TAU); h.push(0); }
    function level(x) {
      return x < s ? build(x) : 0.035 + (build(s) - 0.035) * Math.exp(-(x - s) * 9);
    }
    var build = function (v) { return 0.10 + 0.90 * ease(clamp(v / 0.62, 0, 1)); };
    function place() {
      el.style.setProperty('--s', s);
      if (!input) return;
      input.setAttribute('aria-valuetext', s < 0.3 ? 'Early' : s < 0.6 ? 'Later' : 'Late');
    }
    if (input) {
      s = input.value / 100;
      input.addEventListener('input', function () { touched = true; demo = -1; s = input.value / 100; place(); el.redraw(); });
      addEventListener('pageshow', function () { if (demo < 0 && Math.abs(input.value / 100 - s) > 0.006) { touched = true; s = input.value / 100; place(); el.redraw(); } });
    }
    place();
    this.seen = function () { if (!touched && !paused && demo < 0) { touched = true; demo = 0; s = 0.72; place(); } };
    this.step = function (dt) {
      t += dt;
      if (demo >= 0) {                       // shows itself once, late to early, then hands over the control
        demo += dt; s = 0.72 - 0.56 * ease(clamp((demo - 1.3) / 2.6, 0, 1));
        input.value = s * 100; place(); if (demo > 4) demo = -1;
      }
      for (var i = 0; i < N; i++) {
        var x = i / N, goal = level(x) * noise[i] * (0.86 + 0.14 * Math.sin(t * 2.1 + phase[i]));
        h[i] += (goal - h[i]) * (dt ? 1 - Math.exp(-dt * (4 + 5 * noise[i])) : 1);
      }
    };
    this.draw = function (c, w, H) {
      var gap = w < 700 ? 6 : 8, n = Math.floor(w / gap), bar = w < 700 ? 2.2 : 3, mid = H / 2, clear = input ? (w < 760 ? 22 : 32) + 14 : 0;
      var under = function (g) { return Math.abs(g * gap + gap / 2 - s * w) < clear; };      // leave room for the handle
      c.lineCap = 'round'; c.lineWidth = bar;             // what would have happened, faintly
      for (var g = Math.ceil(s * n); g < n; g++) {
        if (under(g)) continue;
        var full = build(g / n) * noise[Math.floor(g / n * N)] * H * 0.94;
        c.strokeStyle = 'rgba(255,92,64,' + 0.26 * clamp((g / n - s) * 9, 0, 1) + ')'; c.beginPath(); c.moveTo(g * gap + gap / 2, mid - full / 2); c.lineTo(g * gap + gap / 2, mid + full / 2); c.stroke();
      }
      for (var pass = 0; pass < 2; pass++) for (var i = 0; i < n; i++) {
        if (under(i)) continue;
        var j = Math.floor(i / n * N), x = i / n, v = h[j], len = Math.max(bar, v * H * 0.94), hot = clamp(level(x) * 1.25 - 0.08, 0, 1);
        var col = x < s ? [255, Math.round(214 - 142 * hot), Math.round(196 - 150 * hot)] : [255, Math.round(255 - 183 * hot), Math.round(255 - 209 * hot)];
        c.strokeStyle = 'rgba(' + col + ',' + (pass ? 1 : 0.13 * hot) + ')'; c.lineWidth = pass ? bar : bar * 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(i * gap + gap / 2, mid - len / 2 + bar / 2); c.lineTo(i * gap + gap / 2, mid + len / 2 - bar / 2 + 0.01); c.stroke();
      }
    };
    this.warm = 3;
  }

  /* ---- 2. Nurses. A long exposure of one night shift on two units. ---- */
  function Trails(el) {
    var rnd = random(97), beds = [], nurses = [], labels = !el.closest('.band'), mode = el.dataset.state, t = 0, LEN = 400;
    for (var u = 0; u < 2; u++) for (var i = 0; i < 13; i++) {
      var a = i * 2.39996 + u * 1.1, r = Math.sqrt((i + 0.6) / 13);
      beds.push({ u: u, x: Math.cos(a) * r, y: Math.sin(a) * r, ill: u === 0 && i % 2 === 0 ? 1e9 : 0 });
    }
    for (i = 0; i < 12; i++) nurses.push({ home: i % 2, u: i % 2, x: rnd() * 2 - 1, y: rnd() * 2 - 1, vx: 0, vy: 0, to: null, wait: 0, bad: 0, gx: i % 2, log: [] });
    function next(n) {
      var u = mode === 'float' ? (rnd() < 0.42 ? 1 - n.u : n.u) : n.home, pick;
      do { pick = beds[(u * 13) + Math.floor(rnd() * 13)]; } while (pick === n.to);
      n.to = pick; n.side = rnd() < 0.5 ? -1 : 1;
    }
    // positions live in "ward space": gx runs 0..1 between the two units, x and y are inside a unit
    this.set = function (m) {
      mode = m; beds.forEach(function (b) { if (b.u) b.ill = 0; });
      nurses.forEach(function (n) { if (n.home) n.bad = 0; n.to = null; if (m === 'fixed') n.u = n.home; });
    };
    this.step = function (dt) {
      if (!dt) return; t += dt;
      nurses.forEach(function (n) {
        if (!n.to) next(n);
        if (n.wait > 0) { n.wait -= dt; if (n.wait <= 0) next(n); }
        var tx = n.to.u * 3.1 + n.to.x, ty = n.to.y, px = n.px === undefined ? (n.px = n.gx * 3.1 + n.x) : n.px, py = n.py === undefined ? (n.py = n.y) : n.py;
        var dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy) || 1e-6;
        if (n.wait <= 0) {
          var sp = Math.min(1.5, 0.5 + d * 1.1), sw = d < 0.25 ? 0 : (d > 1.3 ? 0.35 : 0.75) * n.side;      // lean to one side, so paths are arcs
          n.vx += ((dx / d - dy / d * sw) * sp - n.vx) * Math.min(1, dt * 3.4); n.vy += ((dy / d + dx / d * sw) * sp - n.vy) * Math.min(1, dt * 3.4);
          if (d < 0.09) {
            n.u = n.to.u; n.wait = 0.25 + rnd() * 0.5;
            if (n.to.ill > t && !n.bad && rnd() < 0.34) n.bad = t + 9;
            else if (n.bad > t && n.to.u === 1 && n.to.ill <= t && rnd() < 0.75) n.to.ill = t + 15;
          }
        } else { n.vx *= Math.exp(-dt * 7); n.vy *= Math.exp(-dt * 7); }
        // nurses stay on the floor: turn back before the edge
        var push = function (v) { return Math.max(0, v - 0.82) * 16 * dt; };
        n.vy += push(-n.py) - push(n.py); n.vx += push(-n.px) - push(n.px - 3.1);
        if (n.bad && n.bad <= t) n.bad = 0;
        n.px += n.vx * dt; n.py += n.vy * dt;
        n.log.push(n.px, n.py, n.bad ? 1 : 0); if (n.log.length > LEN * 3) n.log.splice(0, 3);
      });
    };
    this.draw = function (c, w, H) {
      // side by side on a wide screen, one above the other on a phone
      var tall = w < H * 1.25, off = tall ? H * 0.50 : w * 0.50, along = off / 3.1, across = tall ? w * 0.38 : Math.min(H * 0.40, along * 1.08), o = tall ? H * 0.27 : w * 0.25, mid = tall ? w / 2 : H * 0.455;
      var soft = function (v) { var m = Math.abs(v); return m < 0.85 ? v : (v < 0 ? -1 : 1) * (0.85 + 0.24 * Math.tanh((m - 0.85) / 0.24)); };
      var P = function (gx, gy) {
        var a = o + (gx < 0 ? soft(gx) : gx > 3.1 ? 3.1 + soft(gx - 3.1) : gx) * along, b = mid + soft(gy) * across; return tall ? [b, a] : [a, b];
      };
      c.lineJoin = 'round'; c.lineCap = 'butt'; c.globalCompositeOperation = 'lighter';
      nurses.forEach(function (n) {
        var L = n.log.length / 3, CH = 12, red = 0;
        for (var a = 0; a < L - 1; a += CH) {
          var b = Math.min(L - 1, a + CH), k = b / L, bad = n.log[((a + b) >> 1) * 3 + 2]; red = bad;
          c.beginPath(); for (var i = a; i <= b; i++) { var q = P(n.log[i * 3], n.log[i * 3 + 1]); i === a ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); }
          var rgb = bad ? '255,58,44' : '214,226,255';
          c.strokeStyle = 'rgba(' + rgb + ',' + (0.10 * k * k) + ')'; c.lineWidth = 11; c.stroke();
          c.strokeStyle = 'rgba(' + rgb + ',' + (0.09 + (bad ? 0.9 : 0.72) * k * k * k) + ')'; c.lineWidth = 2; c.stroke();
        }
        if (n.px === undefined) return;
        var z = P(n.px, n.py), g = c.createRadialGradient(z[0], z[1], 0, z[0], z[1], 20), hue = red ? '255,70,52' : '225,234,255';
        g.addColorStop(0, 'rgba(' + hue + ',.75)'); g.addColorStop(1, 'rgba(' + hue + ',0)'); c.fillStyle = g; c.beginPath(); c.arc(z[0], z[1], 20, 0, TAU); c.fill();
        c.fillStyle = red ? '#ffd9d3' : '#fff'; c.beginPath(); c.arc(z[0], z[1], 3.6, 0, TAU); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
      beds.forEach(function (b) {
        var q = P(b.u * 3.1 + b.x, b.y), ill = b.ill > t, r = w < 700 ? 4 : 5.5;
        c.beginPath(); c.roundRect(q[0] - r, q[1] - r, r * 2, r * 2, 2.5);
        c.fillStyle = ill ? '#ff3a2c' : '#000'; c.fill(); c.strokeStyle = ill ? '#ff3a2c' : '#8d93a3'; c.lineWidth = 1.5; c.stroke();
      });
      if (labels) ['Infectious patients', 'Other patients'].forEach(function (s, u) {
        c.font = '600 17px "Source Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        var x = tall ? w / 2 : o + u * off, y = tall ? o + u * off - along * 1.09 - 16 : Math.min(H - 13, mid + across * 1.09 + 22);
        c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeText(s, x, y + 1); c.fillStyle = '#b9b9c2'; c.fillText(s, x, y + 1);
      });
    };
    this.warm = 12;
  }

  /* ---- 3. Hotel. A day of departures, cleaning, and arrivals on one facade. ---- */
  function Hotel(el) {
    var box = el.closest('.slide') || el, clock = box.querySelector('[data-clock]'), queue = box.querySelector('[data-queue]'), mode = el.dataset.state, pool = document.createElement('canvas'), day = null, cols = 0, floors = 0, hour = 18.7, hold = 0, said = '', jumped = false;
    var CLEAN = 0.6, FROM = 9.4, TO = 19;
    function plan(R) {
      var rnd = random(11), out = [], order = []; for (var i = 0; i < R; i++) { out.push({ v: 8.2 + 4.6 * Math.pow(rnd(), 0.55), k: rnd(), warm: rnd() }); order.push(i); }
      order.sort(function (a, b) { return out[a].v - out[b].v; });
      function run(starts) {
        var free = starts.slice(), rooms = out.map(function (o) { return { v: o.v, k: o.k, warm: o.warm, a: 99, b: 99 }; });
        order.forEach(function (i) {
          var best = -1, at = 99;
          free.forEach(function (f, j) { var s = Math.max(f, rooms[i].v); if (s + CLEAN <= starts[j] + 8 && s < at) { at = s; best = j; } });
          if (best >= 0) { rooms[i].a = at; rooms[i].b = at + CLEAN; free[best] = at + CLEAN; }
        });
        // guests come from 3 pm, take a ready room or wait for one
        var ready = rooms.map(function (_, i) { return i; }).filter(function (i) { return rooms[i].b < 99; }).sort(function (a, b) { return rooms[a].b - rooms[b].b; }), g = [], r2 = random(5);
        for (var n = 0; n < R; n++) g.push(15 + 3.4 * Math.pow(r2(), 0.9)); g.sort(function (a, b) { return a - b; });
        rooms.guests = g.map(function (t, n) { var i = ready[n]; if (i === undefined) return { t: t, in: 99 }; var at = Math.max(t, rooms[i].b); rooms[i].in = at; return { t: t, in: at }; });
        return rooms;
      }
      // The smallest crew that serves everyone with two start times. If starting them all at 8:00 would work too, rooms take longer to clean.
      for (CLEAN = 0.6; ; CLEAN += 0.04) {
        for (var W = 3, two, s; W < R; W++) {
          s = []; for (i = 0; i < W; i++) s.push(i < W / 2 ? 8 : 10.5);
          two = run(s); if (two.every(function (o) { return o.b < 99; }) && two.guests.every(function (g) { return g.in - g.t < 0.2; })) break;
        }
        var one = run(s.map(function () { return 8; }));
        if (one.guests.filter(function (g) { return g.in === 99; }).length >= R * 0.1 || CLEAN > 1.2) return { two: two, one: one };
      }
    }
    this.set = function (m) { mode = m; hour = 13.2; hold = 0; jumped = true; if (paused) hour = 18.7; };
    this.seen = function () { if (!jumped && !paused) { jumped = true; hour = FROM; } };
    this.step = function (dt) {
      if (!dt) return;
      if (hour >= 18.7) { hold += dt; if (hold > 5) { hour = FROM; hold = 0; } return; }
      hour = Math.min(18.7, hour + dt * 0.62);
    };
    function tell(n) {
      if (!clock) return; var m = Math.floor(hour * 60 / 10) * 10, hh = Math.floor(m / 60), s = ((hh + 11) % 12 + 1) + ':' + ('0' + m % 60).slice(-2) + (hh < 12 ? ' am' : ' pm');
      var q = n ? n + (n === 1 ? ' guest waiting' : ' guests waiting') : 'No one waiting'; if (s + q === said) return; said = s + q;
      clock.textContent = s; queue.textContent = q; queue.className = n ? 'wait' : '';
    }
    this.draw = function (c, w, H) {
      var small = w < 700, ground = Math.round(H * (small ? 0.80 : 0.79)), C = small ? 8 : clamp(Math.floor(w / 96), 10, 18), F = small ? clamp(Math.floor(ground / 44), 4, 7) : clamp(Math.floor(ground / 66), 3, 5);
      if (C !== cols || F !== floors) { cols = C; floors = F; day = plan(C * F - 2); }
      var rooms = day[mode], cw = Math.min(w * (small ? 0.96 : 0.90) / C, small ? 60 : 116), fh = ground * 0.94 / (F + 0.25), x0 = (w - cw * C) / 2, ww = Math.min(cw * 0.46, fh * 0.5), wh = fh * 0.68, door = Math.floor(C / 2) - 1;
      var win = function (x, y, r) {
        var dawn = hour < 11 ? 1 : 0, state = hour < r.v ? 0 : hour < r.a ? 1 : hour < r.b ? 2 : hour < (r.in || 99) ? 3 : 4, a = state > 2 ? clamp((hour - r.b) * 5, 0, 1) : 0;
        c.fillStyle = state === 0 ? '#15171d' : '#0b0c10'; c.fillRect(x, y, ww, wh);
        if (state === 2) {                          // a torch-like sweep while someone is inside, cleaning
          var p = (hour - r.a) / CLEAN, lx = x + ww * (0.5 + 0.36 * Math.sin(p * 9 + r.k * 6)), g = c.createRadialGradient(lx, y + wh * 0.62, 0, lx, y + wh * 0.62, wh * 0.7);
          g.addColorStop(0, 'rgba(206,222,255,.95)'); g.addColorStop(0.35, 'rgba(150,178,235,.45)'); g.addColorStop(1, 'rgba(90,120,190,.06)'); c.fillStyle = g; c.fillRect(x, y, ww, wh);
        }
        if (a) {
          var k = state === 4 ? 1 : 0.80, l = c.createLinearGradient(0, y, 0, y + wh), hu = 28 + r.warm * 14;
          l.addColorStop(0, 'hsla(' + hu + ',100%,' + (72 * k) + '%,' + a + ')'); l.addColorStop(0.55, 'hsla(' + (hu - 2) + ',96%,' + (60 * k) + '%,' + a + ')'); l.addColorStop(1, 'hsla(' + (hu - 8) + ',90%,' + (40 * k) + '%,' + a + ')'); c.fillStyle = l; c.fillRect(x, y, ww, wh);
          if (state === 4 && r.k > 0.45) { c.fillStyle = 'rgba(70,24,0,.34)'; var cu = ww * (0.16 + 0.12 * r.warm); c.fillRect(x, y, cu, wh); c.fillRect(x + ww - cu, y, cu, wh); }
          if (state === 4 && r.k < 0.2) { c.fillStyle = 'rgba(40,12,0,.8)'; var bx = x + ww * (0.35 + r.warm * 0.3), hr = ww * 0.105; c.beginPath(); c.arc(bx, y + wh * 0.42, hr, 0, TAU); c.fill(); c.beginPath(); c.roundRect(bx - hr * 1.9, y + wh * 0.42 + hr * 1.25, hr * 3.8, wh, hr * 1.4); c.save(); c.clip(); c.fillRect(x, y, ww, wh); c.restore(); }
        }
        c.fillStyle = '#000'; c.fillRect(x + ww / 2 - 0.75, y, 1.5, wh); c.fillRect(x, y + wh * 0.27, ww, 1.5);
        c.fillStyle = a ? 'rgba(255,176,92,' + 0.35 * a + ')' : 'rgba(255,255,255,.07)'; c.fillRect(x - ww * 0.12, y + wh + 2, ww * 1.24, 1.5);
      };
      var i = 0;
      for (var f = 0; f < F; f++) for (var q = 0; q < C; q++) {
        var y = ground - (F - f) * fh + (fh - wh) * 0.55, x = x0 + q * cw + (cw - ww) / 2;
        if (f === F - 1 && (q === door || q === door + 1)) continue;
        win(x, y, rooms[i++]);
      }
      // the entrance
      var dx = x0 + door * cw + cw * 0.22, dw = cw * 1.56, dh = fh * 0.80, dg = c.createLinearGradient(0, ground - dh, 0, ground);
      dg.addColorStop(0, '#fff1da'); dg.addColorStop(1, '#ffb866'); c.fillStyle = dg; c.fillRect(dx, ground - dh, dw, dh);
      c.fillStyle = '#000'; c.fillRect(dx + dw / 2 - 1, ground - dh, 2, dh); c.fillRect(dx, ground - dh * 0.76, dw, 2);
      // guests outside
      var line = rooms.guests.filter(function (g) { return g.t <= hour && g.in > hour; }).length, gh = fh * 0.56, step = gh * 0.52, room = Math.floor((x0 + cw * C - dx - dw) / step) - 1;
      for (var n = 0; n < Math.min(line, room); n++) {
        var px = dx + dw + step * (n + 0.8), hr2 = gh * 0.105, tall = gh * (0.9 + 0.1 * ((n * 7) % 5) / 4), top = ground - tall;
        c.beginPath(); c.arc(px, top + hr2, hr2, 0, TAU);
        c.roundRect(px - gh * 0.13, top + hr2 * 2.35, gh * 0.26, tall * 0.44, [gh * 0.1, gh * 0.1, 2, 2]);
        c.rect(px - gh * 0.10, top + tall * 0.6, gh * 0.085, tall * 0.4); c.rect(px + gh * 0.015, top + tall * 0.6, gh * 0.085, tall * 0.4);
        c.rect(px + gh * 0.17, ground - gh * 0.27, gh * 0.13, gh * 0.27);
        c.lineJoin = 'round'; c.lineWidth = gh * 0.14; c.strokeStyle = '#000'; c.stroke(); c.fillStyle = '#fff'; c.fill();
      }
      tell(line);
      // the floor is polished
      var dpr = c.canvas.width / w, deep = H - ground;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(0, ground * dpr * 2 + 3 * dpr); c.scale(1, -1); c.globalAlpha = 0.42;
      var pw = Math.round(w / 2), ph = Math.round(deep / 2), pc = pool.getContext('2d'); if (pool.width !== pw || pool.height !== ph) { pool.width = pw; pool.height = ph; }   // half size and back is a cheap blur
      pc.imageSmoothingQuality = 'high'; pc.clearRect(0, 0, pw, ph); pc.drawImage(c.canvas, 0, (ground - deep) * dpr, c.canvas.width, deep * dpr, 0, 0, pw, ph);
      c.drawImage(pool, 0, 0, pw, ph, 0, (ground - deep) * dpr, c.canvas.width, deep * dpr); c.restore();
      var sh = c.createLinearGradient(0, ground, 0, H); sh.addColorStop(0, 'rgba(0,0,0,.18)'); sh.addColorStop(1, '#000'); c.fillStyle = sh; c.fillRect(0, ground + 1, w, deep);
    };
    this.warm = 0;
  }

  /* ---- 4. One clock for every demo that is on screen ---- */
  var makers = { wave: Wave, trails: Trails, hotel: Hotel }, demos = [], live = [], running = false, last = 0;
  $('[data-demo]').forEach(function (el) {
    var cv = el.querySelector('canvas'), c = cv.getContext('2d'); if (!c || !c.roundRect) return;
    var d = { el: el, w: 0, h: 0 };
    el.redraw = function () { if (paused || !running) { d.o.step(0); d.paint(); } };
    d.o = new makers[el.dataset.demo](el);
    for (var k = 0; k < d.o.warm * 60; k++) d.o.step(1 / 60);
    d.paint = function () { if (!d.w) return; c.clearRect(0, 0, d.w, d.h); d.o.draw(c, d.w, d.h); };
    new ResizeObserver(function () {
      var dpr = Math.min(2, devicePixelRatio || 1); d.w = el.clientWidth; d.h = el.clientHeight; if (!d.w || !d.h) return;
      cv.width = Math.round(d.w * dpr); cv.height = Math.round(d.h * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); d.paint();
    }).observe(el);
    el.classList.add('live'); demos.push(d);
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var d = demos.filter(function (x) { return x.el === e.target; })[0];
      d.on = e.isIntersecting; if (e.intersectionRatio > 0.55 && d.o.seen && (!root.classList.contains('keynote') || d.el.closest('.now'))) d.o.seen();
    });
    kick();
  }, { threshold: [0, 0.6] });
  demos.forEach(function (d) { io.observe(d.el); });
  function active() { return demos.filter(function (d) { return d.on && (!root.classList.contains('keynote') || d.el.closest('.now')); }); }
  function tick(ms) {
    live = active(); if (paused || document.hidden || !live.length) { running = false; return; }
    var dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms;
    live.forEach(function (d) { d.o.step(dt); d.paint(); }); requestAnimationFrame(tick);
  }
  function kick() { if (!running && !paused) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', kick);

  $('[data-pause]').forEach(function (b) {
    b.hidden = still;
    b.addEventListener('click', function () {
      paused = !paused; $('[data-pause]').forEach(function (x) { x.setAttribute('aria-pressed', paused); x.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion'); }); kick();
    });
  });
  $('.ctl fieldset').forEach(function (f) {
    var el = f.closest('.slide').querySelector('[data-demo]'), d = demos.filter(function (x) { return x.el === el; })[0]; if (!d) return;
    var now = el.dataset.state;
    function set() {
      var v = f.querySelector('input:checked').value; if (v === now) return; now = el.dataset.state = v; d.o.set(v);
      if (paused) { for (var k = 0; k < d.o.warm * 60; k++) d.o.step(1 / 60); d.paint(); }
    }
    f.addEventListener('change', set); set(); addEventListener('pageshow', set);
  });

  /* ---- 5. Lines that light up as they are read ---- */
  $('[data-lines]').forEach(function (s) {
    if (still) return; var spans = $('h2 span, p', s); s.classList.add('dim');
    new IntersectionObserver(function (es, ob) {
      if (!es[0].isIntersecting || root.classList.contains('keynote')) return; ob.disconnect();
      spans.forEach(function (n, i) { setTimeout(function () { n.classList.add('lit'); }, 200 + i * 750); });
    }, { threshold: 0.55 }).observe(s);
    s.light = function () { spans.forEach(function (n) { n.classList.remove('lit'); }); spans.forEach(function (n, i) { setTimeout(function () { n.classList.add('lit'); }, 500 + i * 750); }); };
  });

  /* ---- 6. Keynote mode: the page as slides ---- */
  var play = document.querySelector('[data-play]'), slides = $('[data-slide]'), at = 0, touch = matchMedia('(pointer: coarse)').matches;
  if (play) {
    var wide = matchMedia('(min-width: 900px) and (min-height: 560px)');
    var fit = function () { play.hidden = !wide.matches; }; fit(); wide.addEventListener('change', fit);
    var note = document.createElement('p'); note.className = 'hint'; note.setAttribute('role', 'status'); document.body.appendChild(note);
    var said = document.createElement('p'); said.className = 'sr'; said.setAttribute('role', 'status'); document.body.appendChild(said);
    var go = function (i) {
      at = clamp(i, 0, slides.length - 1);
      slides.forEach(function (s, j) { s.classList.toggle('now', j === at); s.inert = j !== at; });
      if (slides[at].light && !still) slides[at].light();
      demos.forEach(function (d) { if (slides[at].contains(d.el) && d.o.seen) d.o.seen(); }); slides[at].scrollTop = 0; kick();
      said.textContent = slides[at].querySelector('h1,h2').innerHTML.replace(/<br>/g, ' ').replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() + ' Slide ' + (at + 1) + ' of ' + slides.length;
    };
    var stop = function () {
      if (!root.classList.contains('keynote')) return; root.classList.remove('keynote');
      slides.forEach(function (s) { s.classList.remove('now'); s.inert = false; }); $('[data-lines] h2 span, [data-lines] p').forEach(function (n) { n.classList.add('lit'); });
      slides[at].scrollIntoView({ behavior: 'instant' }); slides[at].tabIndex = -1; slides[at].focus({ preventScroll: true }); note.textContent = said.textContent = '';
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); kick();
    };
    play.addEventListener('click', function () {
      root.classList.add('keynote'); play.blur(); go(0); note.textContent = touch ? 'Tap to move. Tap the last slide to leave.' : 'Arrow keys to move. Esc to leave.'; note.className = 'hint up'; setTimeout(function () { note.className = 'hint'; }, 3600);
      if (root.requestFullscreen) root.requestFullscreen().catch(function () {});
    });
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) stop(); });
    addEventListener('keydown', function (e) {
      if (!root.classList.contains('keynote') || e.metaKey || e.ctrlKey || e.altKey) return;
      var field = e.target.matches('input'), press = e.target.matches('a,button,input');
      if (e.key === 'Escape') return stop();
      if (field && /^Arrow|Home|End/.test(e.key) || press && (e.key === ' ' || e.key === 'Enter')) return;
      var d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, Enter: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (d) { e.preventDefault(); go(at + d); } else if (e.key === 'Home') go(0); else if (e.key === 'End') go(slides.length - 1);
    });
    document.addEventListener('click', function (e) {
      if (!root.classList.contains('keynote')) return;
      if (!e.target.closest('a,button,input,label,fieldset,.demo')) { if (touch && at === slides.length - 1) stop(); else go(at + 1); }
      else if (e.detail) setTimeout(function () { document.activeElement.blur(); }, 0);   // a mouse click must not leave the arrow keys on a control
    });
    slides.forEach(function (s) { $('input', s).forEach(function (i) { i.addEventListener('pointerup', function () { if (root.classList.contains('keynote')) setTimeout(function () { i.blur(); }, 0); }); }); });
  }

  /* ---- 7. Research page: filter by status, copy a citation ---- */
  var bar = document.querySelector('.filters');
  if (bar) {
    var apply = function (kind, say) {
      var n = 0; $('button', bar).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === kind)); });
      $('.paper').forEach(function (p) { p.hidden = kind !== 'all' && p.dataset.group !== kind; if (!p.hidden) n++; });
      $('.cat').forEach(function (c) { c.hidden = !c.querySelector('.paper:not([hidden])'); });
      if (say) document.getElementById('filter-status').textContent = n + (n === 1 ? ' paper shown' : ' papers shown');
    };
    bar.hidden = false; bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; apply(b.dataset.filter, true); var y = bar.previousElementSibling.offsetHeight; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); });
    // a shared link to one paper: fonts change the height of the page above it, so go there again once they are in
    var nav = performance.getEntriesByType('navigation')[0], moved = false;
    if (location.hash && !(nav && nav.type !== 'navigate')) {
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { addEventListener(n, function () { moved = true; }, { once: true, passive: true }); });
      addEventListener('load', function () { document.fonts.ready.then(function () { var t = document.getElementById(location.hash.slice(1)); if (t && !moved) t.scrollIntoView({ behavior: 'instant' }); }); });
    }
    addEventListener('hashchange', function () { var t = document.getElementById(location.hash.slice(1)); if (t && t.closest('[hidden]')) { apply('all'); t.scrollIntoView(); } });
  }
  if (navigator.clipboard) $('.copy').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(b.parentNode.querySelector('code').textContent).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Copy failed. Select the text instead.'; })
        .then(function () { setTimeout(function () { b.textContent = 'Copy BibTeX'; }, 2000); });
    });
  });
})();
