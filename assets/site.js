/* The one script: sidebar, search, contents menu, terms, maps, clips, copy buttons.
   Every page reads and links correctly without it. No library, no network request of its own. */
(function () {
  var D = document, H = D.documentElement;
  function $(q, r) { return (r || D).querySelector(q); }
  function all(q, f, r) { Array.prototype.forEach.call((r || D).querySelectorAll(q), f); }
  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function icon(name) { var s = D.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = D.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '/assets/icons.svg#' + name); s.appendChild(u); return s; }
  function button(cls, name, label) { var b = el('button', cls); b.type = 'button'; b.setAttribute('aria-label', label); b.appendChild(icon(name)); return b; }

  /* slow devices: if the first scroll runs under about 45 frames a second, use solid bars for this visit */
  try { if (sessionStorage.plain) H.classList.add('plain'); } catch (e) {}
  if (!H.classList.contains('plain')) addEventListener('scroll', function () {
    var n = 0, t0 = 0;
    requestAnimationFrame(function f(t) {
      if (!n++) t0 = t;
      if (n < 32) return requestAnimationFrame(f);
      if ((t - t0) / 31 > 22) { H.classList.add('plain'); try { sessionStorage.plain = 1; } catch (e) {} }
    });
  }, { passive: true, once: true });

  /* bars follow the scroll */
  var top = $('.top'), dock = $('.dock'), last = 0, queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      var y = scrollY;
      if (top) top.classList.toggle('on', y > 12);
      if (dock) dock.classList.toggle('small', y > last && y > 60);
      last = y; queued = false;
    });
  }, { passive: true });

  /* sidebar */
  var tog = $('#tog');
  try { if (localStorage.noside) D.body.classList.add('noside'); } catch (e) {}
  if (tog) tog.onclick = function () {
    var off = D.body.classList.toggle('noside');
    try { if (off) localStorage.noside = 1; else localStorage.removeItem('noside'); } catch (e) {}
  };
  var cur = $('.side [aria-current]');
  if (cur && cur.offsetTop > innerHeight - 80) $('.side').scrollTop = cur.offsetTop - innerHeight / 2;

  /* search: filters the links already in the sidebar, by title and summary */
  var links = [];
  all('.side a[data-s]', function (a) { links.push({ a: a, k: (a.textContent + ' ' + a.dataset.s).toLowerCase() }); });
  function match(q) { q = q.trim().toLowerCase(); return function (l) { return !q || q.split(/\s+/).every(function (w) { return l.k.indexOf(w) > -1; }); }; }
  var q1 = $('.side input');
  if (q1) q1.oninput = function () {
    var m = match(q1.value);
    links.forEach(function (l) { l.a.hidden = !m(l); });
    all('.side h2', function (h) { var n = h.nextElementSibling, any = false; while (n && n.tagName === 'A') { if (!n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; });
    $('.side .none').hidden = links.some(m);
  };
  var so = $('#so');
  if (so) so.onclick = function () {
    var d = el('dialog', 'sheet'), f = el('label', 'find'), i = el('input'), u = el('ul', 'list');
    d.setAttribute('aria-label', 'Search'); i.type = 'search'; i.placeholder = 'Search posts'; i.setAttribute('aria-label', 'Search posts');
    f.append(icon('find'), i); d.append(f, u);
    function draw() {
      u.textContent = '';
      links.filter(match(i.value)).forEach(function (l) { var li = el('li'), a = el('a'); a.href = l.a.getAttribute('href'); a.append(l.a.firstElementChild.cloneNode(true), el('span', 'tx', l.a.textContent), icon('go')); li.append(a); u.append(li); });
      if (!u.children.length) { var li = el('li'), v = el('div'); v.append(el('span', 'tx', 'No posts found')); li.append(v); u.append(li); }
    }
    i.oninput = draw; draw(); open(d);
  };
  function open(d) {
    D.body.append(d);
    d.onclick = function (e) { if (e.target === d) d.close(); };
    d.onclose = function () { d.remove(); };
    d.showModal();
  }

  /* contents menu: the post's own headings */
  var menu = $('#menu');
  if (menu) {
    all('article h2', function (h, n) {
      if (!h.id) h.id = (h.textContent.toLowerCase().match(/[a-z0-9]+/g) || ['s' + n]).join('-');
      var a = el('a', '', h.textContent); a.href = '#' + h.id;
      a.onclick = function () { if (menu.hidePopover) menu.hidePopover(); };
      menu.append(a);
    });
    if (!menu.children.length) $('#ct').hidden = true;
  }

  /* terms and references: hover, focus or tap */
  var tip = null, shown = null, timer = 0;
  function show(t) {
    var g = t.dataset.k && (window.GLOSS || {})[t.dataset.k];
    var head = g ? g.t : t.dataset.ref || (t.dataset.src ? 'Source' : ''), body = g ? g.d : t.dataset.tip || t.dataset.src;
    if (!body) return;
    clearTimeout(timer);
    if (!tip) { tip = el('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); D.body.append(tip); tip.onmouseenter = function () { clearTimeout(timer); }; tip.onmouseleave = hide; }
    tip.textContent = ''; if (head) tip.append(el('b', '', head)); tip.append(body);
    tip.style.display = 'block'; shown = t; t.setAttribute('aria-describedby', 'tip');
    var r = t.getClientRects()[0], w = tip.offsetWidth, x = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, H.clientWidth - w - 12)), y = r.top - tip.offsetHeight - 10;
    tip.style.left = x + scrollX + 'px'; tip.style.top = (y < 66 ? r.bottom + 10 : y) + scrollY + 'px';
  }
  function now() { if (tip) tip.style.display = 'none'; if (shown) shown.removeAttribute('aria-describedby'); shown = null; }
  function hide() { clearTimeout(timer); timer = setTimeout(now, 140); }
  all('.t', function (t) {
    var link = t.tagName === 'A';
    if (!link) t.tabIndex = 0;
    t.addEventListener('mouseenter', function () { show(t); }); t.addEventListener('mouseleave', hide);
    t.addEventListener('focus', function () { show(t); }); t.addEventListener('blur', hide);
    if (!link) t.addEventListener('click', function () { show(t); });
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') now(); });
  D.addEventListener('touchstart', function (e) { if (shown && !shown.contains(e.target) && !(tip && tip.contains(e.target))) now(); }, { passive: true });

  /* enlarge a picture */
  function enlarge(img) {
    var d = el('dialog', 'full'), v = el('div'), i = el('img'), x = button('round g', 'x', 'Close');
    d.setAttribute('aria-label', 'Enlarged picture'); i.alt = img.alt; i.src = (img.currentSrc || img.src).replace(/\.1200\.webp$/, '.2400.webp');
    x.onclick = function () { d.close(); }; v.append(i); d.append(v, x); open(d);
  }
  all('[data-zoom]', function (m) { var b = button('round g', 'big', 'Enlarge the picture'); b.onclick = function () { enlarge($('img', m)); }; m.append(b); });

  /* a map with views: <div class="map" data-base="/media/maps/newcastle" data-views="all:All,rail:Rail:#a23ddb"> */
  all('.map[data-views]', function (m) {
    var s = el('div', 'seg g'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Map view');
    m.dataset.views.split(',').forEach(function (v, n) {
      var p = v.split(':'), b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(!n));
      if (p[2]) { var c = el('i'); c.style.setProperty('--c', p[2]); b.append(c); }
      b.append(p[1]);
      b.onclick = function () {
        all('button', function (o) { o.setAttribute('aria-pressed', String(o === b)); }, s);
        all('source, img', function (o) {
          ['srcset', 'src'].forEach(function (k) { var t = o.getAttribute(k); if (t) o.setAttribute(k, t.replace(/-[a-z0-9]+(\.(?:light|dark)\.)/g, '-' + p[0] + '$1')); });
        }, m);
      };
      s.append(b);
    });
    m.append(s);
  });

  /* recordings load and play only when asked */
  all('.clip video', function (v) {
    var b = button('play g', 'play', 'Play the recording');
    v.removeAttribute('controls');
    b.onclick = function () { b.hidden = true; v.controls = true; v.play(); };
    v.after(b);
  });

  /* a diagram in steps: <div class="card walk"><svg class="dia">...<g data-on="1 3">...</g></svg><ol><li>Step 1</li>...</ol></div>
     Parts with data-on show only in those steps. Without this script the full diagram and the full list show. */
  all('.walk', function (w) {
    var li = w.querySelectorAll('ol > li'), n = 0, bar = el('div', 'walk-bar'), p = button('', 'back', 'Previous step'), x = button('', 'fwd', 'Next step'), c = el('span');
    function go(k) {
      n = Math.max(0, Math.min(li.length - 1, k));
      Array.prototype.forEach.call(li, function (l, i) { l.classList.toggle('on', i === n); });
      all('[data-on]', function (g) { g.classList.toggle('on', g.getAttribute('data-on').split(' ').indexOf(String(n + 1)) > -1); }, w);
      c.textContent = n + 1 + ' of ' + li.length; p.disabled = !n; x.disabled = n === li.length - 1;
    }
    p.onclick = function () { go(n - 1); }; x.onclick = function () { go(n + 1); };
    c.setAttribute('aria-live', 'polite'); bar.append(p, c, x); w.append(bar); w.classList.add('live'); go(0);
  });

  /* anything that scrolls sideways can be reached and scrolled with the keyboard */
  all('.code pre, .scroll', function (e) { if (e.scrollWidth > e.clientWidth) e.tabIndex = 0; });
  all('details', function (d) { d.addEventListener('toggle', function () { all('.code pre, .scroll', function (e) { if (e.scrollWidth > e.clientWidth) e.tabIndex = 0; }, d); }); });

  /* copy code */
  if (navigator.clipboard) all('.code', function (c) {
    var b = el('button', 'copy', 'Copy'); b.type = 'button';
    b.onclick = function () { navigator.clipboard.writeText($('pre', c).innerText).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }); };
    c.append(b);
  });
})();
