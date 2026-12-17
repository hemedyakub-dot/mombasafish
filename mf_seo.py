# -*- coding: utf-8 -*-
"""Search, sharing and traceability pieces for build-site.py.

  og_tags()        1200 x 630 share picture + og/twitter tags on every page (WhatsApp previews)
  ld_business()    LocalBusiness on the home page, from data/site.json
  ld_products()    the whole catalogue as an ItemList of Products with KES offers
  ld_breadcrumb()  BreadcrumbList on inner pages that have none
  passport()       the Traceability Passport on fish pages, and its preview on / and /shimoni
  sitemap()        sitemap.xml from the pages themselves, lastmod from git
"""
import html
import json
import os
import re
import subprocess

import mf_images as IMG
import mf_site as M

BASE = "https://mombasafish.com"
E = M.E
TRACE = json.load(open(os.path.join(M.ROOT, "data", "trace.json"), encoding="utf-8"))


def page_url(rel):
    if rel == "index.html":
        return BASE + "/"
    return BASE + "/" + rel[:-5]


def lds(src):
    out = []
    for m in re.finditer(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', src, re.S):
        try:
            out.append((m, json.loads(m.group(1))))
        except ValueError:
            pass
    return out


def types(d):
    t = d.get("@type")
    return t if isinstance(t, list) else [t]


# ------------------------------------------------------------------ share pictures
def og_tags(src, rel):
    if "<head>" not in src or rel in ("scan.html", "wtrack.html"):
        return src
    m = re.search(r'<meta property="og:image" content="([^"]+)">', src)
    srcimg = None
    if rel.startswith("fish/") and M.BY_ID.get(rel[5:-5], {}).get("img"):
        srcimg = "images/" + M.BY_ID[rel[5:-5]]["img"]
    elif m:
        u = m.group(1)
        if u.startswith(BASE + "/images/og/"):
            if os.path.exists(os.path.join(M.ROOT, u[len(BASE) + 1:])):
                return _og_meta(src, u, rel)      # already done; refresh the size tags only
            # the share picture was renamed or removed: find the page's original photo in git
            try:
                old = subprocess.run(["git", "show", "HEAD:" + rel], cwd=M.ROOT, capture_output=True, text=True).stdout
                u = re.search(r'<meta property="og:image" content="([^"]+)">', old).group(1)
            except Exception:
                u = ""
        if u.startswith(BASE + "/images/") and not u.startswith(BASE + "/images/og/"):
            srcimg = u[len(BASE) + 1:]
    if not srcimg or not os.path.exists(os.path.join(M.ROOT, srcimg)):
        srcimg = "images/hero-sunset.jpg"
    slug = os.path.splitext(os.path.basename(srcimg))[0]     # one share picture per photo, shared by every page using it
    og = IMG.og_image(srcimg, slug)
    if not og:
        return src
    return _og_meta(src, BASE + "/" + og, rel)


def _og_meta(src, url, rel):
    title = re.search(r"<title>(.*?)</title>", src, re.S)
    alt = html.unescape(title.group(1)).split("|")[0].strip() if title else "MombasaFish"
    src = re.sub(r'\s*<meta (?:property="og:image(?::width|:height|:alt)?"|name="twitter:(?:image|card)")[^>]*>', "", src)
    tags = ('<meta property="og:image" content="%s">\n<meta property="og:image:width" content="1200">\n'
            '<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="%s">\n'
            '<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="%s">') % (url, E(alt), url)
    if not re.search(r'<meta property="og:url"', src):
        tags = '<meta property="og:url" content="%s">\n' % page_url(rel) + tags
    if not re.search(r'<meta property="og:type"', src):
        tags = '<meta property="og:type" content="website">\n' + tags
    if not re.search(r'<meta property="og:title"', src) and title:
        tags = '<meta property="og:title" content="%s">\n' % E(alt) + tags
    return src.replace("</head>", tags + "\n</head>", 1)


# ------------------------------------------------------------------ business
def ld_business(src):
    s = M.SITE
    for m, d in lds(src):
        if "LocalBusiness" in types(d):
            d["telephone"] = "+" + s["call"]["intl"]
            d["email"] = s["email"]
            d["hasMap"] = s["maps"]["url"]
            d["sameAs"] = [x["url"] for x in s["social"]]
            d["contactPoint"] = [
                {"@type": "ContactPoint", "contactType": "customer service", "telephone": "+" + s["whatsapp"]["intl"],
                 "contactOption": "WhatsApp", "availableLanguage": ["English", "Swahili"], "areaServed": "KE"},
                {"@type": "ContactPoint", "contactType": "customer service", "telephone": "+" + s["call"]["intl"],
                 "availableLanguage": ["English", "Swahili"], "areaServed": "KE"}]
            prices = [p["price"] for p in M.PRODUCTS if p["category"] != "Cooler Boxes"]
            d["priceRange"] = "KES %s - KES %s" % (M.kes(min(prices)), M.kes(max(prices)))
            new = json.dumps(d, ensure_ascii=False)
            return src[:m.start(1)] + new + src[m.end(1):]
    return src


def ld_products(src):
    items = []
    for i, p in enumerate((x for x in M.PRODUCTS if x["category"] != "Cooler Boxes"), 1):
        url = BASE + "/" + p["page"][:-5] if p.get("page") else BASE + "/catalogue"
        prod = {"@type": "Product", "name": p["name"], "category": p["category"],
                "brand": {"@type": "Brand", "name": "MombasaFish"},
                "offers": {"@type": "Offer", "priceCurrency": "KES", "price": str(p["price"]), "url": url,
                           "availability": "https://schema.org/InStock",
                           "seller": {"@id": BASE + "/#business"}}}
        if p.get("img"):
            prod["image"] = BASE + "/images/" + p["img"]
        if p.get("desc"):
            prod["description"] = M.fill(p["desc"], p)
        if p.get("page"):
            prod["url"] = url
        items.append({"@type": "ListItem", "position": i, "item": prod})
    blob = json.dumps({"@context": "https://schema.org", "@type": "ItemList", "name": "MombasaFish catalogue",
                       "numberOfItems": len(items), "itemListElement": items}, ensure_ascii=False)
    tag = '<script type="application/ld+json" id="ld-products">%s</script>' % blob.replace("</", "<\\/")
    if 'id="ld-products"' in src:
        return re.sub(r'<script type="application/ld\+json" id="ld-products">.*?</script>', lambda m: tag, src, flags=re.S)
    return src.replace("</head>", tag + "\n</head>", 1)


def ld_breadcrumb(src, rel):
    if rel in ("index.html", "scan.html", "wtrack.html") or "<head>" not in src:
        return src
    if any("BreadcrumbList" in types(d) for _, d in lds(src)):
        return src
    t = re.search(r"<h1[^>]*>(.*?)</h1>", src, re.S) or re.search(r"<title>(.*?)</title>", src, re.S)
    name = html.unescape(re.sub(r"<[^>]+>", "", t.group(1))).split("|")[0].split("—")[0].strip() if t else rel
    trail = [("Home", BASE + "/")]
    sec = {"blog": ("Blog", "/blog"), "recipes": ("Recipes", "/recipes"), "ocean": ("Ocean Explorers", "/ocean"), "fish": ("Shop", "/catalogue")}
    if "/" in rel and rel.split("/")[0] in sec:
        n, u = sec[rel.split("/")[0]]
        trail.append((n, BASE + u))
    trail.append((name, page_url(rel)))
    d = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(trail)]}
    return src.replace("</head>", '<script type="application/ld+json">%s</script>\n</head>' % json.dumps(d, ensure_ascii=False), 1)


