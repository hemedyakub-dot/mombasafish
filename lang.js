/* MOMBASAFISH — English / Kiswahili switch for the site's chrome
   An EN | SW button sits in the header. Kiswahili swaps the menu, banner, footer,
   cart, prep choices, filters, delivery estimate, Fish Guide labels and FAQ titles.
   Articles, product descriptions and prices stay as they are, and every URL stays
   the same (search engines keep indexing the English pages). The choice is kept on
   this phone (localStorage 'mf_lang') and passed to Babu Samaki ('mf_babu_lang').
   Values sent with an order stay in English; only what people read changes. */
(function () {
  'use strict';
  var SW = {
    /* menu */
    'Home': 'Nyumbani', 'Shop': 'Duka', 'Fish Guide': 'Mwongozo wa Samaki', 'Ask': 'Uliza', 'Recipes': 'Mapishi',
    'Why Shimoni': 'Kwa nini Shimoni', 'Ocean Hub': 'Kitovu cha Bahari', 'Ocean Explorers': 'Wavumbuzi wa Bahari',
    'Wholesale': 'Jumla', 'Track Order': 'Fuatilia Oda', 'Blog': 'Blogu', 'About': 'Kuhusu Sisi', 'Ecosystem': 'Mfumo Wetu',
    /* footer */
    'Learn': 'Jifunze', 'Contact': 'Mawasiliano', 'Follow us': 'Tufuate', 'Policies & privacy': 'Sera na faragha',
    'Mangrove honey': 'Asali ya mikoko', 'Policies': 'Sera',
    /* banner pieces */
    'Fresh catch daily · Order on WhatsApp': 'Samaki wabichi kila siku · Agiza kwa WhatsApp', '· Pay with M-Pesa': '· Lipa kwa M-Pesa',
    'Honey orders ·': 'Oda za asali ·', '· Pay by M-Pesa after we confirm': '· Lipa kwa M-Pesa baada ya kuthibitisha',
    'Trade enquiries ·': 'Maswali ya biashara ·', '· We reply the same day': '· Tunajibu siku hiyohiyo',
    /* cart and checkout */
    'Your cart': 'Kikapu chako', 'Add to cart': 'Weka kikapuni', 'View cart →': 'Ona kikapu →', 'Reorder it →': 'Agiza tena →',
    'Total (items)': 'Jumla (bidhaa)', 'Delivery county': 'Kaunti ya kupelekwa', 'Select…': 'Chagua…',
    'Place your order': 'Weka oda yako', 'Your name': 'Jina lako', 'Phone (M-Pesa)': 'Simu (M-Pesa)',
    'Town, estate or stage': 'Mji, mtaa au stage', 'Place order': 'Tuma oda', 'Check out on WhatsApp': 'Maliza kwa WhatsApp',
    'Prefer to talk first?': 'Ungependa kuongea kwanza?', 'What happens next': 'Kinachofuata', 'Our guarantee': 'Ahadi yetu',
    'No payment now. We confirm availability and your total first.': 'Hakuna malipo sasa. Tunathibitisha upatikanaji na jumla yako kwanza.',
    'Go to cart →': 'Nenda kikapuni →', 'Prep': 'Usafishaji', 'travels dry': 'husafiri kikavu',
    'Order received': 'Oda imepokelewa', 'Order number': 'Namba ya oda', 'Tracking code': 'Namba ya ufuatiliaji',
    'Track this order →': 'Fuatilia oda hii →', 'Track order': 'Fuatilia oda',
    /* prep choices (what is read; the order keeps the English value) */
    'Scaled & gutted': 'Kutolewa magamba na matumbo', 'Whole, uncleaned': 'Mzima, bila kusafishwa', 'Steaks': 'Vipande (steki)',
    'Filleted': 'Minofu (fillet)', 'Cleaned for curry / BBQ': 'Kusafishwa kwa mchuzi / kuchoma', 'Shell on': 'Na maganda',
    'Peeled & deveined': 'Kumenywa na kusafishwa', 'Skin on': 'Na ngozi', 'Skin off': 'Bila ngozi', 'Cleaned': 'Kusafishwa',
    'Cleaned & cut for curry / BBQ': 'Kusafishwa na kukatwa kwa mchuzi / kuchoma',
    /* cooler and delivery estimate */
    '🧊 Your FishBox': '🧊 FishBox yako', 'No cooler needed': 'Bila kikapu cha barafu', 'Goes by': 'Inasafirishwa kwa',
    'Transit': 'Muda njiani', 'Cold chain': 'Mnyororo wa baridi', 'Transport': 'Usafiri', 'Cooler': 'Kikapu cha barafu',
    'Typical at-cost estimate — final quote confirmed before you pay M-Pesa': 'Makadirio ya kawaida kwa gharama halisi — bei kamili tunathibitisha kabla hujalipa M-Pesa',
    'Pick your county above for a typical delivery estimate.': 'Chagua kaunti yako juu upate makadirio ya kawaida ya usafirishaji.',
    'Quoted at cost on WhatsApp': 'Tunakuambia gharama halisi kwa WhatsApp', 'We confirm it before you pay': 'Tunathibitisha kabla hujalipa',
    'Same day': 'Siku hiyohiyo', 'Rider, same day': 'Pikipiki, siku hiyohiyo', 'Express courier or bus': 'Kozi ya haraka au basi',
    'Your past FishBoxes': 'FishBox zako za awali', 'saved on this phone': 'zimehifadhiwa kwenye simu hii',
    'Reorder my last FishBox': 'Agiza tena FishBox yangu ya mwisho', 'Add again': 'Ongeza tena',
    /* shop filter bar */
    'Boxes': 'Masanduku', 'Whole fish': 'Samaki wazima', 'Fillets': 'Minofu', 'Prawns': 'Kamba', 'Shellfish': 'Samakigamba',
    'Dried & honey': 'Vilivyokaushwa na asali', 'Coolers': 'Vikapu vya barafu', 'Boneless / Kids': 'Bila miiba / Watoto',
    'BBQ / Steaks': 'Kuchoma / Steki', 'Curry / Nazi': 'Mchuzi / Nazi', 'Budget ≤ 700/kg': 'Bei nafuu ≤ 700/kg',
    /* fish guide */
    'Taste': 'Ladha', 'Firmness': 'Ugumu', 'Oils': 'Mafuta', 'Grilling': 'Kuchoma', 'Frying': 'Kukaanga', 'Curry': 'Mchuzi',
    'Steaks/Raw': 'Steki/Mbichi', 'See this fish →': 'Mwone samaki huyu →', 'All': 'Wote', 'Mild': 'Laini', 'Rich': 'Nzito',
    'For frying': 'Kwa kukaanga', 'For grilling': 'Kwa kuchoma', 'For curry': 'Kwa mchuzi', 'Grilling / BBQ': 'Kuchoma / BBQ',
    'Curry / coconut stew': 'Mchuzi / mchuzi wa nazi', 'Steaks / raw': 'Steki / mbichi', 'Mild & gentle': 'Laini na tulivu',
    'Rich & bold': 'Nzito na kali', 'Under KES 800': 'Chini ya KES 800', 'Money is not the issue': 'Pesa si tatizo',
    /* product pages and passport */
    'At a glance': 'Kwa ufupi', 'How to cook it': 'Jinsi ya kupika', 'Storage & shelf life': 'Kuhifadhi na muda wa kukaa',
    'Questions': 'Maswali', 'You might also like': 'Unaweza pia kupenda', 'Nutrition & health': 'Lishe na afya',
    'Traceable to the source': 'Inafuatilika hadi chanzo', '← See the whole catalogue': '← Ona bidhaa zote',
    'Traceability passport': 'Pasipoti ya ufuatiliaji', 'Species': 'Aina', 'Gear': 'Zana', 'Habitat': 'Makazi', 'Landed at': 'Hushushwa', 'Fishing area': 'Eneo la uvuvi',
    'How a fish QR passport will work': 'Jinsi pasipoti ya QR ya samaki itakavyofanya kazi',
    'Sample — not on fish labels yet': 'Mfano — bado haiko kwenye lebo za samaki',
    /* FAQ titles (answers stay in English for now) */
    'Where do you deliver?': 'Mnapeleka wapi?', 'How do I pay?': 'Nalipaje?', 'Is the fish really fresh?': 'Je, samaki ni wabichi kweli?',
    'How can I track my order?': 'Nafuatiliaje oda yangu?', 'Can you clean and cut the fish for me?': 'Mnaweza kunisafishia na kunikatia samaki?',
    'Which fish has the fewest bones?': 'Samaki gani ana miiba michache zaidi?', 'Which fish is best for frying?': 'Samaki gani ni bora kwa kukaanga?',
    'Which fish holds together on the charcoal?': 'Samaki gani hashambuki kwenye mkaa?', 'Which fish is richest in omega-3?': 'Samaki gani ana omega-3 nyingi zaidi?',
    'What should I give children?': 'Niwape watoto nini?', 'Which seafood gives the most for the money?': 'Chakula gani cha baharini kina thamani zaidi kwa pesa?',
    'Which fish is best for a coconut curry?': 'Samaki gani ni bora kwa mchuzi wa nazi?', 'Which fish can I eat raw?': 'Samaki gani naweza kula mbichi?',
    'Which seafood is safest during pregnancy?': 'Chakula gani cha baharini ni salama zaidi wakati wa ujauzito?',
    'How do I stop octopus going rubbery?': 'Nawezaje kuzuia pweza asiwe mgumu kama mpira?',
    'I have never cooked fish. Where do I start?': 'Sijawahi kupika samaki. Nianzie wapi?',
    'What should I serve at a wedding or big celebration?': 'Nipike nini kwa harusi au sherehe kubwa?'
  };
  /* lines that carry a number or name after a fixed start */
  var RX = [[/^Call a person: (.+)$/, 'Piga simu kwa mtu: $1'], [/^Call (\d[\d ]+)$/, 'Piga $1'], [/^Payment: (.+)$/, 'Malipo: $1'],
            [/^About (\d+) hours on the road$/, 'Takriban saa $1 njiani'],
            [/^typical on our last (\d+) deliveries here$/, 'kwa kawaida, kwa usafirishaji wetu $1 wa mwisho hapa'],
            [/^(\d+) of the (\d+) ice hours to spare$/, 'Saa $1 kati ya $2 za barafu zinabaki'],
            [/^Well inside the (\d+)-hour ice hold$/, 'Ndani kabisa ya saa $1 za barafu'],
            [/^Fits a (\d+) kg cooler$/, 'Inatosha kikapu cha kilo $1'], [/^Save KES (.+)$/, 'Okoa KES $1'],
            [/^(\d+) of (\d+) match$/, '$1 kati ya $2 zinalingana']];
  SW['This month: Kaskazi (north-east monsoon): a calmer sea, and boats reach a wider range of fishing grounds.'] = 'Mwezi huu: Kaskazi — bahari tulivu zaidi, na mashua hufika maeneo mengi zaidi ya uvuvi.';
  SW['This month: Kusi (south-east monsoon): a rougher sea, so small boats go out less and some days not at all.'] = 'Mwezi huu: Kusi — bahari chafu zaidi, kwa hiyo mashua ndogo hutoka mara chache, na siku nyingine hazitoki kabisa.';
  RX.push([/^Mombasa rider orders by (.+)$/, 'Oda za pikipiki Mombasa kabla ya $1'], [/^Today\u2019s landing(.*)$/, 'Samaki wa leo$1'], [/^Yesterday\u2019s landing(.*)$/, 'Samaki wa jana$1']);
  SW['what couriers have charged us here'] = 'kile tulichotozwa na wasafirishaji hapa';
  SW['We reply on WhatsApp usually within the hour, always the same day.'] = 'Tunajibu kwa WhatsApp kwa kawaida ndani ya saa moja, na kila mara siku hiyohiyo.';
  var KEY = 'mf_lang', lang = 'en';
  try { lang = localStorage.getItem(KEY) === 'sw' ? 'sw' : 'en'; } catch (e) {}

  var orig = new WeakMap();
  function tr(t) {
    var k = t.replace(/\s+/g, ' ').trim();
    if (!k) return null;
    if (SW[k]) return t.replace(k, SW[k]);
    for (var i = 0; i < RX.length; i++) if (RX[i][0].test(k)) return t.replace(k, k.replace(RX[i][0], RX[i][1]));
    return null;
  }
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/;
  function walk(root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: function (n) {
      var p = n.parentNode; if (!p || SKIP.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
      if (p.closest && p.closest('article .prose, .bs-panel, [data-nolang]')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT; }});
    var n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (n) {
      if (lang === 'sw') {
        var o = orig.has(n) ? orig.get(n) : n.nodeValue, s = tr(o);
        if (s != null) { orig.set(n, o); if (n.nodeValue !== s) n.nodeValue = s; }
      } else if (orig.has(n)) { n.nodeValue = orig.get(n); orig.delete(n); }
    });
    [].forEach.call((root.querySelectorAll ? root : document).querySelectorAll('input[placeholder]'), function (el) {
      var o = el.getAttribute('data-ph-en') || el.getAttribute('placeholder');
      if (lang === 'sw' && /^Search/.test(o)) { el.setAttribute('data-ph-en', o); el.setAttribute('placeholder', o.replace(/^Search/, 'Tafuta')); }
      else if (lang === 'en' && el.getAttribute('data-ph-en')) el.setAttribute('placeholder', el.getAttribute('data-ph-en'));
    });
  }
  /* keep prep <option>s sending English: give each a value before its text is swapped */
  function pinValues(root) {
    [].forEach.call((root.querySelectorAll ? root : document).querySelectorAll('option:not([value])'), function (o) { o.value = o.textContent; });
  }
  var busy = false, mo;
  function apply() {
    busy = true; pinValues(document); walk(document.body);
    document.documentElement.lang = lang === 'sw' ? 'sw' : 'en';
    btns.forEach(function (b) { b.querySelector('[data-l=en]').classList.toggle('on', lang === 'en'); b.querySelector('[data-l=sw]').classList.toggle('on', lang === 'sw'); b.setAttribute('aria-label', 'EN SW — ' + (lang === 'sw' ? 'chagua lugha' : 'choose language')); });
    busy = false;
  }
  var btns = [];
  function btnState() {
    btns.forEach(function (b) { b.querySelector('[data-l=en]').classList.toggle('on', lang === 'en'); b.querySelector('[data-l=sw]').classList.toggle('on', lang === 'sw'); b.setAttribute('aria-label', 'EN SW — ' + (lang === 'sw' ? 'chagua lugha' : 'choose language')); });
  }
  function pinValuesLater() { (window.requestIdleCallback || setTimeout)(function () { pinValues(document); }); }
  function addButton() {
    var hdr = document.querySelector('.hdr');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mflang';
    b.innerHTML = '<span data-l="en">EN</span> <span data-l="sw">SW</span>';
    b.addEventListener('click', function () {
      lang = lang === 'sw' ? 'en' : 'sw';
      try { localStorage.setItem(KEY, lang); localStorage.setItem('mf_babu_lang', lang); } catch (e) {}
      apply();
    });
    var st = document.createElement('style');
    st.textContent = '.mflang{display:inline-flex;align-items:center;gap:0;border:1.5px solid var(--line,#ddd);border-radius:999px;background:var(--white,#fff);padding:2px;cursor:pointer;height:34px;position:relative;font:600 .72rem/1 var(--font-mono,monospace);margin-left:auto;margin-right:.5rem}'
      + '.mflang span{padding:.45rem .5rem;border-radius:999px;color:var(--muted,#666)}.mflang span.on{background:var(--abyss,#032a2e);color:var(--sand,#faf6ee)}'
      + '.mflang::after{content:"";position:absolute;inset:-5px}'   /* 44px touch target without making the header taller */
      + '.mflang:focus-visible{outline:3px solid var(--deep,#07474c);outline-offset:2px}';
    document.head.appendChild(st);
    var logo = hdr.querySelector('.logo'); hdr.insertBefore(b, logo ? logo.nextSibling : hdr.firstChild);
    btns.push(b);
  }
  function start() {
    if (!document.querySelector('.hdr')) return;   /* pages with their own design (Coast Naturals, QR scan) keep one language */
    addButton();
    if (lang === 'sw') apply(); else { pinValuesLater(); btnState(); }
    /* cart rows, estimates and filters are drawn by scripts: translate what they add */
    if (window.MutationObserver) {
      mo = new MutationObserver(function (ms) {
        if (busy || lang !== 'sw') return;
        busy = true;
        ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) {
          if (n.nodeType === 1) { pinValues(n); walk(n); } else if (n.nodeType === 3 && n.parentNode) walk(n.parentNode); }); });
        busy = false;
      });
      mo.observe(document.body, {childList: true, subtree: true});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
