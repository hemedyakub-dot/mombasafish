# -*- coding: utf-8 -*-
"""Publish one new blog post from a JSON spec.

Usage:  python3 blog_publish.py post.json [--date 2026-12-04] [--dry-run]
        python3 blog_publish.py --which-section [morning|evening]   # today's section from the rotation

post.json:
{
  "id": "changu-clean-and-fry",               # url slug, a-z 0-9 and -, must be new
  "section": "kitchen",                        # one of SECTIONS below
  "title": "How to Clean and Fry a Whole Changu",
  "excerpt": "One or two plain sentences (shown on the card and in Google).",
  "body_html": "<p>...</p><h2>...</h2>...",     # article body, no <h1>, links to site pages like catalogue.html
  "image": "changu.jpg",                       # a file that already exists in images/
  "products": [["changu", "Emperor Fish · Changu"]]   # fish/<slug>.html pages, 0-4 of them
}

What it does: writes blog/<id>.html, puts a card at the top of blog.html (and adds the
section filter button if it is new), updates the blog ItemList schema, and adds the page
to sitemap.xml. Existing posts are never touched. It refuses posts that break the rules
(prices, missing images, unknown fish pages, duplicate ids).
"""
import re, os, sys, json, html, datetime

BASE = "https://mombasafish.com"
ROOT = os.path.dirname(os.path.abspath(__file__))

# code -> (filter label, pill / section name)
SECTIONS = {
    "journey":   ("Journey", "Fisherman Journey"),
    "kitchen":   ("Kitchen", "Swahili Kitchen"),
    "guide":     ("Product Guide", "Product Guide"),
    "blue":      ("Blue Economy", "Blue Economy"),
    "naturals":  ("Coast Naturals", "Coast Naturals"),
    "ocean":     ("Ocean Life", "Ocean Life"),
    "shimoni":   ("Shimoni Life", "Shimoni Life"),
    "basics":    ("Seafood Basics", "Seafood Basics"),
    "wholesale": ("Wholesale", "Wholesale & Business"),
    "trace":     ("Traceability", "Traceability"),
}
# Order of the filter buttons, and the posting rotation: 2 posts a day (morning, evening),
# each section comes round every 5 days. Morning takes the even places, evening the odd ones.
SECTION_ORDER = ["journey", "kitchen", "guide", "blue", "naturals", "ocean", "shimoni", "basics", "wholesale", "trace"]
ROTATION_START = datetime.date(2026, 12, 4)


def section_for(date, slot):
    """slot 0 = morning, 1 = evening."""
    n = (date - ROTATION_START).days
    return SECTION_ORDER[(2 * n + slot) % len(SECTION_ORDER)]


NAV = [("../index.html", "Home"), ("../catalogue.html", "Shop"), ("../fishguide.html", "Fish Guide"),
       ("../track.html", "Track Order"), ("../blog.html", "Blog"), ("../about.html", "About"),
       ("../ecosystem.html", "Ecosystem")]
e = lambda s: html.escape(s, quote=True)
strip = lambda s: re.sub(r"<[^>]+>", "", s)


def die(msg):
    print("REFUSED:", msg)
    sys.exit(1)


def p(*a):
    return os.path.join(ROOT, *a)


def fixpaths(x):
    x = re.sub(r'href="(?!https?:|mailto:|tel:|#|\.\./)([a-z0-9-]+(?:/[a-z0-9-]+)?\.html)', r'href="../\1', x)
    x = re.sub(r'src="images/', 'src="../images/', x)
    return x


def wordcount(x):
    return len(strip(x).split())


def validate(post):
    for k in ("id", "section", "title", "excerpt", "body_html", "image"):
        if not post.get(k) or not str(post[k]).strip():
            die("missing field %s" % k)
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", post["id"]) or len(post["id"]) > 70:
        die("bad id %r" % post["id"])
    if os.path.exists(p("blog", post["id"] + ".html")):
        die("a post with id %s already exists" % post["id"])
    if post["section"] not in SECTIONS:
        die("unknown section %s (use one of %s)" % (post["section"], ", ".join(SECTIONS)))
    if not os.path.exists(p("images", post["image"])):
        die("image images/%s does not exist" % post["image"])
    for slug, label in post.get("products", []):
        if not os.path.exists(p("fish", slug + ".html")):
            die("product page fish/%s.html does not exist" % slug)
    if len(post.get("products", [])) > 4:
        die("at most 4 products")
    text = strip(post["title"] + " " + post["excerpt"] + " " + post["body_html"])
    if re.search(r"\b(KES|Ksh|KSh|shillings?)\s?[\d,]+|\b[\d,]+\s?(KES|Ksh|\/-)", text, re.I):
        die("prices are not allowed in posts (prices change; link to the catalogue instead)")
    if re.search(r"<\s*(script|iframe|style|form|h1)\b", post["body_html"], re.I):
        die("body_html may not contain script/iframe/style/form/h1")
    wc = wordcount(post["body_html"])
    if wc < 350:
        die("body is only %d words (minimum 350)" % wc)
    if len(post["title"]) > 110:
        die("title too long")
    # balanced tags check (rough)
    for tag in ("p", "h2", "h3", "ul", "ol", "li", "a", "strong", "em", "blockquote"):
        o = len(re.findall(r"<%s[\s>]" % tag, post["body_html"]))
        c = len(re.findall(r"</%s>" % tag, post["body_html"]))
        if o != c:
            die("unbalanced <%s> tags (%d open, %d close)" % (tag, o, c))