# ------------------------------------------------------------------ traceability passport
FRESH = ("Whole Fish", "Fillets", "Prawns", "Shellfish & More")
MONTHS = "J F M A M J J A S O N D".split()


def spec_rows(src):
    return {html.unescape(k): html.unescape(v) for k, v in re.findall(r'<th scope="row">([^<]+)</th><td>(.*?)</td>', src)}


def season_bar():
    mo = TRACE["monsoon"]
    cells = "".join('<i class="%s" data-m="%d">%s</i>' % ("ka" if i + 1 in mo["kaskazi"]["months"] else "ku", i + 1, MONTHS[i]) for i in range(12))
    return ('<div class="mfseason" data-ka="%s" data-ku="%s"><div class="msbar" aria-hidden="true">%s</div>'
            '<p class="msnow"><b>Kaskazi</b> Nov–Mar · calmer sea &nbsp; <b>Kusi</b> Apr–Oct · rougher sea</p></div>'
            % (E(mo["kaskazi"]["en"]), E(mo["kusi"]["en"]), cells))


def passport_html(p, rows, pre="../", compact=False):
    t = TRACE["species"].get(p["id"], {})
    sw = p.get("sw") if p.get("sw") and p["category"] != "Fillets" else ""
    sci = t.get("scientific") or rows.get("Scientific name")
    gear = t.get("gear") or rows.get("Method")
    hab = t.get("habitat")
    area = None if hab else rows.get("Caught")          # the page's general fishing area, when we have nothing more exact
    lines = [("Species", "%s%s%s" % (E(p["title"]), " · <i lang=\"sw\">%s</i>" % E(sw) if sw else "",
                                     ' · <i class="sci">%s</i>' % E(sci) if sci else "")),
             ("Gear", E(gear) if gear else None),
             ("Habitat", E(hab) if hab else None),
             ("Fishing area", E(area) if area else None),
             ("Landed at", "Shimoni, Kwale County")]
    dl = "".join('<div><dt>%s</dt><dd>%s</dd></div>' % (k, v) for k, v in lines if v)
    src_link = ('<p class="ppsrc">From our article: <a href="%s%s">%s</a></p>' % (pre, t["source"], "read how it is caught")
                if t.get("source") else "")
    sites = ", ".join(TRACE["landing_sites"])
    qr = ('<details class="ppqr"><summary>How a fish QR passport will work <span class="ppbadge">Sample — not on fish labels yet</span></summary>'
          '<ol><li><b>At sea</b> The trip is logged: boat, crew and gear.</li>'
          '<li><b>Landing</b> The catch is weighed and recorded at the landing site (%s to start).</li>'
          '<li><b>Bought</b> We buy it that day and give it a batch code.</li>'
          '<li><b>Your label</b> The QR on your pack opens this passport for that batch.</li></ol>'
          '<p>This is already live for our honey: every jar has its own QR passport. '
          '<a href="%sblog/honey-jar-qr-traceability.html">See how the honey QR works</a>. '
          'We will say when fish labels carry it, and not before.</p></details>') % (E(sites), pre)
    head = '<h2>Traceability passport</h2>' if not compact else '<h3>Traceability passport · %s</h3>' % E(p["title"])
    more = ('<p class="ppmore"><a href="%s%s">See the full passport →</a></p>' % (pre, p["page"])) if compact else ""
    return ('<section class="psec passport%s" data-passport="%s">%s<dl class="ppdl">%s</dl>%s%s%s%s</section>'
            % (" compact" if compact else "", p["id"], head, dl, season_bar(), src_link, "" if compact else qr, more))


