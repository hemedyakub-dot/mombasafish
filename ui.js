/* MOMBASAFISH — logo-as-menu navigation + accessibility
   The wordmark is the only control in the bar. Tap it and the navigation
   opens full-screen; tap again, press Escape, or pick a link to close. */
(function(){
  var hdr=document.querySelector('.hdr'), logo=document.querySelector('.logo'), nav=document.querySelector('.nav');
  if(!hdr||!logo||!nav) return;

  /* 1. Skip to content */
  var skip=document.createElement('a');
  skip.className='skip'; skip.href='#main'; skip.textContent='Skip to content';
  document.body.insertBefore(skip, document.body.firstChild);
  var main=document.querySelector('.wrap')||document.querySelector('.hero')||document.querySelector('section');
  if(main && !document.getElementById('main')){
    main.id='main';
    if(!main.hasAttribute('tabindex')) main.setAttribute('tabindex','-1');
  }

  /* 2. Move the navigation out of the bar into a full-screen panel */
  var wrap=document.createElement('div');
  wrap.className='navwrap';
  wrap.id='mainnav';
  wrap.setAttribute('role','dialog');
  wrap.setAttribute('aria-modal','true');
  wrap.setAttribute('aria-label','Site navigation');
  wrap.innerHTML='<button class="navclose" aria-label="Close menu">&times;</button>';
  nav.setAttribute('aria-label','Main');
  wrap.appendChild(nav);

  var foot=document.createElement('p');
  foot.className='navfoot';
  /* ui.js lives at the site root, so build the link from its own address:
     works on /, /blog/, /fish/, /recipes/ and any deeper page */
  var cs=document.currentScript, root=(cs&&cs.src)?cs.src.replace(/[^\/]*$/,''):'/';
  /* contact details come from site-config.js (data/site.json); the fallback keeps the menu usable if it fails to load */
  var C=window.siteConfig||{whatsapp:{intl:'254113286336',display:'0113 286 336'},call:{intl:'254787668888',display:'0787 668 888'}};
  foot.innerHTML='<a href="https://wa.me/'+C.whatsapp.intl+'">WhatsApp '+C.whatsapp.display+'</a> · <a href="tel:+'+C.call.intl+'">Call '+C.call.display+'</a>'
    +'<br>'+(C.email?'<a href="mailto:'+C.email+'">'+C.email+'</a> · ':'')+'<a href="'+root+'policies.html">Policies</a><br>Quality · Delivery · Freshness · Traceable to the Source';
  wrap.appendChild(foot);
  document.body.appendChild(wrap);

  /* 2b. Rolling menu: the links sit on a drum that turns as you scroll.
     The link in the middle is full size inside the lens; the others tilt
     away and fade. Swipe, scroll the mouse wheel, use the arrow keys, or
     tap any link to go there. The menu opens on the page you are on. */
  var still=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var wheel=document.createElement('div'); wheel.className='mfwheel';
  var lens=document.createElement('div'); lens.className='mflens'; lens.setAttribute('aria-hidden','true');
  wrap.insertBefore(wheel,nav); wheel.appendChild(lens); wheel.appendChild(nav);
  var wst=document.createElement('style'); wst.id='mfwheel-css';
  wst.textContent=
     '#mainnav .mfwheel{position:relative;width:100%;max-width:26rem;height:min(62vh,31rem);height:min(62dvh,31rem);'
    +'opacity:0;transform:translateY(18px);transition:opacity .35s ease,transform .5s cubic-bezier(.2,.8,.2,1)}'
    +'#mainnav.open .mfwheel{opacity:1;transform:none}'
    +'#mainnav .mfwheel .nav{position:relative;height:100%;max-width:none;margin:0;gap:0;overflow-y:auto;'
    +'overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;padding:var(--mfedge,40%) 1.25rem;'
    +'-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 27%,#000 73%,transparent 100%);'
    +'mask-image:linear-gradient(180deg,transparent 0,#000 27%,#000 73%,transparent 100%)}'
    +'#mainnav .mfwheel .nav::-webkit-scrollbar{display:none}'
    +'#mainnav .mfwheel .nav a{flex:0 0 auto;scroll-snap-align:center;background:none;transition:color .2s;transition-delay:0s;'
    +'opacity:calc(1 - var(--ad,0) * .72);'
    +'transform:perspective(560px) rotateX(calc(var(--d,0) * -58deg)) scale(calc(1 - var(--ad,0) * .26));'
    +'backface-visibility:hidden;will-change:transform,opacity}'
    +'#mainnav .mfwheel .nav a:hover{color:var(--catch)}'
    +'#mainnav .mfwheel .nav a.mfmid{color:#fff}'
    +'#mainnav .mfwheel .nav a.on{color:var(--catch)}'
    +'#mainnav .mfwheel .nav a:focus-visible{outline-offset:-4px}'
    +'#mainnav .mflens{position:absolute;left:.6rem;right:.6rem;top:50%;height:var(--mfitem,3.3rem);transform:translateY(-50%);'
    +'border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(242,237,227,.18);'
    +'box-shadow:0 0 0 1px rgba(0,0,0,.08),0 10px 30px rgba(0,0,0,.18);pointer-events:none}'
    +'@media (prefers-reduced-motion:reduce){#mainnav .mfwheel .nav a{transform:none}}'
    /* the floating WhatsApp button and Babu sit above the menu: hide them while it is open */
    +'html.mfmenu .mfwa,html.mfmenu .mfwl,html.mfmenu .bs-fab,html.mfmenu .bs-tip,html.mfmenu .bs-hide,html.mfmenu .bs-panel{visibility:hidden}';
  document.head.appendChild(wst);

  function links(){ return [].slice.call(nav.querySelectorAll('a')); }
  var raf=0, anim=0, opening=false;
  function measure(){
    var f=nav.querySelector('a'); if(!f) return;
    var ih=f.offsetHeight||52, h=nav.clientHeight||320;
    nav.style.setProperty('--mfedge',Math.max(0,(h-ih)/2)+'px');
    wheel.style.setProperty('--mfitem',ih+'px');
  }
  function paint(){                       /* tilt and fade each link by its distance from the middle */
    raf=0;
    var half=nav.clientHeight/2||1, mid=nav.scrollTop+half, all=links(), best=null, bd=9;
    all.forEach(function(a){
      var d=(a.offsetTop+a.offsetHeight/2-mid)/half;
      d=Math.max(-1.15,Math.min(1.15,d));
      var ad=Math.abs(d);
      a.style.setProperty('--d',d.toFixed(3)); a.style.setProperty('--ad',ad.toFixed(3));
      if(ad<bd){bd=ad;best=a;}
    });
    all.forEach(function(a){ a.classList.toggle('mfmid',a===best&&bd<.3); });
  }
  function later(){ if(!raf) raf=requestAnimationFrame(paint); }
  function spot(a){ return a.offsetTop+a.offsetHeight/2-nav.clientHeight/2; }
  function stop(){ if(anim){ cancelAnimationFrame(anim); anim=0; nav.style.scrollSnapType=''; } }
  function roll(top,ms,done){            /* turn the drum to a position, easing out */
    stop();
    var from=nav.scrollTop, dist=top-from;
    if(still||!ms||Math.abs(dist)<1){ nav.scrollTop=top; paint(); if(done) done(); return; }
    nav.style.scrollSnapType='none';
    var t0=0;
    anim=requestAnimationFrame(function step(now){
      if(!t0) t0=now;
      var p=Math.min(1,(now-t0)/ms), e=1-Math.pow(1-p,3);
      nav.scrollTop=from+dist*e;
      if(p<1) anim=requestAnimationFrame(step);
      else { anim=0; nav.style.scrollSnapType=''; if(done) done(); }
    });
  }
  function wheelOpen(){                  /* open on this page's link, rolling in from two links away */
    measure();
    var all=links(), cur=nav.querySelector('a.on')||all[0];
    if(!cur) return null;
    var i=all.indexOf(cur), j=i+2<all.length?i+2:Math.max(0,i-2);
    opening=true;
    nav.scrollTop=spot(all[j]); paint();
    roll(spot(cur),560,function(){ opening=false; });
    return cur;
  }
  function wheelClose(){ stop(); opening=false; }
  nav.addEventListener('scroll',later,{passive:true});
  ['wheel','touchstart','pointerdown'].forEach(function(t){
    nav.addEventListener(t,function(){ if(anim){ stop(); opening=false; } },{passive:true});
  });
  nav.addEventListener('focusin',function(e){ if(!opening&&e.target.tagName==='A') roll(spot(e.target),300); });
  nav.addEventListener('keydown',function(e){
    var all=links(), i=all.indexOf(document.activeElement); if(i<0) return;
    var k=e.key, j=k==='ArrowDown'?i+1:k==='ArrowUp'?i-1:k==='Home'?0:k==='End'?all.length-1:null;
    if(j===null) return;
    e.preventDefault();
    all[Math.max(0,Math.min(all.length-1,j))].focus({preventScroll:true});
  });
  window.addEventListener('resize',function(){ if(wrap.classList.contains('open')){ measure(); later(); } });

  /* 3. The wordmark becomes the toggle */
  logo.setAttribute('role','button');
  logo.setAttribute('aria-expanded','false');
  logo.setAttribute('aria-controls','mainnav');
  logo.setAttribute('aria-label','MombasaFish menu');
  logo.setAttribute('tabindex','0');
  var caret=document.createElement('span');
  caret.className='caret';
  caret.innerHTML='<span class="mword">Menu</span><span class="mchev">▾</span>';
  caret.setAttribute('aria-hidden','true');
  logo.appendChild(caret);

  var lastFocus=null;
  function setOpen(open){
    wrap.classList.toggle('open',open);
    logo.setAttribute('aria-expanded',String(open));
    logo.setAttribute('aria-label',open?'MombasaFish close menu':'MombasaFish menu');
    var w=logo.querySelector('.mword'); if(w) w.textContent=open?'Close':'Menu';
    document.body.style.overflow=open?'hidden':'';
    document.documentElement.classList.toggle('mfmenu',open);
    if(open){
      lastFocus=document.activeElement;
      var cur=wheelOpen();
      if(cur) setTimeout(function(){ cur.focus({preventScroll:true}); },60);
    }else{
      wheelClose();
      if(lastFocus) lastFocus.focus();
    }
  }
  logo.addEventListener('click',function(e){ e.preventDefault(); setOpen(!wrap.classList.contains('open')); });
  logo.addEventListener('keydown',function(e){
    if(e.key==='Enter'||e.key===' '){ e.preventDefault(); setOpen(!wrap.classList.contains('open')); }
  });
  wrap.querySelector('.navclose').addEventListener('click',function(){setOpen(false);});
  nav.addEventListener('click',function(e){ if(e.target.tagName==='A') setOpen(false); });
  wrap.addEventListener('click',function(e){ if(e.target===wrap) setOpen(false); });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&wrap.classList.contains('open')) setOpen(false);
  });

  /* 4. Bar fades away while reading, returns on the way up */
  var lastY=window.pageYOffset, ticking=false;
  function onScroll(){
    var y=window.pageYOffset;
    var searchOpen=document.querySelector('.srch-wrap.open');
    var show = y<12 || y < lastY-2 || searchOpen || wrap.classList.contains('open');
    hdr.classList.toggle('hide', !show);
    lastY=y; ticking=false;
  }
  window.addEventListener('scroll',function(){
    if(!ticking){ticking=true;window.requestAnimationFrame(onScroll);}
  },{passive:true});

  /* 5. Search lives inside the menu, as a proper icon */
  var s=document.querySelector('.srch-btn');
  if(s){
    s.setAttribute('aria-label','Search products');
    s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" style="width:22px;height:22px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;display:block"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    wrap.insertBefore(s, foot);
    s.addEventListener('click',function(){ setOpen(false); });
  }

  /* 6. Announce cart changes to screen readers */
  var live=document.createElement('div');
  live.className='sr-only'; live.setAttribute('aria-live','polite');
  document.body.appendChild(live);
  document.addEventListener('click',function(e){
    var t=e.target;
    if(t.classList&&(t.classList.contains('pl')||t.classList.contains('mn')||t.classList.contains('add'))){
      var card=t.closest('.card[data-name]'); if(!card)return;
      var n=card.querySelector('.n');
      setTimeout(function(){ live.textContent=(card.dataset.name||'Item')+': '+(n?n.textContent:'updated')+' in cart'; },30);
    }
  });

  /* 7. Label any icon-only control that slipped through */
  document.querySelectorAll('button').forEach(function(b){
    if(b.getAttribute('aria-label')||b.textContent.trim().length>1) return;
    var t=b.textContent.trim();
    if(t==='+') b.setAttribute('aria-label','Increase quantity');
    if(t==='−'||t==='-') b.setAttribute('aria-label','Decrease quantity');
    if(t==='×') b.setAttribute('aria-label','Close');
  });
})();