def product_img(slug):
    for cand in (slug + ".jpg", slug.split("-")[0] + ".jpg"):
        if os.path.exists(p("images", cand)):
            return cand
    return "logo.jpg"


def related(post_id, n=3):
    """Latest other posts from blog.html cards."""
    src = open(p("blog.html"), encoding="utf-8").read()
    out = []
    for m in re.finditer(r'<a class="pcard" data-p="[a-z]+" href="blog/([a-z0-9-]+)\.html">[\s\S]*?<span class="pill">([^<]*)</span>\s*<h3>(.*?)</h3>', src):
        pid, pill, title = m.groups()
        if pid != post_id:
            out.append((pid, html.unescape(title), pill))
        if len(out) >= n:
            break
    return out


def build(post, date):
    sec = SECTIONS[post["section"]][1]
    url = "%s/blog/%s" % (BASE, post["id"])
    img = "%s/images/%s" % (BASE, post["image"])
    iso = date.isoformat()
    human = "%d %s %d" % (date.day, date.strftime("%b"), date.year)
    desc = strip(post["excerpt"])[:158]
    body = fixpaths(post["body_html"].strip())
    ld = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": post["title"][:110],
          "description": strip(post["excerpt"]), "image": [img],
          "datePublished": iso, "dateModified": iso,
          "articleSection": sec, "wordCount": wordcount(post["body_html"]),
          "inLanguage": "en-KE", "mainEntityOfPage": {"@type": "WebPage", "@id": url},
          "author": {"@type": "Organization", "name": "MombasaFish", "url": BASE + "/"},
          "publisher": {"@type": "Organization", "name": "MombasaFish", "@id": BASE + "/#business",
                        "logo": {"@type": "ImageObject", "url": BASE + "/images/logo.jpg"}}}
    crumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
        {"@type": "ListItem", "position": 2, "name": "Blog", "item": BASE + "/blog"},
        {"@type": "ListItem", "position": 3, "name": post["title"], "item": url}]}
    h = ['<!DOCTYPE html>', '<html lang="en">', '<head>', '<meta charset="UTF-8">', '<style>@view-transition{navigation:auto}</style>',
         '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
         '<title>%s | MombasaFish</title>' % e(post["title"]),
         '<meta name="description" content="%s">' % e(desc),
         '<link rel="canonical" href="%s">' % url,
         '<meta property="og:type" content="article">', '<meta property="og:locale" content="en_KE">',
         '<meta property="og:site_name" content="MombasaFish">',
         '<meta property="og:title" content="%s">' % e(post["title"]),
         '<meta property="og:description" content="%s">' % e(desc),
         '<meta property="og:url" content="%s">' % url,
         '<meta property="og:image" content="%s">' % img,
         '<meta property="article:published_time" content="%s">' % iso,
         '<meta property="article:section" content="%s">' % e(sec),
         '<meta name="twitter:card" content="summary_large_image">',
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
         '<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=IBM+Plex+Mono&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">',
         '<link rel="icon" href="../images/logo.jpg">',
         '<link rel="stylesheet" href="../style.css?v=20261213">',
         '<script type="application/ld+json">%s</script>' % json.dumps(ld, ensure_ascii=False),
         '<script type="application/ld+json">%s</script>' % json.dumps(crumb, ensure_ascii=False),
         '</head>', '<body>',
         '<div class="annc">Fresh catch daily · Order on WhatsApp <a href="https://wa.me/254113286336">0113 286 336</a> · Pay with M-Pesa</div>',
         '<header class="hdr">',
         '  <a class="logo" href="../index.html"><img src="../images/logo.jpg" alt="MombasaFish logo" width="34" height="34" fetchpriority="high" style="width:34px;height:34px;border-radius:8px;object-fit:cover"><span class="wm">Mombasa<em>Fish</em></span></a>',
         '  <nav class="nav">'] + ['    <a href="%s">%s</a>' % (u, t) for u, t in NAV] + ['  </nav>', '</header>', '',
         '<div class="wrap">',
         '<nav class="crumb" aria-label="Breadcrumb"><a href="../index.html">Home</a> › <a href="../blog.html">Blog</a> › <span>%s</span></nav>' % e(post["title"][:48]),
         '<article class="art">',
         '  <p class="artmeta"><span class="pill">%s</span><time datetime="%s">%s</time> · %d min read</p>' % (e(sec), iso, human, max(1, round(wordcount(post["body_html"]) / 200))),
         '  <h1>%s</h1>' % e(post["title"]),
         '  <p class="artlede">%s</p>' % e(strip(post["excerpt"])),
         '  <img class="arthero" src="../images/%s" alt="" loading="lazy" width="1200" height="675">' % post["image"],
         '  <div class="artbody">', body, '  </div>']
    if post.get("products"):
        h.append('  <div class="artshop"><h2>Order what you just read about</h2><div class="rel">')
        for slug, label in post["products"]:
            h.append('    <a class="rcard" href="../fish/%s.html"><img src="../images/%s" alt="" loading="lazy" width="400" height="400"><span class="rn">%s</span><span class="rp">See this fish →</span></a>' % (slug, product_img(slug), e(label)))
        h.append('  </div></div>')
    h.append('</article>')
    h.append('<section class="psec"><h2>Keep reading</h2><ul class="morelist">')
    for pid, title, pill in related(post["id"]):
        h.append('  <li><a href="%s.html"><b>%s</b><span>%s</span></a></li>' % (pid, e(title), e(pill)))
    h.append('</ul><p style="margin-top:1rem"><a class="btn btn-coral" href="../blog.html">← All stories</a></p></section>')
    h += ['</div>', '',
          '<footer>', '  <div class="cols">',
          '    <div><h2>Pages</h2><a href="../index.html">Home</a><a href="../catalogue.html">Shop</a><a href="../fishguide.html">Fish Guide</a><a href="../track.html">Track Order</a><a href="../blog.html">Blog</a></div>',
          '    <div><h2>Contact</h2><a href="https://wa.me/254113286336">WhatsApp: 0113 286 336</a><a href="https://maps.app.goo.gl/NTLTpW95RUBnPDsh9">📍 Mombasa Fish Shop — Google Maps</a><a href="../policies.html">Policies &amp; privacy</a></div>',
          '    <div><h2>Follow us</h2><div class="social"><a href="https://web.facebook.com/mombasafishmarket">Facebook</a><a href="https://instagram.com/mombasafishmarket">Instagram</a><a href="https://youtube.com/mombasafish">YouTube</a><a href="https://tiktok.com/@mombasafish">TikTok</a><a href="https://x.com/mombasa_fish">X</a></div></div>',
          '  </div>',
          '  <p class="fine"><span class="wmf">Mombasa<em>Fish</em></span> — Market · Media · Academy · Ocean · Exports<br>Quality · Delivery · Freshness · Traceable to the Source<br>© 2026 MombasaFish</p>',
          '</footer>', '', '<script src="../ui.js?v=20261215" defer></script>',
          '<script src="../babu.js?v=20261215" defer></script>',
          '<!-- Cloudflare Web Analytics --><script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "a0dfbad9d92441fe9afdaf972bb97acd"}\'></script><!-- End Cloudflare Web Analytics -->',
          '</body>', '</html>']
    return "\n".join(h) + "\n"