PASSPORT_CSS = ('<style id="pp-css">.passport{border:1.5px solid var(--line);border-radius:16px;padding:1.1rem 1.2rem;background:var(--white)}'
                '.passport h2,.passport h3{margin-top:0}.ppdl{display:grid;gap:.5rem;margin:.6rem 0 1rem}.ppdl div{display:grid;grid-template-columns:6.2rem 1fr;gap:.6rem}'
                '.ppdl dt{font-family:var(--font-mono);font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);padding-top:.15rem}.ppdl dd{margin:0}'
                '.ppdl .sci{color:var(--muted)}.msbar{display:grid;grid-template-columns:repeat(12,1fr);gap:2px;font:600 .66rem/1 var(--font-mono);text-align:center}'
                '.msbar i{font-style:normal;padding:.45rem 0;border-radius:4px;color:var(--ink)}.msbar .ka{background:#cfe9e2}.msbar .ku{background:#e4dccd}'
                '.msbar .now{outline:2px solid var(--abyss);font-weight:800}.msnow{font-size:.8rem;color:var(--muted);margin:.45rem 0 0}.msnow b{color:var(--ink)}'
                '.ppsrc,.ppmore{font-size:.85rem;margin:.6rem 0 0}.ppqr{margin-top:.9rem;border-top:1px solid var(--line);padding-top:.7rem}'
                '.ppqr summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}'
                '.ppbadge{font:600 .66rem/1 var(--font-mono);background:#fff4dc;color:#5a3d00;padding:.3rem .5rem;border-radius:999px}'
                '.ppqr ol{padding-left:1.1rem;display:grid;gap:.4rem;font-size:.9rem}.ppqr p{font-size:.88rem}</style>')


