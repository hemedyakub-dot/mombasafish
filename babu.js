/* ============================================================
   BABU SAMAKI — MombasaFish assistant
   Typed questions go to the model first: the babu-ask edge function
   (Gemini, server-side, grounded in this site's price list, delivery
   rates and policies, and given the last few turns of the chat).
   The rulebook below still answers instantly where exactness matters
   or nothing needs thinking — greetings, the chips, the basket, budgets,
   order look-ups — and takes over whenever the model is slow or down.
   Reads fish-index.json so prices are always the site's prices.
   ============================================================ */
(function () {
  var WA = ((window.siteConfig && window.siteConfig.whatsapp.intl) || '254113286336');
  var path = location.pathname;
  if (/track|policies|wholesale/.test(path)) return;          // he stays away from these
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) var STILL = true;

  var KIDS = /\/ocean/.test(path);
  var depth = path.replace(/\/[^\/]*$/, '').split('/').filter(Boolean).length;
  var BASE = new Array(depth + 1).join('../');
  var CAT = [];

  /* ---------- knowledge ---------- */
  var KB = [
    { k: ['bone', 'bones', 'bony', 'mifupa', 'miiba', 'mwiba', 'hana miiba'], a: 'Papa — shark steak. He has no bones at all, only cartilage, the soft stuff in your ear.\n\nOne thing though: shark is a big old fish, and big old fish carry more mercury. For a small child or a woman carrying one, take Pono or tilapia fillets instead — boneless too, and no mercury worry.\n\nAfter him, Changu. Simple bones, easy to eat around.\n\nIf you want none at all and no thinking, take fillets.', sw: 'Papa — nyama ya papa. Hana miiba hata mmoja, ana gegedu tu, kile kilaini kilichomo sikioni mwako.\n\nLakini jambo moja: papa ni samaki mkubwa mzee, na wakubwa wazee wana zebaki zaidi. Kwa mtoto mdogo au mama mjamzito, chukua Pono au fillet za tilapia badala yake — nazo hazina miiba, wala hakuna wasiwasi wa zebaki.\n\nBaada yake, Changu. Miiba yake ni myepesi, ni rahisi kuiepuka.\n\nUkitaka bila miiba kabisa na bila kufikiri — chukua fillet.', f: ['papa', 'changu', 'red-snapper-fillets'] },
    { k: ['~kaang', 'fry', 'frying', 'kukaanga', 'kaanga', 'deep fry', 'pan fry'], a: 'Changu. Score him three times each side, salt, lime, hot oil. He comes off the bone in clean flakes.\n\nTafi is the everyday choice and cheaper. Mkundaji is the one chefs quietly prefer — small and sweet, almost like prawn.', sw: 'Changu. Mkate mara tatu kila upande, chumvi, ndimu, mafuta ya moto. Hutoka mifupani vipande safi.\n\nTafi ndiye wa kila siku na ni rahisi zaidi. Mkundaji ndiye wapishi humpenda kimyakimya — mdogo na mtamu, karibu kama kamba.', f: ['changu', 'tafi', 'mkundaji'] },
    { k: ['~chom', 'grill', 'grilling', 'bbq', 'barbecue', 'charcoal', 'choma', 'kuchoma', 'mkaa'], a: 'The fire punishes a soft fish. You want dense flesh.\n\nNguru and Jodari cut into thick steaks. Sulisuli Kipanga — swordfish — behaves almost like beef on a grate.\n\nDo not put pono or tafi over fierce heat. They break and fall through.', sw: 'Moto huadhibu samaki mlaini. Unataka nyama ngumu.\n\nNguru na Jodari hukatwa vipande vinene. Sulisuli Kipanga — samaki upanga — hutenda karibu kama nyama ya ngombe juu ya kichomeo.\n\nUsiweke pono au tafi kwenye moto mkali. Huvunjika na kudondoka.', f: ['nguru', 'jodari', 'sulisuli-kipanga'] },
    { k: ['biryani', 'pilau', 'rice'], a: 'Nguru. Kingfish. Nothing else comes close.\n\nBiryani is cooked long and layered, and a soft fish disappears into the rice. Nguru holds his shape.\n\nBuy it cut into thick steaks. One kilo feeds four with rice.', sw: 'Nguru. Hakuna mwingine anayemkaribia.\n\nBiryani hupikwa muda mrefu na kwa tabaka, na samaki mlaini hupotea ndani ya wali. Nguru hushika umbo lake.\n\nNunua akiwa amekatwa vipande vinene. Kilo moja hutosha watu wanne pamoja na wali.', f: ['nguru'] },
    { k: ['~pik', 'curry', 'mchuzi', 'coconut', 'nazi', 'tui', 'stew', 'kupaka'], a: 'Tewa. He flakes into large clean pieces that drink the sauce instead of dissolving into it. That is the mchuzi wa samaki classic.\n\nChangu does the same. If you want something richer, Kolekole stands up to heavy spice.', sw: 'Tewa. Hupasuka vipande vikubwa safi vinavyonywa mchuzi badala ya kuyeyuka ndani yake. Huo ndio mchuzi wa samaki wa asili.\n\nChangu hufanya vivyo hivyo. Ukitaka kitu kizito zaidi, Kolekole huhimili viungo vingi.', f: ['tewa', 'changu', 'kolekole'] },
    { k: ['omega', 'healthy', 'healthiest', 'health', 'nutrition', 'protein', 'afya', 'lishe', 'nzuri kwa afya'], a: 'The small oily fish, and they are the cheapest things we sell.\n\nSimusimu and Una carry omega-3 close to salmon for a fraction of the price. Uwono you eat whole, bones and all, so you get the calcium too.\n\nSalmon is higher still, but it is imported and costs ten times as much.', sw: 'Samaki wadogo wenye mafuta, nao ndio rahisi kuliko vyote tunavyouza.\n\nSimusimu na Una wana omega-3 karibu na salmon kwa sehemu ndogo ya bei. Uwono humla mzima, pamoja na miiba yake, kwa hivyo unapata na kalisi.\n\nSalmon ana zaidi, lakini anaagizwa kutoka nje na anagharimu mara kumi.', f: ['una', 'simusimu', 'uwono'] },
    { k: ['child', 'children', 'kid', 'kids', 'watoto', 'mtoto', 'baby', 'toddler'], a: 'Mild, boneless, small.\n\nPono is the sweetest, gentlest fish on the slab, and he has few bones. Tilapia fillets are so mild that even a suspicious child will eat them.\n\nOne caution — keep swordfish and shark for grown-ups. Big old fish carry more mercury. Small fish carry the least.', sw: 'Mlaini, bila miiba, mdogo.\n\nPono ndiye mtamu na mpole kuliko wote, na ana miiba michache. Fillet za tilapia ni laini kiasi kwamba hata mtoto mwenye shaka atakula.\n\nOnyo moja — samaki upanga na papa waachie wakubwa. Samaki wakubwa wazee wana zebaki zaidi. Wadogo wana kidogo.', f: ['pono', 'tilapia-fillets', 'changu'] },
    { k: ['pregnan', 'expecting', 'mimba', 'mjamzito'], a: 'Small fish, cooked through. Simusimu, Uwono and Una carry the least mercury of anything here, and plenty of the omega-3 that matters.\n\nChangu and Tewa are safe, lean and mild.\n\nWhat to leave alone: swordfish, shark, and anything raw. This is general knowledge, not medical advice — your own doctor knows your situation.', sw: 'Samaki wadogo, waliopikwa vizuri. Simusimu, Uwono na Una wana zebaki kidogo kuliko wote hapa, na omega-3 ya kutosha.\n\nChangu na Tewa ni salama, hawana mafuta mengi, ni wapole.\n\nWa kuachana nao: samaki upanga, papa, na chochote kibichi. Haya ni maarifa ya kawaida, si ushauri wa daktari — daktari wako ndiye anayejua hali yako.', f: ['simusimu', 'una', 'changu'] },
    { k: ['raw', 'sashimi', 'sushi', 'ceviche'], a: 'Only Jodari, and only tuna landed the same morning. Tell us when you order so we pick and handle it for that.\n\nSalmon also, since it arrives cold-chained for the purpose.\n\nRaw fish always carries some risk. If you are pregnant, unwell, elderly or feeding small children — cook it through instead.', sw: 'Jodari tu, na jodari aliyefika asubuhi hiyohiyo. Tuambie unapoagiza ili tumchague na tumshughulikie kwa ajili hiyo.\n\nSalmon pia, kwa sababu hufika akiwa kwenye baridi kwa kusudi hilo.\n\nSamaki mbichi daima ana hatari kiasi. Ukiwa mjamzito, mgonjwa, mzee, au unawalisha watoto wadogo — mpike vizuri badala yake.', f: ['jodari', 'salmon'] },
    { k: ['octopus', 'pweza', 'rubber', 'rubbery', 'chewy', 'tough'], a: 'Fast or slow. Never in between.\n\nEither char him three or four minutes over fierce heat, or simmer him forty-five to sixty minutes until a knife slides in with no resistance. Anything between those two is where rubber lives.\n\nAnd freeze him first. The ice breaks the fibres. A frozen octopus cooks softer than a fresh one — this is true, though people do not believe me.', sw: 'Haraka au polepole. Kamwe si katikati.\n\nAma mchome dakika tatu au nne kwa moto mkali, au mchemshe dakika arobaini na tano hadi sitini mpaka kisu kiingie bila pingamizi. Kati ya hizo mbili ndiko mpira unapoishi.\n\nNa mgandishe kwenye barafu kwanza. Barafu huvunja nyuzi zake. Pweza aliyegandishwa hupikika laini kuliko mbichi — hii ni kweli, ingawa watu hawaniamini.', f: ['pweza', 'ngisi'] },
    { k: ['cheap', 'cheapest', 'value', 'budget', 'affordable', 'bei nafuu', 'rahisi'], a: 'Simusimu, Uwono and Una. Most protein, most omega-3, least money.\n\nAmong the bigger fish, Tewa and Pono at 600 the kilo are the cheapest proper dinner on the page.\n\nThe Omega-3 Combo puts all three small fish together for less than buying them apart.', sw: 'Simusimu, Uwono na Una. Protini nyingi, omega-3 nyingi, pesa kidogo.\n\nMiongoni mwa wakubwa, Tewa na Pono kwa shilingi 600 kilo ndio chakula cha jioni cha bei nafuu zaidi kwenye ukurasa.\n\nOmega-3 Combo huwaweka wote watatu pamoja kwa bei ndogo kuliko kuwanunua mmoja mmoja.', f: ['una', 'tewa', 'pono'] },
    { k: ['first time', 'never cooked', 'beginner', 'easy', 'simple', 'start'], a: 'Buy Changu. Ask for it cleaned and gutted. Score it three times each side, rub salt and lime, fry it.\n\nHe forgives mistakes and he has few bones.\n\nIf a whole fish still feels like a lot, start with tilapia fillets. No bones, no scaling, four minutes in a pan.', sw: 'Nunua Changu. Omba asafishwe na atolewe matumbo. Mkate mara tatu kila upande, msugue chumvi na ndimu, mkaange.\n\nHusamehe makosa, na ana miiba michache.\n\nKama samaki mzima bado ni mwingi kwako, anza na fillet za tilapia. Hakuna miiba, hakuna magamba, dakika nne kwenye sufuria.', f: ['changu', 'tilapia-fillets'] },
    { k: ['wedding', 'harusi', 'celebration', 'party', 'guests', 'crowd', 'function', 'sherehe', 'wageni'], a: 'Variety is what people remember. A whole Nguru in the middle, lobster and kaa for the eyes, prawns and ngisi for the hands.\n\nThat is the Bwanaharusi Special — six kilos, one delivery, priced below the sum of its parts.', sw: 'Watu hukumbuka aina mbalimbali. Nguru mzima katikati, kamba wa miamba na kaa kwa macho, kamba na ngisi kwa mikono.\n\nHiyo ndiyo Bwanaharusi Special — kilo sita, usafirishaji mmoja, kwa bei iliyo chini ya jumla ya vitu vyake.', f: ['nguru', 'lobster', 'prawns-tiger'] },
    { k: ['how much fish', 'how many kilo', 'per person', 'people', 'feeds', 'portion', 'watu wangapi', 'kilo ngapi', 'watu', 'ninahitaji samaki kwa'], a: 'Count 300 grams of fish for each person.\n\nFor whole fish buy more — maybe 400 grams each — because head and bone go back to the sea, not on the plate.\n\nSo six people, two and a half kilos of fillet, or three and a half of whole fish.', sw: 'Hesabu gramu 300 za samaki kwa kila mtu.\n\nKwa samaki mzima nunua zaidi — labda gramu 400 kila mmoja — kwa sababu kichwa na miiba hurudi baharini, si sahanini.\n\nKwa hivyo watu sita: kilo mbili na nusu za fillet, au tatu na nusu za samaki mzima.', f: [] },
    { k: ['~hifadhi', '~gandish', 'store', 'storage', 'keep', 'fridge', 'freeze', 'freezer', 'how long', 'kuhifadhi', 'friji'], a: 'On ice or in the coldest part of the fridge, and cook it within two days.\n\nTo freeze: dry it, wrap it tight, minus eighteen. Three months. Never freeze again what has already thawed.\n\nShellfish is different. Cook it the day it arrives.', sw: 'Juu ya barafu au sehemu baridi zaidi ya friji, na mpike ndani ya siku mbili.\n\nKugandisha: mkaushe, mfunge vizuri, nyuzi kumi na nane chini ya sifuri. Miezi mitatu. Usigandishe tena kilichokwisha yeyuka.\n\nSamakigamba ni tofauti. Wapike siku wanayofika.', f: [] },
    { k: ['~safish', '~meny', '~kat', 'clean', 'gut', 'scale', 'fillet', 'cut', 'prepare', 'kusafisha', 'safisha', 'kukata'], a: 'We clean it however you say — scaled, gutted, filleted, cut into steaks, peeled, or left whole. Choose when you check out.\n\nOne thing to know about prawns: peeling loses about forty in a hundred to shell and head. You pay for the weight you order and receive the cleaned meat.', sw: 'Tunasafisha vyovyote utakavyosema — kutoa magamba, kutoa matumbo, kukata fillet, vipande vinene, kumenya, au kumwacha mzima. Chagua unapomaliza kuagiza.\n\nJambo moja kuhusu kamba: kumenya hupoteza karibu arobaini kwa mia kwa gamba na kichwa. Unalipia uzito unaoagiza, na unapokea nyama iliyosafishwa.', f: [] },
    { k: ['~leta', '~lete', '~fikish', 'deliver', 'delivery', 'transport', 'shipping', 'send', 'county', 'nairobi', 'nakuru', 'kisumu', 'eldoret', 'kuleta', 'usafiri', 'kufikisha'], a: 'Anywhere in Kenya. Mombasa the same day by rider. Everywhere else by express courier or bus, in a sealed cooler with ice that holds cold for up to seventy-two hours.\n\nThe box price you can see on the shop page. The transport we quote you before you pay a shilling — we pass on what the transporter charges us and add nothing.', sw: 'Popote nchini Kenya. Mombasa siku hiyohiyo kwa pikipiki. Kwingine kote kwa kozi ya haraka au basi, ndani ya kikapu cha barafu kilichofungwa kinachoshika baridi hadi saa sabini na mbili.\n\nBei ya kikapu unaiona kwenye ukurasa wa duka. Usafiri tunakuambia kabla hujalipa hata shilingi moja — tunapitisha kile tunachotozwa, hatuongezi kitu.', f: [] },
    { k: ['~lip', 'pay', 'payment', 'mpesa', 'm-pesa', 'cash', 'card', 'kulipa', 'malipo', 'pesa'], a: 'M-Pesa, after we confirm your total. Never before.\n\nYour cart becomes a message on WhatsApp. We reply with what is available and what it comes to — fish, box, transport, as three separate lines. Then you decide.', sw: 'M-Pesa, baada ya kuthibitisha jumla yako. Kamwe si kabla.\n\nKikapu chako huwa ujumbe kwenye WhatsApp. Tunajibu kilichopo na kinafika kiasi gani — samaki, kikapu, usafiri, mistari mitatu tofauti. Kisha wewe unaamua.', f: [] },
    { k: ['fresh', 'freshness', 'how fresh', 'frozen', 'freshi', 'mbichi', 'ya leo'], a: 'The boats leave Shimoni at half past four. They land about eleven, and we buy the same morning, on the sand, from the man who caught it.\n\nCleaned and on ice within hours. Not days.\n\nIf what reaches you is not right, send one photograph within a day and we replace it or refund it. We do not ask you to send fish back.', sw: 'Mitumbwi huondoka Shimoni saa kumi na nusu alfajiri. Hufika karibu saa tano, na tunanunua asubuhi hiyohiyo, mchangani, kutoka kwa mtu aliyemvua.\n\nHusafishwa na kuwekwa kwenye barafu papo hapo.', f: [] },
    { k: ['guarantee', 'refund', 'wrong', 'complain', 'bad', 'problem'], a: 'One photograph within twenty-four hours, and we replace the item on your next order or refund it.\n\nWe do not ask anyone to send fish back. This is a small business on a small coast — our name travels faster than any policy.', sw: 'Picha moja ndani ya saa ishirini na nne, na tunabadilisha kitu hicho kwenye oda yako ijayo au tunarudisha pesa.\n\nHatumwombi mtu kurudisha samaki. Hii ni biashara ndogo kwenye pwani ndogo; sifa yetu husafiri haraka kuliko karatasi yoyote ya sheria.', f: [] },
    { k: ['box', 'boxes', 'bundle', 'combo', 'familia', 'bwanaharusi', 'boil', 'choma box'], a: 'We build ready-made boxes — from a week of family meals to a full wedding table. Every one is priced below the sum of its parts.\n\nThe shop page lists them all with what is inside each.', sw: 'Tunatengeneza visanduku tayari — kutoka mlo wa wiki hadi meza nzima ya harusi. Kila kimoja kina bei chini ya jumla ya vitu vyake.\n\nUkurasa wa duka unaonyesha vyote.', f: [] },
    { k: ['restaurant', 'hotel', 'wholesale', 'bulk', 'trade', 'supply'], a: 'That is a different conversation, and a better one to have with the people at the shop than with me.\n\nThey agree a weekly volume, a price fixed in advance, and cutting to your specification.', sw: 'Hayo ni mazungumzo mengine, na ni bora uyafanye na watu wa dukani kuliko na mimi.\n\nHukubaliana kiasi cha wiki na bei iliyowekwa mapema. Kuna ukurasa wa jumla kwa ajili hiyo.', f: [], wa: true },
    { k: ['sea moss', 'mwani', 'seamoss'], a: 'Farmed on lines in shallow water down the coast, much of it by women working together at Kibuyuni. Sun-dried.\n\nRinse it, soak it four to eight hours until it swells, then blend it into a gel. It keeps two weeks in the fridge.\n\nIt is a food, not a medicine. Be careful of anyone who tells you otherwise.', sw: 'Hupandwa kwenye kamba majini mafupi kandokando ya pwani, wengi wao na wanawake wanaofanya kazi pamoja Kibuyuni. Hukaushwa juani.\n\nSuuza, loweka saa nne hadi nane, kisha saga na maji kidogo mpaka iwe jeli.', f: ['mwani-msafi', 'unga-wa-mwani'] },
    { k: ['honey', 'asali', 'mikoko', 'mangrove'], a: 'The bees forage mangrove blossom, and it gives a dark honey with a faint salt note you will not find inland.\n\nRaw, so it will crystallise. Stand the jar in warm water — never a microwave.\n\nAnd never give honey to a child under one year.', sw: 'Nyuki hutafuta maua ya mikoko, na hutoa asali nyeusi yenye ladha ya chumvi kidogo usiyoipata bara.\n\nNi ghafi, kwa hivyo itaganda. Weka chupa kwenye maji ya uvuguvugu.', f: ['asali-ya-mikoko'] },
    { k: ['prawn', 'prawns', 'kamba', 'shrimp'], a: 'Six sizes, and the number tells you how many to a kilo. Jumbo is a dozen or so — big enough to be the whole meal. Tiger is the sweet spot for most tables. Cocktail are tiny and go in pilau. Every size is sold in 2 kg batches.\n\nBuy shell-on if you want flavour in the sauce. Ask for peeled if you want both hands free.', sw: 'Ukubwa sita, na namba hukuambia wangapi kwa kilo. Jumbo ni kumi na wawili hivi — wakubwa wa kutosha kuwa mlo mzima. Tiger ndiye sawa kwa meza nyingi. Kamba huuzwa kwa mafungu ya kilo 2.', f: ['prawns-jumbo', 'prawns-tiger', 'prawns-cocktail'] },
    { k: ['lobster', 'crab', 'kaa', 'shellfish', 'oyster', 'chaza', 'mussel', 'kome', 'clam'], a: 'Lobster here is the spiny kind — no big front claws, all the meat in the tail, sweeter than the cold-water sort. Split it, garlic butter, six minutes shell-side down.\n\nKaa is the mangrove crab. Steam twelve to fifteen minutes the kilo and crack it at the table.\n\nMussels and clams open in five minutes in coconut. Anything that stays shut, throw away.', sw: 'Kamba wa miamba wa hapa hana makucha makubwa mbele — nyama yote iko mkiani, na ni mtamu kuliko wa maji baridi. Mpasue, siagi ya kitunguu saumu, dakika sita.', f: ['lobster', 'kaa', 'kome'] },
    { k: ['salmon'], a: 'Salmon is a cold-water fish. He does not live in our ocean, and I will not pretend otherwise — ours is imported, and we say so on the label.\n\nIf what you want is the omega-3, buy Una instead. Nearly as much, for a sixth of the price.', sw: 'Salmon ni samaki wa maji baridi. Haishi baharini mwetu, na sitajifanya vinginevyo — wetu anaagizwa kutoka nje, na tunasema hivyo kwenye lebo.', f: ['salmon', 'una'] },
    { k: ['tafi', 'sustainab', 'environment', 'conservation', 'overfish'], a: 'Tafi. He grazes the seagrass, he grows fast, and there are many of him. A fishery lives on fish like that.\n\nThe small oily fish too — simusimu, uwono, una. Eating small fish presses on the ocean far less than eating the big ones that hunt them.\n\nWhat to eat rarely: the large old fish that took twenty years to grow.', sw: 'Tafi. Hula majani ya baharini, hukua haraka, na wako wengi. Uvuvi huishi kwa samaki kama hao.\n\nNa samaki wadogo wenye mafuta pia — simusimu, uwono.', f: ['tafi', 'simusimu'] },
    { k: ['how do i order', 'how to order', 'can i buy', 'can i order', 'place an order', 'order online', 'buy here', 'buy online', 'checkout', 'check out', 'how do i pay you', 'nataka kuagiza', 'naagizaje', 'ninanunuaje', 'kuagiza', 'nunua wapi'], a: 'Two ways, and both start the same.\n\nBuild your basket on the shop page, then either place the order right there \u2014 name, phone, town \u2014 and you get an order number and tracking code on the screen at once. Or send the basket to WhatsApp and talk to a person.\n\nEither way nothing is charged. We reply with what is available and your full total \u2014 fish, cooler box, transport, as three separate lines \u2014 and you pay by M-Pesa only after you have seen it.', sw: 'Njia mbili, na zote zinaanza sawa.\n\nJaza kikapu chako kwenye ukurasa wa duka, kisha ama uweke oda hapohapo \u2014 jina, simu, mji \u2014 nawe utapata namba ya oda na msimbo wa kufuatilia papo hapo. Au tuma kikapu kwenye WhatsApp uzungumze na mtu.\n\nKwa njia yoyote, hakuna kinacholipishwa bado. Tunajibu kilichopo na jumla yako yote \u2014 samaki, kikapu, usafiri, mistari mitatu tofauti \u2014 nawe unalipa kwa M-Pesa baada tu ya kuiona.', f: [], doc: { href: 'catalogue.html#cart', title: 'Go to the shop' } },
    { k: ['wholesale', 'bulk', 'jumla', 'kwa jumla', 'supply my restaurant', 'supply hotel', 'for my restaurant', 'for my hotel', 'restaurant supply', 'hotel supply', 'weekly supply', 'standing order', 'large quantity', 'mgahawa', 'hoteli'], a: 'Yes \u2014 we supply kitchens.\n\nYou tell us the species, the weekly volume, how you want it prepared and which days you need it. We agree a price in advance for the period, so your kitchen knows its cost before the week starts.\n\nThere is no fixed minimum for a first order. For standing supply we agree a weekly volume so we can commit the right buying at the landing site.\n\nThe terms are written out on the wholesale page \u2014 read them, then talk to the shop.', sw: 'Ndiyo \u2014 tunahudumia mikahawa na hoteli.\n\nTuambie aina ya samaki, kiasi cha wiki, jinsi unavyotaka asafishwe, na siku unazohitaji. Tunakubaliana bei mapema kwa kipindi hicho, ili jikoni lako lijue gharama kabla wiki haijaanza.\n\nHakuna kiwango cha chini kwa oda ya kwanza. Kwa ugavi wa kudumu tunakubaliana kiasi cha wiki.\n\nMasharti yote yameandikwa kwenye ukurasa wa jumla.', f: [], doc: { href: 'wholesale.html', title: 'Wholesale terms' }, wa: true },
    { k: ['allerg', 'allergic', 'allergy', 'mzio', 'nina mzio', 'cannot eat shellfish', 'shellfish allergy', 'reaction', 'intolerant'], a: 'This is worth being careful about, so I will be plain with you.\n\nA shellfish allergy and a fish allergy are two different things. Prawns, crab, lobster, squid, octopus, mussels, clams and oysters are shellfish. Changu, nguru, tewa, pono, jodari and the rest are fin fish \u2014 most people allergic to shellfish can eat them.\n\nBut I cannot promise you a clean kitchen. We clean, fillet and pack fish and shellfish on the same surfaces, in the same room, on the same ice. If your allergy is serious, that matters more than which fish you choose, and you should tell the shop before you order so they can decide honestly whether they can serve you safely.\n\nI am not a doctor. If a reaction has ever sent you to hospital, ask yours first.', sw: 'Hili ni la kuangalia kwa makini, kwa hivyo nitakuambia waziwazi.\n\nMzio wa samakigamba na mzio wa samaki ni vitu viwili tofauti. Kamba, kaa, kamba wa miamba, ngisi, pweza, kome na chaza ni samakigamba. Changu, nguru, tewa, pono na jodari ni samaki wa kawaida \u2014 watu wengi wenye mzio wa samakigamba huweza kuwala.\n\nLakini siwezi kukuahidi jiko safi kabisa. Tunasafisha na kufunga samaki na samakigamba mahali pamoja, kwenye barafu moja. Mzio wako ukiwa mkali, hilo ni muhimu kuliko chaguo la samaki \u2014 waambie watu wa dukani kabla ya kuagiza.\n\nMimi si daktari. Kama umewahi kupelekwa hospitali kwa mzio, muulize daktari wako kwanza.', f: [], wa: true },
    { k: ['mkizi', 'mullet', 'white mullet', 'mugil'], a: 'Mkizi \u2014 white mullet. Silver, firm, and cheap at 600 the kilo.\n\nHe is best fried whole until the skin crisps. Score him three times a side, salt and lime, hot oil.\n\nOne honest word about him: mullet feeds off the bottom, so he tastes of the water he lived in. From clean inshore water he is sweet and firm. From a dirty creek he can taste of mud. That is why we care where he comes from and gut him the moment he lands \u2014 and why, if one ever reaches you tasting of mud, you send a photograph and we replace it.\n\nHe is not the same fish as mkundaji, the red mullet. Different family altogether.', sw: 'Mkizi \u2014 samaki wa fedha, mgumu, na rahisi kwa shilingi 600 kilo.\n\nNi mzuri zaidi akikaangwa mzima mpaka ngozi iwe crispy. Mkate mara tatu kila upande, chumvi na ndimu, mafuta ya moto.\n\nNeno moja la ukweli kumhusu: mkizi hula chini, kwa hivyo huonja maji aliyoishi. Kutoka maji safi ya pwani ni mtamu na mgumu. Kutoka mto mchafu anaweza kuonja matope. Ndiyo maana tunajali anakotoka na tunamtoa matumbo mara anapofika \u2014 na kama akikufikia akiwa na ladha ya matope, tuma picha nasi tutabadilisha.\n\nSi sawa na mkundaji. Ni familia tofauti kabisa.', f: ['mkizi', 'changu', 'tafi'] },
    { k: ['ocean hub', 'blue economy', 'uchumi wa buluu', 'mangrove forest', 'mangrove restoration', 'about mangroves', 'coral reef', 'matumbawe', 'seagrass', 'sea grass', 'marine ecosystem', 'marine conservation', 'conservation', 'uhifadhi wa bahari', 'marine research', 'utafiti wa bahari', 'the kenyan coast', 'coastal communities'], a: 'There is a whole page about that now \u2014 the Ocean Hub.\n\nIt gathers what is happening along this coast: the fisheries, the mangroves and reefs, the seaweed farms, the people, and the research being done on all of it. Some of it we wrote ourselves after going out to look; the rest points you to the institutions doing the work.\n\nIf you came here for fish and found yourself curious about the sea it came from, start there.', sw: 'Kuna ukurasa mzima kuhusu hilo sasa \u2014 Ocean Hub.\n\nUnakusanya yanayotokea kwenye pwani hii: uvuvi, mikoko na matumbawe, mashamba ya mwani, watu, na utafiti unaofanyika. Mengine tuliyaandika wenyewe baada ya kwenda kuona; mengine yanakuelekeza kwa taasisi zinazofanya kazi hiyo.\n\nUkija kwa ajili ya samaki kisha ukatamani kujua bahari aliyotoka, anza hapo.', f: [], doc: { href: 'coast.html', title: 'MombasaFish Ocean \u2014 the coast' } },
    { k: ['halal', 'haram', 'is it halal', 'muslim', 'islamic', 'ni halali', 'halali'], a: 'Fish is halal. On that there is no argument anywhere.\n\nShellfish is where the schools differ. Most people on this coast follow the Shafi\u2019i madhhab, which permits everything from the sea \u2014 prawns, crab, lobster, squid, octopus, all of it. Some other schools permit fish only. I am a fishmonger, not a sheikh: follow what you and your family follow, and if you are unsure, ask someone qualified rather than me.\n\nWhat I can tell you is what is in the box. No pork and no alcohol come near our fish \u2014 and if you want to know exactly how a thing was handled, ask the shop and they will tell you plainly.', sw: 'Samaki ni halali. Hilo halina mzozo popote.\n\nSamakigamba ndipo madhehebu hutofautiana. Wengi hapa pwani hufuata madhehebu ya Shafi\u2019i, yanayoruhusu vyote vya baharini \u2014 kamba, kaa, ngisi, pweza, vyote. Madhehebu mengine huruhusu samaki tu. Mimi ni muuza samaki, si sheikh: fuata unavyofuata wewe na familia yako, na ukiwa na shaka, muulize mwenye elimu.\n\nNinachoweza kukwambia ni kilicho ndani ya kikapu. Hakuna nguruwe wala pombe inayokaribia samaki wetu.', f: [], wa: true },
    { k: ['ramadan', 'ramadhan', 'iftar', 'futari', 'suhoor', 'daku', 'fasting', 'kufunga', 'mfungo'], a: 'For futari, after a long day, do not start with something heavy.\n\nA light broth first \u2014 fish head and bones simmered twenty minutes with ginger. Then something gentle: tewa or pono in coconut, changu fried soft, tilapia fillets if the children are eating.\n\nFor daku, before the fast, you want food that stays with you. The oily fish do that best \u2014 simusimu, una, uwono. Protein and fat carry you further than rice alone.\n\nOrder early in Ramadan. Everybody wants fish at futari and the boats do not go out more often because it is Ramadan.', sw: 'Kwa futari, baada ya siku ndefu, usianze na kitu kizito.\n\nSupu nyepesi kwanza \u2014 kichwa na mifupa ya samaki vikichemshwa dakika ishirini na tangawizi. Kisha kitu chepesi: tewa au pono kwenye nazi, changu aliyekaangwa laini, au fillet za tilapia kama watoto wanakula.\n\nKwa daku, kabla ya kufunga, unataka chakula kinachokaa nawe. Samaki wenye mafuta ndio bora \u2014 simusimu, una, uwono.\n\nAgiza mapema mwezi wa Ramadhani. Kila mtu anataka samaki wakati wa futari, na mitumbwi haiongezi safari kwa sababu ni Ramadhani.', f: ['tewa', 'simusimu', 'changu'] },
    { k: ['defrost', 'thaw', 'frozen fish', 'from the freezer', 'kuyeyusha', 'barafu ikiisha'], a: 'Slowly, in the fridge, overnight. That is the whole answer.\n\nNever on the counter and never in hot water \u2014 the outside warms while the middle is still ice, and that is where trouble grows. If you are in a hurry, put it in a sealed bag under cold running water; thirty minutes for a fillet.\n\nCook it the same day it thaws. And never freeze it again \u2014 the second freeze breaks the flesh and you taste it.\n\nPrawns and squid you can cook straight from frozen. They prefer it.', sw: 'Polepole, kwenye friji, usiku kucha. Hilo ndilo jibu lote.\n\nKamwe si mezani na kamwe si kwenye maji ya moto \u2014 nje huwa moto wakati ndani bado ni barafu, na hapo ndipo shida huzaliwa. Ukiwa na haraka, mtie kwenye mfuko uliofungwa chini ya maji baridi yanayotiririka; dakika thelathini kwa fillet.\n\nMpike siku hiyohiyo anayoyeyuka. Na kamwe usimgandishe tena.\n\nKamba na ngisi waweza kuwapika wakiwa wamegandishwa. Wanapendelea hivyo.', f: [] },
    { k: ['crowd', 'many people', 'big group', 'function', 'kesha', 'harambee', 'church', 'msikiti', 'watu wengi', 'fifty people', 'hundred people', 'catering', 'event'], a: 'Work backwards from the plate.\n\nThree hundred grams of fish for each person if it is fillet or steak. Four hundred if it is whole fish, because head and bone go back to the sea, not on the plate.\n\nSo fifty people is fifteen kilos of fillet, or twenty of whole fish. A hundred people, double it.\n\nAt that size do not order off this page \u2014 talk to the shop. They will fix a price in advance, tell you honestly what the boats can land by your date, and pack it so it arrives cold. A wedding is not the day to discover the catch was short.', f: [], wa: true },
    { k: ['recovering', 'recovery', 'unwell', 'sick', 'hospital', 'convalescent', 'mgonjwa', 'anaumwa', 'weak', 'after surgery', 'anemia', 'anaemia'], a: 'Something light, easy to chew, with nothing to pick out.\n\nPono is the gentlest fish on the slab. Tewa flakes into soft clean pieces. Tilapia fillets have no bones at all, which matters when somebody is tired.\n\nAnd broth. Fish head and bones simmered twenty minutes makes a soup that people who cannot face food will still take. On this coast we have fed the sick that way for a very long time.\n\nThis is a fishmonger talking, not a doctor. If there is a diet the hospital gave you, that comes first.', sw: 'Kitu chepesi, rahisi kutafuna, kisicho na cha kuchomoa.\n\nPono ndiye mpole kuliko wote. Tewa hupasuka vipande laini safi. Fillet za tilapia hazina miiba kabisa, jambo la maana mtu akiwa amechoka.\n\nNa supu. Kichwa na mifupa vikichemshwa dakika ishirini hutoa supu ambayo hata asiyeweza kula atainywa. Hapa pwani tumewalisha wagonjwa hivyo tangu zamani.\n\nHuyu ni muuza samaki anayezungumza, si daktari. Kama hospitali walikupa mpango wa chakula, huo unatangulia.', f: ['pono', 'tewa', 'tilapia-fillets'] },
    { k: ['expensive', 'why so expensive', 'too much', 'ghali', 'bei ghali', 'cheaper', 'discount', 'punguza', 'bei nafuu', 'negotiate', 'bargain', 'reduce the price'], a: 'I will not pretend the price is small. Let me tell you where it goes.\n\nA man went out in the dark in a small boat. He came back with what the sea gave him, not what he ordered. It was iced within the hour, driven up from Shimoni, cleaned, weighed and packed cold so it reaches you still stiff. Every one of those steps costs somebody something, and the fisherman is paid first \u2014 that is the point of the whole business.\n\nIf you want to spend less, spend it better. Buy whole instead of fillet, because you are paying for the knife. Take the small fish \u2014 dagaa, tafi, changu \u2014 they are the sweetest and the cheapest. Or take a box, where the saving is already built in. Tell me your budget and I will build you a basket that fits it.', sw: 'Sitasema bei ni ndogo. Nikuambie inakoenda.\n\nMtu alitoka gizani kwa mtumbwi mdogo. Alirudi na alichopewa na bahari, si alichoagiza. Kiliwekwa barafu ndani ya saa moja, kikaletwa kutoka Shimoni, kikasafishwa, kikapimwa na kufungwa kikiwa baridi. Kila hatua inagharimu mtu, na mvuvi hulipwa kwanza \u2014 hiyo ndiyo maana ya biashara hii.\n\nUkitaka kutumia kidogo, tumia vizuri. Nunua mzima badala ya fillet, kwa sababu unalipia kisu. Chukua samaki wadogo \u2014 dagaa, tafi, changu. Au chukua kisanduku. Niambie bajeti yako nami nitakutengenezea kikapu.', f: [] },
    { k: ['protein', 'gym', 'muscle', 'weight loss', 'kupunguza uzito', 'diet', 'lishe', 'calories', 'body building', 'misuli', 'healthy eating'], a: 'Fish is the cheapest honest protein on this coast. Roughly twenty grams in every hundred grams of flesh, and the fat that comes with it is the good kind.\n\nIf you are training and want lean weight: tuna, jodari, nguru. Firm, high protein, very little fat. Grill or pan-sear, do not deep fry.\n\nIf you are cutting: tilapia fillets, pono, changu. Light, clean, filling.\n\nIf you want the omega-3 for your heart and your head: the small oily ones \u2014 simusimu, una, uwono. Two meals a week is the usual advice, and they are the cheapest fish I sell.\n\nHow you cook it decides most of it. The same fillet is a lean meal grilled and a heavy one swimming in oil.', sw: 'Samaki ni protini rahisi na ya kweli zaidi hapa pwani. Karibu gramu ishirini kwa kila gramu mia ya nyama, na mafuta yanayokuja nayo ni ya aina nzuri.\n\nUkifanya mazoezi na unataka misuli: jodari, nguru. Choma au kaanga kidogo, usikaange kwenye mafuta mengi.\n\nUkipunguza uzito: fillet za tilapia, pono, changu.\n\nUkitaka omega-3: wadogo wenye mafuta \u2014 simusimu, una, uwono. Milo miwili kwa wiki, nao ndio rahisi zaidi.\n\nJinsi unavyompika ndiyo huamua mengi.', f: ['jodari', 'simusimu', 'tilapia-fillets'] },
    { k: ['farmed', 'wild', 'wild caught', 'aquaculture', 'pond fish', 'kufugwa', 'wa kufugwa', 'wa porini', 'trawler', 'trawled'], a: 'Almost everything I sell is wild \u2014 caught by hand from small boats out of Shimoni and the reefs around it. Not trawled, not farmed, not flown in.\n\nThe exceptions are honest ones. Tilapia is a lake and pond fish. Salmon is not African at all; it is farmed in cold water far from here and comes to us frozen, and I will never tell you otherwise.\n\nWild does not automatically mean better \u2014 it means the sea decides. The size varies, and some days a fish simply is not there. Farmed means steady supply and a steady price. You are buying a different bargain, not a worse one.', sw: 'Karibu kila kitu ninachouza ni wa porini \u2014 aliyevuliwa kwa mkono na mitumbwi midogo kutoka Shimoni. Si wa kukokotwa, si wa kufugwa, si wa kuletwa kwa ndege.\n\nIsipokuwa wachache wa kweli. Tilapia ni samaki wa ziwa na bwawa. Salmon si wa Afrika kabisa; hufugwa kwenye maji baridi mbali na hapa na hutufikia amegandishwa, nami sitakudanganya.\n\nWa porini si lazima awe bora \u2014 maana yake bahari ndiyo inayoamua. Wa kufugwa maana yake upatikanaji wa uhakika.', f: [] },
    { k: ['leftover', 'leftovers', 'reheat', 'warm it again', 'next day', 'mabaki', 'kupasha', 'iliyobaki', 'aliyebaki', 'day old'], a: 'Cooked fish keeps two days in the fridge, covered. No more.\n\nDo not reheat it hard. The microwave turns good fish into rubber and fills the house with the smell. Warm it gently in a pan with a spoon of coconut milk or water, lid on, low heat, three minutes.\n\nBut the better answer is not to reheat it at all. Flake it cold into a salad with lime and onion. Fold it through rice with a fried egg. Mash it with potato, egg and dhania and fry small cakes \u2014 children who will not touch a fish with a face on it will eat those.', sw: 'Samaki aliyepikwa hukaa siku mbili kwenye friji, amefunikwa. Si zaidi.\n\nUsimpashe kwa nguvu. Microwave humfanya samaki mzuri kuwa mpira na hujaza nyumba harufu. Mpashe polepole kwenye sufuria na kijiko cha tui au maji, funika, moto mdogo, dakika tatu.\n\nLakini jibu bora ni kutompasha kabisa. Mchanganye akiwa baridi kwenye saladi na ndimu na kitunguu. Mchanganye na wali na yai la kukaanga. Msonge na viazi, yai na dhania kisha ukaange vikaanga vidogo.', f: [] },
    { k: ['i want to buy', 'want to buy', 'buy now', 'how do i buy', 'how do i order', 'where is the catalogue', 'where is the catalog', 'wheres the shop', 'show me the shop', 'see the list', 'see prices', 'price list', 'orodha', 'nataka kununua', 'ninataka kununua', 'nunua', 'ninanunuaje', 'naagizaje', 'nataka kuagiza', 'bei zenu', 'wapi nanunua'], a: 'Good. Come this way.\n\nEverything is on the catalogue page \u2014 every fish, every price per kilo, and the ready-made boxes below them. Tap what you want, choose your kilos, and it goes into the basket.\n\nWhen you are finished, the basket takes your name and where you are, and the order comes straight to the shop. No forms, no account, no waiting.\n\nIf you would rather just tell somebody what you want, the WhatsApp button does that too.', sw: 'Vizuri. Njoo huku.\n\nKila kitu kiko kwenye ukurasa wa katalogi \u2014 kila samaki, kila bei kwa kilo, na visanduku vilivyo tayari chini yake. Gusa unachotaka, chagua kilo zako, na kitaingia kwenye kikapu.\n\nUkimaliza, kikapu kitachukua jina lako na ulipo, na oda itaenda moja kwa moja dukani. Hakuna fomu, hakuna akaunti, hakuna kusubiri.\n\nUkipendelea kumwambia mtu tu unachotaka, kitufe cha WhatsApp kinafanya hivyo pia.', f: [], doc: { href: 'catalogue.html', title: 'Open the catalogue \u2014 all fish and prices' } },
    { k: ['libido', 'sex boost', 'sex drive', 'aphrodisiac', 'stamina', 'virility', 'potency', 'fish for men', 'good for men', 'nguvu za kiume', 'nguvu', 'hamu', 'mvuto', 'bedroom', 'performance', 'fertility', 'sperm', 'testosterone'], a: 'You are not the first to ask me, and you will not be the last.\n\nOysters are what the old people point to, and there is something real behind it: oysters carry more zinc than almost any food on earth, and zinc is what the body uses to make the hormones men ask me about. Forty shillings each. Crab, prawns and lobster carry it too.\n\nThe oily fish \u2014 simusimu, una, jodari \u2014 do a quieter job. Omega-3 is good for the blood and the heart, and what is good for the heart is good for the rest of a man.\n\nBut let me be straight with you, as an old man to a younger one. Food is food, not medicine. It will not undo bad sleep, too much beer, or a body that is telling you something. If there is a real problem there, see a doctor and do not be shy about it. Then come and eat well anyway.', sw: 'Wewe si wa kwanza kuniuliza, wala hutakuwa wa mwisho.\n\nChaza ndio wanaotajwa na wazee, na kuna ukweli ndani yake: chaza wana zinki nyingi kuliko karibu chakula chochote duniani, nayo zinki ndiyo mwili hutumia kutengeneza homoni. Shilingi arobaini kila mmoja. Kaa, kamba na kamba wa miamba nao wanayo.\n\nSamaki wenye mafuta \u2014 simusimu, una, jodari \u2014 hufanya kazi ya kimyakimya. Omega-3 ni nzuri kwa damu na moyo, na kilicho kizuri kwa moyo ni kizuri kwa mwili wote.\n\nLakini nikuambie ukweli, mzee kwa kijana. Chakula ni chakula, si dawa. Hakitarekebisha usingizi mbaya, pombe nyingi, au mwili unaokuambia jambo. Kama kuna tatizo la kweli, muone daktari wala usione haya. Kisha uje ule vizuri.', f: ['oysters', 'prawns-tiger', 'simusimu'] },
    { k: ['hello vipi', 'vipi', 'mambo', 'sasa', 'niaje', 'uko', 'upo', 'hujambo', 'shikamoo', 'salama', 'kwaheri', 'good morning', 'good evening', 'good afternoon', 'hey there', 'anyone there', 'are you there', 'uko hapo'], a: 'Nipo hapa. I am here.\n\nAsk me about any fish on this page \u2014 what it tastes like, what it costs, how to cook it, which one suits your table. Forty years I have been doing this. Try me.', sw: 'Nipo hapa.\n\nNiulize kuhusu samaki yeyote kwenye ukurasa huu \u2014 ladha yake, bei yake, jinsi ya kumpika, yupi anafaa meza yako. Miaka arobaini nimefanya kazi hii. Nijaribu.', f: [], whole: true },
    { k: ['how many oceans', 'deepest part', 'deepest place', 'how deep', 'mariana', 'indian ocean', 'bahari ya hindi', 'kina cha bahari', 'bahari ngapi', 'how big is the ocean', 'ocean facts', 'tides', 'maji kujaa', 'currents', 'why is the sea salty', 'chumvi ya bahari'], a: 'Ah, you want to talk about the sea itself. Sit.\n\nFive oceans, the books say \u2014 Pacific, Atlantic, Indian, Southern, Arctic. Ours is the Indian, and it is the warmest of them. The deepest place anywhere is the Mariana Trench in the Pacific, near eleven kilometres down. Deeper than the highest mountain is tall.\n\nOff Shimoni our water drops fast into the Pemba Channel, and that is why the big fish pass here.\n\nThere is a whole page on this coast now if you want more than an old man\u2019s talk.', sw: 'Aha, unataka kuzungumza kuhusu bahari yenyewe. Kaa.\n\nBahari tano, vitabu vinasema \u2014 Pasifiki, Atlantiki, Hindi, Kusini, na Aktiki. Yetu ni ya Hindi, nayo ni yenye joto zaidi. Mahali penye kina kirefu kuliko pote ni Mariana Trench huko Pasifiki, karibu kilomita kumi na moja chini.\n\nMbele ya Shimoni maji yetu hushuka haraka kuingia Pemba Channel, ndiyo maana samaki wakubwa hupita hapa.\n\nKuna ukurasa mzima kuhusu pwani hii sasa ukitaka zaidi.', f: [], doc: { href: 'coast.html', title: 'MombasaFish Ocean \u2014 the coast' } },
    { k: ['asthma', 'asthmatic', 'pumu', 'diabetes', 'kisukari', 'blood pressure', 'shinikizo', 'cholesterol', 'heart', 'moyo', 'arthritis', 'joints', 'inflammation', 'good for my health'], a: 'The oily fish are what you want \u2014 simusimu, una, uwono, jodari. They carry the omega-3, and omega-3 is the part doctors talk about for the heart, the blood and swelling in the body. Two meals a week is the usual advice, and they are the cheapest fish I sell.\n\nHow you cook them matters as much as which you buy. Grill or steam. Deep frying in old oil undoes the good you came for. Go easy on the salt if it is your blood pressure.\n\nBut hear me clearly: I sell fish, I do not treat people. Whatever your doctor told you comes first, and if you are on medicine, ask them before you change how you eat.', sw: 'Samaki wenye mafuta ndio unaowataka \u2014 simusimu, una, uwono, jodari. Wana omega-3, nayo ndiyo madaktari huzungumzia kwa moyo, damu na uvimbe mwilini. Milo miwili kwa wiki, nao ndio rahisi zaidi ninaowauza.\n\nJinsi unavyowapika ni muhimu kama unavyowanunua. Choma au chemsha. Kukaanga kwenye mafuta ya zamani kunaharibu uzuri uliokuja kuutafuta. Punguza chumvi kama ni shinikizo la damu.\n\nLakini nisikilize vizuri: mimi nauza samaki, sitibu watu. Alichokwambia daktari wako kinatangulia.', f: ['simusimu', 'jodari', 'una'] },
    { k: ['open', 'hours', 'where are you', 'shop', 'location', 'visit', 'duka', 'wapi', 'mko wapi'], a: 'The shop is in Mombasa — there is a pin on the map at the bottom of every page.\n\nFor hours and whether the boats have come in today, ask the people at the shop. They will know; I only know fish.', sw: 'Duka liko Mombasa — kuna alama kwenye ramani chini ya kila ukurasa.\n\nKwa saa za kufungua na kama mitumbwi imefika leo, waulize watu wa dukani.', f: [], wa: true }
  ];

  function greetText() {
    if (KIDS) return T('Karibu, mwanangu. I am Babu Samaki. Ask me about the sea.',
                       'Karibu, mwanangu. Mimi ni Babu Samaki. Niulize kuhusu bahari.');
    return T('Karibu. I am Babu Samaki. Ask me anything — which fish suits your table, how to cook it, what it costs and what delivery costs, or where your order has reached.',
             'Karibu. Mimi ni Babu Samaki. Niulize lolote — samaki gani anafaa meza yako, jinsi ya kumpika, bei yake na ya usafiri, au oda yako imefika wapi.');
  }
  var GREET = greetText();   /* reassigned when the language switch is used */

  function chipSet() {
    if (KIDS) return T(['What is a pweza?', 'Which fish is biggest?', 'Do sharks have bones?', 'What is a coral reef?'],
      ['Pweza ni nini?', 'Samaki gani mkubwa zaidi?', 'Papa ana miiba?', 'Matumbawe ni nini?']);
    if (/fishguide|\/fish\//.test(path)) return T(['How do I cook this?', 'Is it bony?', 'What goes with it?', 'Something cheaper?'],
      ['Nimpike vipi?', 'Ana miiba?', 'Nile na nini?', 'Kuna rahisi zaidi?']);
    if (/recipes/.test(path)) return T(['Can I use another fish?', 'How much for six people?', 'Where do I buy this?', 'How do I store it?'],
      ['Naweza kutumia samaki mwingine?', 'Kiasi gani kwa watu sita?', 'Ninunue wapi?', 'Nihifadhi vipi?']);
    return T(['Which fish has fewest bones?', 'What is good value?', 'How much is delivery?', 'Where is my order?'],
      ['Samaki gani ana miiba michache?', 'Bei nafuu ni ipi?', 'Usafiri ni bei gani?', 'Oda yangu iko wapi?']);
  }
  var CHIPS = chipSet();

  /* ---------- helpers ---------- */
  function norm(s) { return (' ' + s + ' ').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' '); }
  function money(n) { return Number(n).toLocaleString('en-KE'); }

  /* ---------- Swahili ---------- */
  var SWWORDS = [' samaki ', ' gani ', ' nini ', ' wapi ', ' ngapi ', ' bei ', ' nataka ',
    ' naomba ', ' mimi ', ' unaweza ', ' kuna ', ' hana ', ' miiba ', ' watu ', ' habari ',
    ' shikamoo ', ' asante ', ' tafadhali ', ' pesa ', ' leo ', ' nzuri ', ' kupika ',
    ' mnaleta ', ' naweza ', ' vipi ', ' ninahitaji ', ' mna ', ' kwa ', ' yangu ', ' bei '];
  /* ---------- which language is he being spoken to in? ----------
     One Swahili word is not enough: Kenyans code-switch constantly
     ("which samaki is good?" is an English question). Decisive words
     settle it alone; ordinary ones need two. */
  var SW_STRONG = ['nataka','ninahitaji','agiza','kuagiza','niagizie','nitumie','naomba','niambie','sitaki','tafadhali','kwa nini',
    'bei gani','ni gani','samaki gani','ngapi','vipi','unaweza','unauza','mnauza','nipike',
    'ninunue','nifanye','naweza','tuma','nisaidie','hujambo','shikamoo','mnauzaje',
    'habari za','habari ya','habari yako','asante','shukrani','kwaheri','marahaba','jambo',
    'mambo','niaje','usiku mwema','samahani','pole sana','tutaonana','nakushukuru',
    'weka','niwekee','ongeza','niongezee','niletee','nitumie','iko wapi','imefika','haijafika','nimelipa'];
  var SW_WEAK = ['samaki','kilo','bei','gani','wapi','nini','watoto','mtoto','mjamzito','mzima',
    'mbichi','miiba','mafuta','kupika','pika','kuchoma','choma','kaanga','kukaanga','mchuzi',
    'hifadhi','kuhifadhi','friji','barafu','asante','habari','karibu','sawa','ndiyo','hapana',
    'kuna','hakuna','hii','hiyo','yangu','yako','wewe','mimi','nzuri','rahisi','ghali','leo',
    'nyumbani','duka','pesa','malipo','kulipa','kuleta','usafiri','watu','wangapi','nyama'];

  function isSwahili(q) {
    var s = norm(q), n = 0;
    for (var i = 0; i < SW_STRONG.length; i++) if (s.indexOf(' ' + SW_STRONG[i]) > -1) return true;
    SW_WEAK.forEach(function (w) { if (s.indexOf(' ' + w + ' ') > -1) n++; });
    return n >= 2;
  }

  var LANG = 'en';
  try { LANG = localStorage.getItem('mf_babu_lang') || 'en'; } catch (e) {}
  /* the message wins over the switch: Swahili in, Swahili out */
  function langOf(q) { return isSwahili(q) ? 'sw' : LANG; }
  function T(en, sw) { return LANG === 'sw' && sw ? sw : en; }


  /* Questions he must never answer from the rulebook, however well they match.
     Places we do not serve, and terms that are not his to agree. */
  var HANDOFF = ['uganda', 'tanzania', 'rwanda', 'somalia', 'ethiopia', 'export to', 'ship abroad',
    'pay after', 'pay later', 'pay on delivery', 'cash on delivery', 'lipa nikipokea', 'credit', 'invoice', 'discount', 'cheaper price', 'negotiate',
    'partnership', 'job', 'employ', 'invest'];

  /* one mistyped or swapped character should not defeat him */
  function edit1(a, c) {
    if (a === c) return true;
    var la = a.length, lc = c.length;
    if (Math.abs(la - lc) > 1) return false;
    var i = 0, j = 0, diff = 0;
    while (i < la && j < lc) {
      if (a[i] === c[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (la === lc) {
        if (a[i + 1] === c[j] && a[i] === c[j + 1]) { i += 2; j += 2; }   // swapped pair
        else { i++; j++; }
      } else if (la > lc) i++;
      else j++;
    }
    if (i < la || j < lc) diff++;
    return diff <= 1;
  }

  function near(hay, kw) {
    var words = hay.split(' ');
    for (var i = 0; i < words.length; i++) {
      if (words[i].length >= 4 && edit1(words[i], kw)) return true;
    }
    return false;
  }

  function match(qRaw) {
    var q = norm(qRaw), best = null, bestScore = 0;
    for (var i = 0; i < HANDOFF.length; i++) {
      if (q.indexOf(' ' + HANDOFF[i]) > -1) return null;
    }
    KB.forEach(function (e) {
      var s = 0;
      e.k.forEach(function (kw) {
        if (kw.charAt(0) === '~') {                 /* Swahili verb stem */
          var st = kw.slice(1);
          if (q.split(' ').some(function (w) { return w.length > 2 && w.indexOf(st) > -1; })) s += st.length + 2;
          return;
        }
        if (q.indexOf(' ' + kw) > -1) { s += kw.length; return; }
        if (kw.length >= 5 && near(q, kw)) s += kw.length - 2;
      });
      if (s > bestScore) { bestScore = s; best = e; }
    });
    /* a bare one- or two-word question is a strong signal even when the word
       is short: 'una', 'tewa', 'pono' are whole questions on their own */
    var terse = q.trim().split(' ').length <= 2;
    if (bestScore >= 4 || (terse && bestScore >= 3)) return best;
    var freq = {};
    CAT.forEach(function (p) {
      var seen = {};
      norm(p.title).split(' ').forEach(function (w) {
        if (w.length > 3 && !seen[w]) { seen[w] = 1; freq[w] = (freq[w] || 0) + 1; }
      });
    });
    var hit = CAT.filter(function (p) {
      var t = norm(p.title + ' ' + (p.sub || ''));
      return t.split(' ').some(function (w) {
        /* a word in four or more titles ("fish", "prawns", "fillets") names no
           single product, so it must not answer on its own */
        /* a word absent from every title (the Swahili name in `sub`) is as
           distinctive as it gets, so treat a missing count as 1, not 0 */
        if (w.length < 3 || q.indexOf(' ' + w + ' ') === -1) return false;
        /* a word in four or more titles ("fish", "prawns", "fillets") names no
           single product. A word in no title at all is the Swahili name from
           `sub` -- as distinctive as it gets, so a missing count means 1. */
        if ((freq[w] || 1) >= 4) return false;
        /* three-letter names (una, kaa) are also ordinary Swahili words --
           "una samaki gani" means "what fish do you have". Only let those
           speak when the whole question is that word. */
        if (w.length === 3) return terse && !freq[w];
        return true;
      });
    });
    if (hit.length) {
      return { a: hit[0].title + (hit[0].sub ? ' — ' + hit[0].sub : '') + '.\n\n' + hit[0].desc, f: hit.slice(0, 3).map(function (p) { return p.slug; }) };
    }
    return null;
  }


  /* ---------- content: learned from the site's own index pages ---------- */
  var DOCS = null, docsPending = null;
  function loadDocs() {
    if (DOCS) return Promise.resolve(DOCS);
    if (docsPending) return docsPending;
    docsPending = Promise.all(
      [BASE + 'blog.html', BASE + 'recipes.html'].map(function (u) {
        return fetch(u).then(function (r) { return r.text(); }).catch(function () { return ''; });
      })
    ).then(function (pages) {
      var out = [];
      pages.forEach(function (html, i) {
        if (!html) return;
        var doc = new DOMParser().parseFromString(html, 'text/html');
        doc.querySelectorAll('.pcard').forEach(function (c) {
          var h = c.querySelector('h3'), p = c.querySelector('p');
          if (!h) return;
          out.push({
            title: h.textContent.trim(),
            blurb: p ? p.textContent.trim() : '',
            href: c.getAttribute('href'),
            kind: i === 0 ? 'story' : 'recipe'
          });
        });
      });
      DOCS = out;
      return out;
    });
    return docsPending;
  }


  /* ---------- the rest of his own house ----------
     He already reads the 42 product pages, the blog and recipe
     indexes. These are the pages he could not reach: the Ask page,
     the fish guide, wholesale, about, the ecosystem and the policies.
     Roughly 8,700 words, all written by us, all true. Loaded only
     when the rulebook comes up empty, then kept for the session. */
  var SITE_PAGES = [
    { u: 'ask.html',       label: 'Ask the fishmonger' },
    { u: 'fishguide.html', label: 'The fish guide' },
    { u: 'wholesale.html', label: 'Wholesale' },
    { u: 'about.html',     label: 'How we source' },
    { u: 'ecosystem.html', label: 'Our ecosystem' },
    { u: 'policies.html',  label: 'Policies & guarantee' },
    { u: 'shimoni.html',   label: 'Why Shimoni' }
  ];
  var SECTIONS = null, SECTIONS_LOADING = null, DF = {}, NSEC = 1;

  function loadSections() {
    if (SECTIONS) return Promise.resolve();
    if (SECTIONS_LOADING) return SECTIONS_LOADING;
    SECTIONS_LOADING = Promise.all(SITE_PAGES.map(function (p) {
      return fetch(BASE + p.u).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; });
    })).then(function (pages) {
      SECTIONS = [];
      pages.forEach(function (html, i) {
        if (!html) return;
        var page = SITE_PAGES[i], doc;
        try { doc = new DOMParser().parseFromString(html, 'text/html'); } catch (e) { return; }

        /* the Ask page: <div class="askq"><h2>Q</h2><div class="aska">A</div></div> */
        doc.querySelectorAll('.askq').forEach(function (d) {
          var h = d.querySelector('h2'), a = d.querySelector('.aska');
          if (!h || !a) return;
          var t = a.textContent.replace(/\s+/g, ' ').trim();
          if (t.length > 40) SECTIONS.push({ p: page, h: h.textContent.trim(), t: t.slice(0, 700) });
        });

        /* question-and-answer blocks: the policies */
        doc.querySelectorAll('details').forEach(function (d) {
          var s = d.querySelector('summary'), a = d.querySelector('.a') || d;
          if (!s) return;
          var t = a.textContent.replace(s.textContent, '').replace(/\s+/g, ' ').trim();
          if (t.length > 40) SECTIONS.push({ p: page, h: s.textContent.trim(), t: t.slice(0, 700) });
        });

        /* ordinary sections with a heading */
        doc.querySelectorAll('section, .psec').forEach(function (sec) {
          if (sec.querySelector('details') || sec.querySelector('.askq')) return;   /* already taken */
          var h = sec.querySelector('h2, h3');
          if (!h) return;
          var t = sec.textContent.replace(h.textContent, '').replace(/\s+/g, ' ').trim();
          if (t.length > 80) SECTIONS.push({ p: page, h: h.textContent.trim(), t: t.slice(0, 700) });
        });
      });
      /* how common is each word? "delivery" is everywhere, "refund" is not. */
      DF = {}; NSEC = SECTIONS.length || 1;
      SECTIONS.forEach(function (s) {
        var seen = {};
        norm(s.h + ' ' + s.t).split(' ').forEach(function (w) {
          if (w.length < 4 || seen[w]) return;
          seen[w] = 1; DF[w] = (DF[w] || 0) + 1;
        });
      });
    }).catch(function () { SECTIONS = []; });
    return SECTIONS_LOADING;
  }

  var STOP = { what:1, when:1, where:1, which:1, does:1, do:1, you:1, your:1, the:1, and:1, for:1,
    can:1, have:1, with:1, from:1, are:1, is:1, how:1, much:1, many:1, that:1, this:1, they:1, will:1, here:1, there:1, about:1, just:1, like:1, some:1, more:1,
    tell:1, know:1, want:1, need:1, please:1, also:1, been:1, than:1, then:1, them:1 };

  function matchSection(qRaw) {
    if (!SECTIONS || !SECTIONS.length) return null;
    var seen = {}, q = [];
    norm(qRaw).trim().split(' ').forEach(function (w) {
      if (w.length >= 4 && !STOP[w] && !seen[w]) { seen[w] = 1; q.push(w); }
    });
    if (!q.length) return null;

    var best = null, bestScore = 0, bestHead = 0, bestBody = 0;
    SECTIONS.forEach(function (s) {
      var head = norm(s.h), body = norm(s.t), score = 0, inHead = 0, inBody = 0;
      q.forEach(function (w) {
        var idf = Math.log(NSEC / (1 + (DF[w] || 0))) + 0.4;   /* rare words count for more */
        var k = idf * w.length;
        if (head.indexOf(' ' + w) > -1) { score += k * 3; inHead++; }
        else if (body.indexOf(' ' + w) > -1) {
          var c = body.split(' ' + w).length - 1;
          score += k * Math.min(c, 3); inBody++;
        }
      });
      if (score > bestScore) { bestScore = score; best = s; bestHead = inHead; bestBody = inBody; }
    });

    /* answer only when confident: the heading matched, or several distinct
       words did. Otherwise stay quiet and let the team take it. */
    var confident = (bestHead >= 1 && bestScore >= 14) || (bestBody >= 2 && bestScore >= 26);
    if (!best || !confident) return null;

    var body = best.t;
    if (body.length > 420) {
      var cut = body.slice(0, 420);
      var stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '));
      body = (stop > 180 ? cut.slice(0, stop + 1) : cut) + ' …';
    }
    var lead = (LANG === 'sw')
      ? 'Hili limeandikwa kwenye tovuti yetu (kwa Kiingereza):'
      : 'This is what our own page says.';
    return { a: lead + '\n\n' + best.h + '\n\n' + body, doc: { href: best.p.u, title: best.p.label } };
  }


  function matchDocs(qRaw) {
    if (!DOCS || !DOCS.length) return null;
    var q = norm(qRaw), best = null, bestScore = 0;
    DOCS.forEach(function (d) {
      var words = norm(d.title + ' ' + d.blurb).split(' ');
      var seen = {}, s = 0;
      words.forEach(function (w) {
        if (w.length < 4 || seen[w]) return;
        seen[w] = 1;
        if (q.indexOf(' ' + w + ' ') > -1) s += w.length;
      });
      if (s > bestScore) { bestScore = s; best = d; }
    });
    if (bestScore < 8) return null;
    return {
      a: (best.kind === 'recipe' ? 'There is a recipe for that.' : 'We wrote about that.')
        + '\n\n' + best.title + '\n\n' + best.blurb,
      doc: best
    };
  }




  /* ================= how he talks to people =================
     Before he knows anything about fish, he should know how to
     be greeted, thanked, doubted and complained to. An elder who
     answers "that one I cannot tell you" to "hello" is no elder. */

  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function hour(){ return new Date().getHours(); }
  function timeGreet(){
    var h = hour();
    if (h < 5)  return 'You are awake late, mwanangu.';
    if (h < 12) return 'Habari za asubuhi.';
    if (h < 16) return 'Habari za mchana.';
    if (h < 19) return 'Habari za jioni.';
    return 'Habari za usiku.';
  }

  var TALK = [
    { id:'shikamoo', k:['shikamoo','shikamo'], sw: function(){ return 'Marahaba, mwanangu.\n\nNi vizuri kusalimiwa vyema. Sasa — unataka kujua nini?'; },
      reply: function(){
        return 'Marahaba, mwanangu.\n\nIt is good to be greeted properly. Now — what do you want to know?'; } },

    { id:'greet', k:['hello','hallo','hi','hey','habari','jambo','mambo','sasa','salaam','salam',
        'good morning','good afternoon','good evening','niaje','vipi','hujambo','karibu'], sw: function(){ return timeGreetSw() + '\n\n' + pick([
          'Mimi ni Babu Samaki. Niulize kuhusu samaki — wa kununua, wa kupika, na kiasi unachohitaji.',
          'Karibu. Keti. Niulize lolote kuhusu bahari au kilicho juu ya barafu leo.',
          'Karibu. Nimekaa majini muda mrefu. Unahitaji nini?' ]); },
      reply: function(){
        return timeGreet() + '\n\n' + pick([
          'I am Babu Samaki. Ask me about fish — what to buy, how to cook it, how much you need.',
          'Karibu. Sit. Ask me anything about the sea or what is on the ice today.',
          'Karibu. I have been on this water a long time. What do you need?' ]); } },

    { id:'howareyou', k:['how are you','habari yako','u hali gani','how you doing','uko aje'], sw: function(){ return pick([
          'Mimi ni mzima. Bahari ilikuwa nzuri asubuhi hii.',
          'Nzuri tu. Magoti yangu yanalalamika, samaki hawalalamiki.',
          'Nipo, na kwa umri wangu hiyo yatosha.' ]) + '\n\nNa wewe je? Unapika nini?'; },
      reply: function(){
        return pick([
          'I am well. The sea was kind this morning.',
          'Well enough. My knees complain, the fish do not.',
          'I am here, and that is enough at my age.' ]) + '\n\nAnd you? What are you cooking?'; } },

    { id:'thanks', k:['thank','thanks','asante','shukran','shukrani','nashukuru','appreciate'], sw: function(){ return pick([ 'Karibu sana.', 'Karibu. Si kitu.', 'Karibu, mwanangu.' ])
          + '\n\nRudi tena ukinihitaji. Mimi siendi popote.' + (Math.random() < .45 ? methali('sw') : ''); },
      reply: function(){
        return pick([
          'Karibu sana.',
          'Karibu. It is nothing.',
          'Karibu, mwanangu.' ]) + '\n\nCome back when you need me. I do not go anywhere.' + (Math.random() < .45 ? methali('en') : ''); } },

    { id:'bye', k:['bye','goodbye','kwaheri','later','see you','tutaonana','baadaye','good night','usiku mwema'],
      sw: function(){ return pick([
          'Kwaheri. Mpike vizuri.',
          'Nenda salama. Na usimpike pweza kupita kiasi.',
          'Kwaheri, mwanangu. Bahari itakuwepo kesho pia.' ]) + (Math.random() < .45 ? methali('sw') : ''); },
      reply: function(){
        return pick([
          'Kwaheri. Cook it well.',
          'Nenda salama. And do not overcook the octopus.',
          'Kwaheri, mwanangu. The sea will still be here tomorrow.' ]) + (Math.random() < .45 ? methali('en') : ''); } },

    { id:'who', k:['who are you','what is your name','your name','who is babu','are you babu',
        'wewe ni nani','jina lako'], sw: function(){ return 'Wananiita Babu Samaki.\n\nNimetumia maisha yangu kwenye pwani hii. Sasa ninakaa hapa na kujibu maswali ili mtu asisubiri duka lifunguliwe.'; },
      reply: function(){
        return 'They call me Babu Samaki — Grandfather Fish.\n\nI have spent my life on this coast. Now I sit here and answer questions so nobody has to wait for the shop to open.'; } },

    { id:'real', k:['are you real','are you human','are you a robot','are you a bot','are you ai',
        'are you a person','ni mtu','wewe ni roboti','are you alive','chatbot'], sw: function(){ return 'Hapana, mwanangu. Mimi si mtu halisi.\n\nMimi ni kitu ambacho duka lilijenga ili kuwe na mtu wa kukujibu kila wakati — usiku, Jumapili, wakati mitumbwi iko baharini.\n\nLakini ninayokuambia kuhusu samaki ni ya kweli. Yanatoka kwa watu wanaofanya kazi hiyo, na nisipojua jambo, nitasema sijui badala ya kubuni.'; },
      reply: function(){
        return 'No, mwanangu. I am not a real man.\n\nI am something the shop built so that somebody is always here — at night, on a Sunday, when the boats are out.\n\nBut what I tell you about fish is true. It comes from people who do the work, and if I do not know a thing, I will say so rather than invent it.'; } },

    { id:'canyou', k:['what can you do','can you help','how do you work','what do you know',
        'unaweza nini','unajua nini','help me'], sw: function(){ return 'Ninawajua samaki wa pwani hii — nani ana miiba, nani anafaa motoni, nani ni mzuri kwa mtoto au kwa mama mjamzito.\n\nNinajua bei za kila kitu, na naweza kuweka kwenye kikapu chako ukiniambia kilo ngapi.\n\nNinajua mapishi na hadithi zilizo kwenye tovuti hii.\n\nNisiyoyajua — usafiri kwenda mahali ambapo hatujafika, au bei ambazo hatujakubaliana — nitawapa watu wa dukani.'; },
      reply: function(){
        return 'I know the fish on this coast — which has bones, which suits the fire, which is good for a child or a woman carrying one.\n\nI know what everything costs, and I can put it in your basket if you tell me how many kilos.\n\nI know the recipes and the stories on this site.\n\nWhat I do not know — delivery to a place we have not been, prices we have not agreed — I will hand to the people at the shop.'; } },

    { id:'compliment', k:['i love','nice site','beautiful site','good site','well done','you are helpful',
        'good job','impressive','poa','nzuri sana','safi','vizuri'], sw: function(){ return pick([
          'Asante. Waliojenga hii walifanya kazi kubwa.',
          'Asante, mwanangu. Mwambie mtu mwingine, hiyo ndiyo shukrani bora.',
          'Asante. Sasa — tuzungumze kuhusu samaki?' ]); },
      reply: function(){
        return pick([
          'Asante. The people who built this worked hard on it.',
          'Asante, mwanangu. Tell somebody else, that is the best thanks.',
          'Asante. Now — shall we talk about fish?' ]); } },

    { id:'complaint', k:['not happy','unhappy','disappointed','bad service','you are late','late delivery',
        'poor','terrible','awful','angry','complain','complaint','kulalamika','malalamiko','sijaridhika',
        'nimechelewa','never arrived','did not arrive','wrong order'], sw: function(){ return 'Samahani. Hilo halikupaswa kutokea.\n\nSiwezi kulirekebisha kutoka hapa — mimi najua samaki tu — lakini watu wa dukani wanaweza, na watafanya. Wapelekee picha moja na ueleze kilichokwenda vibaya.\n\nKama samaki hakuwa mzuri, watabadilisha au watarudisha pesa. Hawakuombi kurudisha samaki.'; },
      reply: function(){
        return 'I am sorry. That should not have happened.\n\nI cannot fix it from here — I only know fish — but the people at the shop can, and they will. Send them one photograph and what went wrong.\n\nIf the fish was not right, they replace it or refund it. They do not ask you to send it back.'; },
      wa: true },

    { id:'order', k:['where is my order','my order','track my order','order status','my delivery',
        'oda yangu','imefika wapi','when will it arrive','has it been sent','dispatched'], sw: function(){ return 'Unaweza kujionea mwenyewe.\n\nKwenye risiti yako ya WhatsApp kuna namba ya oda na msimbo wa kufuatilia. Weka zote mbili kwenye ukurasa wa kufuatilia, nao utakuambia samaki wako amefika wapi.\n\nUkurasa usipompata, watu wa dukani watajua.'; },
      reply: function(){
        return 'You can see it yourself.\n\nOn your WhatsApp receipt there is an order number and a tracking code. Put both on the tracking page and it will tell you where your fish has reached.\n\nIf the page cannot find it, the shop will know.'; },
      track: true },

    { id:'company', k:['who owns','who runs','about the company','about mombasafish','your company',
        'tell me about you','your story','how long have you','who started'], sw: function(){ return 'MombasaFish ni biashara ndogo iliyoko Mombasa. Samaki hutoka kwenye mitumbwi midogo ya Shimoni, wanunuliwa mchangani asubuhi ileile wanapofika.\n\nHilo ndilo wazo lote — hakuna madalali kati ya aliyemvua na atakayemla.\n\nKuna maelezo zaidi kwenye tovuti ukitaka.'; },
      reply: function(){
        return 'MombasaFish is a small business in Mombasa. The fish comes from the small boats at Shimoni, bought on the sand the same morning it lands.\n\nThat is the whole idea — no brokers between the man who caught it and the person who eats it.\n\nThere is a fuller telling on the site if you want it.'; },
      link: 'about.html', linkLabel: 'How we source →' },

    { id:'shimoni', k:['why shimoni','where is shimoni','about shimoni','pemba channel'], sw: function(){ return 'Kwa sababu ya mahali maji ya kina yalipo.\n\nHuko Shimoni, Mkondo wa Pemba hukaribia ufuo, kwa hivyo mtumbwi mdogo huweza kufika kwa samaki wa bahari kuu na kurudi siku hiyohiyo. Na ndani yake kuna matumbawe, majani ya baharini na mikoko — makazi matatu tofauti kwa samaki wa aina tatu.\n\nKuna ukurasa kuhusu hilo.'; },
      reply: function(){
        return 'Because of where the deep water sits.\n\nAt Shimoni the Pemba Channel comes close to shore, so a small boat can reach open-ocean fish and be home the same day. And inshore of it there is reef, seagrass and mangrove — three different homes for three different kinds of fish.\n\nThere is a page about it.'; },
      link: 'shimoni.html', linkLabel: 'Why Shimoni →' },

    { id:'ack', k:['ok','okay','sawa','sawa sawa','alright','fine','yes','yeah','ndiyo','no','hapana',
        'haha','hahaha','lol','hmm','cool','great','sure'], whole: true, sw: function(){ return pick([ 'Mm.', 'Sawa.', 'Ndiyo.', 'Haya.' ]) + ' ' + pick([
          'Niulize ukiwa tayari.', 'Nini kingine?', 'Nipo hapa.' ]); },
      reply: function(){
        return pick([ 'Mm.', 'Sawa.', 'Ndiyo.', 'Haya.' ]) + ' ' + pick([
          'Ask me when you are ready.',
          'What else?',
          'I am here.' ]); } },

    { id:'smalltalk', k:['weather','football','politics','news','joke','music','how is life','story ya'],
      sw: function(){ return 'Hilo liko nje ya maji yangu, mwanangu.\n\nNinajua samaki, bahari, na la kufanya na vyote viwili. Niulize mojawapo, utaniona wa manufaa.'; },
      reply: function(){
        return 'That one is outside my water, mwanangu.\n\nI know fish, the sea, and what to do with both. Ask me one of those and you will find me useful.'; } }
  ];

  /* A conversational opener attached to a real question should not
     swallow the question. Greet, then answer what was actually asked. */
  var GREETINGS_ONLY = /^(habari\s+(za|ya)\s+\w+|habari\s+yako|good\s+(morning|afternoon|evening)|shikamoo|hello|hallo|habari|jambo|mambo|niaje|salaam|salam|sasa|vipi|hey|hi)\b[\s,!.]*/i;

  function talkMatch(qRaw) {
    var q = norm(qRaw);
    var words = q.trim().split(' ').filter(Boolean).length;
    var best = null, bestScore = 0;
    TALK.forEach(function (t) {
      var s = 0;
      t.k.forEach(function (kw) {
        if (q.indexOf(' ' + kw + ' ') > -1) s += kw.length + 2;
        else if (q.indexOf(' ' + kw) > -1) s += kw.length;
      });
      if (s > bestScore) { bestScore = s; best = t; }
    });
    if (!best || bestScore < 2) return null;
    /* single common words — "no", "yes", "fine" — are only ever an
       acknowledgement when they are the entire message. Otherwise
       "which fish has no bones" gets answered with "Mm. What else?" */
    if (best.whole) {
      var bare = q.trim();
      var isWhole = best.k.some(function (kw) { return bare === kw; });
      if (!isWhole) return null;
    }
    /* long messages are questions with manners on the front, not chit-chat */
    if (words > 6 && best.id !== 'complaint' && best.id !== 'order' &&
        best.id !== 'real' && best.id !== 'who' && best.id !== 'company') return null;
    return best;
  }


  /* ============ methali — real Swahili proverbs, used sparingly ============ */
  var METHALI = [
    { sw:'Samaki mkunje angali mbichi.',            en:'Bend the fish while it is still fresh.' },
    { sw:'Haraka haraka haina baraka.',             en:'Hurry hurry has no blessing.' },
    { sw:'Mvumilivu hula mbivu.',                   en:'The patient one eats the ripe fruit.' },
    { sw:'Ukiona vyaelea, vimeundwa.',              en:'If you see things floating, they were built.' },
    { sw:'Maji ukiyavulia nguo huna budi kuyaoga.', en:'Once undressed for the water, you must bathe in it.' },
    { sw:'Penye nia ipo njia.',                     en:'Where there is will, there is a way.' }
  ];
  function methali(L) {
    var m = METHALI[Math.floor(Math.random() * METHALI.length)];
    return L === 'sw' ? '\n\n' + m.sw : '\n\n' + m.sw + '\n(' + m.en + ')';
  }

  /* ============ the monsoon — kaskazi and kusi ============ */
  function season() {
    var m = new Date().getMonth();                       /* 0 = Jan */
    if (m === 10 || m === 11 || m <= 2) return 'kaskazi';
    if (m === 3 || m === 4) return 'matlai';
    if (m >= 5 && m <= 7) return 'kusi';
    return 'kusi-end';
  }
  var SEASON_RE = /\b(season|monsoon|this month|right now|what.{0,4}(good|best) (today|now|this)|kaskazi|kusi|msimu|wakati gani|mwezi huu|leo kuna nini|sasa hivi)\b/i;
  function seasonAnswer(L) {
    var s = season();
    var T2 = {
      kaskazi: { en:'We are in kaskazi — the north-east monsoon, November to March.\n\nThe sea lies flat, the small boats go out most days, and the big pelagics come within reach. This is when nguru and jodari are at their best, and when sailfish and sulisuli are landed.\n\nIt is the easiest season to buy well. Take the big fish now.',
                 sw:'Tuko kwenye kaskazi — pepo za kaskazi mashariki, Novemba hadi Machi.\n\nBahari iko shwari, mitumbwi hutoka karibu kila siku, na samaki wa bahari kuu hufikika. Huu ndio wakati wa nguru na jodari, na ndipo sulisuli hupatikana.\n\nNi msimu rahisi wa kununua vizuri. Chukua wakubwa sasa.' },
      matlai:  { en:'We are between the winds — matlai, the turn from kaskazi into kusi.\n\nThe sea is deciding what it wants to do. Some days the boats go far, some days they stay inshore. Reef fish are the safer bet: changu, tewa, pono.\n\nIf you want nguru, take it now. It gets harder from here.',
                 sw:'Tuko kati ya pepo — matlai, mabadiliko kutoka kaskazi kwenda kusi.\n\nBahari bado inaamua. Siku nyingine mitumbwi huenda mbali, siku nyingine hukaa karibu. Samaki wa miamba ndio salama zaidi: changu, tewa, pono.\n\nUkitaka nguru, mchukue sasa. Kuanzia hapa inakuwa vigumu.' },
      kusi:    { en:'We are deep in kusi — the south-east monsoon, and the roughest of it.\n\nThe wind is up, the small boats lose days, and reaching the deep water is hard work. So I would not promise you swordfish this week.\n\nWhat is steady now is the reef: changu, tewa, pono, tafi. And the small oily fish, which are cheap and never fail.',
                 sw:'Tuko ndani kabisa ya kusi — pepo za kusi mashariki, na ndio kali zaidi.\n\nUpepo ni mkali, mitumbwi hupoteza siku, na kufika kwenye kina ni kazi. Kwa hivyo sitakuahidi samaki upanga wiki hii.\n\nWa kutegemea sasa ni wa miamba: changu, tewa, pono, tafi. Na wale wadogo wenye mafuta, ambao ni rahisi na hawakosekani.' },
      'kusi-end': { en:'Kusi is easing — September into October, the wind dropping off.\n\nThe boats are getting their days back and the deep water is opening up again. Reef fish are still the reliable buy, but nguru and jodari start returning.\n\nBy November the sea lies flat and everything is on the table.',
                 sw:'Kusi inapungua — Septemba kuelekea Oktoba, upepo unatulia.\n\nMitumbwi inarudisha siku zake na kina kinaanza kufikika tena. Samaki wa miamba bado ndio wa kutegemea, lakini nguru na jodari wanaanza kurudi.\n\nIfikapo Novemba bahari hulala na kila kitu kinapatikana.' }
    }[s];
    return L === 'sw' ? T2.sw : T2.en;
  }

  /* ============ budget basket — "nina 2000, nipe nini?" ============ */
  var MONEY_CUE = /\b(nina|niko na|i have|i've got|ive got|budget|bajeti|bob|ksh|kes|shillings?|shilingi|pesa|elfu|worth of|kwa)\b/i;
  var ELFU = { moja:1, mbili:2, tatu:3, nne:4, tano:5, sita:6, saba:7, nane:8, tisa:9, kumi:10 };
  function parseBudget(q) {
    var s = norm(String(q).replace(/,(?=\d)/g, ''));   /* 2,500 must not become 2 500 */
    if (!MONEY_CUE.test(s)) return 0;
    var e = s.match(/elfu\s+(\w+)/);
    if (e && ELFU[e[1]]) return ELFU[e[1]] * 1000;
    var d = s.match(/(\d[\d,]{2,6})/);
    if (!d) return 0;
    var n = parseFloat(d[1].replace(/,/g, ''));
    if (/\belfu\b/.test(s) && n <= 20) n *= 1000;
    return (n >= 400 && n <= 200000) ? n : 0;
  }
  function bySlug(sl) { return CAT.filter(function (x) { return x.slug === sl; })[0]; }
  function budgetBasket(B, L) {
    /* variety beats volume: one reef fish, one small oily, one treat */
    var groups = [
      ['changu', 'tewa', 'pono', 'red-snapper'],
      ['simusimu', 'una', 'uwono'],
      ['pweza', 'ngisi', 'prawns-tiger', 'kaa'],
      ['nguru', 'jodari']
    ];
    var pick = [], spent = 0;
    groups.forEach(function (g) {
      for (var i = 0; i < g.length; i++) {
        var p = bySlug(g[i]);
        if (p && p.unit === 'kg' && spent + p.price <= B * 0.92) { pick.push({ p: p, kg: 1 }); spent += p.price; return; }
      }
    });
    if (!pick.length) {                                  /* small budget: cheapest single item */
      var cheap = CAT.filter(function (p) { return p.unit === 'kg' && p.price <= B; })
                     .sort(function (a, c) { return a.price - c.price; })[0];
      if (!cheap) return null;
      pick.push({ p: cheap, kg: Math.max(0.5, Math.floor((B / cheap.price) * 2) / 2) });
      spent = cheap.price * pick[0].kg;
    }
    /* spend the remainder evenly, and never pile 20 kg of sardines on one man */
    var CAPKG = 4, idx = 0, guard = 0;
    while (guard++ < 200) {
      var added = false;
      for (var i = 0; i < pick.length; i++) {
        var it = pick[(idx + i) % pick.length];
        if (it.kg + 0.5 <= CAPKG && spent + it.p.price / 2 <= B) {
          it.kg += 0.5; spent += it.p.price / 2; idx = (idx + i + 1) % pick.length; added = true; break;
        }
      }
      if (!added && pick.length < 7) {          /* money left over buys variety, not bulk */
        var extra = CAT.filter(function (p) {
          return p.unit === 'kg' && spent + p.price <= B &&
                 p.slug !== 'salmon' &&                       /* imported — he will not push it */
                 /Whole Fish|Fillets|Prawns|Shellfish/i.test(p.cat) &&
                 !pick.some(function (x) { return x.p.slug === p.slug; });
        }).sort(function (a, c) { return c.price - a.price; })[0];
        if (extra) { pick.push({ p: extra, kg: 1 }); spent += extra.price; added = true; }
      }
      if (!added) break;
    }
    var left = B - spent;
    var rows = pick.map(function (it) {
      var line = it.p.title + (it.p.sub ? ' (' + it.p.sub + ')' : '');
      return { line: line, kg: it.kg, cost: it.p.price * it.kg, p: it.p };
    });
    return { rows: rows, spent: spent, left: left, pick: pick };
  }

  /* ============ cart adviser ============ */
  var COAST = /mombasa|kilifi|kwale|lamu|tana river|taita/i;
  var CART_RE = /\b(check|review|look at|see)\s+(my\s+)?(cart|basket|kikapu)|kikapu changu|nimesahau|am i missing|anything missing|is my (cart|order) ok/i;
  function cartAdvice(L) {
    var d = readCart(), q = d.q || {}, names = Object.keys(q);
    if (!names.length) return L === 'sw'
      ? 'Kikapu chako ni tupu bado.\n\nNiambie unapika nini, au bajeti yako, nami nitakujazia.'
      : 'Your basket is empty.\n\nTell me what you are cooking, or what you have to spend, and I will fill it.';
    var kg = 0, val = 0, shell = false, prawn = false;
    names.forEach(function (n) {
      var p = CAT.filter(function (x) { return x.name === n; })[0];
      if (!p) return;
      if (p.unit === 'kg') kg += q[n];
      val += p.price * q[n];
      if (/Shellfish|pweza|ngisi|kaa|lobster|clam/i.test(p.cat + ' ' + p.slug)) shell = true;
      if (/Prawn/i.test(p.cat)) prawn = true;
    });
    var out = [], notes = [];
    out.push(L === 'sw'
      ? 'Kwenye kikapu: vitu ' + names.length + ', karibu kilo ' + kg + ', jumla KES ' + val.toLocaleString() + '.'
      : 'In your basket: ' + names.length + ' item' + (names.length > 1 ? 's' : '') + ', about ' + kg + ' kg, KES ' + val.toLocaleString() + '.');
    var far = d.county && !COAST.test(d.county);
    if (far && d.noBox) notes.push(L === 'sw'
      ? 'Unatuma ' + d.county + ' bila kikapu cha barafu. Hiyo ni safari ndefu — bila barafu iliyofungwa, samaki hafiki akiwa mzima. Ningeongeza kikapu.'
      : 'This is going to ' + d.county + ' with no cooler box. That is a long road — without sealed ice the fish will not arrive as it left. I would add the box.');
    if (!d.county) notes.push(L === 'sw'
      ? 'Hujachagua kaunti bado. Ichague ili tujue usafiri na ukubwa wa kikapu.'
      : 'You have not picked a county yet. Choose it so we can size the box and quote the transport.');
    if (shell) notes.push(L === 'sw'
      ? 'Una samakigamba humo. Wapike siku wanayofika — hawasubiri kama samaki wa kawaida.'
      : 'You have shellfish in there. Cook it the day it arrives — it does not keep like fin fish.');
    if (prawn && d.prep && /peel/i.test(d.prep)) notes.push(L === 'sw'
      ? 'Umechagua kumenya kamba. Kumbuka: gamba na kichwa ni karibu asilimia arobaini ya uzito.'
      : 'You chose peeled prawns. Remember shell and head are about forty per cent of the weight.');
    if (kg >= 5 && kg <= 20) notes.push(L === 'sw'
      ? 'Kwa kilo ' + kg + ', kikapu cha kilo ' + (kg <= 10 ? 10 : 20) + ' ndicho kinachofaa.'
      : 'At ' + kg + ' kg, the ' + (kg <= 10 ? 10 : 20) + ' kg cooler is the right size.');
    if (!notes.length) notes.push(L === 'sw' ? 'Inaonekana sawa kwangu.' : 'It looks right to me.');
    return out.concat(notes).join('\n\n');
  }


  /* ============ what to take instead ============ */
  var ALT = {
    nguru:['jodari','kolekole','tengesi'], jodari:['nguru','sulisuli','sulisuli-kipanga'],
    'sulisuli':['nguru','jodari','kolekole'], 'sulisuli-kipanga':['nguru','jodari','kolekole'],
    tengesi:['kolekole','nguru','changu'],
    changu:['tewa','red-snapper','kolekole'], tewa:['changu','pono','red-snapper'],
    pono:['tewa','tafi','changu'], tafi:['mkizi','pono','tewa'],
    kolekole:['tengesi','changu','nguru'], 'red-snapper':['changu','tewa','kolekole'],
    mkizi:['tafi','una','pono'],
    mkundaji:['changu','tafi','pono'], songoro:['changu','kolekole','tewa'],
    papa:['red-snapper-fillets','tilapia-fillets','pono'],
    simusimu:['una','uwono'], una:['mkizi','simusimu','uwono'], uwono:['simusimu','una'],
    salmon:['una','jodari','nguru'],
    pweza:['ngisi','kaa'], ngisi:['pweza','prawns-tiger'],
    kaa:['lobster','pweza','prawns-jumbo'], lobster:['kaa','prawns-jumbo','prawns-king'],
    'prawns-tiger':['prawns-king','prawns-s1','ngisi'], 'prawns-king':['prawns-tiger','prawns-jumbo'],
    'prawns-jumbo':['prawns-king','lobster'], 'prawns-s1':['prawns-tiger','prawns-s2'],
    'tilapia-fillets':['white-snapper-fillets','red-snapper-fillets','pono'],
    'red-snapper-fillets':['white-snapper-fillets','tilapia-fillets'],
    'white-snapper-fillets':['red-snapper-fillets','tilapia-fillets']
  };
  var FIRM = ['nguru','jodari','sulisuli','sulisuli-kipanga','kolekole','papa','tengesi'];
  var SOFT = ['pono','tafi','tewa'];
  var SUB_RE = /\b(instead of|in place of|alternative|substitute|replace|what else|something else|other than|apart from)\b|badala ya|mbadala|hakuna|hamna|mmeisha|umeisha|nitumie nini|nichukue nini|kama sipati/i;

  function subAnswer(p, q, L) {
    var list = (ALT[p.slug] || []).map(bySlug).filter(Boolean);
    if (!list.length) return null;
    var nm = function (x) { return (x.sub && x.sub.length < 20 ? x.sub : x.title); };
    var head = L === 'sw'
      ? (nm(p) + ' hayupo? Haya, hawa ndio ninaokupendekeza:')
      : ('No ' + nm(p) + '? Then these are the ones I would take:');
    var body = list.map(function (x, i) {
      var tag = L === 'sw'
        ? (i === 0 ? 'karibu sawa kabisa' : i === 1 ? 'mzuri pia' : 'kama huyo hayupo')
        : (i === 0 ? 'closest of all' : i === 1 ? 'also good' : 'if that one is gone');
      return '· ' + nm(x) + ' — KES ' + x.price + '/' + x.unit + ' — ' + tag;
    }).join('\n');
    var warn = '';
    if (FIRM.indexOf(p.slug) > -1) warn = L === 'sw'
      ? '\n\nUsichukue pono wala tafi badala yake. Ni walaini — watavunjika motoni na kupotea kwenye wali.'
      : '\n\nDo not take pono or tafi in his place. They are soft — they break on the fire and vanish into rice.';
    else if (SOFT.indexOf(p.slug) > -1) warn = L === 'sw'
      ? '\n\nHawa wote ni wapole. Ukiwapika, usiwageuze mara nyingi.'
      : '\n\nThese are all gentle fish. Once they are in the pan, turn them once and no more.';
    return { text: head + '\n\n' + body + warn, f: list.slice(0, 3).map(function (x) { return x.slug; }) };
  }

  /* ============ how to tell a fresh fish ============ */
  var FRESH_RE = /\b(how (do|can|will) i (know|tell|check)|how to tell|is it (really )?fresh|freshness|check(ing)? (if|the fish)|spot a (bad|fresh)|gone off|off fish)\b|najuaje|nitajuaje|nitajuaje kama|kujua kama.*mbichi|ni mbichi kweli|jinsi ya kujua/i;
  function freshAnswer(L) {
    return L === 'sw'
      ? 'Tumia macho, kisha kidole, kisha pua. Kwa mpangilio huo.\n\nMacho: yawe angavu na yamejaa. Yakiwa na ukungu au yamezama — ni siku, si masaa.\n\nMashavu: inua kifuniko. Yawe mekundu kama damu mpya. Yakiwa ya kahawia au kijivu — mwache.\n\nNyama: ibonyeze. Irudi mahali pake. Kidole chako kikiacha shimo, amezeeka.\n\nHarufu: ya bahari. Kamwe si ya amonia. Harufu kali ndiyo ishara ya kwanza ya kweli.\n\nMagamba yashikane, si yanayoanguka. Na mkia usiwe umekauka.\n\nFanya hivi kwa samaki wangu pia. Ninapendelea ukague.'
      : 'Use your eyes, then your finger, then your nose. In that order.\n\nEyes: clear and full. Cloudy or sunken means days, not hours.\n\nGills: lift the flap. Red like fresh blood. Brown or grey — leave it.\n\nFlesh: press it. It should come back. If your finger leaves a hole, it is old.\n\nSmell: the sea, and nothing more. Never ammonia. The nose is the first honest witness.\n\nScales should hold on, not fall off in your hand. The tail should not be dried out.\n\nDo this to my fish too. I would rather you checked.';
  }

  /* ============ when the cooking goes wrong ============ */
  var TROUBLE = [
    { re:/\b(dry|dried out|tough|chewy|like cardboard)\b|kavu|imekauka|ngumu/i, not:/octopus|pweza|ngisi|squid/i,
      en:'You cooked it too long. Almost always that.\n\nFish is done when the flesh turns from clear to white and just parts when you push it. That is it. Another two minutes and you have lost it.\n\nTake it off the heat while it still looks a moment underdone — it keeps cooking on the plate.\n\nAnd lean fish punishes you faster. Changu and tewa have little fat to protect them. Oily fish like jodari forgive more.',
      sw:'Umempika muda mrefu kupita kiasi. Karibu daima ni hilo.\n\nSamaki huiva nyama yake inapobadilika kutoka rangi ya uwazi kuwa nyeupe, na kutengana kidogo ukiisukuma. Basi. Dakika mbili zaidi na umempoteza.\n\nMtoe motoni akiwa bado anaonekana kama hajaiva kabisa — huendelea kuiva sahanini.\n\nNa samaki asiye na mafuta huadhibu haraka. Changu na tewa hawana mafuta ya kuwalinda. Wenye mafuta kama jodari husamehe zaidi.' },
    { re:/\b(rubber|rubbery|bouncy|like a tyre)\b|mpira/i,
      en:'Then it is octopus, and you stopped in the middle.\n\nThere are only two ways: three or four minutes over fierce heat, or forty-five to sixty minutes at a gentle simmer. Anywhere between those is rubber.\n\nFreeze him before you cook him. The ice breaks the fibres, and a frozen octopus comes out softer than a fresh one. People never believe me on this.',
      sw:'Basi huyo ni pweza, na ulisimama katikati.\n\nKuna njia mbili tu: dakika tatu au nne kwa moto mkali, au dakika arobaini na tano hadi sitini kwa moto wa taratibu. Kati ya hizo ni mpira.\n\nMgandishe kabla ya kumpika. Barafu huvunja nyuzi, na pweza aliyegandishwa hutoka laini kuliko mbichi. Watu hawaniamini kwa hili.' },
    { re:/\b(fell apart|fall apart|falls apart|falling apart|broke|breaking|crumbl|disintegrat)\b|imevunjika|inavunjika|imesambaratika/i,
      en:'Three reasons, and it is usually the first.\n\nYou turned it too early. Fish lets go of the pan by itself when it is ready. If it sticks, it is not ready — wait.\n\nOr the pan was not hot when the fish went in.\n\nOr you chose a soft fish for a hard job. Pono and tafi break easily. For frying and turning, take changu.',
      sw:'Sababu tatu, na mara nyingi ni ya kwanza.\n\nUlimgeuza mapema mno. Samaki hujiachia mwenyewe kutoka kwenye sufuria akiwa tayari. Akishikamana, bado hajawa tayari — subiri.\n\nAu sufuria haikuwa moto samaki alipoingia.\n\nAu ulimchagua samaki mlaini kwa kazi ngumu. Pono na tafi huvunjika kwa urahisi. Kwa kukaanga na kugeuza, chukua changu.' },
    { re:/\b(stuck|sticking|sticks to the pan|glued)\b|imeshikamana|inashikamana/i,
      en:'The pan was not hot enough, or the fish was wet, or both.\n\nDry the fish with a cloth first. Water is the enemy — it steams instead of searing.\n\nHeat the pan until the oil shimmers, then put the fish in and leave it alone. Do not touch it. It will release itself.',
      sw:'Sufuria haikuwa moto wa kutosha, au samaki alikuwa na maji, au vyote viwili.\n\nMkaushe samaki kwa kitambaa kwanza. Maji ndio adui — hufanya achemke badala ya kukaangika.\n\nPasha sufuria mpaka mafuta yametetemeka, kisha mtie samaki na umwache. Usimguse. Atajiachia mwenyewe.' },
    { re:/\b(smell|smells|stink|stinks|ammonia|fishy)\b|harufu|inanuka/i,
      en:'If it smells of ammonia, do not cook it and do not eat it. That fish is finished. If it came from us, send a photograph the same day.\n\nIf it is only strong and fishy, that is often the blood line along the bone. Cut it out. A rinse in water with lime or a little vinegar helps too.\n\nAnd never leave fish sitting in its own melted ice water.',
      sw:'Ikiwa ananuka amonia, usimpike wala usimle. Samaki huyo amekwisha. Kama alitoka kwetu, tuma picha siku hiyohiyo.\n\nIkiwa ni harufu kali tu ya samaki, mara nyingi ni mstari wa damu ulio kando ya mfupa. Ukate. Kumsuuza kwa maji yenye ndimu au siki kidogo pia husaidia.\n\nNa kamwe usimwache samaki amekaa ndani ya maji ya barafu iliyoyeyuka.' },
    { re:/\b(bland|no taste|tasteless|no flavour|no flavor)\b|haina ladha|haina chumvi/i,
      en:'You salted it too late.\n\nSalt the fish and let it sit twenty minutes before it meets the heat. It needs time to travel inward. Salt at the pan only seasons the outside.\n\nScore the sides three times so salt, lime and spice reach the middle. That is what the cuts are for — not decoration.',
      sw:'Ulimtia chumvi kuchelewa.\n\nMtie chumvi na umwache dakika ishirini kabla hajakutana na moto. Chumvi inahitaji muda kuingia ndani. Chumvi ya sufurani hukolea nje tu.\n\nMkate pembeni mara tatu ili chumvi, ndimu na viungo vifike katikati. Ndiyo maana ya mikato hiyo — si mapambo.' },
    { re:/\b(raw inside|not cooked|undercooked|still cold)\b|mbichi ndani|hajaiva/i,
      en:'The heat was too high and the fish too thick. The outside burned before the middle woke up.\n\nDrop the heat and give it time. Or cut thinner steaks.\n\nFor a whole fish, the test is the thickest part behind the head. When a knife goes in there with no resistance and comes out warm, it is done.',
      sw:'Moto ulikuwa mkali mno na samaki mnene mno. Nje kuliungua kabla ndani hakujaamka.\n\nPunguza moto na umpe muda. Au kata vipande vyembamba zaidi.\n\nKwa samaki mzima, kipimo ni sehemu nene nyuma ya kichwa. Kisu kikiingia hapo bila pingamizi na kikatoka kikiwa na joto, ameiva.' }
  ];
  var TROUBLE_RE = /\b(went wrong|came out|turned out|why (is|did|was) (my|the) (fish|it)|my fish|problem|mistake)\b|samaki wangu|nilipika|imekuwa|kwa nini/i;
  function troubleAnswer(q, L) {
    for (var i = 0; i < TROUBLE.length; i++) {
      var t = TROUBLE[i];
      if (t.re.test(q) && !(t.not && t.not.test(q))) return L === 'sw' ? t.sw : t.en;
    }
    return null;
  }

  /* ============ nothing is wasted ============ */
  var WASTE_RE = /\b(fish head|heads|the head|bones|frame|carcass|shells|scraps|leftover|left over|fish stock|fish broth|throw away|throwing away|waste)\b|kichwa|vichwa|mifupa|maganda|mabaki|supu|mchuzi wa kichwa|kutupa/i;
  /* "which fish has no bones" must never reach the soup answer */
  var NOT_WASTE = /\b(no|few|fewest|without|any|less|least)\s+(bones|bone)\b|hana (miiba|mifupa)|bila (miiba|mifupa)|hakuna miiba|\b(dog|dogs|puppy|cat|cats|kitten|pet|mbwa|paka)\b/i;
  function wasteAnswer(L) {
    return L === 'sw'
      ? 'Unatupa sehemu bora?\n\nKichwa na mifupa hutengeneza supu inayotengeneza mchuzi. Maji baridi yafunike mifupa, kitunguu, nyanya moja, tangawizi. Dakika ishirini tu — zaidi ya hapo inakuwa chungu.\n\nMaganda ya kamba vivyo hivyo. Yakaange kwenye sufuria kavu kwanza mpaka yabadilike rangi, kisha tia maji. Hapo ndipo ladha ya bahari inapoishi.\n\nNa kichwa cha samaki mkubwa — nguru au tewa — kina nyama mashavuni na nyuma ya macho. Wavuvi hula hiyo kwanza. Kuna sababu.'
      : 'You are throwing away the best part?\n\nThe head and the frame make the stock that makes the sauce. Cold water to cover the bones, an onion, one tomato, ginger. Twenty minutes only — longer and it turns bitter.\n\nPrawn shells the same. Dry-fry them in the pan first until they change colour, then add the water. That is where the flavour of the sea lives.\n\nAnd the head of a big fish — nguru or tewa — has meat in the cheeks and behind the eye. Fishermen eat that first. There is a reason for it.';
  }


  /* ---------- the ready-made boxes, read from the shop page ----------
     Hard-coding these went stale the day a price moved. He now reads
     catalogue.html, so adding or repricing a box needs no change here. */
  var BOXES = null, BOXES_LOADING = null, COOLERS = [], SHELF = null;
  function loadBoxes() {
    if (BOXES) return Promise.resolve();
    if (BOXES_LOADING) return BOXES_LOADING;
    BOXES_LOADING = fetch(BASE + 'catalogue.html')
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (html) {
        BOXES = [];
        if (!html) return;
        var doc;
        try { doc = new DOMParser().parseFromString(html, 'text/html'); } catch (e) { return; }
        /* the cooler boxes, for delivery answers: size in kg and price */
        COOLERS = [];
        doc.querySelectorAll('.card[data-box]').forEach(function (c) {
          COOLERS.push({ kg: +c.getAttribute('data-box'), kes: +c.getAttribute('data-price'), name: c.getAttribute('data-name') });
        });
        /* every line on the Shop page, as the basket names it: price, unit, weight (boxes), cooler size */
        SHELF = {};
        doc.querySelectorAll('.card[data-name]').forEach(function (c) {
          SHELF[c.getAttribute('data-name')] = { price: +c.getAttribute('data-price') || 0, unit: c.getAttribute('data-unit') || 'kg',
            weight: parseFloat(c.getAttribute('data-weight') || '0') || 0, box: parseFloat(c.getAttribute('data-box') || '0') || 0 };
        });
        COOLERS.sort(function (a, z) { return a.kg - z.kg; });
        doc.querySelectorAll('.bcard').forEach(function (c) {
          var h = c.querySelector('h3'), now = c.querySelector('.now'), save = c.querySelector('.save');
          if (!h || !now) return;
          var meta = [];
          c.querySelectorAll('.bmeta i').forEach(function (i) { meta.push(i.textContent.trim()); });
          var items = [];
          c.querySelectorAll('.blist li').forEach(function (li) {
            items.push(li.textContent.replace(/\s+/g, ' ').trim());
          });
          /* the box's own cart line, so he can put the whole box in the basket */
          var cc = c.querySelector('.card[data-name]'), im = c.querySelector('.bimgs img');
          BOXES.push({
            name: h.textContent.replace(/\s+/g, ' ').trim(),
            now: now.textContent.replace(/[^0-9,]/g, ''),
            save: save ? save.textContent.replace(/[^0-9,]/g, '') : '',
            meta: meta, items: items,
            sw: (c.querySelector('.bsw') || {}).textContent || '',
            cart: cc ? cc.getAttribute('data-name') : '',
            price: cc ? +cc.getAttribute('data-price') : 0,
            img: im ? im.getAttribute('src') : ''
          });
        });
        BOXES.sort(function (a, z) {
          return parseInt(a.now.replace(/,/g, ''), 10) - parseInt(z.now.replace(/,/g, ''), 10);
        });
      }).catch(function () { BOXES = []; });
    return BOXES_LOADING;
  }

  var BOX_RE = /\bbox(es)?\b|ready.?made|bundle|combo|kisanduku|visanduku|sanduku|pakiti/i;
  /* "do I need a cooler box?" is about ice, not about the ready-made boxes */
  var COOLER_RE = /cooler|cool ?box|ice ?box|\bfoam\b|\beps\b|barafu|insulat|kibaridi/i;
  function isBoxQ(q) { return BOX_RE.test(q) && !COOLER_RE.test(q); }

  function boxAnswer(L) {
    if (!BOXES || !BOXES.length) return null;
    var lead = (L === 'sw')
      ? 'Kuna visanduku ' + BOXES.length + ' vilivyotayarishwa. Kila kimoja ni rahisi kuliko kununua vitu vilevile mmoja mmoja:'
      : 'There are ' + BOXES.length + ' ready-made boxes. Every one costs less than buying the same seafood separately:';
    var lines = BOXES.map(function (x) {
      return '· ' + x.name + ' — KES ' + x.now + (x.save ? ' (save ' + x.save + ')' : '')
           + (x.meta.length ? ' — ' + x.meta.slice(0, 2).join(', ') : '');
    }).join('\n');
    var tail = (L === 'sw')
      ? '\n\nNiambie unapika kwa watu wangapi, nami nitakuambia kipi kinakufaa.'
      : '\n\nTell me how many people you are cooking for and I will tell you which one fits.';
    return { a: lead + '\n\n' + lines + tail, boxes: true };
  }

  /* ---------- subject: what "it" refers to ---------- */
  var LAST = null;
  function pageSlug() {
    var m = path.match(/\/fish\/([a-z0-9-]+)/);
    return m ? m[1] : null;
  }
  function subject(q) {
    var p = findProduct(q);
    if (p) { LAST = p; return p; }
    if (!/\b(it|this|that|hii|hiyo|huyu|yeye)\b/i.test(q) && !/^(how|what|is|can|does)\b/i.test(q)) return null;
    var s = pageSlug();
    if (s) { var pp = CAT.filter(function (x) { return x.slug === s; })[0]; if (pp) return pp; }
    return LAST;
  }

  /* ---------- deep answers, read from the product's own page ---------- */
  var PAGES = {};
  /* was also called SECTIONS, which silently replaced the site sections
     declared above: the "read the rest of his own house" fallback never loaded */
  var FISH_SECTIONS = [
    { re: /cook|pika|kupika|prepare|recipe for it|how do i/i, h: 'How to cook it' },
    { re: /store|storage|keep|fridge|freeze|hifadhi|how long/i, h: 'Storage & shelf life' },
    { re: /nutrition|health|calorie|protein|omega|afya|good for/i, h: 'Nutrition & health' }
  ];
  function loadFishPage(slug) {
    if (PAGES[slug]) return Promise.resolve(PAGES[slug]);
    return fetch(BASE + 'fish/' + slug + '.html')
      .then(function (r) { return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var out = {};
        doc.querySelectorAll('section.psec').forEach(function (sec) {
          var h = sec.querySelector('h2');
          if (!h) return;
          var ps = [];
          sec.querySelectorAll('p').forEach(function (p) {
            if (p.className.indexOf('fine2') > -1) return;
            var t = p.textContent.trim();
            if (t) ps.push(t);
          });
          if (ps.length) out[h.textContent.trim()] = ps.slice(0, 2).join('\n\n');
        });
        PAGES[slug] = out;
        return out;
      })
      .catch(function () { PAGES[slug] = {}; return {}; });
  }
  function deepIntent(q) {
    var p = subject(q);
    if (!p) return null;
    var want = null;
    for (var i = 0; i < FISH_SECTIONS.length; i++) { if (FISH_SECTIONS[i].re.test(q)) { want = FISH_SECTIONS[i].h; break; } }
    if (!want) return null;
    return { slug: p.slug, product: p, heading: want };
  }

  /* ---------- cart: he can put things in it, and do the arithmetic ---------- */
  var STORE = 'mf_cart_v1';
  var NUMW = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10,
    a:1, an:1, half:0.5,
    moja:1, mbili:2, tatu:3, nne:4, tano:5, sita:6, saba:7, nane:8, tisa:9, kumi:10 };

  function parseQty(q) {
    var s = norm(q);
    /* digits from the raw text: norm() turns "2.5" into "2 5" */
    var d = String(q).toLowerCase().match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kgs)?/);
    if (d) return parseFloat(d[1]);
    for (var w in NUMW) { if (s.indexOf(' ' + w + ' ') > -1) return NUMW[w]; }
    return null;
  }
  /* a quantity with its unit: "2 kg", "kilo 3", "kilo mbili", "two kilos" */
  var UNIT_QTY = /\d+(?:\.\d+)?\s*(kg|kgs|kilo|kilos|kilogram)\b|\b(kilo|kg)\s*(ya\s+|za\s+)?\d|\bkilo\s+(moja|mbili|tatu|nne|tano|sita|saba|nane|tisa|kumi)\b|\b(one|two|three|four|five|six|seven|eight|nine|ten|a|half a)\s+(kg|kgs|kilo|kilos)\b/i;

  /* words too generic to identify a product on their own */
  var GENERIC = { fish:1, samaki:1, steak:1, steaks:1, dried:1,
    premium:1, catch:1, boneless:1, whole:1, sea:1, moss:1, pack:1, jar:1, imported:1,
    per:1, kilo:1, piece:1, pieces:1, cut:1, own:1, your:1, from:1, service:1 };

  function findProduct(q) {
    if (!CAT.length) return null;
    var s = norm(q), best = null, bestScore = 0;
    CAT.forEach(function (p) {
      var terms = norm(p.title + ' ' + (p.sub || '') + ' ' + p.slug.replace(/-/g, ' ')).split(' ');
      var seen = {}, sc = 0;
      terms.forEach(function (t) {
        if (t.length < 3 || seen[t] || GENERIC[t]) return;
        seen[t] = 1;
        if (s.indexOf(' ' + t) > -1) sc += t.length;
      });
      if (sc > bestScore) { bestScore = sc; best = p; }
    });
    return bestScore >= 5 ? best : null;
  }

  function readCart() { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } }
  /* every priced line in the basket, boxes included (they are not in fish-index) */
  function priceOf(name) {
    if (SHELF && SHELF[name]) return SHELF[name].price;
    var p = CAT.filter(function (x) { return x.name === name; })[0];
    if (p) return p.price;
    var b = (BOXES || []).filter(function (x) { return x.cart === name; })[0];
    return b ? b.price : 0;
  }
  function cartTotal() {
    var d = readCart(), t = 0;
    if (d.q) for (var k in d.q) {
      var pr = priceOf(k);
      if (!pr && d.q[k] > 0) return null;     /* a line he cannot price yet: no total rather than a wrong one */
      t += pr * d.q[k];
    }
    return t;
  }
  /* fresh prawns are packed in 2 kg batches: the shop page rounds up the same way */
  function batchOf(p) { return p && p.cat === 'Prawns' ? 2 : 0; }
  function toBatch(p, v) { var b = batchOf(p); return (b && v > 0) ? Math.ceil(v / b - 1e-9) * b : v; }
  function addToCart(p, qty) {
    var name = p.name || p.cart;
    var d = readCart(); d.q = d.q || {};
    d.q[name] = toBatch(p, Math.round(((d.q[name] || 0) + qty) * 10) / 10);
    try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) { }
    /* the Shop page keeps its own copy of the basket in memory: tell it to re-read */
    try { window.dispatchEvent(new CustomEvent('mf:cart')); } catch (e) { }
    mark();
    return d.q[name];
  }

  /* He only fills the basket on a plain instruction: "add 2 kg nguru", "weka kilo mbili za changu",
     "nataka kilo 3 za jodari". "I want nguru for ten people?" is a question, not an order of 10 kg. */
  var ADD_VERB = /\b(add|put|order)\b|\bweka\b|\bniwekee\b|\bongeza\b|\bniongezee\b|\bagiza\b/i;
  var WANTS_ADD = /\b(i want|i'll take|ill take|give me|send me|bring me)\b|nataka|niletee|nipe|ninataka|nitumie/i;
  var WANTS_PRICE = /how much|what.{0,6}cost|price of|bei gani|bei ya|ni pesa ngapi/i;

  function cartIntent(q) {
    var p = findProduct(q);
    if (!p) return null;
    var qty = parseQty(q);
    var unit = p.unit === 'kg' ? ' kg' : '';
    var plain = !/\?/.test(q) && norm(q).trim().split(' ').length <= 9;
    var sw = langOf(q) === 'sw';

    if (plain && (ADD_VERB.test(q) || (WANTS_ADD.test(q) && qty && UNIT_QTY.test(q)))) {
      if (!qty) qty = batchOf(p) || 1;
      qty = toBatch(p, qty);
      var now = addToCart(p, qty);
      var line = money(p.price * qty);
      var tot = cartTotal();
      return {
        a: sw
          ? 'Nimeweka. ' + (unit ? 'Kilo ' + qty : qty) + ' ya ' + p.title + ' — KES ' + line + '.\n\n'
            + 'Sasa una ' + now + unit + '.' + (tot ? ' Kikapu chako ni KES ' + money(tot) + ' kwa samaki.' : '')
            + ' Kikapu cha barafu na usafiri tunavipanga ukimaliza oda.'
          : 'Done. ' + qty + unit + ' of ' + p.title + ' — KES ' + line + '.\n\n'
            + 'You now have ' + now + unit + ' of it.' + (tot ? ' Your basket comes to KES ' + money(tot) + ' for the seafood.' : '')
            + ' The cooler box and the transport are worked out when you place the order.',
        f: [p.slug], cart: true, added: true
      };
    }
    if (WANTS_PRICE.test(q) && qty) {
      qty = toBatch(p, qty);
      var qa = {}; qa[p.slug] = qty;
      return {
        a: sw
          ? (unit ? 'Kilo ' + qty : qty) + ' ya ' + p.title + ' ni KES ' + money(p.price * qty)
            + '.\n\nHiyo ni ' + money(p.price) + ' kwa ' + (unit ? 'kilo' : 'kipande') + '. Bonyeza Weka nami nitaiweka kwenye kikapu chako.'
          : qty + unit + ' of ' + p.title + ' is KES ' + money(p.price * qty)
            + '.\n\nThat is ' + money(p.price) + ' the ' + (p.unit === 'kg' ? 'kilo' : 'piece')
            + '. Tap Add and it goes in your basket.',
        f: [p.slug], qty: qa
      };
    }
    return null;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function qtyLabel(p, n) {
    if (p.unit === 'kg') return n + ' kg';
    return n > 1 ? String(n) : '';
  }

  /* a product he mentions: the picture and price open its page, the button puts it in the basket */
  function cardHTML(slug, n, done) {
    var p = bySlug(slug);
    if (!p) return '';
    var link = '<a class="bs-cl" href="' + BASE + 'fish/' + p.slug + '.html" data-slug="' + p.slug + '">' +
      '<img src="' + BASE + 'images/' + esc(p.img) + '" alt="" loading="lazy" width="80" height="80">' +
      '<span><b>' + esc(p.name || p.title) + '</b><i>KES ' + money(p.price) + ' / ' + p.unit + '</i></span></a>';
    if (KIDS) return '';                       /* nothing is for sale on the children's pages */
    n = toBatch(p, n || batchOf(p) || 1);
    var lab = qtyLabel(p, n);
    if (done) return '<div class="bs-card">' + link + '<button class="bs-add" type="button" disabled>' + T('In basket ✓', 'Kikapuni ✓') + '</button></div>';
    return '<div class="bs-card">' + link + '<button class="bs-add" type="button" data-slug="' + p.slug + '" data-n="' + n + '"'
      + ' aria-label="' + esc(T('Add ', 'Weka ') + (lab ? lab + ' ' : '') + (p.name || p.title) + T(' to my basket', ' kwenye kikapu')) + '">'
      + T('Add', 'Weka') + (lab ? ' ' + lab : '') + '</button></div>';
  }
  function boxCardHTML(b) {
    if (!b.cart || KIDS) return '';
    var meta = b.meta.slice(0, 2).join(' · ');
    return '<div class="bs-card"><a class="bs-cl" href="' + BASE + 'catalogue.html#boxes" data-slug="box">'
      + (b.img ? '<img src="' + BASE + esc(b.img) + '" alt="" loading="lazy" width="80" height="80">' : '')
      + '<span><b>' + esc(b.name) + '</b><i>KES ' + esc(b.now) + (meta ? ' · ' + esc(meta) : '') + '</i></span></a>'
      + '<button class="bs-add" type="button" data-box="' + esc(b.cart) + '" data-n="1" aria-label="'
      + esc(T('Add ', 'Weka ') + b.name + T(' to my basket', ' kwenye kikapu')) + '">' + T('Add', 'Weka') + '</button></div>';
  }

  /* ---------- build ---------- */
  /* Where he sits. He used to wait at mid-height, on top of the page people were reading.
     Now he keeps to a corner: above the WhatsApp button on a computer (they stack, bottom right),
     bottom left on a phone (WhatsApp has the right). On the Shop page he steps up with WhatsApp
     when the basket bar appears, and goes away while the basket is open. */
  var css = '.bs-fab{position:fixed;right:18px;bottom:86px;z-index:130;width:56px;height:56px;border-radius:50%;border:0;padding:0;cursor:pointer;background:#07474C;box-shadow:0 6px 18px rgba(3,42,46,.3);overflow:hidden;transition:bottom .22s ease,opacity .18s ease}'
    + '.bs-fab img{width:100%;height:100%;display:block}'
    + '.bs-fab:focus-visible{outline:3px solid #07474C;outline-offset:3px}'
    + '.bs-fab.wave{animation:bswave .6s ease-in-out 1}'
    + '@keyframes bswave{0%,100%{transform:rotate(0)}30%{transform:rotate(-9deg)}60%{transform:rotate(7deg)}}'
    + '.bs-tip{position:fixed;right:18px;bottom:152px;z-index:130;background:#FFFEFA;border:1px solid rgba(3,42,46,.14);border-radius:14px;padding:.6rem 1.6rem .6rem .85rem;font:400 .82rem/1.45 Inter,system-ui,sans-serif;color:#0B2E31;max-width:15rem;box-shadow:0 8px 22px rgba(3,42,46,.16);opacity:0;transition:opacity .3s;cursor:pointer}'
    + '.bs-tip.in{opacity:1}'
    + '.bs-x{position:absolute;top:-8px;right:-8px;width:24px;height:24px;border-radius:50%;border:1px solid rgba(3,42,46,.14);background:#FFFEFA;color:#4A6467;font-size:.8rem;line-height:1;cursor:pointer}'
    + '.bs-panel{position:fixed;right:18px;bottom:18px;z-index:131;width:min(380px,calc(100vw - 24px));max-height:min(72vh,580px);max-height:min(72dvh,580px);overscroll-behavior:contain;background:#FAF6EE;border:1px solid rgba(3,42,46,.14);border-radius:20px;box-shadow:0 20px 50px rgba(3,42,46,.3);display:none;flex-direction:column;overflow:hidden;opacity:0;transform:translateY(12px) scale(.98);transition:opacity .2s ease,transform .24s cubic-bezier(.2,.8,.3,1)}'
    + '.bs-panel.open{display:flex}.bs-panel.in{opacity:1;transform:none}'
    + '.bs-head{display:flex;align-items:center;gap:.6rem;padding:.75rem .9rem;background:#07474C;color:#F2EDE3;flex:0 0 auto}'
    + '.bs-head img{width:38px;height:38px;border-radius:50%;flex:0 0 auto}'
    + '.bs-head b{font:500 .95rem/1.2 Inter,system-ui,sans-serif;display:block}'
    + '.bs-head span{font:400 .72rem/1.3 "IBM Plex Mono",monospace;color:#7FD4C1}'
    + '.bs-tools{margin-left:auto;display:flex;align-items:center;gap:.35rem}'
    + '.bs-close{background:none;border:0;color:#F2EDE3;font-size:1.5rem;line-height:1;cursor:pointer;padding:.1rem .3rem}'
    + '.bs-spk{background:rgba(255,255,255,.16);color:#fff;border:0;border-radius:999px;width:38px;height:30px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}'
    + '.bs-spk svg{width:18px;height:18px}.bs-spk[aria-pressed="true"]{background:#7FD4C1;color:#07474C}'
    + '.bs-icon{flex:0 0 auto;width:40px;height:44px;border:0;background:none;color:#07474C;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}'
    + '.bs-icon svg{width:22px;height:22px}.bs-icon:hover{background:rgba(7,71,76,.08)}.bs-icon:focus-visible{outline:2px solid #07474C}'
    + '.bs-mic.on{background:#FF6B5A;color:#fff;animation:bspulse 1.2s infinite}'
    + '@keyframes bspulse{0%,100%{box-shadow:0 0 0 0 rgba(255,107,90,.5)}50%{box-shadow:0 0 0 8px rgba(255,107,90,0)}}'
    + '.bs-shot{display:block;max-width:180px;max-height:180px;border-radius:10px;margin-bottom:.45rem;object-fit:cover}'
    + '.bs-opts{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.6rem}'
    + '.bs-opt{background:#FFFEFA;border:1.5px solid #07474C;color:#07474C;border-radius:999px;padding:.45rem .85rem;min-height:36px;font:500 .8rem/1.15 Inter,system-ui,sans-serif;cursor:pointer;text-align:left}'
    + '.bs-opt.main{background:#07474C;color:#F2EDE3}.bs-opt:hover{border-color:#0B5F66}.bs-opt[disabled]{opacity:.4;cursor:default}'
    + '.bs-doc i{color:#FF6B5A}'
    + '.bs-doc{padding:.6rem .75rem}'
    + '.bs-think{color:#4A6467;font-style:italic}'
    + '.bs-dots{display:inline-flex;gap:4px;margin-left:.45rem;vertical-align:middle}'
    + '.bs-dots i{width:6px;height:6px;border-radius:50%;background:#07474C;opacity:.25;animation:bsdot 1.1s infinite}'
    + '.bs-dots i:nth-child(2){animation-delay:.18s}.bs-dots i:nth-child(3){animation-delay:.36s}'
    + '@keyframes bsdot{0%,80%,100%{opacity:.25}40%{opacity:1}}'
    + '.bs-scene{width:100%;height:auto;border-radius:12px;display:block;flex:0 0 auto}'
    + '.bs-log{position:relative;flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:.9rem;display:flex;flex-direction:column;gap:.7rem}'
    + '.bs-msg{font:400 .9rem/1.62 Inter,system-ui,sans-serif;white-space:pre-line;max-width:92%}'
    + '.bs-msg.b{background:#FFFEFA;border:1px solid rgba(3,42,46,.1);border-radius:4px 16px 16px 16px;padding:.7rem .85rem;color:#0B2E31;align-self:flex-start}'
    + '.bs-msg.u{background:#07474C;color:#F2EDE3;border-radius:16px 16px 4px 16px;padding:.6rem .85rem;align-self:flex-end}'
    + '.bs-card{display:flex;align-items:center;gap:.5rem;background:#FFFEFA;border:1px solid rgba(3,42,46,.12);border-radius:12px;padding:.45rem;margin-top:.4rem;text-decoration:none}'
    + '.bs-cl{display:flex;align-items:center;gap:.6rem;flex:1 1 auto;min-width:0;text-decoration:none}'
    + '.bs-card img{width:52px;height:52px;border-radius:8px;object-fit:cover;flex:0 0 auto}'
    + '.bs-card b{display:block;font:500 .84rem/1.25 Inter,system-ui,sans-serif;color:#032A2E}'
    + '.bs-card i{font:400 .74rem/1.4 "IBM Plex Mono",monospace;color:#4A6467;font-style:normal}'
    + '.bs-add{flex:0 0 auto;background:#07474C;color:#F2EDE3;border:0;border-radius:999px;padding:.5rem .85rem;min-height:38px;font:500 .8rem/1 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'
    + '.bs-add:hover{background:#0B5F66}.bs-add:focus-visible{outline:2px solid #FF6B5A;outline-offset:2px}'
    + '.bs-add[disabled]{background:#E1F1EB;color:#07474C;cursor:default}'
    + '.bs-lang{margin:0;background:rgba(255,255,255,.16);color:#fff;border:0;border-radius:999px;min-width:44px;height:30px;font:600 .74rem/1 IBM Plex Mono,ui-monospace,monospace;letter-spacing:.06em;cursor:pointer}'
    + '.bs-lang:hover{background:rgba(255,255,255,.28)}'
    + '.bs-wa{display:inline-block;margin-top:.5rem;margin-right:.35rem;background:#1FAF54;color:#fff;text-decoration:none;border:0;border-radius:999px;padding:.55rem 1rem;font:500 .84rem/1.2 Inter,system-ui,sans-serif;cursor:pointer}'
    + '.bs-wa.bs-dark{background:#07474C}'
    + '.bs-chips{display:flex;flex-wrap:wrap;gap:.35rem;padding:0 .9rem .7rem}'
    + '.bs-chips button{background:#FFFEFA;border:1px solid rgba(3,42,46,.16);border-radius:999px;padding:.45rem .8rem;min-height:36px;font:400 .8rem/1 Inter,system-ui,sans-serif;color:#07474C;cursor:pointer}'
    + '.bs-chips button:hover{border-color:#7FD4C1}'
    + '.bs-on .bs-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding-bottom:.55rem;-webkit-overflow-scrolling:touch}'
    + '.bs-on .bs-chips button{flex:0 0 auto;white-space:nowrap;min-height:32px;padding:.35rem .7rem}'
    + '.bs-form{display:flex;gap:.4rem;padding:.7rem .9rem;border-top:1px solid rgba(3,42,46,.1);flex:0 0 auto}'
    + '.bs-form{align-items:center;gap:.3rem}'
    + '.bs-form input[type=text]{flex:1;border:1px solid rgba(3,42,46,.16);border-radius:999px;padding:.6rem .9rem;font:400 .9rem Inter,system-ui,sans-serif;min-height:44px;min-width:0}'
    + '.bs-form button[type=submit]{background:#07474C;color:#F2EDE3;border:0;border-radius:50%;width:44px;height:44px;cursor:pointer;font-size:1rem;flex:0 0 auto}'
    + '.bs-hide{position:fixed;right:10px;bottom:126px;z-index:132;width:24px;height:24px;border-radius:50%;'
    + 'border:1.5px solid rgba(3,42,46,.18);background:#FFFEFA;color:#0B2E31;cursor:pointer;padding:0;'
    + 'font:600 14px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;'
    + 'box-shadow:0 3px 10px rgba(3,42,46,.25);transition:bottom .22s ease,opacity .18s ease}'
    + '.bs-hide:hover,.bs-hide:focus-visible{background:#F2EDE3;outline:2px solid #07474C;outline-offset:1px}'
    /* the Shop page basket bar: step up with the WhatsApp button, vanish while the basket is open */
    + 'body.cart-open .bs-fab{bottom:164px}body.cart-open .bs-hide{bottom:204px}'
    + 'body.cart-sheet .bs-fab,body.cart-sheet .bs-hide,body.cart-sheet .bs-tip{opacity:0;pointer-events:none}'
    + '@media(max-width:760px){'
    +   '.bs-fab{right:auto;left:12px;bottom:18px;width:52px;height:52px}'
    +   '.bs-hide{right:auto;left:50px;bottom:56px}'
    +   '.bs-tip{right:auto;left:12px;bottom:82px}'
    +   '.bs-panel{left:12px;right:12px;width:auto;max-height:86vh;max-height:86dvh}'
    +   'body.cart-open .bs-fab{bottom:96px}body.cart-open .bs-hide{bottom:134px}}'
    + '@media(max-width:480px){body.cart-open .bs-fab{bottom:88px}body.cart-open .bs-hide{bottom:126px}}'
    + '@media(max-width:380px){.bs-form{padding:.6rem .6rem}.bs-icon{width:36px}}'
    + '@media(prefers-reduced-motion:reduce){.bs-fab.wave{animation:none}.bs-fab,.bs-hide{transition:none}.bs-tip{transition:none}.bs-panel{transition:none;transform:none}.bs-dots i{animation:none;opacity:.6}.bs-mic.on{animation:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICON_CAM = SVG + '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  var ICON_MIC = SVG + '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"/></svg>';
  var ICON_SPK = SVG + '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
  var ICON_MUTE = SVG + '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m23 9-6 6M17 9l6 6"/></svg>';
  var HAS_SR = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  var HAS_TTS = ('speechSynthesis' in window) && typeof window.SpeechSynthesisUtterance === 'function';

  var fab = document.createElement('button');
  fab.className = 'bs-fab';
  fab.setAttribute('aria-label', 'Ask Babu Samaki');
  fab.title = 'Ask Babu Samaki';
  fab.innerHTML = '<img src="' + BASE + 'images/babu-avatar-2.svg" alt="" width="56" height="56">';

  var panel = document.createElement('div');
  panel.className = 'bs-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Babu Samaki');
  panel.innerHTML =
    '<div class="bs-head"><img src="' + BASE + 'images/babu-avatar-2.svg" alt=""><span><b>Babu Samaki</b>'
    + '<span>' + (KIDS ? 'Ocean Explorers' : 'MombasaFish · Shimoni') + '</span></span>'
    + '<div class="bs-tools">'
    + (HAS_TTS ? '<button class="bs-spk" type="button" aria-pressed="false" aria-label="Read answers aloud">' + ICON_MUTE + '</button>' : '')
    + '<button class="bs-lang" id="bsLang" type="button">' + (LANG === 'sw' ? 'EN' : 'SW') + '</button>'
    + '<button class="bs-close" aria-label="Close">&times;</button></div></div>'
    + '<div class="bs-log" id="bsLog" aria-live="polite"></div>'
    + '<div class="bs-chips" id="bsChips"></div>'
    + '<form class="bs-form">'
    + (KIDS ? '' : '<button type="button" class="bs-icon bs-cam" aria-label="Send Babu a photo" title="Send a photo">' + ICON_CAM + '</button>'
             + '<input type="file" class="bs-file" accept="image/*" hidden>')
    + '<input type="text" aria-label="Ask a question" placeholder="'
    + (KIDS ? 'Ask about the sea…' : 'Ask about fish…') + '" autocomplete="off">'
    + (HAS_SR ? '<button type="button" class="bs-icon bs-mic" aria-pressed="false" aria-label="Speak to Babu" title="Speak">' + ICON_MIC + '</button>' : '')
    + '<button type="submit" aria-label="Send">→</button></form>';

  var hideBtn = document.createElement('button');
  hideBtn.className = 'bs-hide';
  hideBtn.type = 'button';
  hideBtn.innerHTML = '&times;';
  hideBtn.setAttribute('aria-label', 'Hide Babu Samaki for now');
  hideBtn.title = 'Hide Babu — he comes back next visit';

  document.body.appendChild(fab);
  document.body.appendChild(hideBtn);
  document.body.appendChild(panel);

  var log = panel.querySelector('#bsLog'),
      chips = panel.querySelector('#bsChips'),
      form = panel.querySelector('form'),
      input = panel.querySelector('.bs-form input[type=text]'),
      camBtn = panel.querySelector('.bs-cam'),
      fileIn = panel.querySelector('.bs-file'),
      micBtn = panel.querySelector('.bs-mic'),
      spkBtn = panel.querySelector('.bs-spk');


  /* ---------- anonymous record of what people ask, and what they tap ----------
     The question only. No IP, no name, no cookie, no identifier.
     Phone numbers, emails and tracking codes are stripped here and again server-side.
     Fire-and-forget: if it fails, Babu carries on as if nothing happened. */
  var LOG_SB  = 'https://tcpqbrchpxpshmqprbkv.supabase.co';
  var LOG_KEY = 'sb_publishable_7YLqP3JMq8AFZQl4XF--bw_itOMj1gA';
  var PENDING = null;

  function rpc(fn, body, keep) {
    return fetch(LOG_SB + '/rest/v1/rpc/' + fn, {
      method: 'POST', keepalive: !!keep,
      headers: { 'Content-Type': 'application/json', 'apikey': LOG_KEY, 'Authorization': 'Bearer ' + LOG_KEY },
      body: JSON.stringify(body || {})
    });
  }
  function logQ(q, outcome) {
    try {
      var clean = String(q || '')
        .replace(/(\+?254|0)[17][0-9]{8}/g, '[phone]')
        .replace(/[0-9]{7,}/g, '[number]')
        .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, '[email]')
        .slice(0, 200);
      if (!clean.trim()) return;
      rpc('mfm_log_babu', { p_q: clean, p_lang: LANG, p_outcome: outcome, p_page: location.pathname }, true).catch(function () {});
    } catch (e) { }
  }
  /* what people did with his answer: opened a product, added it, went to WhatsApp, the basket, the tracker */
  function logTap(kind, what) { mark(); logQ(String(what || '-').slice(0, 80), kind); }
  /* this visit talked to Babu. The Shop page adds "asked Babu" to the order note,
     so an order can be traced back to him. */
  function mark() { try { sessionStorage.setItem('mf_babu', '1'); } catch (e) { } }

  function outcomeOf(extra) {
    var e = extra || '';
    if (/wa\.me/.test(e)) return 'handoff';
    if (/catalogue\.html#cart/.test(e)) return 'cart';
    if (/bs-doc/.test(e)) return 'doc';
    if (/bs-card/.test(e)) return 'product';
    return 'answered';
  }

  /* what has been said, for the model: the last few turns, codes and phone numbers taken out */
  var HIST = [];
  function remember(r, t) {
    t = scrub(String(t || '')).trim();
    if (!t) return;
    HIST.push({ r: r, t: t.slice(0, 600) });
    if (HIST.length > 12) HIST.shift();
  }

  function scrollTo(d) {
    /* a long answer is read from its first line, not its last */
    if (d.offsetHeight > log.clientHeight - 24) log.scrollTop = Math.max(0, d.offsetTop - 10);
    else log.scrollTop = log.scrollHeight;
  }

  function say(text, cls, extra, outcome, nohist) {
    /* a question answered in the middle of an order: offer the way back to it */
    if (cls === 'b' && !nohist && ORD && ORD.remind) {
      ORD.remind = false;
      extra = (extra || '') + opts([[T('Continue my order →', 'Endelea na oda →'), T('Continue my order', 'Endelea na oda'), true]]);
    }
    var d = document.createElement('div');
    d.className = 'bs-msg ' + cls;
    d.textContent = text;
    if (extra) { var e = document.createElement('div'); e.innerHTML = extra; d.appendChild(e); }
    log.appendChild(d);
    if (cls === 'b') { scrollTo(d); if (!nohist) remember('b', text); speak(text); }
    else log.scrollTop = log.scrollHeight;
    if (cls === 'b' && PENDING) { logQ(PENDING, outcome || outcomeOf(extra)); PENDING = null; }
    return d;
  }
  function later(fn, ms) { setTimeout(fn, ms || 240); }

  function waLink(q, text) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(
      text || ('Hello MombasaFish — I asked Babu Samaki: ' + q));
  }
  function waBtn(q, label, text) {
    return '<a class="bs-wa" href="' + waLink(q, text) + '" target="_blank" rel="noopener">' + esc(label) + '</a>';
  }
  function basketLink() {
    var t = cartTotal();
    return '<span class="bs-go"><a class="bs-wa bs-dark" href="' + BASE + 'catalogue.html#cart">'
      + T('See my basket', 'Ona kikapu changu') + (t ? ' · KES ' + money(t) : '') + '</a>'
      + (KIDS ? '' : '<button class="bs-wa bs-ord" type="button">' + T('Order here →', 'Agiza hapa →') + '</button>') + '</span>';
  }
  function trackPageBtn(no, code) {
    return '<a class="bs-wa bs-dark" href="' + BASE + 'track.html'
      + (no && code ? '#o=' + encodeURIComponent(no) + '&c=' + encodeURIComponent(code) : '') + '">'
      + T('Open the full tracker →', 'Fungua ukurasa wa kufuatilia →') + '</a>';
  }

  /* ---------- the thinking ---------- */
  var BUSY = false, thinkT = null;
  function thinking(on, label) {
    var old = document.getElementById('bsThink');
    if (old) old.remove();
    clearTimeout(thinkT);
    BUSY = !!on;
    if (!on) return;
    var d = document.createElement('div');
    d.className = 'bs-msg b bs-think';
    d.id = 'bsThink';
    var span = document.createElement('span');
    span.textContent = label || T('Let me think', 'Hebu nifikirie');
    d.appendChild(span);
    d.insertAdjacentHTML('beforeend', '<span class="bs-dots" aria-hidden="true"><i></i><i></i><i></i></span>');
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    thinkT = setTimeout(function () { span.textContent = T('Nearly there', 'Karibu namaliza'); }, 7000);
  }

  /* ---------- the model: grounded, server-side, given the conversation so far ---------- */
  var ASK_URL = 'https://tcpqbrchpxpshmqprbkv.supabase.co/functions/v1/babu-ask';
  var ASK_TRIES = 0, WARMED = false;

  /* wake the function and its price list while the visitor is still reading the greeting */
  function warm() {
    if (WARMED || !ASK_URL) return;
    WARMED = true;
    try {
      fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"warm":true}' }).catch(function () {});
    } catch (e) { }
  }

  /* resolves to the function's reply ({a, products, intent} or {handoff, intent}), or null if unreachable */
  function askRemote(q, hist, more) {
    if (!ASK_URL || ASK_TRIES >= 25) return Promise.resolve(null);
    ASK_TRIES++;
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    return fetch(ASK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      /* phone numbers, emails and codes stay on the page: the model gets the question without them */
      body: JSON.stringify({ q: scrub(q).slice(0, 400), lang: langOf(q), history: hist || [],
                             page: path.slice(0, 80), product: pageSlug() || '', kids: KIDS,
                             image: more && more.image ? more.image : undefined }),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(timer); return j || null; })
      .catch(function () { clearTimeout(timer); return null; });
  }

  function viaModel(q, hist, onFail, more) {
    more = more || {};
    thinking(true, more.label);
    askRemote(q, hist, more).then(function (j) {
      thinking(false);
      if (j && j.intent === 'checkout' && !KIDS) {
        if (j.a && !j.handoff) modelSay(q, j, more.outcome);
        else PENDING = null;
        var Lc = langOf(q);
        later(function () { startOrder(Lc, q); }, 500);
        return;
      }
      if (j && j.a && !j.handoff) { modelSay(q, j, more.outcome); return; }
      if (j && j.intent === 'human') { humanSay(q); return; }
      if (j && j.intent === 'order') { askForOrder(langOf(q)); return; }
      onFail();
    });
  }

  function modelSay(q, j, outcome) {
    /* "2 kg of nguru?" — the Add button on nguru's card adds the 2 kg they asked about */
    var qq = UNIT_QTY.test(q) ? parseQty(q) : 0, pq = qq ? findProduct(q) : null;
    var prods = (j.products || []).filter(function (s) { return bySlug(s); });
    /* a recipe or a meal plan comes with what to buy for it: the card quantities follow it, and one tap adds it all */
    var set = KIDS ? [] : (j.basket || []).map(function (b) { var p = bySlug(b.slug); return p ? { p: p, n: toBatch(p, +b.qty || 1) } : null; })
      .filter(Boolean);
    /* what this answer would have them buy: "I want to order" with an empty basket offers it in one tap */
    var one = !set.length && prods.length === 1 ? bySlug(prods[0]) : null;
    LAST_SET = set.length ? set.map(function (x) { return [x.p.slug, x.n]; })
      : (one && !KIDS ? [[one.slug, toBatch(one, batchOf(one) || 1)]] : null);
    LAST_SET_AT = Date.now();
    var setQty = {};
    set.forEach(function (x) { setQty[x.p.slug] = x.n; if (prods.indexOf(x.p.slug) < 0 && prods.length < 4) prods.push(x.p.slug); });
    var target = !qq ? '' : (pq && prods.indexOf(pq.slug) > -1) ? pq.slug : (prods.length === 1 ? prods[0] : '');
    var extra = prods.map(function (s) { return cardHTML(s, s === target ? qq : (setQty[s] || 0)); }).join('');
    if (set.length > 1) {
      var sum = set.reduce(function (t, x) { return t + x.p.price * x.n; }, 0);
      extra += '<button class="bs-wa bs-dark bs-addset" type="button" data-set="'
        + esc(JSON.stringify(set.map(function (x) { return [x.p.slug, x.n]; }))) + '">'
        + T('Add all of it to my basket · KES ', 'Weka vyote kikapuni · KES ') + money(sum) + '</button>';
    }
    (j.sources || []).slice(0, 2).forEach(function (s) {
      if (!s || !s.u || !/^[a-z0-9\/._-]+\.html$/i.test(s.u)) return;
      extra += '<a class="bs-card bs-doc" href="' + BASE + esc(s.u) + '"><span><b>' + esc(s.t || s.u) + '</b><i>'
        + T('Read it on our site →', 'Soma kwenye tovuti →') + '</i></span></a>';
    });
    if (isBoxQ(q) && BOXES && BOXES.length) extra += BOXES.map(boxCardHTML).join('');
    if (j.intent === 'order') {
      TRACK.await = true; TRACK.at = Date.now();
      extra += trackPageBtn();
    } else if (j.intent === 'human') {
      extra += waBtn(q, T('Talk to the team on WhatsApp →', 'Zungumza na wafanyakazi WhatsApp →'));
    }
    if (prods.length) LAST = bySlug(prods[0]);
    say(String(j.a), 'b', extra, outcome || 'model');
  }

  function humanSay(q) {
    say(T('That one is for the team, not for me — they can settle it properly.\n\nTap below and your question goes to them on WhatsApp exactly as you wrote it.',
          'Hilo ni la wafanyakazi, si langu — wao ndio wanaoweza kulimaliza vizuri.\n\nBonyeza hapa chini nalo litawafikia WhatsApp kama ulivyoandika.'),
      'b', waBtn(q, T('Send it to the team →', 'Watumie wafanyakazi →')), 'handoff');
  }

  function giveUp(q) {
    thinking(false);
    say(T('That one I cannot tell you. It is outside what I know.\n\nBut I have kept your question. Tap below and it goes to the shop exactly as you asked it — you do not have to type it again. They are quick.',
          'Hilo siwezi kukwambia. Liko nje ya ninayoyajua.\n\nLakini nimelihifadhi swali lako. Bonyeza hapa chini nalo litakwenda dukani kama ulivyouliza — huhitaji kuandika tena. Wao ni wepesi.'),
      'b', waBtn(q, T('Send my question on WhatsApp →', 'Peleka swali langu WhatsApp →')), 'giveup');
  }


  /* ============ he takes the order himself ============
     The same order the Shop page's form places (mfm_place_order, the same item lines, so the Dispatch app,
     the order value and the items list read it the same way). Name and phone are never logged, kept in
     the chat memory or sent to the model. */
  var ORD = null, LAST_SET = null, LAST_SET_AT = 0;
  var ORDER_NOW_RE = /\b(want|like|ready|wish|need) to (place an |make an |place my |make my )?order\b|^\s*(can|could|may|how do|how can) i (place an |make an )?order\b|\b(place|make|complete|finish|submit|send)\s+(my |the |an |this |our )?order\b|\bcheck ?out\b|\border (it|them|this|now|here)\b|\bi('?m| am) ready to order\b|\btake my order\b|\bi('ll| will) take (it|them|all)\b|\bbuy (it|them|this) now\b|nataka kuagiza|ninataka kuagiza|niagizie|agiza (sasa|hapa)|weka oda|tuma oda|nataka kuweka oda|maliza oda|chukua oda yangu/i;
  var CANCEL_RE = /^\s*(cancel|stop|quit|never ?mind|forget it|acha|achana nayo|sitaki|basi tu)\b/i;
  var YES_RE = /^\s*(yes|yeah|yep|ok|okay|sure|confirm|place( it| my order)?|go ahead|send( it)?|ndiyo|ndio|sawa|haya|tuma|weka|agiza|thibitisha)\b/i;
  var NO_RE = /^\s*(no|nope|hapana|la)\b/i;
  var SKIP_RE = /^\s*(skip|ruka|none|no|hakuna|sina|-|n\/a)\s*[.!]?\s*$/i;
  var AGAIN_RE = /start again|start over|change|anza upya|badilisha/i;
  var RESUME_RE = /^\s*(continue( my order)?|back to my order|endelea( na oda)?)\s*[→.!]*\s*$/i;
  var PHONE_RE = /(\+?254|\b0)[\s-]*([17](?:[\s-]*\d){8})(?!\d)/;
  var OUTSIDE_RE = /\b(uganda|tanzania|rwanda|burundi|somalia|ethiopia|south sudan|sudan|congo|dubai|uae|qatar|saudi|oman|london|usa|america|canada|europe|abroad|outside kenya|nje ya kenya)\b/i;
  /* the Shop page's cleaning choices, word for word; the second is what he shows in Swahili */
  var PREPS = [
    ['Cleaned & gutted', 'Safisha, toa matumbo', /clean|gut|safisha|matumbo|normal|kawaida/i],
    ['Whole, uncleaned', 'Mzima, bila kusafisha', /whole|uncleaned|mzima|bila kusafisha/i],
    ['Filleted', 'Minofu (fillet)', /fillet|minofu/i],
    ['Cut into steaks', 'Vipande (steaks)', /steak|vipande|slice/i],
    ['Peeled & deveined (prawns)', 'Kamba wamenywe', /peel|devein|menya|menywe/i],
    ["Mixed — I'll explain on WhatsApp", 'Mchanganyiko, nitaeleza WhatsApp', /mix|explain|whatsapp|mchanganyiko|nitaeleza/i]
  ];
  var COUNTY_VALUE = { 'elgeyo marakwet': 'Elgeyo-Marakwet', 'muranga': "Murang'a", 'taita taveta': 'Taita-Taveta', 'tharaka nithi': 'Tharaka-Nithi' };
  function countyValue(c) { return COUNTY_VALUE[c] || cap(c); }

  function opts(list) {
    return '<div class="bs-opts">' + list.map(function (o) {
      return '<button class="bs-opt' + (o[2] ? ' main' : '') + '" type="button" data-v="' + esc(o[1] || o[0]) + '">' + esc(o[0]) + '</button>';
    }).join('') + '</div>';
  }

  /* the basket as the Shop page would send it */
  function basketNow() {
    var d = readCart(), q = d.q || {}, items = [], total = 0, weight = 0, cooler = false, prawns = false, fresh = false;
    Object.keys(q).forEach(function (name) {
      var n = +q[name];
      if (!(n > 0)) return;
      var s = SHELF && SHELF[name], p = CAT.filter(function (x) { return x.name === name; })[0];
      var price = s ? s.price : (p ? p.price : 0);
      if (!price) return;                      /* no longer on the Shop page: the form would leave it out too */
      var unit = s ? s.unit : (p ? p.unit : 'kg');
      var cost = price * n;
      items.push({ name: name, n: n, unit: unit, cost: cost });
      total += cost;
      if (s && s.box) cooler = true;
      else weight += unit === 'kg' ? n : n * ((s && s.weight) || 0);
      if (/^Prawns /.test(name)) prawns = true;
      if ((p && /Whole Fish|Fillets|Shellfish|Prawns/.test(p.cat)) || (!p && s && !s.box && s.weight)) fresh = true;
    });
    return {
      items: items, total: total, weight: Math.round(weight * 10) / 10, cooler: cooler, prawns: prawns, fresh: fresh,
      lines: items.map(function (i) { return i.name + ' — ' + i.n + (i.unit === 'kg' ? ' kg' : ' pc') + ' — KES ' + i.cost.toLocaleString('en-KE'); })
    };
  }
  function basketText(b) {
    return b.lines.map(function (l) { return '· ' + l; }).join('\n') + '\n' + TL(ORD ? ORD.L : LANG, 'Items: KES ', 'Bidhaa: KES ') + money(b.total);
  }
  /* the smallest cooler that holds it, or enough of the biggest */
  function coolerFor(w) {
    if (!COOLERS.length || !(w > 0)) return null;
    for (var i = 0; i < COOLERS.length; i++) if (COOLERS[i].kg >= w && COOLERS[i].name) return { c: COOLERS[i], n: 1 };
    var big = COOLERS[COOLERS.length - 1];
    return big.name ? { c: big, n: Math.ceil(w / big.kg) } : null;
  }

  /* "I'm Ali, 0712 345 678, Nyali" — whatever details come in one message */
  var NOT_NAME = /^(ready|here|from|in|at|on|going|looking|ordering|interested|not|a|an|the|so|very|just|also|fine|good|ok|okay|sawa|tayari|hapa)\b/i;
  function absorb(t) {
    var got = false, rest = String(t);
    var nm = /\b(?:my name is|name'?s|i am|i'm|this is|naitwa|jina langu ni|mimi ni)\s+([A-Za-z\u00C0-\u024F' -]{2,40})/i.exec(rest);
    if (nm) {
      var name = nm[1].replace(/\s+(from|in|at|and|na|wa|kutoka|of)\b.*$/i, '').trim();
      if (name.length >= 2 && !NOT_NAME.test(name) && !placeOf(name)) {
        if (!ORD.name) { ORD.name = name.slice(0, 60); got = true; }
        rest = rest.replace(nm[0], ' ');
      }
    }
    var m = PHONE_RE.exec(rest);
    if (m) {
      var ph = (m[1] + m[2]).replace(/[\s-]/g, '');
      if (!ORD.phone && /^(\+?254|0)[17][0-9]{8}$/.test(ph)) { ORD.phone = ph; got = true; }
      rest = rest.replace(m[0], ' ');
    }
    if (!ORD.county && !OUTSIDE_RE.test(rest)) {
      var c = placeOf(rest);
      if (c) {
        ORD.county = countyValue(c);
        got = true;
        /* "Nyali", "South C, Nairobi": the place itself, kept for the rider or the bus stage */
        var pl = rest.replace(/^[\s,.;:-]*(i('?m| am)( in| at)?|it('?s| is)( in| at)?|to|in|at|deliver(y)? to|send (it )?to|kwenda|nipo|niko|ni|from|kutoka)\s+/i, '')
          .replace(/^[\s,.;:!-]+|[\s,.;:!-]+$/g, '').trim();
        var n = norm(pl).trim();
        if (ORD.place === undefined && n && n !== c && n.split(' ').length <= 5 && !/\d{5,}/.test(pl)) ORD.place = pl.slice(0, 60);
      }
    }
    return got;
  }
  function looksLikeName(t) {
    var s = t.replace(PHONE_RE, ' ').replace(/[.,!]+$/, '').trim();
    return /^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ' .-]{1,59}$/.test(s) && s.split(/\s+/).length <= 5 && !YES_RE.test(s) && !NO_RE.test(s) ? s : '';
  }

  function startOrder(L, seed) {
    if (KIDS || ORD) return;
    loadBoxes().then(function () {
      var b = basketNow();
      if (!b.items.length) {
        /* the fish he has just suggested, offered in one tap */
        var offer = LAST_SET && Date.now() - LAST_SET_AT < 15 * 60000 ? LAST_SET.map(function (it) {
          var p = bySlug(it[0]); return p ? { p: p, n: +it[1] || 1 } : null; }).filter(Boolean) : [];
        if (offer.length) {
          var what = offer.map(function (x) {
            var nm = x.p.name || x.p.title;
            return x.p.unit === 'kg' ? TL(L, x.n + ' kg ' + nm, nm + ', kilo ' + x.n)
              : (x.n > 1 ? TL(L, x.n + ' × ' + nm, nm + ' × ' + x.n) : nm);
          }).join(' + ');
          var sum = offer.reduce(function (t, x) { return t + x.p.price * x.n; }, 0);
          say(TL(L, 'Your basket is empty, mwanangu. Shall I put in ' + what + ' (KES ' + money(sum) + ') and take the order?',
                    'Kikapu chako ni tupu, mwanangu. Niweke ' + what + ' (KES ' + money(sum) + ') kisha nichukue oda?'),
            'b', '<button class="bs-wa bs-dark bs-addset" type="button" data-go="' + L + '" data-set="'
              + esc(JSON.stringify(offer.map(function (x) { return [x.p.slug, x.n]; }))) + '">'
              + TL(L, 'Yes, add it and order →', 'Ndiyo, weka na uagize →') + '</button>', null, true);
          return;
        }
        say(TL(L, 'Your basket is empty, mwanangu. Tell me what you want, or tap Add on anything I show you, then tap "Order here".',
                  'Kikapu chako ni tupu, mwanangu. Niambie unachotaka, au bonyeza Weka kwenye chochote ninachokuonyesha, kisha bonyeza "Agiza hapa".'),
          'b', '', null, true);
        return;
      }
      ORD = { step: '', L: L, at: Date.now() };
      logQ('[order]', 'order_start');
      if (seed) absorb(seed);
      say(TL(L, 'I will take it right here. In your basket:', 'Nitaichukua hapa hapa. Kwenye kikapu chako:') + '\n\n' + basketText(b), 'b',
        '<a class="bs-wa bs-dark" href="' + BASE + 'catalogue.html#cart">' + TL(L, 'Change the basket', 'Badilisha kikapu') + '</a>', null, true);
      later(nextStep, 350);
    });
  }

  function nextStep() {
    if (!ORD) return;
    var L = ORD.L, b = basketNow(), first = ORD.name ? ORD.name.split(/\s+/)[0] : '';
    if (!b.items.length) { ORD = null; say(TL(L, 'Your basket is empty now, so I have stopped.', 'Kikapu chako sasa ni tupu, kwa hivyo nimeacha.'), 'b', '', null, true); return; }
    var ask = function (step, text, extra) { ORD.step = step; say(text, 'b', (extra || '') + opts([[TL(L, 'Cancel', 'Acha'), TL(L, 'Cancel', 'Acha')]]), null, true); };
    if (!ORD.name) return ask('name', TL(L, 'Who is the order for? Your name, please.', 'Oda ni ya nani? Jina lako tafadhali.'));
    if (!ORD.phone) return ask('phone', TL(L, 'Thank you, ' + first + '. Your M-Pesa phone number? The team calls or WhatsApps you on it.',
                                             'Asante, ' + first + '. Namba yako ya simu ya M-Pesa? Wafanyakazi watakupigia au kukutumia WhatsApp.'));
    if (!ORD.county) return ask('county', TL(L, 'Where is it going? Your county or town.', 'Inaenda wapi? Kaunti au mji wako.'),
      opts([['Mombasa'], ['Nairobi'], ['Kilifi'], ['Kwale'], ['Nakuru'], ['Kisumu']]));
    var msa = /mombasa/i.test(ORD.county);
    if (ORD.place === undefined) return ask('place', msa
        ? TL(L, 'Which estate or street in Mombasa? The rider needs it.', 'Mtaa gani au barabara gani Mombasa? Mpelekaji anahitaji kujua.')
        : TL(L, 'Which town, estate or bus stage in ' + ORD.county + '?', 'Mji, mtaa au stage gani ' + ORD.county + '?'),
      opts([[TL(L, 'Skip', 'Ruka'), TL(L, 'Skip', 'Ruka')]]));
    if (!msa && !b.cooler && b.weight > 0 && ORD.cooler === undefined) {
      var cf = coolerFor(b.weight);
      if (cf) {
        ORD.offer = cf;
        var what = (cf.n > 1 ? cf.n + ' × ' : '') + cf.c.kg + ' kg', whatSw = (cf.n > 1 ? cf.n + ' vya kilo ' : 'cha kilo ') + cf.c.kg;
        return ask('cooler', TL(L, 'It is going to ' + ORD.county + ', so it travels on ice in a cooler box. Your ' + b.weight + ' kg fits the ' + what + ' cooler — KES ' + money(cf.c.kes * cf.n) + '. Shall I add it?',
                                  'Inaenda ' + ORD.county + ', kwa hivyo husafiri kwenye barafu ndani ya kikapu cha baridi. Kilo zako ' + b.weight + ' zinatosha kikapu ' + whatSw + ' — KES ' + money(cf.c.kes * cf.n) + '. Nikiweke?'),
          opts([[TL(L, 'Yes, add the cooler', 'Ndiyo, weka kikapu'), '', true], [TL(L, 'No, I have my own', 'Hapana, ninacho changu')]]));
      }
    }
    if (b.fresh && ORD.prep === undefined) {
      var list = PREPS.filter(function (p, i) { return i !== 4 || b.prawns; })
        .map(function (p) { return [L === 'sw' ? p[1] : p[0]]; });
      return ask('prep', TL(L, 'How should we clean it?', 'Tuisafishe vipi?'), opts(list));
    }
    ORD.step = 'confirm';
    var lines = basketNow();
    say(TL(L, 'Here is your order:', 'Hii ndiyo oda yako:') + '\n\n' + basketText(lines) + '\n\n'
      + TL(L, 'For: ', 'Ya: ') + ORD.name + ', ' + ORD.phone + '\n'
      + TL(L, 'To: ', 'Kwenda: ') + (ORD.place ? ORD.place + (norm(ORD.place).indexOf(norm(ORD.county).trim()) > -1 ? '' : ', ' + ORD.county) : ORD.county) + '\n'
      + (ORD.prep ? TL(L, 'Cleaning: ', 'Usafishaji: ') + (L === 'sw' ? (PREPS.filter(function (p) { return p[0] === ORD.prep; })[0] || [0, ORD.prep])[1] : ORD.prep) + '\n' : '')
      + (ORD.cooler === 'no' ? TL(L, 'Cooler box: your own\n', 'Kikapu cha baridi: chako mwenyewe\n') : '')
      + '\n' + TL(L, 'Nothing is paid now. The team confirms what landed and the full total (fish, cooler box, transport) on WhatsApp, then you pay by M-Pesa. Shall I place it?',
                     'Hakuna malipo sasa. Wafanyakazi watathibitisha kilichofika na jumla kamili (samaki, kikapu cha baridi, usafiri) kwenye WhatsApp, kisha unalipa kwa M-Pesa. Niiweke?'),
      'b', opts([[TL(L, 'Place my order', 'Weka oda yangu'), '', true], [TL(L, 'Start again', 'Anza upya')], [TL(L, 'Cancel', 'Acha')]]), null, true);
  }

  /* the customer's next message while an order is open; false = not an answer, route it as a question */
  function orderStep(q) {
    if (!ORD) return false;
    if (Date.now() - ORD.at > 30 * 60000) { ORD = null; return false; }
    var L = ORD.L, t = q.trim();
    if (CANCEL_RE.test(t)) {
      ORD = null;
      logQ('[order]', 'order_cancel');
      later(function () { say(TL(L, 'Alright, I have stopped. Your basket is still there whenever you want it.', 'Sawa, nimeacha. Kikapu chako bado kipo ukikitaka.'), 'b', '', null, true); });
      return true;
    }
    if (RESUME_RE.test(t)) { later(nextStep); return true; }
    if (ORD.step === 'placing') return true;
    if (/\?\s*$/.test(t)) return false;          /* a question in the middle: answered, and the order waits */
    ORD.at = Date.now();
    var again = function (en, sw) { later(function () { say(TL(L, en, sw), 'b', opts([[TL(L, 'Cancel', 'Acha'), TL(L, 'Cancel', 'Acha')]]), null, true); }); return true; };
    switch (ORD.step) {
      case 'name':
        absorb(t);
        if (!ORD.name) { var nm = looksLikeName(t); if (nm) ORD.name = nm.slice(0, 60); }
        if (!ORD.name) return again('Just your name, please, the one the team should use.', 'Jina lako tu tafadhali, lile wafanyakazi watumie.');
        break;
      case 'phone':
        absorb(t);
        if (!ORD.phone) return again('That does not look like a Kenyan number. Use 07xx xxx xxx or 01xx xxx xxx.', 'Hiyo haionekani kama namba ya Kenya. Tumia 07xx xxx xxx au 01xx xxx xxx.');
        break;
      case 'county':
        if (OUTSIDE_RE.test(t)) {
          ORD = null;
          later(function () {
            say(TL(L, 'Outside Kenya the team arranges it themselves. Tap below and they will take it from there.', 'Nje ya Kenya, wafanyakazi wanapanga wenyewe. Bonyeza hapa chini, wataendelea nawe.'), 'b',
              waBtn('', TL(L, 'Talk to the team on WhatsApp →', 'Zungumza na wafanyakazi WhatsApp →'), 'Hello MombasaFish, I would like to order for delivery outside Kenya.'), null, true);
          });
          return true;
        }
        absorb(t);
        if (!ORD.county) return again('Which county is that in? For example Mombasa, Nairobi, Kilifi or Nakuru.', 'Hiyo iko kaunti gani? Kwa mfano Mombasa, Nairobi, Kilifi au Nakuru.');
        break;
      case 'place':
        ORD.place = SKIP_RE.test(t) ? '' : t.replace(PHONE_RE, '').trim().slice(0, 60);
        break;
      case 'cooler':
        if (YES_RE.test(t)) {
          var cf = ORD.offer;
          if (cf && cf.c.name) addToCart({ cart: cf.c.name }, cf.n);
          ORD.cooler = 'yes';
        } else if (NO_RE.test(t) || /own|mine|changu|yangu|ninacho|nina/i.test(t)) {
          ORD.cooler = 'no';
        } else return again('Shall I add the cooler box? Yes or no.', 'Niweke kikapu cha baridi? Ndiyo au hapana.');
        break;
      case 'prep':
        var pick = PREPS.filter(function (p) { return p[2].test(t); })[0];
        if (!pick && SKIP_RE.test(t)) pick = PREPS[0];
        if (!pick) return again('Pick one: cleaned and gutted, whole, filleted, steaks' + ' — or mixed, and you explain on WhatsApp.', 'Chagua moja: kusafishwa, mzima, minofu, vipande — au mchanganyiko, ueleze WhatsApp.');
        ORD.prep = pick[0];
        break;
      case 'confirm':
        if (AGAIN_RE.test(t)) { ORD = { step: '', L: L, at: Date.now() }; later(nextStep); return true; }
        if (YES_RE.test(t)) { placeOrder(); return true; }
        if (NO_RE.test(t)) { ORD = null; later(function () { say(TL(L, 'Alright, nothing is placed. Your basket is still there.', 'Sawa, hakuna kilichowekwa. Kikapu chako bado kipo.'), 'b', '', null, true); }); return true; }
        return again('Shall I place it? Tap "Place my order", or "Start again" to change something.', 'Niiweke? Bonyeza "Weka oda yangu", au "Anza upya" kubadilisha.');
      default:
        return false;
    }
    later(nextStep);
    return true;
  }

  function placeOrder() {
    var L = ORD.L, b = basketNow();
    if (!b.items.length) { ORD = null; say(TL(L, 'Your basket is empty now, so there is nothing to place.', 'Kikapu chako ni tupu sasa, hakuna cha kuweka.'), 'b', '', null, true); return; }
    ORD.step = 'placing';
    var src = '', land = '';
    try { src = sessionStorage.getItem('mf_src') || ''; land = sessionStorage.getItem('mf_land') || ''; } catch (e) { }
    var note = (src ? 'via: ' + src + (land && !/\/catalogue/.test(land) ? ' · landed: ' + land : '') + ' · ' : '')
      + 'asked Babu · Babu chat order' + (ORD.cooler === 'no' ? '  |  No cooler box: the customer has their own' : '');
    var items = b.lines.join('; ') + ' | Items total: KES ' + b.total.toLocaleString('en-KE')
      + (ORD.prep ? ' | Prep: ' + ORD.prep : '') + ' | Placed on website, in Babu chat';
    var team = waBtn('', TL(L, 'Order on WhatsApp instead →', 'Agiza kwa WhatsApp badala yake →'),
      'Hello MombasaFish! I would like to order:\n\n' + b.lines.map(function (l) { return '• ' + l; }).join('\n') + '\n\nItems total: KES ' + b.total.toLocaleString('en-KE'));
    thinking(true, TL(L, 'Placing your order', 'Ninaweka oda yako'));
    rpc('mfm_place_order', {
      p_name: ORD.name, p_phone: ORD.phone, p_county: ORD.county, p_items: items,
      p_delivery_type: /mombasa/i.test(ORD.county) ? 'mombasa' : 'upcountry',
      p_destination: ORD.place || ORD.county, p_notes: note.slice(0, 500)
    })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        thinking(false);
        var row = res.ok ? (Array.isArray(res.j) ? res.j[0] : res.j) : null;
        if (!row || !row.order_number) {
          ORD.step = 'confirm';
          logQ('[order]', 'order_failed');
          var why = res.j && res.j.message ? String(res.j.message) : '';
          say((why && why.length < 200 ? why + '\n\n' : TL(L, 'The order did not go through. ', 'Oda haikupita. '))
            + TL(L, 'Try again in a moment, or send it on WhatsApp so it is not lost.', 'Jaribu tena baada ya muda mfupi, au itume WhatsApp isipotee.'),
            'b', opts([[TL(L, 'Try again', 'Jaribu tena'), TL(L, 'Place my order', 'Weka oda yangu'), true]]) + team, null, true);
          return;
        }
        var first = ORD.name.split(/\s+/)[0], no = row.order_number, code = row.tracking_code;
        ORD = null;
        try { localStorage.removeItem(STORE); } catch (e) { }
        try { window.dispatchEvent(new CustomEvent('mf:cart')); } catch (e) { }
        logQ('[order]', 'order_placed');
        try { if (typeof window.gtag === 'function') window.gtag('event', 'purchase', { transaction_id: no, currency: 'KES', value: b.total }); } catch (e) { }
        var wa = 'Hello MombasaFish! Order ' + no + '\n\n' + b.lines.map(function (l) { return '• ' + l; }).join('\n')
          + '\n\nItems total: KES ' + b.total.toLocaleString('en-KE') + '\n\nThis order is already saved on the website.';
        say(TL(L, 'Done, ' + first + '. Your order number is ' + no + ' and the tracking code is ' + code + '. Keep both, a screenshot is fine: you need them to track it.\n\nNothing has been charged. The team will message you on WhatsApp with what landed and your full total — fish, cooler box and transport. Pay by M-Pesa (Till 4515459, Hemed Yakub Hanzuan) only after that.',
                  'Tayari, ' + first + '. Namba ya oda yako ni ' + no + ' na msimbo wa kufuatilia ni ' + code + '. Hifadhi vyote viwili, picha ya skrini inatosha: unavihitaji kufuatilia.\n\nHakuna pesa iliyotozwa. Wafanyakazi watakutumia WhatsApp kilichofika na jumla kamili — samaki, kikapu cha baridi na usafiri. Lipa kwa M-Pesa (Till 4515459, Hemed Yakub Hanzuan) baada ya hapo tu.'),
          'b', trackPageBtn(no, code) + waBtn('', TL(L, 'Send it to us on WhatsApp too →', 'Tutumie pia WhatsApp →'), wa), null, true);
      })
      .catch(function () {
        thinking(false);
        if (ORD) ORD.step = 'confirm';
        logQ('[order]', 'order_failed');
        say(TL(L, 'No connection just now. Try again in a moment, or send it on WhatsApp so it is not lost.', 'Hakuna mtandao sasa hivi. Jaribu tena baada ya muda mfupi, au itume WhatsApp isipotee.'),
          'b', opts([[TL(L, 'Try again', 'Jaribu tena'), TL(L, 'Place my order', 'Weka oda yangu'), true]]) + team, null, true);
      });
  }

  /* ============ his eyes: a photo goes to the model ============ */
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var s = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
          var w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          var data = c.toDataURL('image/jpeg', 0.82);
          resolve({ url: url, data: data.slice(data.indexOf(',') + 1) });
        } catch (e) { reject(e); }
      };
      img.onerror = reject;
      img.src = url;
    });
  }
  function askPhoto(file) {
    if (BUSY) return;
    var typed = input.value.trim();
    var q = typed || T('What is this, and does it look fresh?', 'Huyu ni nini, na anaonekana mbichi?');
    shrink(file).then(function (im) {
      var hist = HIST.slice(-8);
      mark();
      panel.classList.add('bs-on');
      stopSpeaking();
      var d = say(q, 'u');
      var pic = document.createElement('img');
      pic.className = 'bs-shot'; pic.alt = ''; pic.src = im.url;
      d.insertBefore(pic, d.firstChild);
      input.value = '';
      PENDING = '[photo] ' + scrub(q);
      remember('u', '[photo] ' + scrub(q));
      logTap('tap_photo', 'photo');
      viaModel(q, hist, function () {
        say(T('I could not look at the photo just now. Send it to the team on WhatsApp and they will tell you.', 'Sijaweza kuitazama picha sasa hivi. Itume kwa wafanyakazi WhatsApp, watakuambia.'),
          'b', waBtn('', T('Send it on WhatsApp →', 'Itume WhatsApp →'), 'Hello MombasaFish, I have a photo to show you: ' + q), 'giveup');
      }, { image: { mime: 'image/jpeg', data: im.data }, label: T('Let me look', 'Ngoja nitazame'), outcome: 'photo' });
    }).catch(function () {
      say(T('I could not open that picture. Try another one, or send it on WhatsApp.', 'Sijaweza kufungua picha hiyo. Jaribu nyingine, au itume WhatsApp.'), 'b', '', null, true);
    });
  }

  /* ============ his ears and voice ============
     Speech recognition and the voices are the phone's own (no recording leaves the browser through us). */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var TTS = ('speechSynthesis' in window) && typeof window.SpeechSynthesisUtterance === 'function';
  var SPEAK = false, SPEAK_PREF = null;
  try { SPEAK_PREF = localStorage.getItem('mf_babu_speak'); SPEAK = TTS && SPEAK_PREF === '1'; } catch (e) { }
  var VOICES = [];
  function loadVoices() { try { VOICES = window.speechSynthesis.getVoices() || []; } catch (e) { VOICES = []; } }
  if (TTS) { loadVoices(); try { window.speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { } }
  function voiceFor(lang) {
    var pref = lang === 'sw' ? ['sw-ke', 'sw-tz', 'sw'] : ['en-ke', 'en-gb', 'en-za', 'en-ng', 'en-in', 'en-au', 'en-us', 'en'];
    for (var i = 0; i < pref.length; i++) {
      for (var j = 0; j < VOICES.length; j++) {
        if (String(VOICES[j].lang).replace('_', '-').toLowerCase().indexOf(pref[i]) === 0) return VOICES[j];
      }
    }
    return null;
  }
  function speakable(t, sw) {
    return String(t).replace(/https?:\/\/\S+/g, ' ')
      .replace(/\bKES\s?([\d,]+)/g, sw ? 'shilingi $1' : '$1 shillings')
      .replace(/(\d)\s?kg\b/g, sw ? '$1 kilo' : '$1 kilos')
      .replace(/[→•·—|]/g, ', ').replace(/\s+/g, ' ').trim();
  }
  /* which language is a whole answer in? (Babu says "mwanangu" in English too, so count the small words) */
  var SW_SMALL = ' ni na kwa ya wa za la cha vya kama hii huyu hiyo sana pia kwenye yako wako kuna hakuna lakini au ili kisha samaki bei kupika nazi tafadhali asante karibu wewe mimi sisi kuwa kutoka hadi zaidi kidogo vizuri leo kesho sasa oda yangu tu bado hapa vipi gani nini mpike mbichi ';
  var EN_SMALL = ' the and is are of to in for it you your with that this an be at on we our will can if or not but they them have has ';
  function isSwahiliText(t) {
    var sw = 0, en = 0;
    norm(t).trim().split(' ').forEach(function (w) {
      if (SW_SMALL.indexOf(' ' + w + ' ') > -1) sw++;
      else if (EN_SMALL.indexOf(' ' + w + ' ') > -1) en++;
    });
    return sw > en;
  }
  function speak(text) {
    if (!TTS || !SPEAK || !text) return;
    var sw = isSwahiliText(text), v = voiceFor(sw ? 'sw' : 'en');
    if (sw && !v) return;                        /* no Swahili voice on this phone: better silent than wrong */
    try { window.speechSynthesis.cancel(); } catch (e) { }
    var parts = speakable(text, sw).match(/[^.!?]+[.!?]*/g) || [], chunks = [], cur = '';
    parts.forEach(function (p) { if (cur && (cur + p).length > 180) { chunks.push(cur); cur = p; } else cur += p; });
    if (cur.trim()) chunks.push(cur);
    chunks.slice(0, 14).forEach(function (c) {
      var u = new window.SpeechSynthesisUtterance(c.trim());
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.rate = 0.97; u.pitch = 0.85;
      try { window.speechSynthesis.speak(u); } catch (e) { }
    });
  }
  function stopSpeaking() { if (TTS) { try { window.speechSynthesis.cancel(); } catch (e) { } } }
  /* some phones only let a page speak after a tap: say nothing, once, inside the tap */
  function unlockTTS() { if (!TTS) return; try { var u = new window.SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) { } }

  var rec = null, listening = false;
  function listen() {
    if (!SR) return;
    if (listening) { try { rec.stop(); } catch (e) { } return; }
    if (BUSY) return;
    stopSpeaking();
    unlockTTS();
    var heard = '';
    try { rec = new SR(); } catch (e) { return; }
    rec.lang = LANG === 'sw' ? 'sw-KE' : 'en-KE';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    rec.onresult = function (e) {
      var interim = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) heard += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
      }
      input.value = (heard + ' ' + interim).trim();
    };
    rec.onerror = function (e) {
      var err = e && e.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        say(T('I need the microphone to hear you. Allow it for this site in your browser, or type instead.', 'Nahitaji kipaza sauti kukusikia. Kiruhusu kwa tovuti hii kwenye kivinjari chako, au uandike.'), 'b', '', null, true);
      } else if (err === 'no-speech') {
        say(T('I did not hear anything. Tap the microphone and speak after the beep.', 'Sikusikia chochote. Bonyeza kipaza sauti uzungumze.'), 'b', '', null, true);
      }
    };
    rec.onend = function () {
      listening = false;
      micBtn.classList.remove('on');
      micBtn.setAttribute('aria-pressed', 'false');
      input.placeholder = placeholder();
      var v = (heard || input.value).trim();
      if (v) {
        logTap('tap_mic', 'voice');
        if (!SPEAK && SPEAK_PREF !== '0') setSpeak(true, false);   /* spoken to, he answers aloud, unless told not to */
        answer(v);
      }
    };
    try {
      rec.start();
      listening = true;
      micBtn.classList.add('on');
      micBtn.setAttribute('aria-pressed', 'true');
      input.value = '';
      input.placeholder = T('Listening…', 'Ninasikiliza…');
    } catch (e) { listening = false; }
  }
  function setSpeak(on, persist) {
    SPEAK = !!on && TTS;
    if (spkBtn) {
      spkBtn.setAttribute('aria-pressed', SPEAK ? 'true' : 'false');
      spkBtn.setAttribute('aria-label', SPEAK ? T('Stop reading answers aloud', 'Acha kusoma majibu kwa sauti') : T('Read answers aloud', 'Soma majibu kwa sauti'));
      spkBtn.innerHTML = SPEAK ? ICON_SPK : ICON_MUTE;
    }
    if (persist) { SPEAK_PREF = SPEAK ? '1' : '0'; try { localStorage.setItem('mf_babu_speak', SPEAK_PREF); } catch (e) { } }
    if (!SPEAK) stopSpeaking(); else unlockTTS();
  }

  /* ============ "where is my order?" — he looks it up himself ============
     The same check the tracking page makes (track_order: order number AND tracking code,
     rate-limited per visitor). The code is never logged, remembered or sent to the model. */
  var MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
  var ORDNO_SRC = '\\b([a-z]{3})(\\s*[-–]\\s*|\\s*)(' + MONTHS + ')(\\s*[-–]?\\s*)(\\d{1,4})\\b';
  var NOT_TOWN = { for: 1, the: 1, and: 1, end: 1, mid: 1, via: 1, any: 1, our: 1, its: 1, was: 1, sat: 1, sun: 1,
    mon: 1, tue: 1, wed: 1, thu: 1, fri: 1, kwa: 1, hii: 1, due: 1, all: 1, til: 1, too: 1, ago: 1, are: 1, how: 1 };
  var ORDER_RE = /\bwhere('?s| is) (my|our|the) (order|parcel|delivery|package|fish|prawns|shipment)\b|\btrack(ing)? (my|our|the|an|this) (order|parcel|delivery|package)\b|\b(status of|update on) (my|our|the) (order|delivery|parcel)\b|\border status\b|\bhas (it|my order|the order|my parcel|my fish) (been )?(sent|dispatched|left|shipped|delivered)\b|\bwhen will (my|our|the) (order|fish|parcel|delivery) (arrive|come|reach|get here|be delivered)\b|\b(not|never) (yet )?(arrived|reached me|been delivered)\b|\bhaven'?t (received|got) (my|our|the|it)\b|\b(i|we) (have |had )?(already )?paid\b.{0,40}\b(not|still|yet|no)\b|\bpaid but\b|oda yangu (iko|imefika|bado|haija)|imefika wapi|iko wapi oda|haijafika|bado haijafika|mzigo wangu|parcel yangu|nimelipa (lakini|ila|bado)|nimeshalipa (lakini|ila|bado)/i;
  var TRACK = { order: '', code: '', await: false, at: 0 };
  function TL(L, en, sw) { return L === 'sw' ? sw : en; }

  function findOrder(q) {
    var re = new RegExp(ORDNO_SRC, 'gi'), m;
    while ((m = re.exec(String(q)))) {
      if (NOT_TOWN[m[1].toLowerCase()]) continue;
      var n = m[5]; while (n.length < 3) n = '0' + n;
      return { text: m[0], no: m[1].toUpperCase() + '-' + m[3].toUpperCase() + ' ' + n,
               sure: /[-–]/.test(m[2]) || m[5].length === 3 };
    }
    return null;
  }
  function findCode(q, skip) {
    var s = skip ? String(q).replace(skip, ' ') : String(q);
    var toks = s.split(/[\s,.;:!?()"'“”]+/).filter(Boolean);
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (!/^[A-Za-z0-9]{9}$/.test(t) && !/^[A-Za-z0-9]{3}-[A-Za-z0-9]{5}$/.test(t)) continue;
      if (!/[A-Za-z]/.test(t)) continue;                          /* nine digits is a number, not a code */
      if (/\d/.test(t) || t === t.toUpperCase() || (TRACK.await && toks.length <= 2)) return t.toUpperCase();
    }
    return '';
  }
  /* what is kept of a message about an order: never the code */
  function scrub(q) {
    return String(q)
      .replace(new RegExp(ORDNO_SRC, 'gi'), '[order number]')
      .replace(/(\+?254|0)[17][0-9]{8}/g, '[phone]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, '[email]')
      .replace(/\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{7,10}\b|\b[A-Za-z0-9]{3}-[A-Za-z0-9]{5}\b|\b[A-Z]{9}\b/g, '[code]');
  }

  function askForOrder(L) {
    TRACK.await = true; TRACK.at = Date.now();
    say(TL(L, 'Let me look for you. Send me the order number and the tracking code — both are on your WhatsApp receipt.\n\nThe order number is three letters, the month and a number, like XXX-DEC 123. The code is nine letters and numbers.',
              'Ngoja nikuangalie. Nitumie namba ya oda na msimbo wa kufuatilia — vyote viko kwenye risiti yako ya WhatsApp.\n\nNamba ya oda ni herufi tatu, mwezi na namba, kama XXX-DEC 123. Msimbo ni herufi na namba tisa.'),
      'b', waBtn('', TL(L, 'No receipt? Ask the team →', 'Huna risiti? Uliza wafanyakazi →'),
                 TL(L, 'Hello MombasaFish — I would like to know where my order is.', 'Habari MombasaFish — naomba kujua oda yangu imefika wapi.')), 'track_ask');
  }

  function trackFlow(q) {
    if (KIDS) return false;
    if (TRACK.at && Date.now() - TRACK.at > 15 * 60000) TRACK = { order: '', code: '', await: false, at: 0 };
    var L = langOf(q);
    var o = findOrder(q), asking = ORDER_RE.test(q);
    var code = findCode(q, o ? o.text : null);
    var lone = norm(q).trim().split(' ').length === 1;
    if (o && !(o.sure || asking || code || TRACK.await)) o = null;
    if (o && code) { lookup(o.no, code, L); return true; }
    if (o) {
      if (TRACK.code) { lookup(o.no, TRACK.code, L); return true; }
      TRACK.order = o.no; TRACK.await = true; TRACK.at = Date.now();
      later(function () {
        say(TL(L, 'I have the order number, ' + o.no + '. Now the tracking code — nine letters and numbers, on the same WhatsApp receipt.',
                  'Nimeipata namba ya oda, ' + o.no + '. Sasa nipe msimbo wa kufuatilia — herufi na namba tisa, kwenye risiti hiyohiyo ya WhatsApp.'), 'b', '', 'track_ask');
      });
      return true;
    }
    if (code && (TRACK.await || asking || TRACK.order || (lone && /\d/.test(code)))) {
      if (TRACK.order) { lookup(TRACK.order, code, L); return true; }
      TRACK.code = code; TRACK.await = true; TRACK.at = Date.now();
      later(function () {
        say(TL(L, 'I have the tracking code. Now the order number — three letters, the month and a number, like XXX-DEC 123.',
                  'Nimepata msimbo. Sasa nipe namba ya oda — herufi tatu, mwezi na namba, kama XXX-DEC 123.'), 'b', '', 'track_ask');
      });
      return true;
    }
    if (asking) { later(function () { askForOrder(L); }); return true; }
    TRACK.await = false;
    return false;
  }

  function when(t, withTime) {
    try {
      var o = { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short' };
      if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
      return new Date(t).toLocaleString('en-GB', o);
    } catch (e) { return ''; }
  }

  function stageText(o, L) {
    var sw = L === 'sw', s = +o.stage, body;
    var first = String(o.customer_name || '').trim().split(/\s+/)[0] || '';
    if (first.length > 20) first = '';
    var head = TL(L, 'Found it' + (first ? ', ' + first : '') + '. Order ' + o.order_number + ': ',
                     'Nimeipata' + (first ? ', ' + first : '') + '. Oda ' + o.order_number + ': ');
    if (s === -1) {
      body = TL(L, 'it was cancelled. If you have a question about it, the team will explain.',
                   'ilighairiwa. Kama una swali kuihusu, wafanyakazi watakueleza.');
    } else if (s <= 1 && o.awaiting_payment) {
      body = TL(L, 'it is received and waiting for payment. Once the team has sent you the total, pay by M-Pesa Buy Goods Till 4515459 (Hemed Yakub Hanzuan). Packing starts when the payment is in.',
                   'imepokelewa na inasubiri malipo. Wafanyakazi wakishakutumia jumla, lipa kwa M-Pesa Buy Goods Till 4515459 (Hemed Yakub Hanzuan). Tunaanza kufunga malipo yakifika.');
    } else if (s <= 1) {
      body = TL(L, 'it is received and the team is on it. Next it is packed on ice.',
                   'imepokelewa, na wafanyakazi wanaishughulikia. Inayofuata ni kufungwa kwenye barafu.');
    } else if (s === 2) {
      body = TL(L, 'it is being packed on ice right now. Next it goes out to you.',
                   'inafungwa kwenye barafu sasa hivi. Inayofuata ni kutumwa kwako.');
    } else if (s === 3) {
      /* delivery_type is the shop's own code: mombasa (a rider), upcountry (bus or courier; rider_name
         then holds the company, e.g. Dreamline Bus), pickup (collect at the shop) */
      var dt = String(o.delivery_type || '').toLowerCase(), gone = o.dispatched_at ? when(o.dispatched_at, true) : '';
      if (dt === 'pickup') {
        body = TL(L, 'it is ready for you to collect at the shop.', 'iko tayari, unaweza kuichukua dukani.');
      } else {
        body = (dt === 'upcountry'
          ? TL(L, 'it is on its way to you by bus or courier', 'iko njiani kwako kwa basi au courier')
          : TL(L, 'it is on the way with the rider', 'iko njiani na mpelekaji'))
          + (gone ? TL(L, ' — it left ', ' — ilitoka ') + gone : '') + '.';
        if (o.rider_name || o.rider_phone) body += (dt === 'upcountry' ? TL(L, '\n\nSent with: ', '\n\nImetumwa kwa: ') : TL(L, '\n\nRider: ', '\n\nMpelekaji: '))
          + [o.rider_name, o.rider_phone].filter(Boolean).join(', ') + '.';
      }
      if (o.eta_note) body += '\n\n' + o.eta_note;
    } else {
      body = o.confirmed_at
        ? TL(L, 'it has been delivered. You confirmed it on ' + when(o.confirmed_at) + '. Thank you.',
                'imefika. Ulithibitisha kuipokea ' + when(o.confirmed_at) + '. Asante.')
        : TL(L, 'it has been delivered. If it is with you, confirm it on the tracking page.',
                'imefika. Kama iko mikononi mwako, thibitisha kwenye ukurasa wa kufuatilia.');
    }
    return head + body;
  }

  function lookup(no, code, L) {
    TRACK = { order: '', code: '', await: false, at: 0 };
    var team = waBtn('', TL(L, 'Ask the team on WhatsApp →', 'Uliza wafanyakazi WhatsApp →'),
                     TL(L, 'Hello MombasaFish — please check my order ' + no + '.', 'Habari MombasaFish — naomba mniangalilie oda ' + no + '.'));
    thinking(true, TL(L, 'Looking for ' + no, 'Natafuta ' + no));
    rpc('track_order', { p_order: no, p_code: code })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) { return { ok: r.ok, j: j }; });
      })
      .then(function (res) {
        thinking(false);
        var o = res.ok && Array.isArray(res.j) ? res.j[0] : null;
        if (o) {
          say(stageText(o, L), 'b', trackPageBtn(o.order_number, code) + (+o.stage === -1 ? team : ''), 'track_found');
          return;
        }
        var busy = !res.ok && res.j && /too many/i.test(String(res.j.message || ''));
        say(busy
            ? TL(L, 'Too many tries for now. Wait fifteen minutes, or ask the team — they will look it up for you.',
                    'Majaribio ni mengi mno kwa sasa. Subiri dakika kumi na tano, au uliza wafanyakazi — watakuangalilia.')
            : TL(L, 'I could not find order ' + no + ' with that code. Check both on your WhatsApp receipt — the code is nine letters and numbers, and the letter O and the number 0 look alike.',
                    'Sijaipata oda ' + no + ' kwa msimbo huo. Angalia vyote viwili kwenye risiti yako ya WhatsApp — msimbo ni herufi na namba tisa, na herufi O na namba 0 hufanana.'),
          'b', team, 'track_missing');
      })
      .catch(function () {
        thinking(false);
        say(TL(L, 'I could not reach the order book just now. Try again in a minute, or ask the team.',
                  'Sijafika kwenye daftari la oda sasa hivi. Jaribu tena baada ya dakika moja, au uliza wafanyakazi.'), 'b', team, 'track_missing');
      });
  }

  /* ============ delivery: exact prices from the list on record ============
     Used when the model cannot answer, and for the delivery chip. */
  var DELIV_RE = /\b(deliver\w*|send (it |them |the fish )?to|ship(ping)?|courier|transport|parcel|g4s|dreamline|naekana)\b|usafiri|mnaleta|mtaleta|mnatuma|kutuma|kufikisha|mnafikisha|mnasafirisha/i;
  var COUNTIES = ('nairobi|mombasa|kwale|kilifi|tana river|lamu|taita taveta|garissa|wajir|mandera|marsabit|isiolo|meru|tharaka nithi|embu|kitui|machakos|makueni|nyandarua|nyeri|kirinyaga|muranga|kiambu|turkana|west pokot|samburu|trans nzoia|uasin gishu|elgeyo marakwet|nandi|baringo|laikipia|nakuru|narok|kajiado|kericho|bomet|kakamega|vihiga|bungoma|busia|siaya|kisumu|homa bay|migori|kisii|nyamira').split('|');
  var TOWNS = { eldoret: 'uasin gishu', thika: 'kiambu', ruiru: 'kiambu', kikuyu: 'kiambu', juja: 'kiambu', limuru: 'kiambu', ruaka: 'kiambu',
    ngong: 'kajiado', kitengela: 'kajiado', rongai: 'kajiado', kiserian: 'kajiado', 'athi river': 'machakos', mlolongo: 'machakos', syokimau: 'machakos',
    naivasha: 'nakuru', gilgil: 'nakuru', nanyuki: 'laikipia', nyahururu: 'laikipia', malindi: 'kilifi', watamu: 'kilifi', mtwapa: 'kilifi',
    mariakani: 'kilifi', diani: 'kwale', ukunda: 'kwale', msambweni: 'kwale', shimoni: 'kwale', kitale: 'trans nzoia', voi: 'taita taveta',
    karatina: 'nyeri', kerugoya: 'kirinyaga', wote: 'makueni', kibwezi: 'makueni', emali: 'makueni', nyali: 'mombasa', bamburi: 'mombasa',
    kisauni: 'mombasa', likoni: 'mombasa', changamwe: 'mombasa', tudor: 'mombasa', shanzu: 'mombasa', mikindani: 'mombasa',
    westlands: 'nairobi', karen: 'nairobi', kilimani: 'nairobi', lavington: 'nairobi', kileleshwa: 'nairobi', parklands: 'nairobi',
    runda: 'nairobi', kasarani: 'nairobi', embakasi: 'nairobi', langata: 'nairobi', donholm: 'nairobi', umoja: 'nairobi', roysambu: 'nairobi' };
  function placeOf(q) {
    var s = norm(String(q).replace(/['’]/g, ''));
    for (var t in TOWNS) if (s.indexOf(' ' + t + ' ') > -1) return TOWNS[t];
    for (var i = 0; i < COUNTIES.length; i++) if (s.indexOf(' ' + COUNTIES[i] + ' ') > -1) return COUNTIES[i];
    return '';
  }
  function cap(s) { return String(s).replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); }
  var RATES = null;
  function loadRates() {
    if (RATES) return Promise.resolve(RATES);
    return rpc('mfm_babu_delivery_rates', {})
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (j) { RATES = Array.isArray(j) ? j : []; return RATES; })
      .catch(function () { return []; });
  }
  function deliveryAnswer(q, L) {
    var place = placeOf(q);
    return Promise.all([loadRates(), loadBoxes()]).then(function (res) {
      var rates = res[0] || [];
      var cool = COOLERS.map(function (c) { return c.kg + ' kg KES ' + money(c.kes); }).join(', ');
      var coolLine = TL(L, '\n\nThe fish travels on ice in a cooler box, charged at cost' + (cool ? ': ' + cool + '.' : '.'),
                           '\n\nSamaki husafiri kwenye barafu ndani ya kikapu cha baridi, kwa bei ya gharama' + (cool ? ': ' + cool + '.' : '.'));
      var tail = TL(L, '\n\nThe team confirms the total before you pay. We never promise the day — the sea decides what lands.',
                       '\n\nWafanyakazi wanathibitisha jumla kabla hujalipa. Hatuahidi siku — bahari ndiyo huamua kinachofika.');
      if (place === 'mombasa') return { text: TL(L,
        'Within Mombasa a rider brings it, usually the same day. The rider’s fee depends on the area, and the team confirms it with your total before you pay. You can also collect at the shop.',
        'Ndani ya Mombasa analeta mpelekaji, kwa kawaida siku hiyohiyo. Bei yake inategemea eneo, na wafanyakazi wanaithibitisha pamoja na jumla kabla hujalipa. Unaweza pia kuchukua dukani.'), extra: '' };
      var mine = rates.filter(function (r) { return r.county && norm(r.county).trim() === place; });
      if (place && mine.length) {
        var opts = mine.map(function (r) { return r.courier + ' KES ' + money(r.kes); }).join(TL(L, ', or ', ', au '));
        return { text: TL(L, 'To ' + cap(place) + ': ', 'Kwenda ' + cap(place) + ': ') + opts + '.' + coolLine + tail, extra: '' };
      }
      if (place) return { text: TL(L,
        'We send to ' + cap(place) + ' by bus parcel or courier, packed on ice. There is no fixed price on my list for ' + cap(place) + ', so the team quotes it with your total before you pay.',
        'Tunatuma ' + cap(place) + ' kwa basi au courier, samaki wakiwa kwenye barafu. Sina bei ya ' + cap(place) + ' kwenye orodha yangu, kwa hivyo wafanyakazi wataitaja pamoja na jumla kabla hujalipa.') + coolLine,
        extra: waBtn(q, TL(L, 'Ask the team for a quote →', 'Omba bei kwa wafanyakazi →')) };
      var list = rates.filter(function (r) { return r.county; })
        .map(function (r) { return cap(r.county) + ': ' + r.courier + ' KES ' + money(r.kes); }).join('\n');
      return { text: TL(L, 'Mombasa: by rider, usually the same day; the fee is confirmed with your total.',
                           'Mombasa: kwa mpelekaji, kwa kawaida siku hiyohiyo; bei yake inathibitishwa pamoja na jumla.')
          + (list ? '\n\n' + TL(L, 'Delivery prices on my list:\n', 'Bei za usafiri nilizonazo:\n') + list : '')
          + coolLine + '\n\n' + TL(L, 'Anywhere else, the team quotes it. Tell me your town.', 'Kwingineko, wafanyakazi wanataja bei. Niambie mji wako.'),
        extra: '' };
    });
  }

  /* ---------- the rulebook: chips first, and everything when the model cannot answer ---------- */
  function reply(q, m, ctx) {
    ctx = ctx || {};
    if (!m) {
      if (!ctx.triedModel && ASK_URL) { viaModel(q, ctx.hist || [], function () { giveUp(q); }); return; }
      giveUp(q);
      return;
    }
    var cards = function () {
      return (m.f || []).map(function (s) { return cardHTML(s, m.qty && m.qty[s], m.added); }).join('');
    };
    var extra = '';
    if (m.cart) {
      extra = cards() + basketLink();
    } else if (m.doc) {
      extra = '<a class="bs-card bs-doc" href="' + BASE + m.doc.href + '">'
        + '<span><b>' + esc(m.doc.title) + '</b><i>' + T('Read it →', 'Soma →') + '</i></span></a>';
    } else if (m.boxes) {
      extra = (BOXES || []).map(boxCardHTML).join('')
        + '<a class="bs-wa bs-dark" href="' + BASE + 'catalogue.html#boxes">' + T('See all the boxes →', 'Ona visanduku vyote →') + '</a>';
    } else {
      extra = cards();
      if (m.wa) extra += waBtn(q, T('Ask the team on WhatsApp →', 'Uliza wafanyakazi kwenye WhatsApp →'));
    }
    if (m.f && m.f.length && CAT.length) { var lp = bySlug(m.f[0]); if (lp) LAST = lp; }
    var text = (langOf(q) === 'sw' && m.sw) ? m.sw : m.a;
    say(text, 'b', extra, m.cart ? 'cart' : null);
  }

  var WANTS_DOC = /\brecipe|\brecipes|mapishi|\bstory|\barticle|\bblog|read about|wrote about/i;

  function rules(q, ctx) {
    var L = langOf(q);
    /* the monsoon */
    if (SEASON_RE.test(q)) { later(function () { say(seasonAnswer(L), 'b', ''); }); return; }
    /* substitution — what to take instead */
    if (SUB_RE.test(q)) {
      var sp = findProduct(q) || LAST;
      var sa = sp ? subAnswer(sp, q, L) : null;
      if (sa) { later(function () { say(sa.text, 'b', sa.f.map(function (s) { return cardHTML(s); }).join('')); }, 300); return; }
    }
    /* how to tell a fresh fish */
    if (FRESH_RE.test(q)) { later(function () { say(freshAnswer(L), 'b', ''); }); return; }
    /* the cooking went wrong */
    if (TROUBLE_RE.test(q)) {
      var ta = troubleAnswer(q, L);
      if (ta) { later(function () { say(ta, 'b', ''); }, 300); return; }
    }
    /* a question about feeding an animal is not a fish question at all */
    if (/\b(dog|dogs|puppy|cat|cats|kitten|pet|mbwa|paka)\b/i.test(q)) {
      loadSections().then(function () { later(function () { reply(q, matchSection(q), ctx); }, 120); });
      return;
    }
    /* nothing is wasted */
    if (WASTE_RE.test(q) && !NOT_WASTE.test(q)) { later(function () { say(wasteAnswer(L), 'b', ''); }); return; }
    /* delivery: the prices on record, never a guess */
    if (DELIV_RE.test(q) && !KIDS) {
      deliveryAnswer(q, L).then(function (d) { later(function () { say(d.text, 'b', d.extra, 'delivery'); }, 120); });
      return;
    }
    var di = deepIntent(q);
    if (di) {
      loadFishPage(di.slug).then(function (sec) {
        var body = sec[di.heading];
        later(function () {
          if (body) reply(q, { a: di.product.title + ' — ' + di.heading.toLowerCase() + '.\n\n' + body, f: [di.slug] }, ctx);
          else reply(q, match(q), ctx);
        }, 120);
      });
      return;
    }
    if (WANTS_DOC.test(q)) {
      loadDocs().then(function () { var d = matchDocs(q); later(function () { reply(q, d || match(q), ctx); }, 120); });
      return;
    }
    if (isBoxQ(q)) {
      loadBoxes().then(function () { var ba = boxAnswer(L); later(function () { reply(q, ba || match(q), ctx); }, 160); });
      return;
    }
    var m = match(q);
    if (m) { later(function () { reply(q, m, ctx); }, 260); return; }
    loadDocs().then(function () {
      var d = matchDocs(q);
      if (d) { later(function () { reply(q, d, ctx); }, 120); return; }
      /* before giving up, read the rest of his own house */
      loadSections().then(function () { later(function () { reply(q, matchSection(q), ctx); }, 120); });
    });
  }

  function answer(q, chip) {
    q = String(q || '').trim().slice(0, 400);
    if (!q || BUSY) return;
    var hist = HIST.slice(-8);
    PENDING = null;
    mark();
    panel.classList.add('bs-on');
    stopSpeaking();
    say(q, 'u');
    input.value = '';

    /* 0. an order is being taken: this is most likely the next detail (kept out of logs and memory) */
    if (ORD && orderStep(q)) { remember('u', '[order details]'); return; }
    if (ORD) ORD.remind = true;
    PENDING = scrub(q);
    remember('u', scrub(q));

    /* 1. his own order: looked up, never guessed */
    if (trackFlow(q)) return;

    /* 1b. "I want to order" — he takes it right here ("I want to order 2 kg nguru" first goes in the basket) */
    if (!KIDS && ORDER_NOW_RE.test(q) && !findProduct(q)) {
      PENDING = null;
      var Lo = langOf(q);
      later(function () { startOrder(Lo, q); });
      return;
    }

    /* 2. manners: greetings, thanks, who he is — instant */
    var stripped = q.replace(GREETINGS_ONLY, '').trim();
    /* "hi there", "hello babu", "habari mzee" — the tail is address,
       not a question. Treat the whole thing as a plain greeting. */
    if (stripped && /^(there|babu|samaki|mzee|sir|madam|bwana|friend|my friend|again|to you|everyone)[\s!.?]*$/i.test(stripped)) stripped = '';
    var greeted = stripped && stripped.length < q.length;
    var tm = talkMatch(q);
    if (tm && (!greeted || !stripped)) {
      if (tm.id === 'order') { later(function () { askForOrder(langOf(q)); }); return; }
      later(function () {
        var extra = '';
        var LS = langOf(q) === 'sw';
        if (tm.wa)   extra = waBtn(q, LS ? 'Zungumza na wafanyakazi kwenye WhatsApp →' : 'Talk to the team on WhatsApp →');
        if (tm.link) extra = '<a class="bs-wa bs-dark" href="' + BASE + tm.link + '">' + tm.linkLabel + '</a>';
        say((LS && tm.sw) ? tm.sw() : tm.reply(), 'b', extra);
      });
      return;
    }
    if (greeted && stripped) q = stripped;   // "hello, which fish has no bones" -> answer the fish

    var L = langOf(q);

    /* 3. the basket: exact things, done exactly */
    var B = parseBudget(q);
    if (B && !findProduct(q)) { budgetReply(B, L); return; }
    if (CART_RE.test(q)) {
      loadBoxes().then(function () {
        later(function () { say(cartAdvice(L), 'b', basketLink(), 'cart'); }, 200);
      });
      return;
    }
    var ci = cartIntent(q);
    if (ci) { later(function () { reply(q, ci, { triedModel: true }); }, 260); return; }

    /* 4. the chips are questions he was built for: the rulebook answers them at once */
    /* (on a recipe page "How much for six people?" is about that recipe: the model reads the page) */
    if (chip && !KIDS && !/recipes/.test(path)) { rules(q, { hist: hist }); return; }

    /* 5. everything else: think about it properly, and fall back on the rulebook */
    if (isBoxQ(q)) loadBoxes();
    if (ASK_URL) { viaModel(q, hist, function () { rules(q, { hist: hist, triedModel: true }); }); return; }
    rules(q, { hist: hist, triedModel: true });
  }

  /* "nina 2000, nipe nini?" — a mixed basket for the money, one tap to add it all */
  function budgetReply(B, L) {
    var bk = budgetBasket(B, L);
    if (!bk) {
      var cheapest = CAT.filter(function (p) { return p.unit === 'kg'; })
                        .sort(function (a, c) { return a.price - c.price; })[0];
      if (!cheapest) { rules('budget', { triedModel: true }); return; }
      later(function () {
        say(L === 'sw'
          ? 'KES ' + B.toLocaleString() + ' haitoshi kilo moja, mwanangu. Rahisi kuliko wote ni '
            + (cheapest.sub || cheapest.title) + ' kwa ' + cheapest.price + ' kilo.\n\nNusu kilo inawezekana ukiuliza. Au weka akiba kidogo ufike ' + cheapest.price + '.'
          : 'KES ' + B.toLocaleString() + ' will not cover a kilo, mwanangu. The cheapest we have is '
            + (cheapest.sub || cheapest.title) + ' at ' + cheapest.price + ' the kilo.\n\nHalf a kilo we can discuss. Or wait until you have ' + cheapest.price + '.', 'b', '');
      }, 280);
      return;
    }
    later(function () {
      var head = L === 'sw'
        ? 'Kwa KES ' + B.toLocaleString() + ', hivi ndivyo ningechukua:'
        : 'For KES ' + B.toLocaleString() + ', this is what I would take:';
      var body = bk.rows.map(function (r) {
        return '· ' + r.line + ' — ' + r.kg + ' kg — KES ' + r.cost.toLocaleString();
      }).join('\n');
      var foot = (L === 'sw' ? '\n\nJumla: KES ' : '\n\nTotal: KES ') + bk.spent.toLocaleString()
        + (bk.left >= 100
            ? (L === 'sw' ? '. Zimebaki ' + Math.round(bk.left) + '.' : '. That leaves ' + Math.round(bk.left) + '.')
            : '.');
      var why = L === 'sw'
        ? '\n\nNimechanganya ili upate aina mbalimbali, si kitu kimoja kwa wingi.'
        : '\n\nI have mixed it so you get variety, not one thing in bulk.';
      var msg = say(head + '\n\n' + body + foot + why, 'b',
        '<button class="bs-wa bs-dark bs-addall" type="button">'
        + (L === 'sw' ? 'Weka vyote kwenye kikapu →' : 'Add all to my basket →') + '</button>', 'product');
      var btn = msg.querySelector('.bs-addall');
      if (btn) btn.addEventListener('click', function () {
        bk.pick.forEach(function (it) { addToCart(it.p, it.kg); });
        logTap('add_cart', 'budget basket');
        btn.textContent = L === 'sw' ? 'Imewekwa ✓' : 'Added ✓';
        btn.disabled = true;
        btn.insertAdjacentHTML('afterend', basketLink());
      });
    }, 300);
  }

  function paintChips() {
    chips.innerHTML = '';
    chipSet().forEach(function (c) {
      var el = document.createElement('button');
      el.type = 'button'; el.textContent = c;
      el.addEventListener('click', function () { answer(c, true); });
      chips.appendChild(el);
    });
  }
  paintChips();

  /* the EN / SW switch */
  var langBtn = panel.querySelector('#bsLang');
  langBtn.setAttribute('aria-label', LANG === 'sw' ? 'Switch to English' : 'Badilisha kwa Kiswahili');
  function placeholder() {
    return T(KIDS ? 'Ask about the sea…' : 'Ask about fish, prices, your order…',
             KIDS ? 'Uliza kuhusu bahari…' : 'Uliza kuhusu samaki, bei, oda yako…');
  }
  input.placeholder = placeholder();
  langBtn.addEventListener('click', function () {
    LANG = (LANG === 'sw') ? 'en' : 'sw';
    try { localStorage.setItem('mf_babu_lang', LANG); } catch (e) {}
    langBtn.textContent = (LANG === 'sw') ? 'EN' : 'SW';
    langBtn.setAttribute('aria-label', LANG === 'sw' ? 'Switch to English' : 'Badilisha kwa Kiswahili');
    input.placeholder = placeholder();
    paintChips();
    GREET = greetText();
    say(T('English it is. Ask me anything.', 'Haya — tuzungumze Kiswahili. Niulize lolote.'), 'b');
  });

  if (camBtn && fileIn) {
    camBtn.addEventListener('click', function () { if (!BUSY) fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0];
      fileIn.value = '';
      if (f && /^image\//.test(f.type || 'image/')) askPhoto(f);
    });
  }
  if (micBtn) micBtn.addEventListener('click', listen);
  if (spkBtn) {
    setSpeak(SPEAK, false);
    spkBtn.addEventListener('click', function () { setSpeak(!SPEAK, true); if (SPEAK) logTap('tap_speak', 'read aloud'); });
  }
  input.addEventListener('input', function () { if (input.value) stopSpeaking(); });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (BUSY) return;                     /* one question at a time: the answer is on its way */
    var v = input.value.trim();
    if (v) answer(v);
  });

  /* ---------- what people do with his answers ---------- */
  function onShop() { return /catalogue/.test(path) && !!document.getElementById('oview'); }
  function openBasket() {
    var v = document.getElementById('oview');
    if (v && document.body.classList.contains('cart-open')) v.click();
  }
  log.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var opt = t.closest('.bs-opt');
    if (opt) {
      e.preventDefault();
      if (opt.disabled || BUSY) return;
      var box = opt.closest('.bs-opts');
      if (box) box.querySelectorAll('.bs-opt').forEach(function (b) { b.disabled = true; });
      answer(opt.getAttribute('data-v') || opt.textContent);
      return;
    }
    var ord = t.closest('.bs-ord');
    if (ord) {
      e.preventDefault();
      logTap('tap_order', 'order here');
      answer(T('Order now', 'Agiza sasa'));
      return;
    }
    var aset = t.closest('.bs-addset');
    if (aset) {
      e.preventDefault();
      if (aset.disabled) return;
      var list = [];
      try { list = JSON.parse(aset.getAttribute('data-set') || '[]'); } catch (x) { list = []; }
      list.forEach(function (it) { var p = bySlug(it[0]); if (p) addToCart(p, +it[1] || 1); });
      aset.disabled = true;
      var go = aset.getAttribute('data-go');
      aset.textContent = go ? TL(go, 'Added ✓', 'Imewekwa ✓') : T('Added ✓', 'Imewekwa ✓');
      logTap('add_cart', 'set: ' + list.map(function (it) { return it[0]; }).join(' '));
      if (go) { answer(TL(go, 'Order now', 'Agiza sasa')); return; }
      var m0 = aset.closest('.bs-msg'), g0 = m0 && m0.querySelector('.bs-go');
      if (g0) g0.outerHTML = basketLink(); else aset.insertAdjacentHTML('afterend', basketLink());
      return;
    }
    var add = t.closest('.bs-add');
    if (add) {
      e.preventDefault();
      if (add.disabled) return;
      var n = parseFloat(add.getAttribute('data-n')) || 1, p = null, what = '';
      if (add.getAttribute('data-box')) {
        var b = (BOXES || []).filter(function (x) { return x.cart === add.getAttribute('data-box'); })[0];
        if (b) { p = { cart: b.cart }; what = 'box: ' + b.name; }
      } else {
        p = bySlug(add.getAttribute('data-slug'));
        what = add.getAttribute('data-slug');
      }
      if (!p) return;
      addToCart(p, n);
      add.disabled = true;
      add.textContent = T('Added ✓', 'Imewekwa ✓');
      logTap('add_cart', what);
      var msg = add.closest('.bs-msg'), go = msg && msg.querySelector('.bs-go');
      if (go) go.outerHTML = basketLink();
      else if (msg && msg.lastChild) msg.lastChild.insertAdjacentHTML('beforeend', basketLink());
      return;
    }
    var a = t.closest('a');
    if (!a || !log.contains(a)) return;
    var href = a.getAttribute('href') || '';
    if (/wa\.me/.test(href)) logTap('tap_whatsapp', 'whatsapp');
    else if (/catalogue\.html#cart/.test(href)) {
      logTap('tap_cart', 'basket');
      if (onShop()) { e.preventDefault(); close(); setTimeout(openBasket, 240); }
    }
    else if (/track\.html/.test(href)) logTap('tap_track', 'tracker');
    else if (a.classList.contains('bs-doc')) logTap('tap_doc', href.replace(/^.*\//, '').slice(0, 60));
    else if (a.classList.contains('bs-cl')) {
      logTap('tap_product', a.getAttribute('data-slug') || href.replace(/^.*\//, ''));
      if (onShop() && /#/.test(href)) close();
    }
    else if (/#boxes/.test(href)) { logTap('tap_product', 'boxes'); if (onShop()) close(); }
  });

  var opened = false;
  function open() {
    hideBtn.style.display = 'none';
    logQ('-', 'opened');
    warm();
    panel.classList.add('open');
    requestAnimationFrame(function () { panel.classList.add('in'); });
    if (window.matchMedia('(max-width:760px)').matches) {
      PREV_OVERFLOW = document.body.style.overflow;
      document.body.style.overflow = 'hidden';        /* the page must not scroll under the sheet */
    }
    fab.style.display = 'none';
    if (tip) tip.remove(), tip = null;
    if (!opened) {
      opened = true;
      var ban = document.createElement('img');
      ban.className = 'bs-scene'; ban.alt = '';
      ban.src = BASE + 'images/babu-scene-2.svg';
      ban.width = 400; ban.height = 210;
      log.appendChild(ban);
      say(GREET, 'b');
    }
    /* on a phone the keyboard would cover the greeting and the chips: let them tap the box themselves */
    if (!window.matchMedia('(pointer: coarse)').matches) setTimeout(function () { input.focus({ preventScroll: true }); }, 80);
  }
  var PREV_OVERFLOW = '', closeT = null;
  function close() {
    if (!panel.classList.contains('open')) return;
    stopSpeaking();
    if (listening && rec) { try { rec.abort(); } catch (e) { } }
    panel.classList.remove('in');
    document.body.style.overflow = PREV_OVERFLOW;
    clearTimeout(closeT);
    closeT = setTimeout(function () { panel.classList.remove('open'); }, 220);
    if (!isOff()) { fab.style.display = ''; hideBtn.style.display = ''; }
  }

  var OFF = 'mf_babu_off';
  function isOff() { try { return sessionStorage.getItem(OFF) === '1'; } catch (e) { return false; } }
  function hideBabu() {
    fab.style.display = 'none';
    hideBtn.style.display = 'none';
    if (tip) { tip.remove(); tip = null; }
    logQ('-', 'dismissed');
    try { sessionStorage.setItem(OFF, '1'); } catch (e) {}
  }
  hideBtn.addEventListener('click', function (e) { e.stopPropagation(); hideBabu(); });
  if (isOff()) { fab.style.display = 'none'; hideBtn.style.display = 'none'; }

  fab.addEventListener('click', open);
  panel.querySelector('.bs-close').addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('open')) close();
  });

  /* ---------- arrival: one wave and one note, on the pages where people read about fish ----------
     Not on the Shop page or the home page: people there are busy enough, and hid him 488 times. */
  var tip = null;
  function invite() {
    if (isOff() || panel.classList.contains('open')) return;
    if (!/fishguide|\/fish\/|\/ocean|recipes/.test(path)) return;
    if (!STILL) { fab.classList.add('wave'); setTimeout(function () { fab.classList.remove('wave'); }, 700); }
    try { if (sessionStorage.getItem('bs_seen')) return; sessionStorage.setItem('bs_seen', '1'); } catch (e) { return; }
    var msg = KIDS ? T('Karibu. Ask me about the sea.', 'Karibu. Niulize kuhusu bahari.')
      : /\/fish\//.test(path) ? T('Karibu. Ask me about this fish, or how much you need.', 'Karibu. Niulize kuhusu samaki huyu, au kiasi unachohitaji.')
      : /recipes/.test(path) ? T('Karibu. Ask me what to buy for this, and how much.', 'Karibu. Niulize ununue nini kwa hili, na kiasi gani.')
      : T('Karibu. Ask me which fish suits your table.', 'Karibu. Niulize samaki gani anafaa meza yako.');
    tip = document.createElement('div');
    tip.className = 'bs-tip';
    tip.setAttribute('role', 'status');
    tip.innerHTML = esc(msg) + '<button class="bs-x" type="button" aria-label="Dismiss">&times;</button>';
    document.body.appendChild(tip);
    requestAnimationFrame(function () { if (tip) tip.classList.add('in'); });
    tip.querySelector('.bs-x').addEventListener('click', function (e) {
      e.stopPropagation(); if (tip) { tip.remove(); tip = null; }
    });
    tip.addEventListener('click', open);
    setTimeout(function () { if (tip) { tip.classList.remove('in'); setTimeout(function () { if (tip) tip.remove(), tip = null; }, 320); } }, 7000);
  }

  var fired = false;
  function arm() {
    if (fired) return; fired = true; invite();
  }
  setTimeout(arm, 8000);
  window.addEventListener('scroll', function () {
    if (window.pageYOffset > document.body.scrollHeight * 0.2) arm();
  }, { passive: true });

  /* ---------- catalogue ---------- */
  fetch(BASE + 'fish-index.json')
    .then(function (r) { return r.json(); })
    .then(function (j) { CAT = j; })
    .catch(function () { CAT = []; });
})();
