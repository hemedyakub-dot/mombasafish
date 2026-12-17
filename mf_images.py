# -*- coding: utf-8 -*-
"""Image pass for build-site.py: smaller, faster pictures with no layout shift.

For every <img src="images/..."> on a page:
  - writes a WebP copy next to the original (and a 640 px wide one for big photos),
    once, into images/webp/ — the JPG/PNG stays as the fallback
  - wraps the tag in <picture> so browsers that read WebP fetch the small file
  - adds width/height when they are missing (no jumping while the page loads)
  - adds loading="lazy" unless the image is marked as the page's main picture
Share pictures (og:image) are made by og_image(): 1200 x 630, cropped from the centre.
Needs Pillow (with WebP), which build-site.py already uses. Safe to run again: nothing
is redone when the WebP is newer than its source.
"""
import os
import re

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.abspath(__file__))
WEBP_DIR = os.path.join(ROOT, "images", "webp")
OG_DIR = os.path.join(ROOT, "images", "og")
SMALL = 640
_dims = {}


def dims(rel_img):
    if rel_img not in _dims:
        try:
            with Image.open(os.path.join(ROOT, rel_img)) as im:
                _dims[rel_img] = ImageOps.exif_transpose(im).size
        except Exception:
            _dims[rel_img] = None
    return _dims[rel_img]


def _fresh(src, dst):
    return os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src)


def webp(rel_img):
    """images/x.jpg -> list of (webp path relative to root, width)"""
    src = os.path.join(ROOT, rel_img)
    if not os.path.exists(src) or not re.search(r"\.(jpe?g|png)$", rel_img, re.I):
        return []
    d = dims(rel_img)
    if not d:
        return []
    base = os.path.splitext(os.path.basename(rel_img))[0]
    os.makedirs(WEBP_DIR, exist_ok=True)
    out = []
    sizes = [d[0]] + [w for w in (SMALL, 320) if d[0] > w * 1.3]
    for w in sizes:
        name = "%s%s.webp" % (base, "" if w == d[0] else "-%d" % w)
        dst = os.path.join(WEBP_DIR, name)
        if not _fresh(src, dst):
            with Image.open(src) as im:
                im = ImageOps.exif_transpose(im)
                if im.mode not in ("RGB", "RGBA"):
                    im = im.convert("RGBA" if "transparency" in im.info else "RGB")
                if w != d[0]:
                    im = im.resize((w, round(d[1] * w / d[0])), Image.LANCZOS)
                im.save(dst, "WEBP", quality=74, method=5)
        out.append(("images/webp/" + name, w))
    # a WebP that came out bigger than the original is no use
    if os.path.getsize(os.path.join(ROOT, out[0][0])) >= os.path.getsize(src):
        return []
    return out


IMG_RE = re.compile(r'(?<!<picture>)(<img\b[^>]*?\bsrc="((?:\.\./)*)(images/[^"]+)"[^>]*>)')


def process_html(src, page_rel):
    """Rewrite one page's <img> tags. Already-wrapped tags are left alone."""
    def one(m):
        tag, pre, rel = m.group(1), m.group(2), m.group(3)
        start = m.start()
        # leave tags already inside a <picture>, inside scripts, or direct children of .card (CSS targets .card>img)
        before = src[max(0, start - 200):start]
        if before.rstrip().endswith('type="image/webp">') or before.rstrip().endswith("<picture>"):
            return tag
        d = dims(rel)
        if d and "width=" not in tag:
            tag = tag.replace("<img ", '<img width="%d" height="%d" ' % d, 1)
        main = 'fetchpriority="high"' in tag or 'class="arthero"' in tag
        if main:
            tag = tag.replace(' loading="lazy"', "")
            if "fetchpriority" not in tag:
                tag = tag.replace("<img ", '<img fetchpriority="high" ', 1)
        elif "loading=" not in tag:
            tag = tag.replace("<img ", '<img loading="lazy" ', 1)
        variants = webp(rel)
        if not variants:
            return tag
        if variants and len(variants) > 1:
            srcset = ", ".join("%s%s %dw" % (pre, v, w) for v, w in variants)
            # small tiles (cards, related items, box photos) are a fraction of the screen
            ctx = src[max(0, start - 500):start]
            tile = re.search(r'class="(?:im|rcard|bimgs|cimgs|bx|tile|prod|rel)\b[^"]*"[^<]*(?:<(?!/div|/a)[^<]*){0,3}$', ctx)
            sizes = ' sizes="(max-width: 700px) 45vw, 260px"' if tile else ' sizes="(max-width: 700px) 100vw, 700px"'
        else:
            srcset, sizes = pre + variants[0][0], ""
        return '<picture><source type="image/webp" srcset="%s"%s>%s</picture>' % (srcset, sizes, tag)

    # start from bare <img> tags every time, so sizes and variants always follow the current rules
    for _ in range(3):
        src = re.sub(r'<picture><source type="image/webp"[^>]*>(<img\b[^>]*>)</picture>', r"\1", src)
    out, last = [], 0
    # skip <script> and <noscript> bodies
    for blk in re.finditer(r"<script\b.*?</script>|<noscript\b.*?</noscript>", src, re.S):
        out.append(_sub(src[last:blk.start()], one, src, last))
        out.append(blk.group(0))
        last = blk.end()
    out.append(_sub(src[last:], one, src, last))
    return "".join(out)


