/* Leaving Victoria Park: twelve finished traffic simulations on an aerial photograph.
   Three layers move as one: photo tiles, road colours, vehicle lights. Each is redrawn only when it changes. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, all = function (q, r) { return [].slice.call((r || document).querySelectorAll(q)); }, H = document.documentElement;
  var stage = $('stage'), map = $('map'), tip = $('tip'), scrub = $('scrub'), play = $('play'), scen = $('scen'), panel = $('panel'), opts = $('opts'), note = tip.firstChild;
  var road = all('#map .r'), rx = road.map(function (c) { return c.getContext('2d'); }), lights = $('lights'), lx = lights.getContext('2d');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function calm() { return still || H.classList.contains('plain'); }
  function appear(el, from, ms) { if (!calm()) el.animate([from, { opacity: 1, transform: 'none' }], { duration: ms || 320, easing: 'cubic-bezier(.2, .85, .25, 1)' }); }

  /* light or dark: the choice made on the other pages, or the device */
  var night = matchMedia('(prefers-color-scheme: dark)');
  var day = H.dataset.theme !== 'dark', swap = false;
  function sky() { document.querySelector('meta[name=theme-color]').content = day ? '#f5f5f7' : '#101418'; }
  function theme() {                                                     /* only the photograph of the mode in use is loaded; the old one stays until the new one is there */
    var t; try { t = localStorage.theme; } catch (e) {} H.dataset.theme = t || (night.matches ? 'dark' : 'light');
    t = H.dataset.theme !== 'dark'; if (t === day) return; day = t; sky(); swap = true; areaOn = false; photo(); if (D) words(); ask('road'); ask('light');
  }
  sky();
  night.addEventListener('change', theme); addEventListener('storage', theme); addEventListener('pageshow', function (e) { if (e.persisted) theme(); });
  ['pageswap', 'pagereveal'].forEach(function (k) { addEventListener(k, function (e) { if (e.viewTransition && calm()) e.viewTransition.skipTransition(); }); });

  /* units: a quarter pixel of web map level 17, 0.265 m, from one corner. V is the view, D0 the view that is painted */
  var OX = 31031325, OY = 19430188, STAD = [33369, 38850], END = 14400;
  var V = { x: 0, y: 0, s: .1 }, D0 = { x: 0, y: 0, s: 1 }, vw = 0, vh = 0, dpr = 1, M = 0, lim;
  var LEVEL = { 14: [7576, 4744, 7581, 4749], 15: [15153, 9488, 15162, 9497], 16: [30308, 18980, 30317, 18989], 17: [60620, 37964, 60630, 37973], 18: [121243, 75933, 121254, 75942] };
  var PHOTO = '/digital-twins/sim/photo/', AREA = [1939312, 1214334, 1941030, 1215699, 13], PRECINCT = [15518738, 9718978, 15521068, 9721027, 16], avif = true;
  function rect(r) { var k = Math.pow(2, 17 - r[4]) * 4; return [r[0] * k - OX * 4, r[1] * k - OY * 4, r[2] * k - OX * 4, r[3] * k - OY * 4]; }
  lim = rect(AREA);

  /* ---- photo ---- */
  var tiles = {}, areaOn = false;
  function putTile(key, src, box, z) {
    var t = tiles[key];
    if (!t) {
      t = tiles[key] = { im: new Image(), box: box, z: z, ok: false };
      t.im.alt = ''; t.im.decoding = 'async'; t.im.className = 'in'; t.im.style.zIndex = z - 20; t.im.draggable = false;
      t.im.onload = function () { t.ok = true; t.im.className = ''; if (swap) setTimeout(tidy, 260); else tidy(); };
      t.im.onerror = function () { if (avif && /avif$/.test(src)) { avif = false; for (var k in tiles) drop(k); areaOn = true; photo(); } };
      t.im.src = src; map.insertBefore(t.im, map.firstChild);
    }
    var a = Math.round(sx(box[0]) * dpr) / dpr, b = Math.round(sy(box[1]) * dpr) / dpr;
    t.im.style.transform = 'translate(' + a + 'px,' + b + 'px)';
    t.im.style.width = Math.round(sx(box[2]) * dpr) / dpr - a + 'px'; t.im.style.height = Math.round(sy(box[3]) * dpr) / dpr - b + 'px';
    t.use = true;
  }
  function drop(k) { tiles[k].im.onload = tiles[k].im.onerror = null; tiles[k].im.remove(); delete tiles[k]; }
  function sx(x) { return (x - D0.x) * D0.s + vw / 2; } function sy(y) { return (y - D0.y) * D0.s + vh / 2; }
  function photo() {
    var k, z = Math.min(18, Math.round(17 + Math.log2(4 * D0.s * dpr) + (H.classList.contains('plain') ? -.35 : 0)));
    var P = PHOTO + (day ? 'day/' : ''), m = day ? 'd' : 'n';
    for (k in tiles) tiles[k].use = false;
    if (areaOn || z < 14) putTile(m + 'area', P + (avif ? 'area.avif' : 'area.webp'), lim, 0);
    if (!avif) putTile(m + 'precinct', P + 'precinct.webp', rect(PRECINCT), 1);
    var x0 = D0.x - (vw / 2 + M) / D0.s, x1 = D0.x + (vw / 2 + M) / D0.s, y0 = D0.y - (vh / 2 + M) / D0.s, y1 = D0.y + (vh / 2 + M) / D0.s;
    if (avif) for (; z >= 14; z--) {                                     /* the sharpest level that covers the view; coarser ones fill what it lacks */
      var u = 2048 * Math.pow(2, 17 - z), L = LEVEL[z], a = Math.floor((x0 + OX * 4) / u), b = Math.floor((x1 + OX * 4) / u), c = Math.floor((y0 + OY * 4) / u), d = Math.floor((y1 + OY * 4) / u);
      for (var i = Math.max(a, L[0]); i <= Math.min(b, L[2] - 1); i++) for (var j = Math.max(c, L[1]); j <= Math.min(d, L[3] - 1); j++)
        putTile(m + z + '-' + i + '-' + j, P + z + '-' + i + '-' + j + '.avif', [i * u - OX * 4, j * u - OY * 4, (i + 1) * u - OX * 4, (j + 1) * u - OY * 4], z);
      if (a >= L[0] && b < L[2] && c >= L[1] && d < L[3]) break;
    }
    for (k in tiles) if (!tiles[k].use) { var q = tiles[k].box; if (!tiles[k].ok || q[0] > x1 || q[2] < x0 || q[1] > y1 || q[3] < y0) drop(k); else { putTile(k, '', q); tiles[k].use = false; } }
    tidy();
  }
  function tidy() {
    for (var k in tiles) if (tiles[k].use && !tiles[k].ok) return;
    for (k in tiles) if (!tiles[k].use) drop(k);
    swap = false;
    if (!areaOn && D) { areaOn = true; (window.requestIdleCallback || setTimeout)(function () { photo(); }); }    /* the overview comes last, for moving about */
  }

  /* ---- data ---- */
  var D, B, runs = {}, run, sel = { a: '63', m: 'car', r: 'sim', view: 'cong' }, ALL = [];
  ['40', '63', '80'].forEach(function (a) { ['car', 'tra'].forEach(function (m) { ['sim', 'stg'].forEach(function (r) { ALL.push('a' + a + '_' + m + '_' + r); }); }); });
  function vid() { return 'a' + sel.a + '_' + sel.m + '_' + sel.r; }
  function get(f) { return fetch('/digital-twins/sim/' + f + '.json').then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  function line(a, k) {                                                  /* differences to points, with the length so far */
    var n = (a.length - k) / 2, p = new Float32Array(n * 3), x = 0, y = 0, l = 0;
    for (var i = 0; i < n; i++) { var dx = a[k + 2 * i], dy = a[k + 2 * i + 1]; x += dx; y += dy; if (i) l += Math.hypot(dx, dy); p[3 * i] = x; p[3 * i + 1] = y; p[3 * i + 2] = l; }
    return p;
  }
  function roads(d) {
    D = d;
    d.roads = d.roads.map(function (r, n) {
      var p = line(r, 2), b = [1e9, 1e9, -1e9, -1e9];
      for (var i = 0; i < p.length; i += 3) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); }
      return { n: d.names[r[0]], f: Math.max(.2, Math.abs(r[1])), tun: r[1] < 0, p: p, b: b, h: (n * .618034) % 1 };
    });
  }
  function unpack(d) {
    var S = {}, i = -1, k = 0, a = d.s, busy = [];
    for (var s = 0; s < 16; s++) busy.push([]);
    while (k < a.length) {
      i += a[k++] + 1; var mask = a[k++], e = { c: new Float32Array(16), d: new Float32Array(16), N: new Float32Array(17), P: new Float32Array(17) }, c = 0, q = 0, f = D.roads[i].f;
      for (s = 0; s < 16; s++) {
        if (mask >> s & 1) { c += a[k++]; q += a[k++]; e.c[s] = c; e.d[s] = q / 10; }
        e.N[s + 1] = e.N[s] + e.c[s]; e.P[s + 1] = e.P[s] + 900 / (f * (e.d[s] || 1));
        if (e.c[s] || s && e.c[s - 1]) busy[s].push(i);
      }
      S[i] = e;
    }
    var cars = d.t.map(function (t) {
      var p = line(t[3], 0), n = p.length / 3, w = new Float32Array(n), v = 0; w[0] = t[0];
      t[2].forEach(function (m, j) { var l0 = p[3 * v + 2], l1 = p[3 * (v + m) + 2] - l0; for (var q = 1; q <= m; q++) w[v + q] = t[0] + 30 * (j + (l1 ? (p[3 * (v + q) + 2] - l0) / l1 : q / m)); v += m; });
      return { e: t[1], p: p, w: w, i: 0, n: n };
    });
    return { S: S, busy: busy, cars: cars };
  }
  function load(id) { return runs[id] || (runs[id] = get('runs/' + id).then(unpack).catch(function (e) { delete runs[id]; throw e; })); }

  /* ---- roads ---- */
  var NB = 12, RAMP = { cong: ['#a9d0ff', '#ffd166', '#ff9a3c', '#ff5a3c', '#ff2e55'], diff: ['#3d9bff', '#aeb4bd', '#ff2e55'], congDay: ['#0a62d8', '#4f9a86', '#f0a800', '#f08c00', '#f07000', '#eb5110', '#e6321a', '#cd1924', '#b4002d'], diffDay: ['#0a62d8', '#6a7079', '#c80032'] }, ramp = {}, buckets, slice = -1, face = 0, W = [.8, 1.15, 1.7, 1.15];
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  for (var v in RAMP) ramp[v] = Array.from({ length: NB }, function (_, i) {
    var c = RAMP[v], t = i / (NB - 1) * (c.length - 1), n = Math.min(c.length - 2, Math.floor(t)), a = rgb(c[n]), b = rgb(c[n + 1]);
    return a.map(function (q, k) { return Math.round(q + (b[k] - q) * (t - n)); }).join(',');
  });
  function at(r, i, s) { var e = r && r.S[i]; return e && e.c[s] ? e.d[s] : null; }
  function windowNow() { return Math.min(Math.floor(anim.t / 900), 15); }
  function rebuild() {
    var s = slice = windowNow(); buckets = [];
    for (var i = 0; i < NB * 4; i++) buckets.push(null);
    D.roads.forEach(function (e, i) {
      var d = at(run, i, s), t, c = 0;
      if (sel.view === 'cong') { if (d === null) return; t = Math.max(0, Math.min(1, (d - 1) / 3)); }
      else {
        var b = at(B, i, s); if (d === null && b === null) return;
        var r = (d === null ? 1 : d) / (b === null ? 1 : b) - 1;                       // above 0: slower than without the event
        r = Math.abs(r) <= .1 ? 0 : r > 0 ? (r - .1) / .9 : (r + .1) / .4;             // within 10% counts as the same
        t = (Math.max(-1, Math.min(1, r)) + 1) / 2;
      }
      if (run.S[i]) c = run.S[i].c[s];
      var k = Math.round(t * (NB - 1)) * 4 + (e.tun ? 3 : c < 40 ? 0 : c < 150 ? 1 : 2), o = buckets[k] || (buckets[k] = new Path2D()), p = e.p;
      o.moveTo(p[0], p[1]); for (var q = 3; q < p.length; q += 3) o.lineTo(p[q], p[q + 1]);
    });
  }
  function paint(fade) {
    if (slice !== windowNow() || !buckets) rebuild();
    if (fade && !still) { face ^= 1; }
    var c = rx[face], w = Math.max(1.15, Math.min(7, 11 * D0.s)), order = [], col = ramp[sel.view + (day ? 'Day' : '')], i;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.setTransform(D0.s * dpr, 0, 0, D0.s * dpr, (M + vw / 2 - D0.x * D0.s) * dpr, (M + vh / 2 - D0.y * D0.s) * dpr); c.lineCap = c.lineJoin = 'round';
    for (i = 0; i < NB; i++) order.push(i);
    if (sel.view === 'diff') order.sort(function (a, b) { return Math.abs(a - 5.5) - Math.abs(b - 5.5); });
    (day ? [[0, .9], [1, 1]] : [[7, .07], [4, .13], [1, 1]]).forEach(function (g) {      /* by night a glow around the slow roads, by day a white edge around every road */
      order.forEach(function (b) { for (var k = 0; k < 4; k++) if (buckets[b * 4 + k]) {
        var calm = sel.view === 'cong' ? b === 0 : b === 5 || b === 6;
        if (!day && calm && g[1] < 1) return; if (k === 3 && g[1] < 1) continue;
        c.setLineDash(k === 3 ? [1 / D0.s, 5 / D0.s] : []);
        if (day) { c.strokeStyle = 'rgba(' + (g[0] ? col[b] : '255,255,255') + ',' + g[1] * (k === 3 ? .5 : calm ? g[0] ? .7 : .4 : 1) + ')'; c.lineWidth = (w * W[k] + (calm ? 1.1 : 2.2) + (g[0] ? 0 : 1.8)) / D0.s; }
        else { c.strokeStyle = 'rgba(' + col[b] + ',' + g[1] * (calm ? .42 + .16 * (k % 3) : 1) + ')'; c.lineWidth = w * W[k] * g[0] / D0.s; }
        c.stroke(buckets[b * 4 + k]);
      } });
    });
    c.setLineDash([]);
    if (picked >= 0) { var p = D.roads[picked].p; c.beginPath(); c.moveTo(p[0], p[1]); for (i = 3; i < p.length; i += 3) c.lineTo(p[i], p[i + 1]); c.strokeStyle = day ? '#1d1d1f' : '#fff'; c.lineWidth = (w * 1.7 + (day ? 7 : 4)) / D0.s; c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1; }
    road[face].style.opacity = 1; road[face ^ 1].style.opacity = 0;
  }

  /* ---- lights ---- */
  var X = 0, Y = 0;
  function on(p, l) { var i = 3; while (i < p.length - 3 && p[i + 2] < l) i += 3; var a = p[i - 1], f = p[i + 2] > a ? (l - a) / (p[i + 2] - a) : 0; f = f < 0 ? 0 : f > 1 ? 1 : f; X = p[i - 3] + (p[i] - p[i - 3]) * f; Y = p[i - 2] + (p[i + 1] - p[i - 2]) * f; }
  function shine() {
    var c = lx, s = D0.s, t = anim.t, q = windowNow(), dt = t - q * 900, k = s, ox = vw / 2 - D0.x * s, oy = vh / 2 - D0.y * s, ld = lights.width / vw;
    var x0 = D0.x - vw / 2 / s, x1 = D0.x + vw / 2 / s, y0 = D0.y - vh / 2 / s, y1 = D0.y + vh / 2 / s, list = run.busy[q];
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lights.width, lights.height); c.setTransform(ld, 0, 0, ld, 0, 0); c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    for (var a = 0; a < list.length; a++) {
      var i = list[a], r = D.roads[i], b = r.b;
      if (r.tun || b[0] > x1 || b[2] < x0 || b[1] > y1 || b[3] < y0) continue;
      var e = run.S[i], len = r.p[r.p.length - 1], T = r.f * (e.d[q] || 1), now = e.N[q] + e.c[q] * dt / 900, P = e.P[q] + dt / T;
      for (var n = Math.floor(now - r.h) + r.h; n >= 0; n--) {                        // the vehicles on this road now, newest first
        var g = q; while (g && e.N[g] > n) g--;
        var f = P - e.P[g] - (n - e.N[g]) * 900 / e.c[g] / (r.f * (e.d[g] || 1));
        if (!(f < 1)) break;
        on(r.p, f * len); var x = X * k + ox, y = Y * k + oy; on(r.p, Math.max(0, f - 1.4 / T) * len);
        c.moveTo(X * k + ox, Y * k + oy); c.lineTo(x + .01, y);
      }
    }
    c.strokeStyle = day ? '#fff' : 'rgba(255,255,255,.82)'; c.lineWidth = Math.max(1.3, Math.min(5, 8 * s)); c.stroke();
    for (var h = 0; h < 2; h++) {                                                     // the vehicles followed one by one
      var tail = new Path2D(), head = new Path2D();
      run.cars.forEach(function (v) {
        if (v.e !== h || t < v.w[0] || t >= v.w[v.n - 1]) return;
        var i = v.i, w = v.w, p = v.p; if (w[i] > t) i = 0; while (i < v.n - 2 && w[i + 1] <= t) i++; v.i = i;
        var f = w[i + 1] > w[i] ? (t - w[i]) / (w[i + 1] - w[i]) : 0, x = (p[3 * i] + (p[3 * i + 3] - p[3 * i]) * f) * k + ox, y = (p[3 * i + 1] + (p[3 * i + 4] - p[3 * i + 1]) * f) * k + oy;
        if (x < -30 || y < -30 || x > vw + 30 || y > vh + 30) return;
        head.moveTo(x, y); head.lineTo(x + .01, y); tail.moveTo(x, y);
        for (var u = t - 8; i >= 0 && w[i] > u; i--) tail.lineTo(p[3 * i] * k + ox, p[3 * i + 1] * k + oy);
        if (i >= 0) { f = (u - w[i]) / (w[i + 1] - w[i] || 1); tail.lineTo((p[3 * i] + (p[3 * i + 3] - p[3 * i]) * f) * k + ox, (p[3 * i + 1] + (p[3 * i + 4] - p[3 * i + 1]) * f) * k + oy); }
      });
      var z = Math.max(4, Math.min(8, 30 * s)), col = h ? '255,255,255' : day ? '0,122,255' : '70,190,255';
      c.strokeStyle = 'rgba(' + col + ',.5)'; c.lineWidth = z * .5; c.stroke(tail);
      c.strokeStyle = day ? h ? 'rgba(29,29,31,.85)' : '#fff' : 'rgba(' + col + ',.22)'; c.lineWidth = day ? z + 3 : z * 2.4; c.stroke(head); c.strokeStyle = 'rgb(' + col + ')'; c.lineWidth = z; c.stroke(head);
    }
  }

  /* ---- view ---- */
  var anim = { on: false, t: 1800, last: 0 }, queued = false, need = { view: true, road: false, light: true, fade: false }, rest = 0, slow = 0, count = 0, half = false, odd = 0, glide = null, names = [];
  function ask(k) { if (k) need[k] = true; if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function settle() { clearTimeout(rest); rest = setTimeout(function () { need.rest = true; ask('view'); }, 130); }
  function frame(ts) {
    queued = false;
    if (glide) {
      var g = Math.min(40, ts - glide.t); glide.t = ts; V.x -= glide.x * g / V.s; V.y -= glide.y * g / V.s; g = Math.pow(.995, g); glide.x *= g; glide.y *= g; hold(); need.view = true; settle();
      if (Math.hypot(glide.x, glide.y) < .02) glide = null;
    }
    if (anim.on) {
      if (anim.last) {
        var dt = ts - anim.last; anim.t = Math.min(END, anim.t + Math.min(dt, 250) * .06); slow += dt;
        if (++count === 40) {                                            /* under about 42 frames a second: solid controls first, then every second frame */
          if (slow / 40 > 24) { if (H.classList.contains('plain')) half = true; else { H.classList.add('plain'); try { sessionStorage.plain = 1; } catch (e) {} } } slow = count = 0;
        }
      }
      anim.last = ts; clock(); if (!half || (odd ^= 1)) need.light = true;
      if (windowNow() !== slice) { need.road = need.fade = true; if (picked >= 0) details(); }
      if (anim.t >= END) setPlay(false);
    }
    if (need.view) {
      var k = V.s / D0.s, dx = (D0.x - V.x) * V.s, dy = (D0.y - V.y) * V.s;
      if (need.rest || k > 1.7 || k < .62 || Math.abs(dx) > M || Math.abs(dy) > M) {   /* paint again at rest, or when the painted part runs out */
        D0 = { x: V.x, y: V.y, s: V.s }; map.style.transform = 'none'; photo(); need.road = need.light = true; need.fade = false; rx[face ^ 1].clearRect(-1e6, -1e6, 2e6, 2e6);
      } else map.style.transform = 'translate(' + (vw / 2 * (1 - k) + dx) + 'px,' + (vh / 2 * (1 - k) + dy) + 'px) scale(' + k + ')';
      var low = $('say').getBoundingClientRect().top - 24; names.forEach(function (n) { n.el.style.visibility = (n.y - V.y) * V.s + vh / 2 > low ? 'hidden' : ''; n.el.style.transform = 'translate(' + ((n.x - V.x) * V.s + vw / 2).toFixed(1) + 'px,' + ((n.y - V.y) * V.s + vh / 2).toFixed(1) + 'px)'; });
      if (picked >= 0) moveTip();
    }
    if (run) { if (need.road) paint(need.fade); if (need.light) shine(); }
    need = {}; if (anim.on || glide) ask();
  }
  function minS() { return Math.max(vw / (lim[2] - lim[0]), vh / (lim[3] - lim[1])); }
  function hold() {
    V.s = Math.max(minS(), Math.min(.8, V.s)); var a = vw / 2 / V.s, b = vh / 2 / V.s;
    V.x = Math.max(lim[0] + a, Math.min(lim[2] - a, V.x)); V.y = Math.max(lim[1] + b, Math.min(lim[3] - b, V.y));
  }
  function zoom(k, x, y) {
    if (x == null) { x = vw / 2; y = vh / 2; }
    var s = Math.max(minS(), Math.min(.8, V.s * k)); V.x += (x - vw / 2) * (1 / V.s - 1 / s); V.y += (y - vh / 2) * (1 / V.s - 1 / s); V.s = s; hold(); settle(); ask('view');
  }
  function look(x, y, s, now) { glide = null; V.s = s; var low = vh - 215; V.x = x; V.y = y + (vh - low - 60) / 2 / s; if (H.classList.contains('open') && vw > 999) V.x += 220 / s; hold(); if (now) need.rest = true; else settle(); need.rest = true; ask('view'); }
  function near() { look(STAD[0], STAD[1] + 900, Math.max(vw / 13500, Math.min(vw / 8200, vh / 9000)), true); }
  function whole() { look(38400, 38600, minS(), true); }
  function size() {
    var w = stage.clientWidth, h = stage.clientHeight; if (w === vw && h === vh) return; var first = !vw;
    vw = w; vh = h; dpr = Math.min(2, devicePixelRatio || 1); M = Math.round(Math.min(w, h) * .16);
    road.forEach(function (c) { c.width = Math.round((w + 2 * M) * dpr); c.height = Math.round((h + 2 * M) * dpr); c.style.cssText += ';left:' + -M + 'px;top:' + -M + 'px;width:' + (w + 2 * M) + 'px;height:' + (h + 2 * M) + 'px'; });
    var ld = document.documentElement.classList.contains('plain') ? 1 : Math.min(dpr, w > 1000 ? 1.5 : 2); lights.width = Math.round(w * ld); lights.height = Math.round(h * ld); lights.style.width = w + 'px'; lights.style.height = h + 'px';
    if (first) near(); else { hold(); need.rest = true; ask('view'); } lens();
  }

  /* ---- hands ---- */
  var ptr = {}, start = null, vel = [], picked = -1, pickAt = [0, 0];
  function pos(e) { return [e.clientX, e.clientY]; }
  stage.addEventListener('pointerdown', function (e) { if (e.button) return; stage.setPointerCapture(e.pointerId); ptr[e.pointerId] = pos(e); start = Object.keys(ptr).length > 1 ? null : pos(e); vel = []; glide = null; shutScen(); });
  stage.addEventListener('pointermove', function (e) {
    var p = ptr[e.pointerId], q = pos(e), ids = Object.keys(ptr); if (!p) return;
    if (start && Math.hypot(q[0] - start[0], q[1] - start[1]) < 6) return; start = null;
    if (ids.length === 2) {
      var o = ptr[ids[0] === String(e.pointerId) ? ids[1] : ids[0]], k = Math.hypot(q[0] - o[0], q[1] - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1]));
      V.x -= (q[0] - p[0]) / 2 / V.s; V.y -= (q[1] - p[1]) / 2 / V.s; zoom(k, (q[0] + o[0]) / 2, (q[1] + o[1]) / 2);
    } else { V.x -= (q[0] - p[0]) / V.s; V.y -= (q[1] - p[1]) / V.s; hold(); vel.push([e.timeStamp, q[0], q[1]]); if (vel.length > 5) vel.shift(); }
    ptr[e.pointerId] = q; settle(); ask('view');
  });
  function up(e) {
    if (!ptr[e.pointerId]) return; var one = Object.keys(ptr).length === 1; delete ptr[e.pointerId];
    if (start && one && e.type === 'pointerup') pick(start, e.pointerType === 'mouse' ? 8 : 18);
    else if (one && vel.length > 2 && !still) { var a = vel[0], b = vel[vel.length - 1], t = b[0] - a[0]; if (t > 0 && e.timeStamp - b[0] < 50) { glide = { x: (b[1] - a[1]) / t, y: (b[2] - a[2]) / t, t: performance.now() }; ask(); } }
    start = null; vel = [];
  }
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('dblclick', function (e) { hideTip(); zoom(2, e.clientX, e.clientY); });
  stage.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), e.clientX, e.clientY); }, { passive: false });
  stage.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key];
    if (d) { V.x += d[0] / V.s; V.y += d[1] / V.s; hold(); settle(); ask('view'); }
    else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5); else if (e.key === '0') whole(); else if (e.key === ' ') setPlay(!anim.on); else return;
    e.preventDefault();
  });
  addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (isOpen()) { shutScen(); $('now').focus(); } else if (picked >= 0) hideTip(); else if (panelOn()) setPanel(false); });

  /* ---- one road ---- */
  function pick(q, tol) {
    if (!run) return;
    var x = (q[0] - vw / 2) / V.s + V.x, y = (q[1] - vh / 2) / V.s + V.y, g = tol / V.s, bd = g * g, best = -1;
    D.roads.forEach(function (e, i) {
      if (x < e.b[0] - g || x > e.b[2] + g || y < e.b[1] - g || y > e.b[3] + g || (!run.S[i] && !(B && B.S[i]))) return;
      for (var p = e.p, k = 0; k < p.length - 3; k += 3) {
        var dx = p[k + 3] - p[k], dy = p[k + 4] - p[k + 1], t = Math.max(0, Math.min(1, ((x - p[k]) * dx + (y - p[k + 1]) * dy) / (dx * dx + dy * dy || 1e-9))), d = Math.pow(p[k] + t * dx - x, 2) + Math.pow(p[k + 1] + t * dy - y, 2);
        if (d < bd) { bd = d; best = i; }
      }
    });
    if (best < 0) return hideTip(); show(best, [x, y]);
  }
  function show(i, p) {                                                  /* the note grows from the point that was pressed */
    var again = tip.classList.contains('on'); picked = i; pickAt = p; ask('road'); details(); tip.classList.add('on');
    if (again) appear(note, { opacity: 0, transform: 'scale(.8)' }, 280);
  }
  function times(d) { d = d === null ? 1 : d.toFixed(1); return d > 1 ? d + ' times more congested' : 'No congestion'; }
  function details() {
    var s = windowNow(), a = at(run, picked, s), t = document.createElement('b'), l = document.createElement('span'), m = document.createElement('span');
    t.textContent = roadName(D.roads[picked].n); l.textContent = times(a);
    m.textContent = a === null ? '' : nf(run.S[picked].c[s]) + (run.S[picked].c[s] === 1 ? ' vehicle' : ' vehicles') + ' in 15 minutes';
    note.replaceChildren(t, l, m); moveTip();
  }
  function moveTip() {
    var x = (pickAt[0] - V.x) * V.s + vw / 2, y = (pickAt[1] - V.y) * V.s + vh / 2, w = tip.offsetWidth, h = tip.offsetHeight, l = Math.round(Math.max(12, Math.min(vw - w - 12, x - w / 2))), up = y > h + 90;
    tip.style.transform = 'translate(' + l + 'px,' + Math.round(up ? y - h - 16 : y + 16) + 'px)'; tip.style.setProperty('--ox', Math.round(x - l) + 'px'); tip.style.setProperty('--oy', up ? 'calc(100% + 16px)' : '-16px');
  }
  function hideTip() { if (picked < 0) return; picked = -1; tip.classList.remove('on'); ask('road'); }
  function roadName(n) { return !n ? 'Unnamed road' : /^\d+$/.test(n) ? 'Unnamed road ' + n : n; }

  /* ---- time ---- */
  var shown = '';
  function hm(t) { var m = (1290 + t / 60) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + Math.floor(m % 60)).slice(-2); }
  function clock() {
    var c = hm(anim.t), m = Math.floor(anim.t / 60);
    if (c === shown) return; shown = c;
    scrub.value = anim.t; scrub.style.setProperty('--p', anim.t / 144 + '%');
    $('clock').textContent = c; scrub.setAttribute('aria-valuetext', c + ', ' + m + ' minutes after the gates open');
    if (panelOn()) mark();
  }
  function mark() { $('head').setAttribute('transform', 'translate(' + (30 + anim.t / END * 340) + ' 0)'); }
  function setPlay(o) {
    if (o === anim.on || !run) return;
    if (o && anim.t >= END) anim.t = 0;
    anim.on = o; anim.last = slow = count = 0; play.setAttribute('aria-label', o ? 'Pause' : 'Play'); play.querySelector('path').setAttribute('d', o ? 'M5.5 4v12M14.5 4v12' : 'M6 4v12l10-6z'); play.querySelector('svg').style.strokeWidth = o ? 4 : 2;
    appear(play.firstElementChild, { opacity: .2, transform: 'scale(.6)' }, 260);
    if (o) ask('light');
  }
  play.onclick = function () { setPlay(!anim.on); };
  scrub.oninput = function () { anim.t = +scrub.value; anim.last = 0; clock(); if (!run) return; if (picked >= 0) details(); if (windowNow() !== slice) need.road = true; ask('light'); };
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPlay(false); });

  /* ---- words and figures ---- */
  var nf = function (n) { return n.toLocaleString('en-AU'); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function label(v) { return nf(v.attendance) + ' people, ' + Math.round(v.car_share * 100) + '% by car, ' + (v.release_s === 1800 ? 'at once' : 'over 90 min'); }
  function row(a, b, c) { return '<div><dt>' + a + '</dt><dd>' + b + '</dd>' + (c ? '<small>' + c + '</small>' : '') + '</div>'; }
  function words() {
    var v = D.v[vid()], t = v.trips;
    $('now').firstChild.textContent = label(v);
    say('The average car takes ' + Math.round(t.d2d_mean_min) + ' minutes to reach a main road.');
    $('out').textContent = 'After ' + Math.round(t.insert_t95_min) + ' minutes, 95% of cars have left the car parks.';
    segs.forEach(function (s) { all('button', s).forEach(function (o, i) { var on = o.dataset.k === sel[s.dataset.dim]; o.setAttribute('aria-pressed', String(on)); if (on) s.style.setProperty('--at', i); }); });
    var diff = sel.view === 'diff', k = diff ? 'Half the time<i style="background:linear-gradient(90deg,' + RAMP[day ? 'diffDay' : 'diff'] + ')"></i>twice as long or more' : 'No congestion<i></i>4 times or more';
    $('key').innerHTML = k; $('key2').innerHTML = k + (diff ? '<br>Compared with the same 15 minutes without the event. Grey is within 10%.' : '<br>Amber is 2 times, orange-red 3 times.');
    if (panelOn()) figures(); lens();
  }
  var drawn = '';                                                       /* the run the panel shows; it is filled while nothing else happens, so that it opens at once */
  function figures() {
    if (drawn === vid()) return mark(); drawn = vid();
    var v = D.v[vid()], t = v.trips, late = t.ev_unfinished > 0, m = function (n) { return n.toFixed(1) + '\u00a0min'; };
    $('run').innerHTML = row('Cars leaving the event', nf(v.vehicles), nf(v.attendance) + ' people × ' + Math.round(v.car_share * 100) + '% ÷ 2.5 per car') +
      row('Average trip from car park to main road', m(t.d2d_mean_min), 'One car in ten takes ' + m(t.d2d_p90_min) + ' or more. Half take less than ' + m(t.d2d_p50_min) + ', mainly cars that left early') +
      row('95% of cars out of the car parks', m(t.insert_t95_min)) +
      row('95% of cars at a main road', m(t.arrive_t95_min), late ? nf(t.ev_unfinished) + ' cars still on the road after 4 hours' : 'All arrived within 4 hours');
    $('near').innerHTML = [30, 60, 90].map(function (k) { var r = v.residual[k], d = r ? r.precinct_delay_factor : 1, n = r ? r.precinct_congested_edges : 0; return row('After ' + k + ' minutes', d.toFixed(1) + '×', n + (n === 1 ? ' road takes' : ' roads take') + ' at least twice as long'); }).join('');
    var a = v.cong, hi = Math.max.apply(0, [3].concat(a.map(function (r) { return r[1]; }))) * 1.05, step = hi > 8 ? 3 : hi > 4.5 ? 2 : 1, g = '';
    var X = function (t) { return 30 + t / END * 340; }, Y = function (d) { return 142 - (d - 1) / (hi - 1) * 128; };
    for (var k = 1; k <= hi; k += step) g += '<line x1="30" x2="370" y1="' + Y(k) + '" y2="' + Y(k) + '"/><text x="0" y="' + (Y(k) + 4) + '">' + k + '×</text>';
    [0, 1, 2, 3, 4].forEach(function (h) { g += '<text x="' + X(h * 3600) + '" y="166" text-anchor="' + (h ? 'middle' : 'start') + '">' + hm(h * 3600) + '</text>'; });
    var line = function (r) { return r.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(''); };
    $('curve').innerHTML = g + '<path d="' + line(a) + '" stroke="var(--blue)"/><line id="head" x1="0" x2="0" y1="8" y2="142" style="stroke:var(--ink)" transform="translate(' + X(anim.t).toFixed(1) + ' 0)"/>';
    $('worst').innerHTML = v.chokepoints.slice(0, 8).map(function (c, i) { return '<li><button type="button" data-i="' + i + '"><span>' + esc(roadName(c.name)) + (c.precinct ? ', near the stadium' : '') + '</span><span>' + c.veh_h_delay.toFixed(1) + '</span></button></li>'; }).join('');
    if (!$('runs').firstChild) $('runs').innerHTML = ALL.map(function (id) {
      var w = D.v[id], t = w.trips;
      return '<tr data-id="' + id + '"><td><button type="button">' + w.attendance / 1000 + 'k, ' + Math.round(w.car_share * 100) + '%<br>' + (w.release_s === 1800 ? 'at once' : 'over 90 min') + '</button></td>' + [nf(w.vehicles), t.insert_t95_min.toFixed(1), t.arrive_t95_min.toFixed(1), t.d2d_mean_min.toFixed(1), w.residual[60].precinct_delay_factor.toFixed(1) + '×'].map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>';
    }).join('');
    all('#runs tr').forEach(function (r) { if (r.dataset.id === vid()) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
  }
  $('worst').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var c = D.v[vid()].chokepoints[b.dataset.i], bd = 1e18, best = 0; if (vw < 1000) setPanel(false);
    D.roads.forEach(function (r, i) { if (r.n !== c.name) return; for (var p = r.p, k = 0; k < p.length - 3; k += 3) for (var f = 0; f <= 1; f += .1) { var d = Math.pow(p[k] + (p[k + 3] - p[k]) * f - c.x, 2) + Math.pow(p[k + 1] + (p[k + 4] - p[k + 1]) * f - c.y, 2); if (d < bd) { bd = d; best = i; } } });
    look(c.x, c.y, Math.max(V.s, .24)); show(best, [c.x, c.y]);
  };
  $('runs').onclick = function (e) { var r = e.target.closest('tr'), p = r && /^a(\d+)_(\w+)_(\w+)$/.exec(r.dataset.id); if (p) { sel.a = p[1]; sel.m = p[2]; sel.r = p[3]; change(); } };
  var segs = all('.seg[data-dim]');
  segs.forEach(function (s) { s.style.setProperty('--n', s.children.length); s.prepend(document.createElement('i')); s.onclick = function (e) { var b = e.target.closest('button'); if (b && D) { sel[s.dataset.dim] = b.dataset.k; change(); } }; });
  function change() {
    var id = vid(), v = sel.view; hideTip(); words();
    Promise.all([load(id), v === 'diff' ? load('baseline') : 0]).then(function (r) { if (id !== vid() || v !== sel.view) return; run = r[0]; if (r[1]) B = r[1]; buckets = null; need.fade = true; ask('road'); ask('light'); (window.requestIdleCallback || setTimeout)(figures); }).catch(fail);
  }
  function say(s) { if ($('say').textContent === s) return; $('say').textContent = s; appear($('say'), { opacity: 0, transform: 'translateY(6px)' }); appear($('out').parentNode, { opacity: 0, transform: 'none' }); }
  function fail() { say('The simulation could not be loaded. Reload the page to try again.'); }

  /* ---- controls ---- */
  function isOpen() { return scen.hasAttribute('data-open'); } function panelOn() { return H.classList.contains('open'); }
  function setScen(o) {
    opts.style.setProperty('--sx', scen.offsetWidth / opts.offsetWidth); opts.style.setProperty('--sy', scen.offsetHeight / opts.offsetHeight);
    scen.toggleAttribute('data-open', o); $('now').setAttribute('aria-expanded', String(o));
  }
  function shutScen() { if (isOpen()) setScen(false); }
  $('now').onclick = function () { setScen(!isOpen()); };
  var beside = [scen, document.querySelector('.foot')], sliding = [];
  function setPanel(o) {                                                 /* the controls move aside in one jump of layout, drawn as a slide from where they were */
    if (o && !D || o === panelOn()) return; if (o) { shutScen(); figures(); panel.scrollTop = 0; }
    var was = beside.map(function (e) { return e.getBoundingClientRect(); }); sliding.forEach(function (a) { a.cancel(); }); sliding = [];
    H.classList.toggle('open', o); $('more').setAttribute('aria-expanded', String(o));
    beside.forEach(function (e, i) {
      var b = e.getBoundingClientRect(), dx = (was[i].left + was[i].right - b.left - b.right) / 2;
      if (Math.abs(dx) > 1 && !calm()) sliding.push(e.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], { duration: o ? 420 : 300, easing: 'cubic-bezier(.2, .85, .25, 1)' }));
    });
    $(o ? 'shut' : 'more').focus({ preventScroll: true }); lens();
  }
  $('more').onclick = function () { setPanel(!panelOn()); }; $('shut').onclick = function () { setPanel(false); };

  /* the bending at the edge of the glass: only Chromium draws an SVG filter behind an element, others keep the frosted look */
  var svg, made = {}, chromium = navigator.userAgentData && (navigator.userAgentData.brands || []).some(function (b) { return b.brand === 'Chromium'; });
  function lens() {
    if (!chromium || H.classList.contains('plain')) return;
    if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; svg.setAttribute('aria-hidden', 'true'); document.body.append(svg); }
    all('.bend').forEach(function (el) {
      var w = el.offsetWidth, h = el.offsetHeight, id = 'lens-' + w + '-' + h; if (!w || h > 70) return;
      if (!made[id]) {
        made[id] = 1; var c = document.createElement('canvas'), x = c.getContext('2d'), m = x.createImageData(w, h), r = h / 2, edge = Math.min(16, r); c.width = w; c.height = h;
        for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
          var cx = Math.max(r, Math.min(w - r, i + .5)), dx = i + .5 - cx, dy = j + .5 - r, d = Math.sqrt(dx * dx + dy * dy) || 1, t = Math.max(0, 1 - (r - d) / edge), k = Math.min(1, t * t), o = (j * w + i) * 4;
          m.data[o] = 128 - dx / d * k * 127; m.data[o + 1] = 128 - dy / d * k * 127; m.data[o + 2] = 128; m.data[o + 3] = 255;
        }
        x.putImageData(m, 0, 0);
        svg.insertAdjacentHTML('beforeend', '<filter id="' + id + '" x="0" y="0" width="' + w + '" height="' + h + '" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="' + c.toDataURL() + '" x="0" y="0" width="' + w + '" height="' + h + '" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="38" xChannelSelector="R" yChannelSelector="G"/></filter>');
      }
      el.style.setProperty('--lens', 'url(#' + id + ')');
    });
    H.classList.add('lens');
  }

  /* ---- start: the photograph first, then one run (0.2 MB) ---- */
  size(); new ResizeObserver(size).observe(stage);
  var first = get('runs/' + vid());
  get('roads').then(function (d) {
    roads(d); var id = vid(); runs[id] = first.then(unpack);
    names = [['Victoria Park stadium'].concat(STAD, 's')].concat(d.labels.slice(1).map(function (l) { return [{ CBD: 'City centre', 'Gateway Mwy': 'Gateway Motorway', 'Pacific Mwy (M3)': 'Pacific Motorway (M3)' }[l[0]] || l[0], l[1], l[2], '']; })).map(function (l) {
      var el = document.createElement('div'), t = document.createElement('span'); el.className = 'name ' + l[3]; t.textContent = l[0]; el.append(t); $('names').append(el); return { el: el, x: l[1], y: l[2] };
    });
    ask('view'); tidy(); change();
  }).catch(fail);
})();