def update_index(src, post, date):
    sec_label, sec = SECTIONS[post["section"]]
    human = "%d %s %d" % (date.day, date.strftime("%b"), date.year)
    mins = max(1, round(wordcount(post["body_html"]) / 200))
    card = ('    <a class="pcard" data-p="%s" href="blog/%s.html">\n'
            '      <img src="images/%s" alt="" loading="lazy" width="800" height="450">\n'
            '      <div class="pb">\n'
            '        <span class="pill">%s · %s</span>\n'
            '        <h3>%s</h3>\n'
            '        <p>%s</p>\n'
            '        <span class="rd">%d min read · Read the story →</span>\n'
            '      </div>\n'
            '    </a>\n') % (post["section"], post["id"], post["image"], e(sec), human,
                             e(post["title"]), e(strip(post["excerpt"])), mins)
    marker = '<div class="postgrid">\n'
    if marker not in src:
        die("blog.html: postgrid not found")
    src = src.replace(marker, marker + card, 1)

    # filter buttons: make sure every section in SECTION_ORDER that has a post has a button
    m = re.search(r'(<div class="filters" id="filters">\n)([\s\S]*?)(\s*</div>)', src)
    if not m:
        die("blog.html: filters not found")
    present = set(re.findall(r'class="pcard" data-p="([a-z]+)"', src))
    btns = ['    <button class="on" data-f="all">All</button>']
    for code in SECTION_ORDER:
        if code in present:
            btns.append('    <button data-f="%s">%s</button>' % (code, SECTIONS[code][0]))
    src = src[:m.start(2)] + "\n".join(btns) + src[m.end(2):]

    # ItemList schema
    m = re.search(r'<script type="application/ld\+json">(\{"@context": "https://schema.org", "@type": "ItemList"[\s\S]*?)</script>', src)
    if m:
        data = json.loads(m.group(1))
        items = [{"@type": "ListItem", "url": "%s/blog/%s" % (BASE, post["id"]), "name": post["title"]}] + \
                [{k: v for k, v in it.items() if k != "position"} for it in data["itemListElement"]]
        for i, it in enumerate(items, 1):
            it["position"] = i
        data["itemListElement"] = [{"@type": "ListItem", "position": it["position"], "url": it["url"], "name": it["name"]} for it in items]
        src = src[:m.start(1)] + json.dumps(data, ensure_ascii=False) + src[m.end(1):]
    return src