def passport(src, rel):
    """fish pages: full passport after 'At a glance'. / and /shimoni: <!--PASSPORT:id--> preview."""
    changed = False
    if rel.startswith("fish/"):
        p = M.BY_ID.get(rel[5:-5])
        if p and p["category"] in FRESH:
            block = passport_html(p, spec_rows(src))
            src = re.sub(r'\n?<section class="psec passport[^"]*".*?</section>', "", src, flags=re.S)
            src = re.sub(r'(<section class="psec"><h2>At a glance</h2>.*?</section>)', lambda m: m.group(1) + "\n" + block, src, count=1, flags=re.S)
            changed = True
    for m in list(re.finditer(r"<!--PASSPORT:([a-z0-9-]+)-->.*?<!--/PASSPORT-->", src, re.S)):
        p = M.BY_ID.get(m.group(1))
        if not p or not p.get("page"):
            continue
        rows = spec_rows(open(os.path.join(M.ROOT, p["page"]), encoding="utf-8").read())
        src = src.replace(m.group(0), "<!--PASSPORT:%s-->%s<!--/PASSPORT-->" % (p["id"], passport_html(p, rows, M.prefix_for(rel), compact=True)))
        changed = True
    if changed and 'id="pp-css"' not in src:
        src = src.replace("</head>", PASSPORT_CSS + "\n</head>", 1)
    return src


# ------------------------------------------------------------------ sitemap
NOINDEX = {"scan.html", "wtrack.html", "track.html"}


def sitemap(pages):
    old = open(os.path.join(M.ROOT, "sitemap.xml"), encoding="utf-8").read() if os.path.exists(os.path.join(M.ROOT, "sitemap.xml")) else ""
    keep = {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(
        r"<loc>([^<]+)</loc>\s*<lastmod>[^<]*</lastmod>\s*<changefreq>([^<]+)</changefreq>\s*<priority>([^<]+)</priority>", old)}
    try:
        dirty = set(subprocess.run(["git", "diff", "--name-only", "HEAD"], cwd=M.ROOT, capture_output=True, text=True).stdout.split())
    except Exception:
        dirty = set()
    import datetime
    today = datetime.date.today().isoformat()
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for rel in pages:
        if rel in NOINDEX:
            continue
        src = open(os.path.join(M.ROOT, rel), encoding="utf-8").read()
        if re.search(r'<meta name="robots" content="[^"]*noindex', src):
            continue
        url = page_url(rel)
        if rel in dirty:
            lm = today
        else:
            lm = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel], cwd=M.ROOT, capture_output=True, text=True).stdout.strip() or today
        cf, pr = keep.get(url, ("weekly", "0.60" if "/" in rel else "0.80"))
        out.append("  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>%s</changefreq>\n    <priority>%s</priority>\n  </url>" % (url, lm, cf, pr))
    out.append("</urlset>")
    return "\n".join(out) + "\n"