/* ============================================================
   Floating WhatsApp button — for people who would rather
   talk to a person than to Babu.
   Desktop: sits above Babu on the right.
   Mobile:  Babu moves to the left, so this takes the right.
   Present on every page, including track / policies / wholesale
   where Babu is not loaded at all.
   ============================================================ */
(function () {
  if (document.querySelector('.mfwa')) return;
  var WA = ((window.siteConfig && window.siteConfig.whatsapp.intl) || '254113286336');
  var path = location.pathname;

  var msg = 'Hello MombasaFish, I have a question.';
  if (/track/.test(path))          msg = 'Hello MombasaFish, I need help with my order.';
  else if (/wholesale/.test(path)) msg = 'Hello MombasaFish, I would like to ask about wholesale supply.';
  else if (/\/fish\//.test(path)) {
    var h = document.querySelector('h1');
    if (h) msg = 'Hello MombasaFish, I am asking about ' + h.textContent.trim() + '.';
  } else if (/catalogue/.test(path)) msg = 'Hello MombasaFish, I would like to ask about an order.';
  else if (/recipes/.test(path))     msg = 'Hello MombasaFish, I have a question about cooking.';

  var css =
    '.mfwa{position:fixed;z-index:129;right:18px;bottom:18px;width:56px;height:56px;border-radius:50%;'
    + 'background:#25D366;box-shadow:0 8px 24px rgba(3,42,46,.3);display:flex;align-items:center;'
    + 'justify-content:center;text-decoration:none;transition:transform .18s ease}'
    + '.mfwa:hover,.mfwa:focus{transform:scale(1.07)}'
    + '.mfwa:focus-visible{outline:3px solid #07474C;outline-offset:3px}'
    + '.mfwa svg{width:30px;height:30px;fill:#fff}'
    + '.mfwl{position:fixed;z-index:129;right:82px;bottom:34px;background:#032A2E;color:#F2EDE3;'
    + 'font:500 .78rem/1 Inter,system-ui,sans-serif;padding:.5rem .7rem;border-radius:8px;'
    + 'white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .2s ease}'
    + '.mfwa:hover + .mfwl,.mfwa:focus + .mfwl{opacity:1}'
    /* Babu is not on these pages, so take his spot */
    + '.mfwa.solo{bottom:18px}.mfwa.solo + .mfwl{bottom:34px}'
    /* mobile: Babu goes left, this stays right and drops down */
    + '@media(max-width:760px){.mfwa{bottom:18px;right:12px}.mfwl{display:none}}'
    + '@media(prefers-reduced-motion:reduce){.mfwa{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var a = document.createElement('a');
  a.className = 'mfwa';
  a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  a.target = '_blank';
  a.rel = 'noopener';
  a.setAttribute('aria-label', 'Chat with the MombasaFish team on WhatsApp');
  a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2A10 10 0 0 0 3.5 17.2L2 22l4.9-1.5A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-.4-.1-.9-.3-1.5-.6a11 11 0 0 1-4.3-3.9c-.3-.5-.7-1.2-.7-2s.4-1.2.6-1.4c.2-.2.4-.3.6-.3h.4c.1 0 .3 0 .5.4l.7 1.6c0 .1.1.3 0 .4l-.3.4-.2.3c-.1.1-.2.2 0 .5.2.3.7 1.1 1.4 1.8.9.8 1.6 1 1.9 1.2.2.1.4.1.5-.1l.6-.7c.2-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3v.9z"/></svg>';

  var lab = document.createElement('span');
  lab.className = 'mfwl';
  lab.setAttribute('aria-hidden', 'true');
  lab.textContent = 'Talk to a person';

  function place() {
    /* if Babu rendered, stay above him; if not, take the bottom slot */
    if (!document.querySelector('.bs-fab')) a.classList.add('solo');
  }
  document.body.appendChild(a);
  document.body.appendChild(lab);
  if (document.readyState === 'complete') place();
  else window.addEventListener('load', place);
})();

