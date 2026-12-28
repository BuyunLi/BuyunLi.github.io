/* Draws the four models in models.js, and runs the small controls on the page. No libraries. */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = reduce;
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const TAU = Math.PI * 2;
  const C = { panel: '#0f1a30', line: '#2c3b5c', text: '#b4c0d8', bright: '#fff', cool: '#d9e4ff', blue: '#8db4ff', amber: '#ffb45a', red: '#ff5a45' };
  const font = (px, w = 500) => `${w} ${px}px Recursive, sans-serif`;
  const label = (c, text, x, y, color = C.text, align = 'left', px = 14) => { c.font = font(px); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(text, x, y); };
  const time = h => { const m = Math.round(h * 60 / 10) * 10, a = Math.floor(m / 60); return `${(a + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${a < 12 ? 'am' : 'pm'}`; };

  /* ---------- 1. Pain ---------- */
  function Pain(el) {
    const input = el.querySelector('input'), tag = el.querySelector('.tag'), out = el.querySelector('output');
    const N = 288, rnd = randomFrom(41), noise = [], phase = [], h = new Float32Array(N), END = 24;
    for (let i = 0; i < N; i++) { noise.push(0.22 + 0.78 * rnd() ** 1.7); phase.push(rnd() * TAU); }
    let s = +input.value, t = 0, intro = -1, touched = false;
    const place = () => { const m = `Month ${Math.round(s)}`; el.style.setProperty('--s', s / END); if (out.textContent !== m) out.textContent = m; input.setAttribute('aria-valuetext', m); };
    input.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); input.value = Math.round(+input.value) + d; input.dispatchEvent(new Event('input', { bubbles: true })); } });
    addEventListener('pagehide', () => { if (intro >= 0) { intro = -1; input.value = s = 4; place(); } });
    input.addEventListener('input', () => { touched = true; intro = -1; s = +input.value; place(); el.redraw(); });
    addEventListener('pageshow', () => { if (intro < 0 && Math.abs(input.value - s) > 0.1) { touched = true; s = +input.value; place(); el.redraw(); } });
    place();
    this.seen = () => { if (!touched && !paused) { touched = true; intro = 0; s = 17; place(); } };
    this.step = dt => {
      t += dt;
      if (intro >= 0) { intro += dt; s = 17 - 13 * smooth((intro - 1.1) / 2.4); input.value = s; place(); if (intro > 3.6) intro = -1; }
      for (let i = 0; i < N; i++) {
        const goal = visitsInMonth(i / N * END, s) * noise[i] * (0.88 + 0.12 * Math.sin(t * 2 + phase[i]));
        h[i] += (goal - h[i]) * (dt ? 1 - Math.exp(-dt * (4 + 5 * noise[i])) : 1);
      }
    };
    this.draw = (c, w, H) => {
      const gap = w < 600 ? 6 : 7, n = Math.floor(w / gap), bar = w < 600 ? 2.2 : 2.8, mid = H * 0.47, tall = H * 0.80, knob = 22 + 11, sx = s / END * w;
      c.lineCap = 'round';
      const stroke = (x, len) => { c.beginPath(); c.moveTo(x, mid - len / 2); c.lineTo(x, mid + len / 2 + 0.01); c.stroke(); };
      for (let i = 0; i < n; i++) {
        const x = i * gap + gap / 2, m = i / n * END, j = Math.floor(i / n * N); if (Math.abs(x - sx) < knob) continue;
        if (m > s) { c.lineWidth = bar; c.strokeStyle = `rgba(255,96,72,${0.95 * clamp((m - s) / 1.5, 0, 1)})`; stroke(x, h[j] * tall * visitsInMonth(m, 99) / visitsInMonth(m, s)); }
        const hot = clamp(visitsInMonth(m, 99) * 1.25 - 0.08, 0, 1) * (m < s ? 1 : Math.exp((s - m) / 0.8)), base = m < s ? [217, 228, 255] : [255, 255, 255];
        c.strokeStyle = `rgb(${Math.round(base[0] + (255 - base[0]) * hot)},${Math.round(base[1] - (base[1] - 90) * hot)},${Math.round(base[2] - (base[2] - 69) * hot)})`; c.lineWidth = bar; stroke(x, Math.max(bar, h[j] * tall));
      }
      label(c, 'Pain begins', 16, H - 14); label(c, 'Two years later', w - 16, H - 14, C.text, 'right');
    };
    // running total of visits, with and without the specialist
    this.plot = (c, w, H) => {
      const L = 16, R = w - 16, top = 66, bot = H - 34, M = 96, a = [0], b = [0];
      for (let i = 1; i <= M; i++) { a.push(a[i - 1] + visitsInMonth(i / M * END, 99)); b.push(b[i - 1] + visitsInMonth(i / M * END, s)); }
      const X = i => L + i / M * (R - L), Y = v => bot - v / a[M] * (bot - top);
      label(c, 'Total visits so far', L, 20, C.bright); this.result = `In this illustration, a first specialist visit in month ${Math.round(s)} means ${Math.round(100 - 100 * b[M] / a[M])}% fewer visits over two years than with no specialist.`;
      c.beginPath(); a.forEach((v, i) => c.lineTo(X(i), Y(v))); for (let i = M; i >= 0; i--) c.lineTo(X(i), Y(b[i])); c.fillStyle = 'rgba(255,96,72,.17)'; c.fill();
      const curve = (d, col, lw) => { c.beginPath(); d.forEach((v, i) => c.lineTo(X(i), Y(v))); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); };
      c.strokeStyle = C.line; c.lineWidth = 1; c.beginPath(); c.moveTo(L, bot + .5); c.lineTo(R, bot + .5); c.stroke();
      curve(a, C.red, 2); curve(b, C.bright, 2.5);
      c.fillStyle = '#fff'; c.fillRect(L, 37, 12, 3); label(c, 'With specialist', L + 18, 44); c.fillStyle = C.red; c.fillRect(L + 134, 37, 12, 3); label(c, 'Without', L + 152, 44);
      label(c, 'Month 0', L, H - 12); label(c, '24', R, H - 12, C.text, 'right');
    };
    this.warm = 2;
  }

  /* ---------- 2. Nurses ---------- */
  function Outbreak(policy, chance, seed, keepTrails) {
    const random = randomFrom(seed), beds = [], nurses = []; let now = 0;
    for (let u = 0; u < 2; u++) for (let i = 0; i < 13; i++) { const a = i * 2.39996 + u * 1.1, r = Math.sqrt((i + 0.6) / 13); beds.push({ unit: u, x: Math.cos(a) * r + u * 3.1, y: Math.sin(a) * r, ill: u === 0, until: u ? 0 : Infinity }); }
    for (let i = 0; i < 12; i++) nurses.push({ home: i % 2, unit: i % 2, x: (i % 2) * 3.1 + random() * 1.4 - 0.7, y: random() * 1.4 - 0.7, vx: 0, vy: 0, wait: 0, state: 'healthy', until: 0, caught: false, to: null, side: 1, log: [] });
    const send = n => { const u = policy === 'both' ? (random() < 0.42 ? 1 - n.unit : n.unit) : n.home; let b; do b = beds[u * 13 + Math.floor(random() * 13)]; while (b === n.to); n.to = b; n.side = random() < 0.5 ? -1 : 1; };
    const o = { beds, nurses, get now() { return now; }, set chance(v) { chance = v; } };
    o.step = dt => {
      now += dt;
      for (const b of beds) if (b.ill && b.until <= now) b.ill = false;
      for (const n of nurses) {
        if (n.state === 'incubating' && n.until <= now) { n.state = 'sick'; n.until = now + 7; }
        else if (n.state === 'sick' && n.until <= now) { n.state = 'recovered'; n.until = now + 14; }
        else if (n.state === 'recovered' && n.until <= now) n.state = 'healthy';
        if (!n.to) send(n);
        if (n.state === 'sick') { n.vx *= Math.exp(-dt * 6); n.vy *= Math.exp(-dt * 6); }
        else if (n.wait > 0) { n.wait -= dt; n.vx *= Math.exp(-dt * 7); n.vy *= Math.exp(-dt * 7); if (n.wait <= 0) send(n); }
        else {
          const dx = n.to.x - n.x, dy = n.to.y - n.y, d = Math.hypot(dx, dy) || 1e-6, sp = Math.min(1.5, 0.5 + d * 1.1), lean = d < 0.25 ? 0 : (d > 1.3 ? 0.35 : 0.75) * n.side, k = Math.min(1, dt * 3.4);
          n.vx += ((dx - dy * lean) / d * sp - n.vx) * k; n.vy += ((dy + dx * lean) / d * sp - n.vy) * k;
          if (d < 0.1) { n.unit = n.to.unit; n.wait = 0.25 + random() * 0.5; visit(n, n.to, chance, now, random); }
        }
        const push = v => Math.max(0, v - 0.82) * 16 * dt;
        n.vy += push(-n.y) - push(n.y); n.vx += push(-n.x) - push(n.x - 3.1);
        n.x += n.vx * dt; n.y += n.vy * dt;
        if (keepTrails) { n.log.push(n.x, n.y, n.state === 'incubating' ? 1 : n.state === 'sick' ? 2 : 0); if (n.log.length > 1140) n.log.splice(0, 3); }
      }
    };
    return o;
  }
  function Nurses(el) {
    const slider = el.querySelector('input[type=range]'), out = el.querySelector('output'), status = el.querySelector('[data-read]');
    let policy = el.querySelector('input[type=radio]:checked').value, chance = slider.value / 100, live = Outbreak(policy, chance, 97, true), hist, runs = 0, on = false;
    const RUNS = 300, reset = () => { hist = { one: new Array(13).fill(0), both: new Array(13).fill(0) }; runs = 0; };
    const readout = () => { out.textContent = `${slider.value}%`; slider.setAttribute('aria-valuetext', out.textContent); }; reset(); readout();
    const batch = n => { for (; n-- && runs < RUNS; runs++) for (const p of ['one', 'both']) { const o = Outbreak(p, chance, 1000 + runs * 7, false); for (let k = 0; k < 340; k++) o.step(0.1); hist[p][o.nurses.filter(x => x.caught).length]++; } };
    const refill = () => { const id = this.id = (this.id || 0) + 1, go = () => { if (id !== this.id) return; batch(25); el.redraw(); if (runs < RUNS && paused) requestAnimationFrame(go); }; go(); };
    const change = () => {
      const v = el.querySelector('input[type=radio]:checked').value, ch = slider.value / 100;
      if (v !== policy) { policy = v; live = Outbreak(policy, ch, 97, true); this.prewarm(paused ? 14 : 3); }
      if (ch !== chance) { chance = ch; live.chance = ch; reset(); if (paused) { live = Outbreak(policy, ch, 97, true); this.prewarm(14); } }
      readout(); if (paused) refill();
    };
    el.addEventListener('input', change); addEventListener('pageshow', change);
    this.prewarm = s => { for (let k = 0; k < s * 60; k++) live.step(1 / 60); };
    this.prewarm(12);
    this.seen = () => { on = true; if (paused) refill(); };
    this.finish = () => { if (on && runs < RUNS) refill(); };
    let said = '';
    this.step = dt => {
      if (dt) { live.step(dt); if (on) batch(4); }
      const hidden = live.nurses.filter(n => n.state === 'incubating').length, sick = live.nurses.filter(n => n.state === 'sick').length, s = `No symptoms yet: ${hidden}\nOff sick: ${sick}`;
      if (s !== said) status.textContent = said = s;
    };
    this.draw = (c, w, H) => {
      const tall = w < H * 1.15, off = tall ? H * 0.50 : w * 0.50, along = off / 3.1, across = tall ? w * 0.38 : Math.min(H * 0.38, along * 1.15), o = tall ? H * 0.27 : w * 0.25, mid = tall ? w / 2 : H * 0.46;
      const soft = v => { const m = Math.abs(v); return m < 0.85 ? v : Math.sign(v) * (0.85 + 0.24 * Math.tanh((m - 0.85) / 0.24)); };
      const P = (gx, gy) => { const a = o + (gx < 0 ? soft(gx) : gx > 3.1 ? 3.1 + soft(gx - 3.1) : gx) * along, b = mid + soft(gy) * across; return tall ? [b, a] : [a, b]; };
      const tint = ['205,220,255', '255,180,90', '255,90,69'];
      c.lineJoin = 'round'; c.lineCap = 'butt'; c.globalCompositeOperation = 'lighter';
      for (const n of live.nurses) {
        const L = n.log.length / 3, CH = 12;
        for (let a = 0; a < L - 1; a += CH) {
          const b = Math.min(L - 1, a + CH), k = b / L, col = tint[n.log[((a + b) >> 1) * 3 + 2]];
          c.beginPath(); for (let i = a; i <= b; i++) { const q = P(n.log[i * 3], n.log[i * 3 + 1]); i === a ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); }
          c.strokeStyle = `rgba(${col},${0.09 * k * k})`; c.lineWidth = 9; c.stroke(); c.strokeStyle = `rgba(${col},${0.10 + 0.72 * k ** 3})`; c.lineWidth = 1.8; c.stroke();
        }
      }
      c.globalCompositeOperation = 'source-over';
      for (const b of live.beds) { const q = P(b.x, b.y), r = w < 480 ? 4 : 5; c.beginPath(); c.roundRect(q[0] - r, q[1] - r, r * 2, r * 2, 2.5); c.fillStyle = b.ill ? C.red : C.panel; c.fill(); c.strokeStyle = b.ill ? C.red : '#8393b5'; c.lineWidth = 1.5; c.stroke(); }
      for (const n of live.nurses) {
        const [x, y] = P(n.x, n.y), k = n.state === 'incubating' ? 1 : n.state === 'sick' ? 2 : 0;
        c.beginPath(); c.arc(x, y, 5.2, 0, TAU); c.fillStyle = k ? `rgb(${tint[k]})` : '#fff'; c.fill(); c.strokeStyle = C.panel; c.lineWidth = 1.5; c.stroke();
        if (k === 2) { c.strokeStyle = C.panel; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 2.2, y - 2.2); c.lineTo(x + 2.2, y + 2.2); c.moveTo(x + 2.2, y - 2.2); c.lineTo(x - 2.2, y + 2.2); c.stroke(); }
      }
      ['Infectious patients', 'Other patients'].forEach((s, u) => {
        const x = tall ? w / 2 : o + u * off, y = tall ? o + u * off - along * 1.09 - 12 : Math.min(H - 12, mid + across * 1.09 + 26);
        c.font = font(14); c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = C.panel; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = C.text; c.fillText(s, x, y);
      });
    };
    const ONE = '#6088ea', BOTH = '#dc74b2';
    // how many of the 12 nurses catch it, over many simulated outbreaks
    this.plot = (c, w, H) => {
      const L = 16, R = w - 16, top = 66, bot = H - 54, n = 13, cw = (R - L) / n, max = Math.max(24, ...hist.one, ...hist.both) * 1.05;
      const mean = p => runs ? (hist[p].reduce((s, v, i) => s + v * i, 0) / runs).toFixed(1) : '0';
      label(c, 'Nurses infected, on average', L, 20, C.bright); if (runs === RUNS) this.result = `In this illustration, ${mean('one')} of 12 nurses get infected on average with one unit each, and ${mean('both')} with both units.`;
      const key = (x, col, s, sel) => { c.fillStyle = col; c.globalAlpha = sel ? 1 : 0.7; c.fillRect(x, 33, 12, 12); c.globalAlpha = 1; label(c, s, x + 18, 44, sel ? C.bright : C.text); };
      key(L, ONE, `One unit: ${mean('one')}`, policy === 'one'); key(L + 126, BOTH, `Both: ${mean('both')}`, policy === 'both');
      for (const [p, col, dx] of [['one', ONE, 0], ['both', BOTH, 0.5]]) { c.fillStyle = col; c.globalAlpha = p === policy ? 1 : 0.7; hist[p].forEach((v, i) => { const hh = v / max * (bot - top); if (hh > 0.4) { c.beginPath(); c.roundRect(L + i * cw + dx * cw * 0.92 + 1, bot - hh, cw * 0.44, hh, [2, 2, 0, 0]); c.fill(); } }); }
      c.globalAlpha = 1; c.strokeStyle = C.line; c.lineWidth = 1; c.beginPath(); c.moveTo(L, bot + .5); c.lineTo(R, bot + .5); c.stroke();
      for (const i of [0, 3, 6, 9, 12]) label(c, String(i), L + (i + 0.46) * cw, H - 32, C.text, 'center');
      label(c, `Out of 12, in ${runs} outbreaks`, L, H - 10);
    };
    this.warm = 0;
  }

  /* ---------- 3. Hotel ---------- */
  function Hotel(el) {
    const [late, start] = all('input', el), outs = all('output', el), clock = el.querySelector('[data-clock]'), status = el.querySelector('[data-read]');
    const END = 20.4, COLS = 10, FLOORS = 6, CREW = 8, CLEAN = 0.95, DOOR = 4, r = randomFrom(11), rooms = [], order = [], look = [];
    for (let i = 0; i < COLS * FLOORS - 2; i++) rooms.push({ checkout: 8 + 5.2 * r() ** 0.32, arrival: r() < 0.3 ? 9.5 + 5.5 * r() : 15 + 5 * r() ** 0.9 });
    rooms.sort((a, b) => a.checkout - b.checkout);
    const s2 = randomFrom(77); rooms.forEach((_, i) => { order.push(i); look.push({ k: s2(), warm: s2() }); });
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(s2() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const starts = (n, t) => Array.from({ length: CREW }, (_, i) => i < CREW - n ? 8 : t), times = [...Array(11)].map((_, i) => 8 + i / 2);
    const grid = []; let filled = 0, day, hour = END, hold = 0, played = false, said = '';
    const pool = document.createElement('canvas');
    const plan = () => {
      day = hotelDay(rooms, starts(+late.value, +start.value), CLEAN); day.enters = [];
      day.ready.map((x, i) => [x.end, i]).filter(x => x[0] < Infinity).sort((a, b) => a[0] - b[0]).forEach(([, i], g) => { day.enters[i] = day.guests[g].enters; });
      outs[0].textContent = `${late.value} of ${CREW}`; outs[1].textContent = time(+start.value); late.setAttribute('aria-valuetext', outs[0].textContent); start.setAttribute('aria-valuetext', outs[1].textContent);
      const w = day.waiting, st = 'Whole day: ' + (w === 0 ? 'no one waits' : w < 1 ? 'under 1 hour' : `${Math.round(w)} h waiting`); if (status.textContent !== st) status.textContent = st; status.classList.toggle('bad', w >= 1);
    };
    const busiest = () => { let t = END, most = 0; if (day.waiting) for (let q = 9; q < END; q += .1) { const n = day.guests.filter(g => g.arrives <= q && g.enters > q).length; if (n > most) { most = n; t = q; } } return t; };
    plan();
    const change = () => { const k = late.value + '/' + start.value; if (k === this.k) return; this.k = k; plan(); played = true; if (paused) hour = busiest(); else { const first = day.guests.find(g => g.enters > g.arrives); hour = first ? Math.max(9, first.arrives - 1.5) : Math.max(11.4, Math.min(hour, 12)); hold = 0; } el.redraw(); };
    this.k = late.value + '/' + start.value; el.addEventListener('input', change); addEventListener('pageshow', change);
    this.seen = () => { if (paused) { while (filled < 99) fill(); el.redraw(); } else if (!played) { played = true; hour = 9; } this.go = true; };
    this.finish = () => { while (this.go && filled < 99) fill(); };
    const fill = () => { grid[filled] = hotelDay(rooms, starts(8 - Math.floor(filled / 11), times[filled % 11]), CLEAN).waiting; filled++; };
    this.step = dt => {
      if (!dt) return; if (this.go && filled < 99) fill();
      if (hour >= END) { hold += dt; if (hold > 5) { hour = 9; hold = 0; } } else hour = Math.min(END, hour + dt * 0.7);
    };
    this.draw = (c, w, H) => {
      const ground = Math.round(H * 0.82), cw = w * 0.94 / COLS, fh = (ground - 8) / (FLOORS + 0.1), x0 = (w - cw * COLS) / 2, ww = Math.min(cw * 0.5, fh * 0.56), wh = fh * 0.7; let i = 0;
      for (let f = 0; f < FLOORS; f++) for (let q = 0; q < COLS; q++) {
        if (f === FLOORS - 1 && (q === DOOR || q === DOOR + 1)) continue;
        const id = order[i], L = look[i++], room = rooms[id], d = day.ready[id], x = x0 + q * cw + (cw - ww) / 2, y = ground - (FLOORS - f) * fh + (fh - wh) * 0.6, inn = day.enters[id] === undefined ? Infinity : day.enters[id];
        const lit = hour >= d.end, a = lit ? clamp((hour - d.end) * 5, 0, 1) : 0, home = hour >= inn;
        c.fillStyle = hour < room.checkout ? '#26344f' : '#17233c'; c.fillRect(x, y, ww, wh);
        if (hour >= d.begin && !lit) { const p = (hour - d.begin) / CLEAN, lx = x + ww * (0.5 + 0.36 * Math.sin(p * 9 + L.k * 6)), g = c.createRadialGradient(lx, y + wh * .62, 0, lx, y + wh * .62, wh * .75); g.addColorStop(0, 'rgba(225,236,255,.95)'); g.addColorStop(.4, 'rgba(150,182,245,.5)'); g.addColorStop(1, 'rgba(110,145,220,.1)'); c.fillStyle = g; c.fillRect(x, y, ww, wh); }
        if (a) {
          const k = home ? 1 : 0.84, hu = 29 + L.warm * 13, g = c.createLinearGradient(0, y, 0, y + wh); g.addColorStop(0, `hsla(${hu},100%,${74 * k}%,${a})`); g.addColorStop(.55, `hsla(${hu - 2},97%,${62 * k}%,${a})`); g.addColorStop(1, `hsla(${hu - 8},90%,${46 * k}%,${a})`); c.fillStyle = g; c.fillRect(x, y, ww, wh);
          if (home && L.k > .5) { c.fillStyle = 'rgba(90,34,0,.32)'; const cu = ww * (.16 + .12 * L.warm); c.fillRect(x, y, cu, wh); c.fillRect(x + ww - cu, y, cu, wh); }
          if (home && L.k < .22) { c.save(); c.beginPath(); c.rect(x, y, ww, wh); c.clip(); c.fillStyle = 'rgba(52,20,4,.8)'; const bx = x + ww * (.35 + L.warm * .3), hr = ww * .105; c.beginPath(); c.arc(bx, y + wh * .42, hr, 0, TAU); c.roundRect(bx - hr * 1.9, y + wh * .42 + hr * 1.25, hr * 3.8, wh, hr * 1.4); c.fill(); c.restore(); }
        }
        c.fillStyle = C.panel; c.fillRect(x + ww / 2 - .75, y, 1.5, wh); c.fillRect(x, y + wh * .27, ww, 1.5);
      }
      const dx = x0 + DOOR * cw + cw * .2, dw = cw * 1.6, dh = fh * .82, dg = c.createLinearGradient(0, ground - dh, 0, ground); dg.addColorStop(0, '#fff1da'); dg.addColorStop(1, '#ffbd70'); c.fillStyle = dg; c.fillRect(dx, ground - dh, dw, dh); c.fillStyle = C.panel; c.fillRect(dx + dw / 2 - 1, ground - dh, 2, dh); c.fillRect(dx, ground - dh * .76, dw, 2);
      const line = day.guests.filter(g => g.arrives <= hour && g.enters > hour).length, gh = fh * .6, stepx = gh * .52;
      for (let n = 0; n < Math.min(line, Math.floor((x0 + cw * COLS - dx - dw) / stepx) - 1); n++) {
        const px = dx + dw + stepx * (n + .8), hr = gh * .105, tl = gh * (.9 + .1 * ((n * 7) % 5) / 4), top = ground - tl;
        c.beginPath(); c.arc(px, top + hr, hr, 0, TAU); c.roundRect(px - gh * .13, top + hr * 2.35, gh * .26, tl * .44, [gh * .1, gh * .1, 2, 2]); c.rect(px - gh * .1, top + tl * .6, gh * .085, tl * .4); c.rect(px + gh * .015, top + tl * .6, gh * .085, tl * .4); c.rect(px + gh * .17, ground - gh * .27, gh * .13, gh * .27);
        c.lineJoin = 'round'; c.lineWidth = gh * .14; c.strokeStyle = C.panel; c.stroke(); c.fillStyle = '#fff'; c.fill();
      }
      const s = `${time(hour)}, ${line ? `${line} waiting` : 'no one waiting'}`; if (s !== said) clock.textContent = said = s;
      const dpr = c.canvas.width / w, deep = H - ground, pw = Math.round(w / 2), ph = Math.round(deep / 2), pc = pool.getContext('2d'); if (pool.width !== pw || pool.height !== ph) { pool.width = pw; pool.height = ph; }
      pc.imageSmoothingQuality = 'high'; pc.clearRect(0, 0, pw, ph); pc.drawImage(c.canvas, 0, (ground - deep) * dpr, c.canvas.width, deep * dpr, 0, 0, pw, ph);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(0, ground * dpr * 2 + 3 * dpr); c.scale(1, -1); c.globalAlpha = .3; c.drawImage(pool, 0, 0, pw, ph, 0, (ground - deep) * dpr, c.canvas.width, deep * dpr); c.restore();
      const g = c.createLinearGradient(0, ground, 0, H); g.addColorStop(0, 'rgba(15,26,48,.1)'); g.addColorStop(1, C.panel); c.fillStyle = g; c.fillRect(0, ground + 1, w, deep);
    };
    // every schedule at once: brighter means less waiting. Click one to try it.
    const shade = v => { const k = Math.sqrt(clamp(v / 36, 0, 1)), m = (a, b) => Math.round(a + (b - a) * k); return v === 0 ? '#ffc46b' : `rgb(${m(196, 32)},${m(116, 46)},${m(66, 80)})`; };
    let box;
    this.plot = (c, w, H) => {
      const L = 34, R = w - 16, top = 56, bot = H - 52, cw = (R - L) / 11, rh = (bot - top) / 9; box = { L, top, cw, rh };
      label(c, 'All 99 schedules', 16, 20, C.bright); label(c, 'Attendants starting later', 16, 44); label(c, 'Start time', R, H - 10, C.text, 'right');
      for (let i = 0; i < 99; i++) { c.fillStyle = i < filled ? shade(grid[i]) : '#1b2843'; c.beginPath(); c.roundRect(L + (i % 11) * cw + 1, top + Math.floor(i / 11) * rh + 1, cw - 2, rh - 2, 2); c.fill(); }
      const q = (start.value - 8) * 2, p = 8 - late.value; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(L + q * cw, top + p * rh, cw, rh, 3); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.roundRect(L + 1, top + 8 * rh + 1, cw - 2, rh - 2, 2); c.stroke(); c.setLineDash([]); if (p < 8 || !q || q > 5) label(c, 'Everyone at 8:00', L + cw + 8, top + 8.5 * rh + 5, C.bright);
      for (const v of [0, 4, 8]) label(c, String(v), L - 8, top + (8 - v + .5) * rh + 5, C.text, 'right');
      for (const v of [0, 5, 10]) label(c, `${times[v] > 12 ? times[v] - 12 : Math.floor(times[v])}:${times[v] % 1 ? 30 : '00'}`, L + (v + .5) * cw, bot + 18, C.text, v === 10 ? 'right' : v ? 'center' : 'left');
      c.fillStyle = '#ffc46b'; c.fillRect(L, H - 21, 12, 12); label(c, 'No wait', L + 18, H - 10); c.fillStyle = shade(36); c.fillRect(L + 82, H - 21, 12, 12); label(c, 'Long', L + 100, H - 10);
    };
    const pc = el.querySelector('[data-plot]'), pick = e => { const b = pc.getBoundingClientRect(), q = Math.floor((e.clientX - b.left - box.L) / box.cw), p = Math.floor((e.clientY - b.top - box.top) / box.rh); if (q < 0 || q > 10 || p < 0 || p > 8) return false; start.value = 8 + q / 2; late.value = 8 - p; change(); return true; };
    // a mouse can drag across the grid; a finger taps, so that scrolling past never changes the schedule
    pc.classList.add('pick'); pc.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && pick(e)) pc.setPointerCapture(e.pointerId); }); pc.addEventListener('click', pick); pc.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && pc.hasPointerCapture(e.pointerId)) pick(e); });
    this.warm = 0;
  }

  /* ---------- 4. Learning ---------- */
  function Learning(el) {
    const status = el.querySelector('[data-read]'), NAMES = ['Type A', 'Type B', 'Type C'], COL = [C.blue, C.amber, '#7fe0c3'];
    let seed = 15, world;
    const fresh = seed => {
      const rs = randomFrom(seed * 977), truth = [0.25, 0.5, 0.75].map(v => clamp(v + (rs() - .5) * .16, .08, .92)); for (let i = 2; i > 0; i--) { const j = Math.floor(rs() * (i + 1)); [truth[i], truth[j]] = [truth[j], truth[i]]; }
      const side = () => truth.map((v, i) => ({ truth: v, good: 0, bad: 0, queue: 3, i, flash: 0 })), w = { rs, learn: side(), guess: side(), know: side(), t: 0, next: 0, served: 0, sum: [0, 0, 0] };
      // the other manager tries each type once, then never changes the ranking
      w.rank = w.guess.map(k => ({ i: k.i, v: (rs() < k.truth ? 1 : 0) + rs() * .5 })).sort((a, b) => b.v - a.v).map(x => x.i);
      return w;
    };
    const serve = w => {
      const rs = w.rs; w.served++;
      for (let i = 0; i < 3; i++) if (rs() < .55) for (const s of [w.learn, w.guess, w.know]) s[i].queue = Math.min(12, s[i].queue + 1);
      const a = nextCustomer(w.learn, rs), b = w.guess[w.rank.find(i => w.guess[i].queue > 0)], got = rs() < a.truth;
      a.queue--; got ? a.good++ : a.bad++; a.flash = 1; a.last = got; if (b) b.queue--;
      w.sum[0] += a.truth; w.sum[1] += b ? b.truth : 0;
      // the best anyone could do: know every true value from the start
      const c = w.know.filter(k => k.queue > 0).sort((x, y) => y.truth - x.truth)[0]; if (c) { c.queue--; w.sum[2] += c.truth; }
    };
    const say = () => { status.textContent = `Customers served: ${world.served}`; };
    // the chart averages many runs, so one lucky guess does not decide it
    const RUNS = 200, LONG = 120, total = [new Float64Array(LONG), new Float64Array(LONG)]; let runs = 0;
    const batch = n => { for (; n-- && runs < RUNS; runs++) { const w = fresh(100 + runs); for (let i = 0; i < LONG; i++) { serve(w); for (const j of [0, 1]) total[j][i] += w.sum[j] / w.sum[2]; } } };
    world = fresh(seed); for (let i = 0; i < 14; i++) serve(world); say();
    el.querySelector('[data-new]').addEventListener('click', () => { seed++; world = fresh(seed); for (let i = 0; i < (paused ? 160 : 1); i++) serve(world); say(); world.learn.forEach(k => { k.flash = 0; }); el.redraw(); });
    this.seen = () => { if (paused) { while (world.served < 160) serve(world); say(); world.learn.forEach(k => { k.flash = 0; }); batch(RUNS); el.redraw(); } this.go = true; };
    this.finish = () => { if (this.go) batch(RUNS); };
    this.step = dt => { if (!dt) return; const w = world; if (this.go) batch(4); w.t += dt; for (const k of w.learn) k.flash = Math.max(0, k.flash - dt * 3); if (w.served < 400 && w.t > w.next) { serve(w); say(); w.next = w.t + (w.served < 40 ? .32 : .12); } else if (w.served >= 400 && w.t > w.next + 7) { seed++; world = fresh(seed); } };
    const pdf = (x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x));
    this.draw = (c, w, H) => {
      const small = w < 480, x0 = small ? 92 : 150, x1 = w - 20, rh = (H - 40) / 3;
      world.learn.forEach((k, i) => {
        const base = 14 + (i + 1) * rh - 6, a = 1 + k.good, b = 1 + k.bad, n = a + b, peak = pdf(clamp((a - 1) / Math.max(1e-6, n - 2), .001, .999), a, b) || 1, tall = rh * (.34 + .54 * (1 - Math.exp(-(n - 2) / 22)));
        const X = v => x0 + v * (x1 - x0);
        c.beginPath(); c.moveTo(x0, base); for (let j = 0; j <= 120; j++) c.lineTo(X(j / 120), base - pdf(j / 120, a, b) / peak * tall); c.lineTo(x1, base); c.closePath();
        c.globalAlpha = .22 + .3 * k.flash; c.fillStyle = COL[i]; c.fill(); c.globalAlpha = 1; c.beginPath(); for (let j = 0; j <= 120; j++) c.lineTo(X(j / 120), base - pdf(j / 120, a, b) / peak * tall); c.strokeStyle = COL[i]; c.lineWidth = 2; c.stroke();
        c.strokeStyle = C.line; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, base + .5); c.lineTo(x1, base + .5); c.stroke();
        c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(X(k.truth), base); c.lineTo(X(k.truth), base - rh * .84); c.stroke(); c.setLineDash([]);
        label(c, NAMES[i], 16, base - rh * .5, C.bright);
        const r = small ? 3 : 4, per = 6; for (let q = 0; q < k.queue; q++) { c.beginPath(); c.arc(16 + r + (q % per) * (r * 2 + 3), base - rh * .5 + 14 + Math.floor(q / per) * (r * 2 + 4), r, 0, TAU); c.fillStyle = COL[i]; c.fill(); }
      });
      label(c, 'Low value', x0, H - 10); label(c, 'High value', x1, H - 10, C.text, 'right');
    };
    this.plot = (c, w, H) => {
      const L = 16, R = w - 16, top = 76, bot = H - 34, X = i => L + i / (LONG - 1) * (R - L), Y = v => bot - (v - .5) / .5 * (bot - top);
      label(c, `Value earned, average of ${runs} runs`, L, 20, C.bright);
      c.fillStyle = '#fff'; c.fillRect(L, 37, 12, 3); label(c, 'Learns', L + 18, 44); c.fillStyle = '#8393b5'; c.fillRect(L + 84, 37, 12, 3); label(c, 'Guesses once', L + 102, 44);
      c.strokeStyle = '#5b6d95'; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(L, top + .5); c.lineTo(R, top + .5); c.stroke(); c.setLineDash([]); label(c, 'Best possible', R, top + 18, C.text, 'right');
      c.strokeStyle = C.line; c.beginPath(); c.moveTo(L, bot + .5); c.lineTo(R, bot + .5); c.stroke(); label(c, '50%', R, bot - 7, C.text, 'right');
      if (runs) for (const j of [1, 0]) { c.beginPath(); total[j].forEach((v, i) => c.lineTo(X(i), Y(v / runs))); c.strokeStyle = j ? '#8393b5' : '#fff'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); }
      label(c, 'Customers served', L, H - 12); label(c, String(LONG), R, H - 12, C.text, 'right');
      if (runs === RUNS) this.result = `In this illustration, after ${LONG} customers a manager who keeps learning has earned ${Math.round(100 * total[0][LONG - 1] / runs)}% of the best possible value, and one who guesses once ${Math.round(100 * total[1][LONG - 1] / runs)}%.`;
    };
    this.warm = 0;
  }

  /* ---------- one clock for the models that are on screen ---------- */
  const makers = { pain: Pain, nurses: Nurses, hotel: Hotel, learning: Learning }, demos = []; let running = false, last = 0;
  all('[data-model]').forEach(el => {
    const cvs = all('canvas', el), ctx = cvs.map(v => v.getContext('2d')); if (!ctx[0] || !ctx[0].roundRect) return;
    const d = { el, on: false, size: [[0, 0], [0, 0]] };
    // the drawings are described in words for people who cannot see them
    cvs[0].setAttribute('role', 'img'); cvs[0].setAttribute('aria-label', el.querySelector('.still').alt); cvs[0].removeAttribute('aria-hidden');
    d.paint = () => { cvs.forEach((v, i) => { const [w, h] = d.size[i]; if (!w) return; ctx[i].clearRect(0, 0, w, h); d.o[i ? 'plot' : 'draw'](ctx[i], w, h); }); if (d.o.result && d.o.result !== d.said) { d.said = d.o.result; cvs[1].removeAttribute('aria-hidden'); cvs[1].setAttribute('role', 'img'); cvs[1].setAttribute('aria-label', d.said); } };
    el.redraw = () => { if (paused || !running) { d.o.step(0); d.paint(); } };
    el.classList.add('live'); d.o = new makers[el.dataset.model](el);
    for (let k = 0; k < d.o.warm * 60; k++) d.o.step(1 / 60);
    const ro = new ResizeObserver(() => { const dpr = Math.min(2, devicePixelRatio || 1); cvs.forEach((v, i) => { const w = v.clientWidth, h = v.clientHeight; if (w === d.size[i][0] && h === d.size[i][1]) return; d.size[i] = [w, h]; v.width = Math.round(w * dpr); v.height = Math.round(h * dpr); ctx[i].setTransform(dpr, 0, 0, dpr, 0, 0); }); d.paint(); });
    cvs.forEach(v => ro.observe(v)); demos.push(d);
  });
  if (document.fonts) document.fonts.ready.then(() => demos.forEach(d => d.paint()));
  const io = new IntersectionObserver(es => { es.forEach(e => { const d = demos.find(x => x.el === e.target); d.on = e.isIntersecting; if ((e.intersectionRatio > .28 || e.intersectionRect.height > innerHeight * .5) && d.o.seen) d.o.seen(); }); kick(); }, { threshold: [0, .1, .2, .3, .5] });
  demos.forEach(d => io.observe(d.el));
  function tick(ms) { const live = demos.filter(d => d.on); if (paused || document.hidden || !live.length) { running = false; return; } const dt = clamp((ms - last) / 1000 || 0, 0, .05); /* the first frame can be stamped before now */ last = ms; live.forEach(d => { d.o.step(dt); d.paint(); }); requestAnimationFrame(tick); }
  function kick() { if (!running && !paused) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', kick);
  const mark = () => all('[data-pause]').forEach(x => { x.hidden = false; x.setAttribute('aria-pressed', paused); x.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion'); });
  all('[data-pause]').forEach(b => b.addEventListener('click', () => { paused = !paused; mark(); if (paused) demos.forEach(d => { if (d.o.finish) { d.o.finish(); d.paint(); } }); kick(); })); mark();
  // a finger that lands on a slider while scrolling past should not move it
  all('.panel input[type=range]').forEach(i => { let was = null; i.addEventListener('pointerdown', e => { was = e.pointerType === 'mouse' ? null : i.value; }); i.addEventListener('pointercancel', () => { if (was !== null) { i.value = was; was = null; i.dispatchEvent(new Event('input', { bubbles: true })); } }); });

  /* ---------- the code that is running, as written ---------- */
  all('[data-source]').forEach(box => {
    const source = { visitsInMonth, visit, hotelDay, nextCustomer };
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), re = /(\/\/.*)|('[^']*')|\b(const|let|function|return|if|else|for|of|continue)\b|\b(\d+(?:\.\d+)?|Infinity|true|null)\b/g, text = source[box.dataset.source].toString(); let html = '', at = 0;
    text.replace(re, (m, a, b, k, n, i) => { html += esc(text.slice(at, i)) + `<span class="${a ? 'c' : b ? 's' : k ? 'k' : 'n'}">${esc(m)}</span>`; at = i + m.length; return m; });
    box.querySelector('code').innerHTML = html + esc(text.slice(at)); box.hidden = false;
  });

  /* ---------- where am I on the home page ---------- */
  const links = all('.side nav a[data-spy]'), targets = links.map(a => document.getElementById(a.dataset.spy));
  if (targets.some(Boolean)) {
    const mark = () => { let k = -1; targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * .4) k = i; }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) k = targets.length - 1; links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  /* ---------- papers: filter and cite ---------- */
  const bar = document.querySelector('.filters');
  if (bar) {
    const apply = (kind, say) => { let n = 0; all('button', bar).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === kind))); all('.paper').forEach(p => { p.hidden = kind !== 'all' && p.dataset.group !== kind; if (!p.hidden) n++; }); all('.theme').forEach(t => { t.hidden = !t.querySelector('.paper:not([hidden])'); }); if (say) document.getElementById('filter-status').textContent = `${n} ${n === 1 ? 'paper' : 'papers'} shown`; };
    bar.hidden = false; bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) apply(b.dataset.filter, true); });
    const go = () => { const t = document.getElementById(location.hash.slice(1)); if (!t) return; if (t.closest('[hidden]')) apply('all'); t.scrollIntoView({ behavior: 'instant' }); };
    addEventListener('hashchange', go);
    const nav = performance.getEntriesByType('navigation')[0]; let moved = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, () => { moved = true; }, { once: true, passive: true }));
    if (location.hash && !(nav && nav.type !== 'navigate')) addEventListener('load', () => document.fonts.ready.then(() => { if (!moved) go(); }));
  }
  if (navigator.clipboard) all('.copy').forEach(b => { b.hidden = false; b.addEventListener('click', () => { navigator.clipboard.writeText(b.parentNode.querySelector('code').textContent).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Copy failed. Select the text instead.'; }).then(() => setTimeout(() => { b.textContent = 'Copy BibTeX'; }, 2000)); }); });
})();