def update_sitemap(src, post, date):
    loc = "%s/blog/%s" % (BASE, post["id"])
    if loc + "<" in src:
        return src
    entry = ("  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n"
             "    <changefreq>monthly</changefreq>\n    <priority>0.70</priority>\n  </url>\n") % (loc, date.isoformat())
    # blog index lastmod
    src = re.sub(r"(<loc>https://mombasafish.com/blog</loc>\s*<lastmod>)[^<]*", r"\g<1>" + date.isoformat(), src)
    return src.replace("</urlset>", entry + "</urlset>", 1)


def main():
    args = sys.argv[1:]
    if not args:
        die(__doc__)
    if args[0] == "--which-section":
        now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3)))
        slot = 0 if now.hour < 12 else 1
        if len(args) > 1:
            slot = {"morning": 0, "evening": 1}[args[1]]
        print(section_for(now.date(), slot), "morning" if slot == 0 else "evening")
        return
    spec = args[0]
    dry = "--dry-run" in args
    date = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).date()
    if "--date" in args:
        date = datetime.date.fromisoformat(args[args.index("--date") + 1])
    post = json.load(open(spec, encoding="utf-8"))
    post.setdefault("products", [])
    validate(post)
    page = build(post, date)
    index = update_index(open(p("blog.html"), encoding="utf-8").read(), post, date)
    sitemap = update_sitemap(open(p("sitemap.xml"), encoding="utf-8").read(), post, date)
    if dry:
        print("OK (dry run): blog/%s.html, %d words, section %s" % (post["id"], wordcount(post["body_html"]), post["section"]))
        return
    # shared banner, menu, footer and contact details from data/site.json (mf_site.py)
    try:
        import mf_site
        page = mf_site.apply_shell(page, "blog/%s.html" % post["id"])
        index = mf_site.apply_shell(index, "blog.html")
    except Exception as ex:   # never block a post over the shell; build-site.py fixes it on its next run
        print("note: shared shell not applied (%s)" % ex)
    open(p("blog", post["id"] + ".html"), "w", encoding="utf-8").write(page)
    open(p("blog.html"), "w", encoding="utf-8").write(index)
    open(p("sitemap.xml"), "w", encoding="utf-8").write(sitemap)
    print("PUBLISHED: blog/%s.html (%s, %d words)" % (post["id"], post["section"], wordcount(post["body_html"])))


if __name__ == "__main__":
    main()
    # keep Babu Samaki's knowledge file (babu-knowledge.json, read by the babu-ask edge function) in step with the posts
    try:
        import subprocess as _sp, sys as _sys
        _here = os.path.dirname(os.path.abspath(__file__))
        if "--dry-run" not in _sys.argv and os.path.exists(os.path.join(_here, "build-site.py")):
            # share picture, WebP images, breadcrumbs, sitemap and Babu's knowledge file for the new post
            _sp.run([_sys.executable, os.path.join(_here, "build-site.py")], cwd=_here, check=False)
        else:
            _sp.run([_sys.executable, os.path.join(_here, "build-babu-knowledge.py")], check=False)
    except Exception as _e:
        print("babu-knowledge.json not rebuilt:", _e)
