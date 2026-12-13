/* MombasaFish — homepage motion (index.html only, with motion.css).
   html.motion is set by a small script in <head> unless the visitor asked
   for reduced motion; without it this file does nothing. The hero arrival is
   pure CSS. This file adds: the motto ticker, the statement lighting up word
   by word, sections arriving as they scroll into view, slower-moving photos
   (hero and bands), and a gentle lean on photo tiles under a mouse. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('motion') || !('IntersectionObserver' in window)) {
    if (root.classList.contains('motion')) { root.classList.remove('motion'); root.classList.add('mo-static'); }
    return;
  }
  window.mfMotion = true;

  function all(sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); }
  function one(sel, ctx) { return (ctx || document).querySelector(sel); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- 1. Hero: parallax targets and the scroll cue ---------- */
  var hero = one('.hero'), cue = hero && one('.mo-cue', hero);
  if (hero) all(':scope > img, :scope > h1, :scope > .bism, :scope > .cta', hero).forEach(function (e) { e.classList.add('mo-hc'); });

  /* ---------- 2. Motto ticker ---------- */
  var motto = one('.motto');
  function buildTicker() {
    if (!motto) return;
    var words = motto.dataset.items ? JSON.parse(motto.dataset.items) : all('span', motto).map(function (s) { return s.textContent; });
    motto.dataset.items = JSON.stringify(words);
    var group = words.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('');
    motto.innerHTML = '<span class="sr-only">' + esc(words.join(' · ')) + '</span>'
      + '<div class="mo-track" aria-hidden="true"><div class="mo-half">' + group + '</div></div>';
    var track = one('.mo-track', motto), half = one('.mo-half', motto);
    var reps = 1;
    while (half.offsetWidth < window.innerWidth + 40 && reps < 8) { half.insertAdjacentHTML('beforeend', group); reps++; }
    track.appendChild(half.cloneNode(true));
    track.style.setProperty('--mq', Math.max(18, half.offsetWidth / 42).toFixed(1) + 's');   // about 42 px a second
  }
  buildTicker();
  var lastW = window.innerWidth, rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (Math.abs(window.innerWidth - lastW) > 60) { lastW = window.innerWidth; buildTicker(); } }, 250);
  });

  /* ---------- 3. Statement, word by word ---------- */
  var st = one('.statement');
  if (st) {
    var ws = st.textContent.trim().split(/\s+/);
    st.innerHTML = ws.map(function (w, i) { return '<span class="mo-w" style="--i:' + i + '">' + esc(w) + '</span>'; }).join(' ');
    st.style.setProperty('--n', ws.length);
  }

  /* ---------- 4. Arrivals ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      el.classList.add('mo-in');
      var d = parseFloat(el.style.getPropertyValue('--d')) || 0;
      setTimeout(function () {      // hand the element back to its own hover transitions
        el.classList.remove('mo', 'mo-in');
        all('.mo-zoom, .mo-wipe', el).forEach(function (x) { x.classList.remove('mo-zoom', 'mo-wipe'); });
      }, 2000 + d * 85);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  function mark(el, d, zoomSel) {
    if (!el || el.classList.contains('mo')) return;
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92 && r.bottom > 0) return;   // already on screen: leave it be
    el.classList.add('mo');
    el.style.setProperty('--d', d || 0);
    if (zoomSel) all(zoomSel, el).forEach(function (x) { x.classList.add('mo-zoom'); });
    io.observe(el);
  }
  function markKids(parent, sel, zoomSel) {
    if (parent) all(sel, parent).forEach(function (k, i) { mark(k, Math.min(i, 6), zoomSel); });
  }

  all('.wrap > section').forEach(function (sec) {
    ['.kick', 'h2.sec', '.sec-sub'].forEach(function (s, i) { all(':scope > ' + s, sec).forEach(function (e) { mark(e, i); }); });
    markKids(one('.tiles', sec), ':scope > .tile', 'img');
    markKids(one('.grid', sec), ':scope > .card', '.im img');
    markKids(one('.steps', sec), ':scope > .step');
    markKids(one('.faq', sec), ':scope > details');
    markKids(one('.oenav', sec), ':scope > a');
    all(':scope > p', sec).forEach(function (p) { if (one('.btn', p)) mark(p, 2); });
    all('.spot', sec).forEach(function (sp) {
      var img = one(':scope > img', sp);
      if (img) img.classList.add('mo-wipe');
      mark(sp, 0);
      if (!sp.classList.contains('mo') && img) img.classList.remove('mo-wipe');
      markKids(one('.sb', sp), ':scope > *');
    });
  });

  var bands = all('.band');
  bands.forEach(function (b) {
    markKids(b, ':scope > .kick, :scope > h2, :scope > p, :scope > .cta');
    var bg = b.style.backgroundImage;
    if (bg && bg !== 'none') {
      var layer = document.createElement('div');
      layer.className = 'mo-bandbg';
      layer.setAttribute('aria-hidden', 'true');
      layer.style.backgroundImage = bg;
      b.insertBefore(layer, b.firstChild);
      b.classList.add('mo-par');
    }
  });

  markKids(one('footer .cols'), ':scope > div');

  /* reviews are drawn by reviews.js after this runs */
  var rh = one('#reviews');
  function markReviews() {
    var box = one('.rvs', rh); if (!box) return false;
    ['.kick', 'h2', '.lede'].forEach(function (s, i) { all(':scope > ' + s, box).forEach(function (e) { mark(e, i); }); });
    markKids(one('.rvgrid', box), ':scope > *');
    mark(one('.rvguar', box), 1);
    return true;
  }
  if (rh && !markReviews()) {
    var mo = new MutationObserver(function () { if (markReviews()) mo.disconnect(); });
    mo.observe(rh, { childList: true, subtree: true });
  }

  /* ---------- 5. Slower-moving photos (hero, bands) and the statement ---------- */
  var live = [], raf = 0;
  var watch = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var i = live.indexOf(e.target);
      if (e.isIntersecting && i < 0) live.push(e.target);
      if (!e.isIntersecting && i >= 0) live.splice(i, 1);
    });
    tick();
  }, { rootMargin: '15% 0px 15% 0px' });
  [hero, st].concat(bands).forEach(function (el) { if (el) watch.observe(el); });

  function tick() { if (!raf) raf = requestAnimationFrame(update); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function update() {
    raf = 0;
    var vh = window.innerHeight;
    live.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (el === hero) {
        el.style.setProperty('--hp', clamp(-r.top / (r.height || 1)).toFixed(3));
        if (cue && window.pageYOffset > 30) cue.classList.add('gone');
      } else if (el === st) {
        el.style.setProperty('--p', clamp((vh * 0.9 - r.top) / (vh * 0.55)).toFixed(3));
      } else {
        var t = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
        el.style.setProperty('--bp', (-Math.max(-1, Math.min(1, t))).toFixed(3));
      }
    });
  }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  tick();

  /* ---------- 6. Photo tiles lean toward the mouse ---------- */
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    all('.tile').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (el.classList.contains('mo')) return;
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('mo-tilt');
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }
})();