def _sub(chunk, fn, whole, offset):
    res, last = [], 0
    for m in IMG_RE.finditer(chunk):
        tag = m.group(1)
        before = chunk[max(0, m.start() - 160):m.start()]
        open_pic = chunk.rfind("<picture>", 0, m.start())
        wrapped = open_pic != -1 and "</picture>" not in chunk[open_pic:m.start()]
        # already wrapped, or a direct child of a .card / inside an onerror string
        if wrapped or before.endswith("<picture>") \
                or re.search(r'<div class="(?:card|hero[^"]*|spot)"[^>]*>\s*$', before):
            # direct children of .card / .hero / .spot are styled and animated as "> img": keep them bare,
            # but still give them sizes and lazy loading
            tag2 = tag
            d = dims(m.group(3))
            if d and "width=" not in tag2:
                tag2 = tag2.replace("<img ", '<img width="%d" height="%d" ' % d, 1)
            res.append(chunk[last:m.start()]); res.append(tag2); last = m.end()
            continue
        class M:
            def __init__(s, m):
                s.m = m
            def group(s, i):
                return s.m.group(i)
            def start(s):
                return offset + s.m.start()
        res.append(chunk[last:m.start()])
        res.append(fn(M(m)))
        last = m.end()
    res.append(chunk[last:])
    return "".join(res)


def og_image(rel_img, slug):
    """1200 x 630 share picture, centre-cropped, as images/og/<slug>.jpg"""
    src = os.path.join(ROOT, rel_img)
    if not os.path.exists(src):
        return None
    os.makedirs(OG_DIR, exist_ok=True)
    dst = os.path.join(OG_DIR, slug + ".jpg")
    if not _fresh(src, dst):
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            ImageOps.fit(im, (1200, 630), Image.LANCZOS, centering=(0.5, 0.45)).save(dst, "JPEG", quality=76, optimize=True, progressive=True)
    return "images/og/%s.jpg" % slug


def hero(src, rel):
    """Hero photos are CSS backgrounds (--hero-img). Serve the WebP where the browser can
    take it (640 px on phones) and preload it, so the first big picture paints sooner."""
    m = re.search(r'--hero-img:url\("((?:\.\./)*)(images/[^"]+\.(?:jpe?g|png))"\)', src)
    if not m:
        return src
    pre, img = m.group(1), m.group(2)
    v = webp(img)
    if not v:
        return src
    big = pre + v[0][0]
    css = ('<style id="hero-webp">@supports (background-image:image-set(url("x.webp") type("image/webp"))){'
           '.hero.hero-photo{--hero-img:image-set(url("%s") type("image/webp"),url("%s%s") type("image/jpeg"))}}</style>') % (big, pre, img)
    pl = '<link rel="preload" as="image" type="image/webp" id="hero-preload" href="%s" fetchpriority="high">' % big
    # the old JPG preload would now be a second download of the same picture
    src = re.sub(r'\s*<link rel="preload" as="image" href="%s%s"[^>]*>' % (re.escape(pre), re.escape(img)), "", src)
    src = re.sub(r'\s*<style id="hero-webp">.*?</style>', "", src, flags=re.S)
    src = re.sub(r'\s*<link rel="preload" as="image" type="image/webp" id="hero-preload"[^>]*>', "", src)
    return src.replace("</head>", css + "\n" + pl + "\n</head>", 1)
