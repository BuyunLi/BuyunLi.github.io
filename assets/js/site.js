/* Lines draw with scroll, riders travel, and one decision reroutes each diagram.
   Without this file the page is complete: everything here adds motion to a finished picture. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paused = still;
  var root = document.documentElement;
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  /* ---- 1. draw with scroll. Armed by the first real scroll, so a static view is fully drawn. ---- */
  var draw = $('[data-draw]'), armed = false;
  function paint(el) {
    var r = (el.ownerSVGElement || el).getBoundingClientRect(); if (!r.height) return;   // a bar scaled to 0 has no height, so measure its svg
    var end = innerHeight + scrollY >= root.scrollHeight - 2, p = end ? 1 : clamp((innerHeight * 0.82 - r.top) / r.height);
    if (p <= (el._p || 0) && el._p !== undefined) return;
    el._p = p;
    if (el.tagName === 'rect') { el.style.setProperty('--p', p); el.previousElementSibling.style.visibility = p >= 1 ? 'hidden' : ''; return; }
    if (!el._l) el._l = $('.line', el).map(function (n) {
      var s = (n.getAttribute('data-seg') || '0,1').split(','); return { n: n, a: +s[0], b: +s[1], base: $('.base:not(.alt)', el).filter(function (b) { return b.getAttribute('d') === n.getAttribute('d'); })[0] };
    });
    el._l.forEach(function (o) {
      var q = clamp((p - o.a) / (o.b - o.a));
      if (q >= 1) { o.n.style.strokeDasharray = 'none'; o.n.style.strokeDashoffset = 0; }
      else { o.n.style.strokeDasharray = '1 1'; o.n.style.strokeDashoffset = 1 - q; o.n.style.visibility = q <= 0 ? 'hidden' : ''; }
      if (q > 0) o.n.style.visibility = '';
      if (o.base) o.base.style.visibility = q >= 1 ? 'hidden' : '';
    });
  }
  var queued = false;
  function onScroll() {
    if (still || queued) return; queued = true;
    requestAnimationFrame(function () {
      queued = false;
      if (!armed) { if (scrollY < 2) return; armed = true; root.classList.add('armed'); }
      draw.forEach(paint);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('beforeprint', function () { draw.forEach(function (e) { e._p = 1; e.style.setProperty('--p', 1); $('.line', e).forEach(function (n) { n.style.cssText = ''; }); }); });

  /* the hero lines run out from the name once, on load */
  if (!still && scrollY < 40) {
    var parts = [].concat($('.hero .back .line'), $('.hero .front .line, .hero .front .fill')), t0 = performance.now();
    var set = function (n, q) { if (n.classList.contains('fill')) { n.style.opacity = q >= 1 ? '' : 0; return; } n.style.strokeDasharray = q >= 1 ? '' : '1 1'; n.style.strokeDashoffset = q >= 1 ? '' : 1 - q; };
    var step = function (now) {
      var t = (now - t0) / 1200, e = 1 - Math.pow(1 - clamp(t), 2.2);
      parts.forEach(function (n) { set(n, clamp(n.closest('.back') ? e / 0.5 : n.classList.contains('fill') ? (e > .97 ? 1 : 0) : (e - 0.48) / 0.5)); });
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(function () { parts.forEach(function (n) { set(n, 1); }); }, 1400);
  }

  /* ---- 2. riders: white dots that move along the lines ---- */
  var flows = $('.flow').map(function (path) {
    var len = path.getTotalLength(), gap = +path.dataset.gap, n = Math.ceil(len / gap) + 1, pts = [];
    for (var s = 0; s <= len; s += 3) { var q = path.getPointAtLength(s); pts.push(q.x, q.y); }
    var svg = path.ownerSVGElement, small = svg.classList.contains('m');
    var g = document.createElementNS(NS, 'g'); path.parentNode.insertBefore(g, path.nextSibling);
    var dots = []; for (var i = 0; i < n; i++) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('class', 'rider'); c.setAttribute('r', small ? 2.8 : 7); g.appendChild(c); dots.push(c); }
    return { len: len, gap: gap, phase: +path.dataset.phase || 0, pts: pts, dots: dots, g: g, when: path.dataset.when, svg: svg, speed: small ? 26 : 62, host: svg.closest('[data-sim]') };
  });
  function ride(f, t) {
    var on = !f.when || f.host.dataset.state === f.when;
    f.g.style.display = on ? '' : 'none'; if (!on) return;
    var limit = f.len * (f.svg._p === undefined ? 1 : clamp(f.svg._p * 1.15 - 0.1));
    var base = (((t * f.speed + f.phase) % f.gap) + f.gap) % f.gap;
    f.dots.forEach(function (d, i) {
      var s = base + i * f.gap;
      if (s > limit || s > f.len) { d.style.visibility = 'hidden'; return; }
      var k = Math.min(Math.floor(s / 3), f.pts.length / 2 - 1) * 2;
      d.style.visibility = ''; d.setAttribute('transform', 'translate(' + f.pts[k].toFixed(1) + ' ' + f.pts[k + 1].toFixed(1) + ')');
    });
  }

  /* ---- 3. nurses on two ward loops, or one figure eight ---- */
  function Ward(svg, host) {
    var G = $('.nurses', svg)[0], geo = G.dataset.geo.split(',').map(Number), cx = geo[0], y1 = geo[1], y2 = geo[2], R = geo[3];
    var nurses = $('.nurse', G), pts = $('.pt', svg).map(function (n) { return { n: n, u: +n.dataset.u, a: +n.dataset.a * Math.PI / 180, till: 0 }; });
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var N = nurses.map(function (n, i) { return { n: n, s: i === 0 ? 2 : i === 1 ? 1 : 0, till: 4 + i * 2, last: null }; });
    var phi = Math.acos(0.6), big = 2 * Math.PI - 2 * (Math.PI / 2 - Math.asin(0.8)), t0 = 0, blend = 1, from = null, mode = host.dataset.state;
    var cont = 2 * Math.acos(0.8), arc = (2 * Math.PI - cont) * R, link = Math.hypot(R * 1.2, (y2 - y1) - 1.6 * R), loop = 2 * (arc + link);
    function eight(s) {               // clockwise over the top ward, down, counter-clockwise round the lower ward, back
      s = ((s % loop) + loop) % loop; var a, k, h = cont / 2;
      if (s < arc) { a = Math.PI / 2 + h + s / R; return { x: cx + R * Math.cos(a), y: y1 + R * Math.sin(a), u: 0, a: a }; }
      s -= arc; if (s < link) { k = s / link; return { x: cx + R * .6 * (1 - 2 * k), y: y1 + R * .8 + k * ((y2 - y1) - 1.6 * R), u: -1 }; }
      s -= link; if (s < arc) { a = -Math.PI / 2 - h - s / R; return { x: cx + R * Math.cos(a), y: y2 + R * Math.sin(a), u: 1, a: a }; }
      s -= arc; k = s / link; return { x: cx + R * .6 * (1 - 2 * k), y: y2 - R * .8 - k * ((y2 - y1) - 1.6 * R), u: -1 };
    }
    function pos(i, t) {
      if (mode === 'float') return eight(t * R * 0.72 + i * loop / 6);
      var u = i < 3 ? 0 : 1, a = (u ? -1 : 1) * t * 0.55 + (i % 3) * 2.094 + (u ? 0.6 : 4.36);
      return { x: cx + R * Math.cos(a), y: (u ? y2 : y1) + R * Math.sin(a), u: u, a: a };
    }
    var cur = [];
    this.step = function (t, dt) {
      if (mode !== host.dataset.state) {
        mode = host.dataset.state; from = cur.slice(); blend = 0;
        pts.forEach(function (p) { p.till = 0; p.n.classList.remove('caught'); });
        if (mode === 'fixed') N.forEach(function (o, i) { if (i > 2) { o.s = 0; } });
        N.forEach(function (o) { o.last = null; });
      }
      blend = Math.min(1, blend + (still ? 1 : dt * 1.6)); var e = blend * blend * (3 - 2 * blend);
      N.forEach(function (o, i) {
        var p = pos(i, t), x = p.x, y = p.y;
        if (e < 1 && from && from[i]) { x = from[i][0] + (x - from[i][0]) * e; y = from[i][1] + (y - from[i][1]) * e; }
        cur[i] = [x, y];
        o.n.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        if (e === 1 && p.u >= 0 && dt) {
          var hit = null;
          pts.forEach(function (q) { if (q.u === p.u && Math.cos(q.a - p.a) > 0.985) hit = q; });
          if (hit && hit !== o.last) {
            var ill = hit.u === 0 || hit.till > t;
            if (o.s === 0 && ill && rnd() < 0.42) { o.s = 1; o.till = t + 9; }
            else if (o.s === 1 && hit.u === 1 && !ill && rnd() < 0.8) { hit.till = t + 16; hit.n.classList.add('caught'); }
          }
          o.last = hit;
        }
        if (o.s && t > o.till && dt) { o.s = o.s === 1 ? 2 : 0; o.till = t + 5; }
        o.n.setAttribute('class', 'nurse s' + o.s);
      });
      pts.forEach(function (q) { if (q.u === 1 && q.till && q.till < t) { q.till = 0; q.n.classList.remove('caught'); } });
    };
  }

  /* ---- 4. one day of room cleaning ---- */
  function Day(svg, host) {
    var now = $('.now', svg)[0], x = now.dataset.x.split(',').map(Number), guests = $('.guest', svg), wait = $('.g-wait', svg)[0];
    var ci = +$('.zone', svg)[0].getAttribute('x'), start = 0;
    this.step = function (t) {
      var k = ((t - start) % 12) / 12, px = x[0] + (x[1] - x[0]) * Math.min(1, k * 1.36), one = host.dataset.state === 'one', any = false;
      now.setAttribute('transform', 'translate(' + px.toFixed(1) + ' 0)');
      guests.forEach(function (g, i) {
        var at = ci + (x[1] - ci) * (0.12 + i * 0.13), stay = one ? 1e4 : (x[1] - ci) * 0.09, on = px > at && px < at + stay;
        any = any || on; g.style.opacity = on ? 1 : 0;
      });
      wait.style.opacity = one && any ? 1 : 0;
    };
    this.rest = function () { guests.forEach(function (g) { g.style.opacity = ''; }); wait.style.opacity = ''; };
  }

  var sims = [];
  $('[data-sim=staff]').forEach(function (h) { $('.dia', h).forEach(function (s) { sims.push({ svg: s, o: new Ward(s, h), t: 0 }); }); });
  if (!still) $('[data-sim=service]').forEach(function (h) { $('.dia', h).forEach(function (s) { s.classList.add('live'); sims.push({ svg: s, o: new Day(s, h), t: 9.2 }); }); });

  /* ---- 5. clock: runs only for diagrams that are on screen ---- */
  var seen = new Set();
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); }); kick(); }, { rootMargin: '40px' });
  $('svg.dia').forEach(function (s) { if (s.querySelector('.flow,.nurses,.now')) io.observe(s); });
  var last = 0, clock = 0, running = false;
  function frame(ms) {
    if (paused || document.hidden || !seen.size) { running = false; return; }
    var dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; clock += dt;
    flows.forEach(function (f) { if (seen.has(f.svg)) ride(f, clock); });
    sims.forEach(function (s) { if (seen.has(s.svg)) { s.t += dt; s.o.step(s.t, dt); } });
    requestAnimationFrame(frame);
  }
  function kick() { if (!running && !paused) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', kick);
  flows.forEach(function (f) { ride(f, 1.4); });

  /* ---- 6. controls ---- */
  $('[data-pause]').forEach(function (b) {
    b.hidden = still;
    b.addEventListener('click', function () {
      paused = !paused; root.classList.toggle('is-paused', paused);
      $('[data-pause] span').forEach(function (s) { s.textContent = paused ? 'Play motion' : 'Pause motion'; });
      kick();
    });
  });
  $('[data-sim]').forEach(function (h) {
    function set() {
      var v = $('input:checked', h)[0].value; h.dataset.state = v;
      $('[data-cap]', h).forEach(function (c) { c.hidden = c.dataset.cap !== v; });
      if (paused) {                       // still picture: show the new state at once
        flows.forEach(function (f) { if (f.host === h) ride(f, clock || 1.4); });
        sims.forEach(function (s) { if (h.contains(s.svg)) { if (s.o.rest) s.o.rest(); else { s.o.step(s.t, 0); s.o.step(s.t, 9); } } });
      }
    }
    $('input', h).forEach(function (i) { i.addEventListener('change', set); });
    set();
    addEventListener('pageshow', set);   // Back can restore a different choice
  });
})();

