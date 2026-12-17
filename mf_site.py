# -*- coding: utf-8 -*-
"""MombasaFish site shell and data sync — shared by build-site.py, blog_publish.py
and any other page builder.

Two files are the single source of truth:
  data/site.json      phone numbers, email, socials, maps, banner, nav, footer
  data/products.json  every product: name, Swahili name, price, unit, description

Nothing here talks to the network. Standard library only.
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
E = lambda s: html.escape(str(s), quote=True)


def load():
    site = json.load(open(os.path.join(ROOT, "data", "site.json"), encoding="utf-8"))
    prod = json.load(open(os.path.join(ROOT, "data", "products.json"), encoding="utf-8"))["products"]
    return site, prod


SITE, PRODUCTS = load()
BY_ID = {p["id"]: p for p in PRODUCTS}


# ------------------------------------------------------------------ numbers
def kes(n):
    return format(int(n), ",")


def fill(text, p):
    """Product text may say {price} or {per_kg}; fill them from the product itself."""
    if text is None:
        return None
    per = ""
    if p.get("sack_kg"):
        per = kes(round(p["price"] / p["sack_kg"]))
    return text.replace("{price}", kes(p["price"])).replace("{per_kg}", per)


def price_label(p):
    if p.get("price_label"):
        return fill(p["price_label"], p)
    return "KES %s / %s" % (kes(p["price"]), "kg" if p["unit"] == "kg" else "piece")


def counts():
    """Every count the site prints, derived from products.json."""
    cats = {}
    for p in PRODUCTS:
        cats[p["category"]] = cats.get(p["category"], 0) + 1
    whole = cats.get("Whole Fish", 0)
    shell = cats.get("Shellfish & More", 0)
    return {
        "products": sum(1 for p in PRODUCTS if p["category"] != "Cooler Boxes"),
        "single_products": sum(1 for p in PRODUCTS if p["category"] not in ("Cooler Boxes", "Ready-made Boxes", "Combos")),
        "whole_fish": whole,
        "shellfish": shell,
        "fish_and_shellfish": whole + shell,
        "prawn_sizes": cats.get("Prawns", 0),
        "boxes": cats.get("Ready-made Boxes", 0) + cats.get("Combos", 0),
        "guide": len(re.findall(r'\{n:"', open(os.path.join(ROOT, "fishguide.html"), encoding="utf-8").read())),
    }


# ------------------------------------------------------------------ shell
def prefix_for(rel):
    """'blog/x.html' -> '../' ; 'index.html' -> ''"""
    return "../" * rel.count("/")


SECTION_ON = {"blog": "blog.html", "fish": "catalogue.html", "recipes": "recipes.html", "ocean": "ocean.html"}
PAGE_ON = {"honey.html": "coast-naturals.html", "wtrack.html": "wholesale.html", "policies.html": None}


def current_link(rel):
    top = rel.split("/")[0]
    if "/" in rel:
        return SECTION_ON.get(top)
    if rel in PAGE_ON:
        return PAGE_ON[rel]
    return rel


def wa_link(text=None):
    u = "https://wa.me/" + SITE["whatsapp"]["intl"]
    if text:
        from urllib.parse import quote
        u += "?text=" + quote(text)
    return u


def banner(rel):
    t = SITE["banner"]["pages"].get(rel, SITE["banner"]["default"])
    a = '<a href="%s">%s</a>' % (wa_link(), SITE["whatsapp"]["display"])
    return '<div class="annc">%s</div>' % t.replace("{wa}", a)


def nav(rel):
    pre, on = prefix_for(rel), current_link(rel)
    out = ['  <nav class="nav">']
    for href, label in SITE["nav"]:
        out.append('    <a href="%s%s"%s>%s</a>' % (pre, href, ' class="on"' if href == on else "", label))
    out.append("  </nav>")
    return "\n".join(out)


OCEAN_COL = [("ocean.html", "Start here"), ("ocean/creatures.html", "Marine creatures"), ("ocean/classroom.html", "Ocean classroom"),
             ("ocean/game.html", "Matching game"), ("ocean/story.html", "The story"), ("ocean/colour.html", "Colouring"),
             ("ocean/quiz.html", "Quiz &amp; certificate"), ("ocean/teachers.html", "Parents &amp; teachers")]


def footer(rel):
    pre = prefix_for(rel)
    col = lambda title, links: '    <div><h2>%s</h2>%s</div>' % (title, "".join('<a href="%s%s">%s</a>' % (pre, h, t) for h, t in links))
    s = SITE
    contact = ('    <div><h2>Contact</h2>'
               '<a href="%s">WhatsApp: %s</a>' % (wa_link(), s["whatsapp"]["display"])
               + '<a href="tel:+%s">Call a person: %s</a>' % (s["call"]["intl"], s["call"]["display"])
               + '<a href="mailto:%s">%s</a>' % (s["email"], s["email"])
               + '<a href="%s">📍 %s</a>' % (s["maps"]["url"], s["maps"]["label"])
               + '<p style="font-size:.82rem;margin-top:.4rem">%s<br>Payment: %s</p></div>' % (E(s["hours"]["reply"]), s["payment"]))
    social = '    <div><h2>Follow us</h2><div class="social">%s</div></div>' % "".join(
        '<a href="%s">%s</a>' % (x["url"], x["name"]) for x in s["social"])
    cols = []
    if rel.startswith("ocean"):
        cols.append(col("Ocean Explorers", OCEAN_COL))
    cols += [col("Shop", s["footer"]["shop"]), col("Learn", s["footer"]["learn"]), col("About", s["footer"]["about"]), contact, social]
    return ("<footer>\n  <div class=\"cols\">\n" + "\n".join(cols) + "\n  </div>\n"
            '  <p class="fine"><span class="wmf">Mombasa<em>Fish</em></span> — Market · Media · Academy · Ocean · Exports<br>'
            "Quality · Delivery · Freshness · Traceable to the Source<br>© 2026 MombasaFish</p>\n</footer>")


CONFIG_TAG = '<script src="%ssite-config.js?v=%s"></script>'


def config_version():
    raw = b"".join(open(os.path.join(ROOT, "data", f), "rb").read() for f in ("site.json", "products.json", "delivery.json"))
    raw += open(os.path.join(ROOT, "lang.js"), "rb").read() if os.path.exists(os.path.join(ROOT, "lang.js")) else b""
    import hashlib
    return hashlib.sha1(raw).hexdigest()[:8]


_ASSET_V = {}


def asset_version(name):
    if name not in _ASSET_V:
        import hashlib
        p = os.path.join(ROOT, name)
        _ASSET_V[name] = hashlib.sha1(open(p, "rb").read()).hexdigest()[:8] if os.path.exists(p) else "1"
    return _ASSET_V[name]


def version_assets(src):
    """style.css?v=..., ui.js?v=... : the version is the file's own fingerprint, so a changed
    file is fetched fresh (the site caches CSS for a week and JS for a day) and an unchanged one is not."""
    names = "style.css|motion.css|ui.js|shop.js|search.js|product.js|promo.js|reviews.js|kmap.js|babu.js|motion.js"
    return re.sub(r'((?:src|href)="(?:\.\./)*)(%s)(?:\?v=[^"]*)?"' % names,
                  lambda m: '%s%s?v=%s"' % (m.group(1), m.group(2), asset_version(m.group(2))), src)


def apply_shell(src, rel, shell=True):
    """Banner, header nav, footer and the site-config script for one page.
    shell=False only adds site-config.js (pages with their own design)."""
    pre = prefix_for(rel)
    # the site settings, inline in <head> so page scripts can read them with no extra request
    src = re.sub(r'\s*<script src="(?:\.\./)*site-config\.js[^"]*"></script>', "", src)
    src = re.sub(r'\s*<script id="mf-config">.*?</script>', "", src, flags=re.S)
    src = src.replace("</head>", '<script id="mf-config">%s</script>\n</head>' % site_config_js().replace("</", "<\\/"), 1)
    # web fonts load without holding up the first paint
    src = re.sub(r'<link href="(https://fonts\.googleapis\.com/css2\?[^"]+)" rel="stylesheet">',
                 lambda m: '<link rel="preload" as="style" href="%s" onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet" href="%s"></noscript>' % (m.group(1), m.group(1)), src)
    # English / Kiswahili switch for the menu, cart and labels (lang.js), on every page
    src = re.sub(r'\s*<script src="(?:\.\./)*lang\.js[^"]*" defer></script>', "", src)
    src = src.replace("</head>", '<script src="%slang.js?v=%s" defer></script>\n</head>' % (pre, config_version()), 1)
    src = version_assets(src)
    if not shell:
        return src
    if '<div class="annc"' in src:
        src = re.sub(r'<div class="annc"[^>]*>.*?</div>', lambda m: banner(rel), src, count=1, flags=re.S)
    else:
        src = re.sub(r'(<body[^>]*>)', lambda m: m.group(1) + "\n" + banner(rel), src, count=1)
    src = re.sub(r'(<header class="hdr">.*?)  <nav class="nav"[^>]*>.*?</nav>', lambda m: m.group(1) + nav(rel), src, count=1, flags=re.S)
    if re.search(r"<footer[ >]", src):
        src = re.sub(r"<footer[ >].*?</footer>", lambda m: footer(rel), src, count=1, flags=re.S)
    return src


# ------------------------------------------------------------------ contacts
def contact_values(site):
    return {"wa_intl": site["whatsapp"]["intl"], "wa_display": site["whatsapp"]["display"],
            "call_intl": site["call"]["intl"], "call_display": site["call"]["display"],
            "email": site["email"], "maps": site["maps"]["url"]}


def apply_contacts(src, old):
    """Replace the values last written to the pages (old) with the current ones."""
    new = contact_values(SITE)
    for k in ("wa_intl", "wa_display", "call_intl", "call_display", "email", "maps"):
        if old.get(k) and old[k] != new[k]:
            src = src.replace(old[k], new[k])
    return src


# ------------------------------------------------------------------ site-config.js
def site_config_js():
    s = SITE
    cfg = {
        "name": s["name"], "url": s["url"],
        "whatsapp": s["whatsapp"], "call": s["call"], "email": s["email"],
        "maps": s["maps"], "social": s["social"], "hours": s["hours"], "payment": s["payment"],
        "counts": counts(),
        "coolers": [{"kg": p["box"], "price": p["price"], "name": p["name"]} for p in sorted(
            (x for x in PRODUCTS if x.get("box")), key=lambda x: x["box"])],
        "delivery": {k: v for k, v in json.load(open(os.path.join(ROOT, "data", "delivery.json"), encoding="utf-8")).items() if not k.startswith("_")},
    }
    return ("/* GENERATED by build-site.py from data/site.json — edit that file, not this one. */\n"
            "window.siteConfig = " + json.dumps(cfg, ensure_ascii=False, indent=1) + ";\n"
            "window.siteConfig.waLink = function (text) {\n"
            "  return 'https://wa.me/' + window.siteConfig.whatsapp.intl + (text ? '?text=' + encodeURIComponent(text) : '');\n"
            "};\n")
