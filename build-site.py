#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild every page from the two source files:

    data/site.json      contacts, banner, navigation, footer
    data/products.json  product names, Swahili names, prices, descriptions

Run it after editing either file:   python3 build-site.py
It rewrites, in place:
  - the banner, header menu and footer of every page (one shared version)
  - every phone number, WhatsApp link, email and maps link
  - prices, Swahili names and descriptions on the catalogue, home page, Fish Guide,
    Coast Naturals, every fish page, related-product cards and Google product data
  - product and species counts (<span data-count="...">)
  - site-config.js (the same settings for page scripts), fish-index.json,
    and Babu's knowledge file
Then it checks every internal link and exits non-zero if one is broken.
Standard library only.
"""
import glob
import html
import json
import os
import re
import subprocess
import sys

import mf_site as M

ROOT = M.ROOT
os.chdir(ROOT)
E = M.E
APPLIED = os.path.join(ROOT, "data", ".applied.json")
SKIP = {"5mbe6gcf87qww5orl36v6uddaaj4to.html"}       # search-console verification file
OWN_DESIGN = {"coast-naturals.html", "scan.html"}     # own look: contacts + config only
warnings = []


def esc_text(s):
    return html.escape(s, quote=False)


def all_pages():
    pages = sorted(glob.glob("*.html") + glob.glob("*/*.html"))
    return [p for p in pages if p not in SKIP]


# ------------------------------------------------------------------ catalogue
def card_blocks(src):
    """(start, end, attrs) for every product card on the catalogue."""
    starts = [m.start() for m in re.finditer(r'<div class="card" data-name=', src)]
    stops = starts[1:] + [len(src)]
    for a, b in zip(starts, stops):
        # a card never runs past the next category heading
        h = src.find('<h3 class="cat"', a)
        yield a, (min(b, h) if h != -1 else b)


def sync_catalogue(src):
    by_name = {E(p["name"]): p for p in M.PRODUCTS}
    out, last = [], 0
    for a, b in card_blocks(src):
        block = src[a:b]
        name = re.match(r'<div class="card" data-name="([^"]+)"', block).group(1)
        p = by_name.get(name)
        if not p:
            warnings.append("catalogue card not in products.json: " + html.unescape(name))
            continue
        block = re.sub(r'data-price="\d+"', 'data-price="%d"' % p["price"], block, count=1)
        if p.get("kind") == "box":
            out.append(src[last:a])
            # the box's visible price sits just before its card
            head = src[max(last, a - 2500):a]
            i = head.rfind('<span class="now">KES ')
            if i != -1:
                j = i + len('<span class="now">KES ')
                k = head.find("<", j)
                if head[j:k].replace(",", "") != str(p["price"]):
                    head = head[:j] + M.kes(p["price"]) + head[k:]
                out[-1] = src[last:max(last, a - 2500)] + head
            out.append(block)
            last = b
            continue
        if p.get("sw") is not None:
            block = re.sub(r'<span class="en">.*?</span>', lambda m: '<span class="en">%s</span>' % esc_text(p["sw"]), block, count=1)
        if p.get("desc"):
            block = re.sub(r'<p class="ds">.*?</p>', lambda m: '<p class="ds">%s</p>' % esc_text(M.fill(p["desc"], p)), block, count=1, flags=re.S)
        block = re.sub(r'<span class="pr">.*?</span>', lambda m: '<span class="pr">%s</span>' % M.price_label(p), block, count=1)
        if p.get("page") and os.path.exists(p["page"]):
            t = esc_text(p["title"])
            block = block.replace("<h3>%s</h3>" % t, '<h3><a href="%s">%s</a></h3>' % (p["page"], t), 1)
            if "Full details" not in block:
                block = re.sub(r'(<span class="pr">.*?</span>)', lambda m: m.group(1) + '\n      <a class="more" href="%s">Full details, cooking &amp; storage →</a>' % p["page"], block, count=1)
        out.append(src[last:a])
        out.append(block)
        last = b
    out.append(src[last:])
    return "".join(out)


# ------------------------------------------------------------------ fish guide
TASTE = {1: "Very mild", 2: "Mild", 3: "Medium", 4: "Rich", 5: "Very rich"}
TEXTURE = {1: "soft", 2: "tender", 3: "medium", 4: "firm", 5: "very firm"}
OIL = {1: "very lean", 2: "lean", 3: "medium oil", 4: "oily", 5: "very oily"}
COOK = {"fry": "frying", "grill": "grilling", "curry": "curry", "raw": "steaks or raw"}
TAG = {"fry": "Frying", "grill": "Grilling", "curry": "Curry", "raw": "Steaks/Raw"}


def sync_fishguide(src):
    arr_re = re.compile(r'\{n:"([^"]+)",sw:"([^"]*)",p:(\d+),fl:(\d),fi:(\d),oi:(\d),t:"(\w+)",c:\[([^\]]*)\],img:"([^"]*)",note:"([^"]*)",slug:"([^"]+)"\}')

    def fix_arr(m):
        p = M.BY_ID.get(m.group(11))
        if not p:
            warnings.append("fish guide entry with no product: " + m.group(11))
            return m.group(0)
        return m.group(0).replace('sw:"%s",p:%s' % (m.group(2), m.group(3)), 'sw:"%s",p:%d' % (p["sw"], p["price"]), 1)
    src = arr_re.sub(fix_arr, src)

    # visible cards: one per guide entry, in the guide's order (so the count always matches)
    old = {}
    for m in re.finditer(r'<div class="card" data-t=.*?href="fish/([a-z0-9-]+)\.html">See this fish &rarr;</a>\n      </div>\n    </div>', src, re.S):
        dims = re.search(r'loading="lazy"( width="\d+" height="\d+")?>', m.group(0))
        old[m.group(1)] = dims.group(1) or "" if dims else ""
    cards = []
    for m in arr_re.finditer(src):
        n, sw, pr, fl, fi, oi, t, c, img, note, slug = m.groups()
        fl, fi, oi = int(fl), int(fi), int(oi)
        cs = [x.strip('"') for x in c.split(",") if x]
        meter = lambda lb, v: ('<div class="mrow" aria-hidden="true"><span class="ml">%s</span><span class="mb">%s</span></div>'
                               % (lb, "".join('<i class="%s"></i>' % ("on" if k < v else "") for k in range(5))))
        p = M.BY_ID[slug]
        cards.append(
            '<div class="card" data-t="%s" data-c="%s" data-product="%s">\n' % (t, " ".join(cs), slug)
            + '      <div class="im"><img src="%s" alt="%s" loading="lazy"%s></div>\n' % (img, n, old.get(slug, ""))
            + '      <div class="bd">\n'
            + '        <h3>%s</h3><span class="en">%s</span>\n' % (n, esc_text(p["sw"]))
            + '        <div class="tags">%s</div>\n' % "".join('<span class="tag">%s</span>' % TAG[x] for x in cs)
            + "        " + meter("Taste", fl) + meter("Firmness", fi) + meter("Oils", oi) + "\n"
            + '        <p class="sum">%s taste · %s texture · %s. Best for %s.</p>\n' % (TASTE[fl], TEXTURE[fi], OIL[oi], " and ".join(COOK[x] for x in cs))
            + '        <p class="ds">%s</p>\n' % html.escape(note)
            + '        <span class="pr">%s</span>\n' % M.price_label(p)
            + '        <a class="add" style="text-align:center;text-decoration:none;margin-top:.6rem" href="fish/%s.html">See this fish &rarr;</a>\n' % slug
            + "      </div>\n    </div>")
    a = src.index('<div class="grid" id="glib">') + len('<div class="grid" id="glib">')
    first = src.index('<div class="card"', a)
    endm = list(re.finditer(r'See this fish &rarr;</a>\n      </div>\n    </div>', src[:src.index("<script", a)]))[-1]
    src = src[:first] + "\n    ".join(cards) + src[endm.end():]
    # Google's list of the guide
    items = [{"@type": "ListItem", "position": i + 1, "name": m.group(1), "url": "https://mombasafish.com/fish/" + m.group(11)}
             for i, m in enumerate(arr_re.finditer(src))]
    src = re.sub(r'("@type": "ItemList", "name": "Indian Ocean fish guide", "itemListElement": )\[.*?\](\})',
                 lambda m: m.group(1) + json.dumps(items, ensure_ascii=False) + m.group(2), src, count=1, flags=re.S)
    return src


# ------------------------------------------------------------------ everywhere
def sync_generic(src, rel):
    pre = M.prefix_for(rel)
    infish = rel.startswith("fish/")

    def slug_of(href):
        m = re.match(r'(?:\.\./|/)?(?:fish/)?([a-z0-9-]+?)(?:\.html)?$', href)
        if not m:
            return None
        if not (infish or "fish/" in href):
            return None
        return m.group(1)

    # related-product cards
    def rcard(m):
        s = slug_of(m.group(1))
        p = M.BY_ID.get(s) if s else None
        if not p or not m.group(3).startswith("KES"):
            return m.group(0)
        return m.group(0)[:m.start(3) - m.start(0)] + M.price_label(p) + m.group(0)[m.end(3) - m.start(0):]
    src = re.sub(r'<a class="rcard" href="([^"]+)">(.*?)<span class="rp">([^<]*)</span>', rcard, src, flags=re.S)

    # Coast Naturals product tiles
    def prod(m):
        s = slug_of(m.group(1))
        p = M.BY_ID.get(s) if s else None
        if not p:
            return m.group(0)
        return re.sub(r'(<span class="price">)KES [\d,]+', lambda x: x.group(1) + "KES " + M.kes(p["price"]), m.group(0), count=1)
    src = re.sub(r'<a class="prod" href="([^"]+)">.*?</a>', prod, src, flags=re.S)

    # any block marked data-product="id": its first KES price
    def marked(m):
        p = M.BY_ID.get(m.group(1))
        if not p:
            warnings.append("%s: data-product=%s not in products.json" % (rel, m.group(1)))
            return m.group(0)
        return re.sub(r'(<span class="(?:pr|price|now)">KES )[\d,]+', lambda x: x.group(1) + M.kes(p["price"]), m.group(0), count=1)
    src = re.sub(r'data-product="([a-z0-9-]+)".*?(?=data-product="|</section>|$)', marked, src, flags=re.S)

    # Google product data that points at a fish page
    def ld(m):
        p = M.BY_ID.get(m.group(2))
        return m.group(1) + '"price":%s"%d"' % (m.group(3), p["price"]) if p else m.group(0)
    src = re.sub(r'("url": ?"https://mombasafish\.com/fish/([a-z0-9-]+)"[^{}]*\{[^{}]*?)"price":( ?)"\d+"', ld, src)
    return src


def sync_fish_page(src, slug):
    p = M.BY_ID.get(slug)
    if not p:
        return src
    price = M.kes(p["price"])
    # visible price, cart button, spec row, title/og title, Google price
    src = re.sub(r'(<p class="pprice"><b>KES )[\d,]+', lambda m: m.group(1) + price, src)
    src = re.sub(r'(<div class="padd" [^>]*data-price=")\d+', lambda m: m.group(1) + str(p["price"]), src)
    src = re.sub(r'(<th scope="row">Price</th><td>KES )[\d,]+', lambda m: m.group(1) + price, src)
    src = re.sub(r'(<title>[^<]*KES )[\d,]+', lambda m: m.group(1) + price, src)
    src = re.sub(r'(<meta property="og:title" content="[^"]*KES )[\d,]+', lambda m: m.group(1) + price, src)
    src = re.sub(r'("@type": "Product".*?"offers": \{[^}]*?"price": ")\d+', lambda m: m.group(1) + str(p["price"]), src, count=1, flags=re.S)
    # Swahili name: replace whatever the page shows now, everywhere on the page
    m = re.search(r'<p class="psw">(.*?)</p>', src)
    if m and p.get("sw") and p["category"] != "Fillets":
        old = html.unescape(m.group(1))
        if old != p["sw"]:
            for o, n in ((esc_text(old), esc_text(p["sw"])), (old, p["sw"])):
                src = src.replace(o, n)
    # description
    m = re.search(r'<p class="plede">(.*?)</p>', src, re.S)
    new = M.fill(p.get("desc"), p)
    if m and new:
        old = html.unescape(m.group(1))
        if old != new:
            src = src.replace(m.group(0), '<p class="plede">%s</p>' % esc_text(new))
            for o, n in ((E(old[:150]), E(new[:150])), (json.dumps(old, ensure_ascii=False)[1:-1], json.dumps(new, ensure_ascii=False)[1:-1])):
                src = src.replace(o, n)
    return src


def sync_counts(src):
    c = M.counts()

    def f(m):
        if m.group(1) not in c:
            warnings.append("unknown data-count " + m.group(1))
            return m.group(0)
        return '<span data-count="%s">%d</span>' % (m.group(1), c[m.group(1)])
    return re.sub(r'<span data-count="([a-z_]+)">\d*</span>', f, src)


# ------------------------------------------------------------------ links
def check_links(pages):
    redirects = open("_redirects").read()
    bad = []
    for rel in pages:
        src = open(rel, encoding="utf-8").read()
        src = re.sub(r"<script.*?</script>", "", src, flags=re.S)  # page scripts build their own links
        d = os.path.dirname(rel)
        for href in re.findall(r'(?:href|src)="([^"#?]+)', src):
            if re.match(r"^(https?:|mailto:|tel:|data:|javascript:|//)", href) or href in ("", "/"):
                continue
            path = os.path.normpath(os.path.join(d, href.lstrip("/")) if not href.startswith("/") else href.lstrip("/"))
            if os.path.exists(path) or os.path.exists(path + ".html") or os.path.isdir(path):
                continue
            if re.search(r"^\s*/%s\s" % re.escape(path.rsplit(".html", 1)[0]), redirects, re.M):
                continue
            bad.append("%s -> %s" % (rel, href))
    return bad


def main():
    old = json.load(open(APPLIED)) if os.path.exists(APPLIED) else M.contact_values(M.SITE)
    pages = all_pages()
    changed = 0
    for rel in pages:
        src0 = src = open(rel, encoding="utf-8").read()
        src = M.apply_contacts(src, old)
        src = M.apply_shell(src, rel, shell=rel not in OWN_DESIGN and '<header class="hdr">' in src)
        if rel == "catalogue.html":
            src = sync_catalogue(src)
        if rel == "fishguide.html":
            src = sync_fishguide(src)
        if rel.startswith("fish/"):
            src = sync_fish_page(src, rel[5:-5])
        if rel == "wholesale.html" and os.path.exists("data/wholesale-snapshot.json"):
            snap = json.load(open("data/wholesale-snapshot.json", encoding="utf-8"))
            blob = json.dumps({k: snap[k] for k in ("as_of", "catalogue", "places")}, ensure_ascii=False).replace("</", "<\\/")
            src = re.sub(r"<!--WHSNAP-->.*?<!--/WHSNAP-->", lambda m: "<!--WHSNAP-->" + blob + "<!--/WHSNAP-->", src, flags=re.S)
        src = sync_generic(src, rel)
        src = sync_counts(src)
        if src != src0:
            open(rel, "w", encoding="utf-8").write(src)
            changed += 1
    for js in ("ui.js", "babu.js", "search.js", "product.js", "promo.js", "reviews.js"):
        if os.path.exists(js):
            s0 = open(js, encoding="utf-8").read()
            s = M.apply_contacts(s0, old)
            if s != s0:
                open(js, "w", encoding="utf-8").write(s)
    open("site-config.js", "w", encoding="utf-8").write(M.site_config_js())
    fi = [{"slug": p["id"], "title": p["title"], "sub": p["sw"], "price": p["price"], "unit": p["unit"], "img": p["img"],
           "cat": p["category"].replace("&", "&amp;"), "name": p["name"], "desc": M.fill(p["desc"], p)}
          for p in M.PRODUCTS if p.get("page")]
    json.dump(fi, open("fish-index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(M.contact_values(M.SITE), open(APPLIED, "w"), indent=1)
    print("pages rewritten: %d of %d" % (changed, len(pages)))
    if os.path.exists("build-babu-knowledge.py"):
        subprocess.run([sys.executable, "build-babu-knowledge.py"], check=True)
    for w in warnings:
        print("WARNING:", w)
    bad = check_links(pages)
    for b in bad:
        print("BROKEN LINK:", b)
    if bad:
        sys.exit(1)
    print("links: all internal links resolve")


if __name__ == "__main__":
    main()
