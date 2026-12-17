/* MOMBASAFISH — Shop page extras (catalogue.html only)
   1. Sticky filter & search bar: search by English or Swahili name, category jumps,
      and one filter chip at a time (boneless, BBQ, curry, budget, no cooler).
   2. Video and live links: ?catch=nguru (&src=tiktok, &live=1) marks that product
      "Seen in our video" with a one-tap add, and scrolls to it.
   No libraries. Filter data comes from data-tags / data-cat / data-dry, which
   build-site.py writes onto each card from data/products.json. */
(function () {
  'use strict';
  var bar = document.getElementById('shopbar');
  if (!bar) return;
  var input = document.getElementById('sbq'), count = document.getElementById('sbcount'), none = document.getElementById('sbnone');
  var cards = [].slice.call(document.querySelectorAll('.card[data-name]'));
  var heads = [].slice.call(document.querySelectorAll('h3.cat'));
  var chip = '';

  /* the thing to hide for each card: boxes and combos hide their whole panel */
  function holder(c) { return c.closest('.bcard') || c.closest('.combo') || c; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' '); }
  var text = new Map();
  cards.forEach(function (c) {
    var h = holder(c);
    text.set(c, norm([c.dataset.name, c.dataset.id, h.querySelector('h3') && h.querySelector('h3').textContent,
      h.querySelector('.en,.bsw') && h.querySelector('.en,.bsw').textContent,
      [].map.call(h.querySelectorAll('li'), function (l) { return l.textContent; }).join(' ')].join(' ')));
  });

  function matchChip(c) {
    if (!chip) return true;
    var tags = ' ' + (c.dataset.tags || '') + ' ';
    if (c.dataset.box) return false;                       /* coolers are not food */
    if (chip === 'budget') return c.dataset.unit === 'kg' && +c.dataset.price <= 700 && !c.dataset.dry;
    return tags.indexOf(' ' + chip + ' ') > -1;
  }
  function apply() {
    var words = norm(input.value).split(' ').filter(Boolean), shown = 0, total = 0;
    cards.forEach(function (c) {
      if (!c.dataset.box) total++;
      var ok = matchChip(c) && words.every(function (w) { return text.get(c).indexOf(w) > -1; });
      holder(c).classList.toggle('sbhide', !ok);
      if (ok && !c.dataset.box) shown++;
    });
    /* hide a section's heading and blurb when nothing in it is left */
    heads.forEach(function (h, i) {
      var end = heads[i + 1], any = false, el = h.nextElementSibling, sib = [];
      while (el && el !== end && !(el.matches && el.matches('h3.cat'))) {
        sib.push(el);
        if (el.querySelector && el.querySelector('.card[data-name]')) {
          [].forEach.call(el.querySelectorAll('.card[data-name]'), function (c) { if (!holder(c).classList.contains('sbhide')) any = true; });
        }
        el = el.nextElementSibling;
      }
      var hasCards = sib.some(function (x) { return x.querySelector && x.querySelector('.card[data-name]'); });
      if (!hasCards) return;                                /* delivery info etc. */
      var hide = (words.length || chip) && !any;
      h.classList.toggle('sbhide', !!hide);
      sib.forEach(function (x) { if (!x.querySelector || !x.querySelector('.card[data-name]')) x.classList.toggle('sbhide', !!hide); });
    });
    var active = words.length || chip;
    count.textContent = active ? shown + ' of ' + total + ' match' : '';
    none.hidden = !(active && shown === 0);
  }
  var t;
  input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(apply, 90); });
  bar.querySelector('.sbchips').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]'); if (!b) return;
    chip = chip === b.dataset.f ? '' : b.dataset.f;
    [].forEach.call(bar.querySelectorAll('.sbchips button'), function (x) { x.setAttribute('aria-pressed', String(x.dataset.f === chip)); });
    apply();
    if (window.mfg && chip) window.mfg('select_content', {content_type: 'shop_filter', item_id: chip});
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-sbclear]')) { e.preventDefault(); input.value = ''; chip = ''; [].forEach.call(bar.querySelectorAll('.sbchips button'), function (x) { x.setAttribute('aria-pressed', 'false'); }); apply(); }
  });
  /* header search icon (search.js) uses this bar on the Shop page */
  window.mfShopSearch = function (q) { input.value = q || ''; apply(); input.focus({preventScroll: true}); bar.scrollIntoView({block: 'start'}); };
  var q0 = new URLSearchParams(location.search).get('q');
  if (q0) { input.value = q0; apply(); }

  /* keep the bar just under the header while the header is showing */
  var hdr = document.querySelector('.hdr');
  function place() { bar.style.top = (hdr && !hdr.classList.contains('hide')) ? hdr.offsetHeight + 'px' : '0px'; }
  if (hdr && window.MutationObserver) new MutationObserver(place).observe(hdr, {attributes: true, attributeFilter: ['class']});
  place();

  /* ---------------- video / livestream landing ---------------- */
  var qs = new URLSearchParams(location.search);
  var catchId = (qs.get('catch') || '').toLowerCase().trim();
  if (!catchId) return;
  var live = qs.get('live') === '1', src = (qs.get('src') || qs.get('utm_source') || '').toLowerCase();
  var target = cards.filter(function (c) { return c.dataset.id === catchId; })[0]
    || cards.filter(function (c) { return text.get(c).indexOf(norm(catchId)) > -1 && !c.dataset.box; })[0];
  if (!target) return;
  var h = holder(target);
  var unitLabel = target.dataset.unit === 'kg' ? ((+target.dataset.batch || 1) + ' kg') : '1';
  var strip = document.createElement('div');
  strip.className = 'seen';
  strip.innerHTML = '<span>' + (live ? '&#128308; From our live' : '&#127916; Seen in our video') + (src === 'tiktok' ? ' on TikTok' : '') + '</span>'
    + '<button type="button">Add ' + unitLabel + ' &rarr;</button>';
  h.insertBefore(strip, h.firstChild);
  h.classList.add('seenhl');
  strip.querySelector('button').addEventListener('click', function () {
    if (window.mfCart) window.mfCart.add(target);
    this.textContent = 'Added \u2713';
  });
  if (window.mfg) window.mfg('view_promotion', {promotion_name: live ? 'live' : 'video', creative_slot: src || 'link', items: [{item_name: target.dataset.name}]});
  setTimeout(function () { h.scrollIntoView({block: 'center', behavior: 'smooth'}); }, 350);
})();