/* Research page: filter by status, copy a citation. Works without either. */
(function () {
  var bar = document.querySelector('.filters');
  if (bar) {
    var buttons = bar.querySelectorAll('button'), papers = document.querySelectorAll('.cat .paper');
    var status = document.getElementById('filter-status');
    var apply = function (kind, announce) {
      var n = 0;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === kind)); });
      papers.forEach(function (p) { p.hidden = kind !== 'all' && p.dataset.group !== kind; if (!p.hidden) n++; });
      document.querySelectorAll('.cat').forEach(function (c) {
        var on = [].slice.call(c.querySelectorAll('.paper:not([hidden])'));
        c.querySelector('.none').hidden = on.length > 0;
        c.querySelectorAll('.paper').forEach(function (p) { p.classList.toggle('last', p === on[on.length - 1]); });
      });
      if (announce) status.textContent = n + (n === 1 ? ' paper shown' : ' papers shown');
      dispatchEvent(new Event('scroll'));   // the page got shorter or longer: redraw the lines
    };
    bar.hidden = false;
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) apply(b.dataset.filter, true); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="#"]'), t = a && a.pathname === location.pathname && document.getElementById(a.hash.slice(1));
      if (t && t.hidden) apply('all');
    });
    addEventListener('hashchange', function () {
      var t = document.getElementById(location.hash.slice(1));
      if (t && t.hidden) { apply('all'); t.scrollIntoView(); }
    });
  }
  if (navigator.clipboard) document.querySelectorAll('.copy').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(b.parentNode.querySelector('code').textContent).then(
        function () { b.textContent = 'Copied'; },
        function () { b.textContent = 'Copy failed. Select the text instead.'; }
      ).then(function () { setTimeout(function () { b.textContent = 'Copy BibTeX'; }, 2000); });
    });
  });
})();