/* ============================================================
   Where did this visit come from?
   Captured once per browser session and kept in sessionStorage,
   so it survives moving around the site but not a new visit.
   No cookies, no third party, nothing personal — it records the
   referring site and any campaign tag, never the person.
   Read by the order form so an order can say how it arrived.
   ============================================================ */
(function () {
  try {
    if (sessionStorage.getItem('mf_src')) return;   // first page of the visit only
    var q = new URLSearchParams(location.search);
    var bits = [];

    var src = q.get('utm_source') || q.get('source') || q.get('src');
    var med = q.get('utm_medium');
    var cmp = q.get('utm_campaign') || q.get('cmp');
    var fb  = q.get('fbclid');

    // In-app browsers (TikTok, Instagram, Facebook) usually send no referrer,
    // so they used to show as "direct". Their browser name gives them away.
    var ua = navigator.userAgent || '';
    var app = /musical_ly|BytedanceWebview|TikTok/i.test(ua) ? 'tiktok'
            : /Instagram/i.test(ua) ? 'instagram'
            : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? 'facebook' : '';

    if (src) bits.push(src + (med ? '/' + med : ''));
    else if (fb) bits.push('meta');
    else if (document.referrer) {
      var h = '';
      try { h = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
      if (h && h.indexOf(location.hostname) === -1) {
        if (/facebook|fb\.|instagram|messenger/.test(h)) bits.push('meta');
        else if (/google|bing|duckduckgo|yahoo/.test(h)) bits.push('search');
        else if (/whatsapp|wa\.me|l\.wl\.co/.test(h))    bits.push('whatsapp');
        else if (/tiktok/.test(h))                        bits.push('tiktok');
        else bits.push(h);
      }
    }
    if (!bits.length && app) bits.push(app + '/app');
    if (!bits.length) bits.push('direct');
    if (cmp) bits.push('cmp:' + cmp);
    if (q.get('live') === '1') bits.push('live');
    if (q.get('catch')) bits.push('catch:' + q.get('catch').slice(0, 20));

    sessionStorage.setItem('mf_src', bits.join(' ').slice(0, 80));
    sessionStorage.setItem('mf_land', location.pathname.slice(0, 60));
  } catch (e) { /* private mode — no attribution, no harm */ }
})();

/* ============================================================
   Video and livestream links: mombasafish.com/?catch=nguru&src=tiktok
   land on the Shop page with that product marked (shop.js). The visit
   source above is recorded first, so nothing is lost by moving.
   ============================================================ */
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (!q.get('catch') || document.getElementById('shopbar')) return;
    if (/\/(fish|blog|recipes|ocean)\//.test(location.pathname)) return;   /* a product or article page stays put */
    location.replace(location.pathname.replace(/[^\/]*$/, '') + 'catalogue.html' + location.search);
  } catch (e) {}
})();

