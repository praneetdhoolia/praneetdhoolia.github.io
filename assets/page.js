/* The one script: glass, map views, terms, recordings, enlarging, copying code.
   Pages read and link correctly without it. No library, no network request of its own. */
(function () {
  var D = document, H = D.documentElement, all = function (q, r) { return Array.prototype.slice.call((r || D).querySelectorAll(q)); };
  try { if (sessionStorage.plain) H.classList.add('plain'); } catch (e) {}

  /* light or dark: the reader's choice is kept; choosing what the device already uses goes back to following it */
  var dark = matchMedia('(prefers-color-scheme: dark)'), mode = D.getElementById('mode');
  /* a recording that has started goes on in the other mode: the other file loads on top, catches up, then fades in */
  function swap(v, t) {
    if (v.next) { v.next.remove(); v.next = null; }
    if (v.dataset.shown === t || D.fullscreenElement === v || D.pictureInPictureElement === v) return;
    var n = v.cloneNode(true), tries = 0; v.next = n;
    n.preload = 'auto'; n.controls = false; n.muted = v.muted; n.volume = v.volume; n.style.cssText = 'position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .25s';
    function drop() { if (v.next === n) { n.remove(); v.next = null; } }
    function seek() { n.currentTime = Math.min(v.currentTime + (v.paused ? 0 : .15), n.duration); }
    n.onloadedmetadata = function () { n.playbackRate = v.playbackRate; seek(); };
    n.onseeked = function () {
      if (v.next !== n) return;
      if (Math.abs(n.currentTime - v.currentTime) > .4 && tries++ < 4) return seek();
      if (v.paused) return show();
      n.play().then(show, drop);
    };
    n.onerror = drop; n.lastElementChild.onerror = drop;
    function show() {
      if (v.next !== n) return;
      n.onseeked = null; n.dataset.shown = t; n.style.opacity = 1;
      setTimeout(function () {
        if (v.next !== n) return;
        if (v.paused) n.pause();
        var f = D.activeElement === v; n.controls = v.controls; n.style.cssText = ''; n.preload = 'none'; v.next = null; v.pause(); v.replaceWith(n); if (f) n.focus();
        v.textContent = ''; v.load(); /* frees the old file */
      }, 280);
    }
    v.after(n);
  }
  function theme() {
    var t; try { t = localStorage.theme; } catch (e) {}
    t = t || (dark.matches ? 'dark' : 'light'); H.dataset.theme = t;
    if (mode) mode.setAttribute('aria-pressed', String(t === 'dark'));
    all('source[media*="prefers-color-scheme"], source[data-dark]').forEach(function (s) { s.dataset.dark = 1; var m = t === 'dark' ? 'all' : 'not all'; if (s.media !== m) s.media = m; });
    all('video[data-dark-poster]').forEach(function (v) { if (!v.dataset.light) v.dataset.light = v.getAttribute('poster'); v.poster = t === 'dark' ? v.dataset.darkPoster : v.dataset.light; if (v.paused && !v.currentTime) { v.load(); v.dataset.shown = t; } else swap(v, t); });
  }
  theme(); dark.addEventListener('change', theme); addEventListener('storage', theme); addEventListener('pageshow', function (e) { if (e.persisted) theme(); });
  if (mode) mode.onclick = function () {
    var t = H.dataset.theme === 'dark' ? 'light' : 'dark';
    try { if (t === (dark.matches ? 'dark' : 'light')) localStorage.removeItem('theme'); else localStorage.theme = t; } catch (e) { H.dataset.theme = t; return; }
    if (D.startViewTransition && !H.classList.contains('plain') && !matchMedia('(prefers-reduced-motion: reduce)').matches) D.startViewTransition(theme); else theme();
  };

  /* if the first scroll runs under about 45 frames a second, use solid controls for this visit */
  if (!H.classList.contains('plain')) addEventListener('scroll', function () {
    var n = 0, t0 = 0;
    requestAnimationFrame(function f(t) {
      if (!n++) t0 = t;
      if (n < 32) return requestAnimationFrame(f);
      if ((t - t0) / 31 > 22) { H.classList.add('plain'); try { sessionStorage.plain = 1; } catch (e) {} }
    });
  }, { passive: true, once: true });

  /* the lens: a displacement map the size of each control bends what lies behind its edge.
     Only Chromium draws an SVG filter behind an element; others keep the frosted look. */
  var brands = navigator.userAgentData && navigator.userAgentData.brands || [];
  /* built after the first paint, so that it never delays the page; until then the glass is frosted */
  function later(f) { requestAnimationFrame(function () { setTimeout(f); }); }
  later(function () {
    if (!H.classList.contains('plain') && brands.some(function (b) { return b.brand === 'Chromium'; })) {
      var NS = 'http://www.w3.org/2000/svg', svg = D.createElementNS(NS, 'svg'), made = {};
      svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; svg.setAttribute('aria-hidden', 'true'); D.body.append(svg);
      all('.g').forEach(function (el) {
        var w = el.offsetWidth, h = el.offsetHeight, id = 'lens-' + w + '-' + h;
        if (!w) return;
        if (!made[id]) {
          made[id] = 1;
          var c = D.createElement('canvas'), x = c.getContext('2d'), m = x.createImageData(w, h), r = h / 2, edge = Math.min(16, r);
          c.width = w; c.height = h;
          for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
            var px = i + .5, py = j + .5, cx = Math.max(r, Math.min(w - r, px)), dx = px - cx, dy = py - r, d = Math.sqrt(dx * dx + dy * dy) || 1, t = Math.max(0, 1 - (r - d) / edge), k = Math.min(1, t * t), o = (j * w + i) * 4;
            m.data[o] = 128 - dx / d * k * 127; m.data[o + 1] = 128 - dy / d * k * 127; m.data[o + 2] = 128; m.data[o + 3] = 255;
          }
          x.putImageData(m, 0, 0);
          svg.insertAdjacentHTML('beforeend', '<filter id="' + id + '" x="0" y="0" width="' + w + '" height="' + h + '" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="' + c.toDataURL() + '" x="0" y="0" width="' + w + '" height="' + h + '" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="' + Math.round(edge * 2.4) + '" xChannelSelector="R" yChannelSelector="G"/></filter>');
        }
        el.style.setProperty('--lens', 'url(#' + id + ')');
      });
      H.classList.add('lens');
    }
  });

  /* the bar is clear glass while a photograph is behind it, frosted otherwise */
  var hero = D.querySelector('.hero'), bar = all('header .g');
  if (hero) new IntersectionObserver(function (e) { bar.forEach(function (b) { b.classList.toggle('clear', e[0].isIntersecting); }); }, { rootMargin: '-40px 0px -95% 0px' }).observe(hero);

  /* a pressed picture grows into the page it opens, and shrinks back on return; weak devices just change page */
  function grow(e, to) {
    if (!e.viewTransition) return;
    if (H.classList.contains('plain')) return e.viewTransition.skipTransition();
    var a = to && all('main a[href="' + new URL(to).pathname + '"]').filter(function (x) { return x.querySelector('img'); })[0]; if (!a) return;
    var seen = function (q, r) { return all(q, r).filter(function (x) { return x.offsetWidth; })[0]; }, first = seen('article > figure:first-of-type picture'), p = seen('picture', a); if (!p) return;
    if (first) first.style.viewTransitionName = 'none';
    p.style.viewTransitionName = 'open';
    e.viewTransition.finished.finally(function () { p.style.viewTransitionName = ''; if (first) first.style.viewTransitionName = ''; });
  }
  addEventListener('pageswap', function (e) { grow(e, e.activation && e.activation.entry && e.activation.entry.url); });
  addEventListener('pagereveal', function (e) { var n = self.navigation && navigation.activation; if (n && n.navigationType === 'traverse') grow(e, n.from && n.from.url); });

  /* map views: the next picture is decoded first, then faded in */
  all('.views').forEach(function (v) {
    var pics = all('picture', v), pic, seg = v.querySelector('.seg'), bs = all('button', seg), top = null, want = 0;
    function put(p, name) { all('source, img', p).forEach(function (o) { ['srcset', 'src'].forEach(function (k) { var s = o.getAttribute(k); if (s) o.setAttribute(k, s.replace(/-[a-z]+((?:\.sq)?\.\d+\.(?:avif|webp))/g, '-' + name + '$1')); }); }); }
    function ready(p) { return p.querySelector('img').decode().catch(function () {}); }
    bs.forEach(function (b, n) {
      b.onclick = function () {
        var me = ++want;
        bs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        seg.style.setProperty('--at', n);
        var now = pics.filter(function (p) { return p.offsetWidth; })[0] || pics[0];
        pics.forEach(function (p) { if (p !== now) put(p, b.dataset.v); });  /* the other mode's picture follows unseen */
        if (top && pic !== now) { top.remove(); top = null; }
        pic = now;
        if (!top) { top = pic.cloneNode(true); top.className = 'top'; top.querySelector('img').alt = ''; pic.after(top); top.offsetWidth; }
        put(top, b.dataset.v);
        ready(top).then(function () {
          if (me !== want) return;
          top.classList.add('on');
          setTimeout(function () { if (me !== want) return; put(pic, b.dataset.v); ready(pic).then(function () { if (me === want) top.classList.remove('on'); }); }, 380);
        });
      };
    });
  });

  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }

  /* terms: hover, focus or tap */
  var tip = null, shown = null, timer = 0;
  function hide() { if (tip) tip.style.display = 'none'; if (shown) shown.removeAttribute('aria-describedby'); shown = null; }
  function show(t) {
    var g = (window.GLOSS || {})[t.dataset.k]; if (!g) return;
    clearTimeout(timer);
    if (!tip) { tip = el('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); D.body.append(tip); }
    tip.textContent = g; tip.style.display = 'block'; shown = t; t.setAttribute('aria-describedby', 'tip');
    var r = t.getClientRects()[0], w = tip.offsetWidth, x = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, H.clientWidth - w - 12)), y = r.top - tip.offsetHeight - 10;
    tip.style.left = x + scrollX + 'px'; tip.style.top = (y < 70 ? r.bottom + 10 : y) + scrollY + 'px';
  }
  all('.t').forEach(function (t) {
    t.tabIndex = 0;
    t.addEventListener('mouseenter', function () { show(t); }); t.addEventListener('focus', function () { show(t); }); t.addEventListener('click', function () { show(t); });
    t.addEventListener('mouseleave', function () { timer = setTimeout(hide, 120); }); t.addEventListener('blur', hide);
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

  /* recordings load and play only when asked */
  all('.clip video').forEach(function (v) {
    if (v.dataset.poster) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { v.poster = v.dataset.poster; o.disconnect(); } }, { rootMargin: '700px' }).observe(v);
    var b = el('button', 'play g clear'); b.setAttribute('aria-label', 'Play the recording');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.8v18.4a1 1 0 0 0 1.5.9l15-9.2a1 1 0 0 0 0-1.8l-15-9.2a1 1 0 0 0-1.5.9z"/></svg>';
    v.removeAttribute('controls'); b.onclick = function () { b.remove(); v.controls = true; v.play(); }; v.after(b);
  });

  /* the largest file of the source the browser chose */
  function largest(i) {
    var now = i.currentSrc || i.src, path = new URL(now).pathname, s = all('source', i.parentNode).filter(function (o) { return o.srcset.indexOf(path) >= 0; })[0];
    return s ? s.srcset.split(',').pop().trim().split(' ')[0] : now;
  }

  /* press a picture to see it full size */
  all('[data-zoom] img').forEach(function (i) {
    i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', 'Enlarge: ' + i.alt);
    function open() {
      var d = el('dialog', i.closest('.sketch') ? 'sketch' : ''), m = el('img'), x = el('button', i.closest('.sketch') ? 'g' : 'g clear', 'Close');
      m.alt = i.alt; m.src = largest(i); d.append(m, x); D.body.append(d);
      d.onclick = function () { d.close(); }; d.onclose = function () { d.remove(); i.focus(); }; d.showModal();
      /* a wide picture on a phone opens at its middle, so that it is clear there is more on both sides */
      m.decode().catch(function () {}).then(function () { d.scrollLeft = (d.scrollWidth - d.clientWidth) / 2; });
    }
    i.onclick = open; i.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  });

  /* code: copy, and reach with the keyboard when it scrolls */
  function reach() { all('pre, .scroll').forEach(function (e) { if (e.scrollWidth > e.clientWidth) e.tabIndex = 0; }); }
  later(reach); all('details').forEach(function (d) { d.addEventListener('toggle', reach); });
  if (navigator.clipboard) all('.code').forEach(function (c) {
    var b = el('button', '', 'Copy');
    b.onclick = function () { navigator.clipboard.writeText(c.querySelector('pre').innerText).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }); };
    c.append(b);
  });
})();
