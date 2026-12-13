#!/usr/bin/env python3
"""Build babu-knowledge.json: the site's own words, in small passages, for Babu Samaki.

The babu-ask edge function reads this one file, finds the passages that fit each
question (fish pages, recipes, blog posts, the guides and policies) and lets the
model quote them and link to them. Run it after adding or changing pages; the
page builders (build-fish-pages.py, build-recipes.py, build-blog.py,
blog_publish.py, ...) call it at the end.

Standard library only, like the other builders.
"""
import glob
import html
import json
import os
import re
import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "babu-knowledge.json")

# what Babu may read: the pages a customer would read. Not the shop page (prices come
# live from it), not tracking, drafts, or the old top-level copies of fish pages.
PAGES = (
    sorted(glob.glob(os.path.join(ROOT, "fish", "*.html")))
    + [os.path.join(ROOT, "recipes.html")] + sorted(glob.glob(os.path.join(ROOT, "recipes", "*.html")))
    + sorted(glob.glob(os.path.join(ROOT, "blog", "*.html")))
    + [os.path.join(ROOT, p) for p in ("ask.html", "fishguide.html", "policies.html", "about.html", "shimoni.html",
                                       "ecosystem.html", "wholesale.html", "coast-naturals.html", "honey.html",
                                       "coast.html", "ocean.html")]
    + sorted(glob.glob(os.path.join(ROOT, "ocean", "*.html")))
)

SKIP_HEADINGS = re.compile(r"^(you might also like|more recipes|more from the swahili kitchen|related|share|follow us|pages|contact|read next|"
                           r"checked before the box is closed)\b", re.I)   # the last is the same on all 44 fish pages
MAX_CHARS = 900
MIN_CHARS = 60


def kind_of(rel):
    if rel.startswith("fish/"):
        return "fish"
    if rel.startswith("recipes"):
        return "recipe"
    if rel.startswith("blog/"):
        return "blog"
    if rel.startswith("ocean"):
        return "ocean"
    return "page"


def clean_text(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    return re.sub(r"[ \t\r\f\v]+", " ", s).strip()


def page_sections(src):
    """[(heading, text)] from one page, headings at h2, the page title for what comes first."""
    title = ""
    m = re.search(r"<h1[^>]*>(.*?)</h1>", src, re.S | re.I)
    if m:
        title = clean_text(m.group(1))
    if not title:
        m = re.search(r"<title>(.*?)</title>", src, re.S | re.I)
        title = clean_text(m.group(1)).split("|")[0].strip() if m else ""
    body = re.sub(r"<(script|style|header|footer|nav|form|noscript|svg|template)\b.*?</\1>", " ", src, flags=re.S | re.I)
    body = re.sub(r"<head\b.*?</head>", " ", body, flags=re.S | re.I)
    # the announcement bar and the breadcrumb are on every page and say nothing about it
    body = re.sub(r'<div class="annc"[^>]*>.*?</div>', " ", body, flags=re.S | re.I)
    body = re.sub(r"<!--.*?-->", " ", body, flags=re.S)
    body = re.sub(r"<h2[^>]*>(.*?)</h2>", lambda m: "\n§H§" + clean_text(m.group(1)) + "\n", body, flags=re.S | re.I)
    body = re.sub(r"<h[13-6][^>]*>(.*?)</h[13-6]>", lambda m: "\n" + clean_text(m.group(1)) + ".\n", body, flags=re.S | re.I)
    body = re.sub(r"</?(p|li|div|section|article|tr|br|dd|dt|ul|ol|table|blockquote)\b[^>]*>", "\n", body, flags=re.I)
    text = clean_text(body.replace("\n", " ")).replace(" ", "\n")
    lines = [ln.strip() for ln in text.split("\n")]
    out, head, buf = [], title, []
    for ln in lines:
        if not ln:
            continue
        if ln.startswith("§H§"):
            if buf:
                out.append((head, buf))
            head, buf = ln[3:].strip(), []
            continue
        buf.append(ln)
    if buf:
        out.append((head, buf))
    return title, [(h, " ".join(b)) for h, b in out if not SKIP_HEADINGS.match(h or "")]


def chunks(text):
    """split a section into passages of at most MAX_CHARS, at sentence ends"""
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= MAX_CHARS:
        return [text]
    parts, cur = [], ""
    for sent in re.split(r"(?<=[.!?])\s+", text):
        if cur and len(cur) + 1 + len(sent) > MAX_CHARS:
            parts.append(cur)
            cur = sent
        else:
            cur = (cur + " " + sent).strip()
    if cur:
        parts.append(cur)
    return [p[:MAX_CHARS] for p in parts]


def fish_names():
    """slug -> words that name it on a page (English title, Swahili name, slug)"""
    out = {}
    try:
        for p in json.load(open(os.path.join(ROOT, "fish-index.json"), encoding="utf-8")):
            names = {p["slug"].replace("-", " ").lower(), p.get("title", "").lower()}
            if p.get("sub"):
                names.add(p["sub"].lower())
            out[p["slug"]] = {n for n in names if len(n) >= 3}
    except Exception:
        pass
    return out


def main():
    names = fish_names()
    seen, data = set(), []
    for path in PAGES:
        if not os.path.exists(path) or path in seen:
            continue
        seen.add(path)
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        src = open(path, encoding="utf-8", errors="replace").read()
        title, secs = page_sections(src)
        kind = kind_of(rel)
        page_fish = []
        if kind == "recipe":
            ing = " ".join(t for h, t in secs if re.match(r"ingredients|viungo", h or "", re.I)).lower()
            for slug, ns in names.items():
                if any(re.search(r"\b" + re.escape(n) + r"\b", ing) for n in ns):
                    page_fish.append(slug)
        for head, text in secs:
            for part in chunks(text):
                if len(part) < MIN_CHARS:
                    continue
                c = {"u": rel, "t": title[:90], "k": kind, "h": (head or title)[:90], "x": part}
                if page_fish:
                    c["f"] = sorted(page_fish)
                data.append(c)
    out = {"v": 1, "built": datetime.date.today().isoformat(), "chunks": data}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("babu-knowledge.json: %d passages from %d pages, %d KB" % (len(data), len(seen), os.path.getsize(OUT) // 1024))


if __name__ == "__main__":
    main()