/* ============================================================
   Traceability passport: mark this month on the monsoon bar
   (kaskazi Nov–Mar, kusi Apr–Oct; months come from data/trace.json)
   ============================================================ */
(function () {
  var m = new Date().getMonth() + 1;
  [].forEach.call(document.querySelectorAll('.mfseason'), function (s) {
    var cell = s.querySelector('[data-m="' + m + '"]'); if (!cell) return;
    cell.classList.add('now');
    var ka = cell.classList.contains('ka');
    var p = s.querySelector('.msnow');
    if (p) p.textContent = 'This month: ' + (ka ? s.getAttribute('data-ka') : s.getAttribute('data-ku'));
  });
})();

/* ============================================================
   "From today's landing" ribbon on the home, Shop and Why Shimoni pages.
   Reads data/landing.json (edit it on GitHub; no build needed). It only shows
   when switched on and dated today or yesterday (Nairobi), so an old landing
   never shows as today's.
   ============================================================ */
(function () {
  var p = location.pathname;
  if (!/(^\/$|\/index(\.html)?$|\/catalogue(\.html)?$|\/shimoni(\.html)?$)/.test(p)) return;
  var cs = document.querySelector('script[src*="ui.js"]'), root = cs ? cs.src.replace(/[^\/]*$/, '') : '/';
  fetch(root + 'data/landing.json', {cache: 'no-cache'}).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.show || !d.date) return;
    var today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);   /* Africa/Nairobi, UTC+3 */
    var age = (Date.parse(today) - Date.parse(d.date)) / 864e5;
    if (!(age >= 0 && age <= 1)) return;
    var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
    var when = age === 0 ? 'Today' : 'Yesterday';
    var bits = [];
    if (d.highlights && d.highlights.length) bits.push('<b>' + esc(d.highlights.join(' · ')) + '</b>');
    if (d.notice) bits.push(esc(d.notice));
    if (d.rider_cutoff) bits.push('Mombasa rider orders by ' + esc(d.rider_cutoff));
    var el = document.createElement('div');
    el.className = 'mflanding'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="mfl-k">' + when + '\u2019s landing' + (d.landing ? ' · ' + esc(d.landing) : '') + '</span> ' + bits.join(' <span aria-hidden="true">·</span> ');
    var st = document.createElement('style');
    st.textContent = '.mflanding{background:#e6f3ef;color:var(--ink,#0b2e31);font-size:.82rem;line-height:1.4;padding:.55rem 1rem;text-align:center;border-bottom:1px solid var(--line,#ddd)}'
      + '.mflanding .mfl-k{font-family:var(--font-mono,monospace);font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--deep,#07474c);margin-right:.35rem}';
    document.head.appendChild(st);
    var hdr = document.querySelector('.hdr');
    if (hdr && hdr.parentNode) hdr.parentNode.insertBefore(el, hdr.nextSibling); else document.body.insertBefore(el, document.body.firstChild);
  }).catch(function () {});
})();
