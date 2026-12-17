# Mombasa Fish Market — Site Handover

*6 files, flat structure, no build step. 3 Aug 2026*

## Files

| File | What it is |
|---|---|
| `index.html` | Home — hero, how-to-order, featured catch, freshness story |
| `catalogue.html` | All 34 products, WhatsApp order builder (tap +, send prefilled message) |
| `blog.html` | All 7 blog posts, filterable by pillar |
| `about.html` | Sourcing & traceability story |
| `track.html` | Order tracker — same Supabase `track_order` / `confirm_receipt` RPCs as the team app |
| `style.css` | Shared styles (design tokens from the tracker) |

## Deploy (10 min, free)

1. GitHub → create new repo `mombasafish-site` (or add to an existing one)
2. Upload all 6 files to the repo root
3. Netlify → **Add new site → Import from GitHub** → pick the repo
4. Build command: *none* · Publish directory: `/` → Deploy

✅ Success: site live at `<name>.netlify.app`, catalogue "+" buttons build a WhatsApp message, tracker finds a real order.

When you buy the domain later: Netlify → Domain management → add it. Nothing else changes.

## Decisions baked in (change if wrong)

- **WhatsApp number: 254 113 286 336** — taken from the live tracker. (Shopify billing shows 0784 531 048 — confirm which is the business line. To change: search-replace `254113286336` across the HTML files.)
- Stage labels assumed: 1 Imepokelewa · 2 Inaandaliwa · 3 Imetumwa · 4 Imefika · −1 Imesitishwa. Confirm-receipt button shows at stage 3.
- "Tip" product excluded from catalogue.
- Products without photos (Simusimu, Songoro, Sulisuli Kipanga, Una, Uwono, Mwani ×2, Unga wa Mwani, Asali) show a styled placeholder — swap in `<img>` tags when photos exist.

## Known dependency to fix later

Product photos load from the **old store's Shopify CDN**. If that store ever closes, images break. Before the Usama situation resolves: download all product photos and commit them to the repo (`images/` folder), then update the `src` URLs.

## Changing prices, numbers or the menu (Dec 2026)

Two files are the only place to change these:

- `data/site.json` — WhatsApp number (0113 286 336), call number (0787 668 888), email, social links, Google Maps, the top banner, the menu and the footer.
- `data/products.json` — every product's name, Swahili name, price and description.

After editing either one, run `python3 build-site.py`. It rewrites every page (catalogue, home page, Fish Guide, fish pages, Coast Naturals, related cards, Google product data, counts), `site-config.js`, `fish-index.json` and Babu's knowledge file, then checks every internal link. Commit the result. Page scripts read the same settings from `site-config.js` (`window.siteConfig`).

`data/wholesale-snapshot.json` is the copy of the wholesale range the Wholesale page shows when it cannot reach the live system; refresh it when wholesale prices change.

## Daily landing ribbon, traceability, language (Dec 2026)

- `data/landing.json` — the "From today's landing" ribbon on the home, Shop and Why Shimoni pages. Edit it on GitHub (pencil icon), set `"show": true`, today's `date`, the `highlights`, an optional `notice` and `rider_cutoff`, and commit. No build needed; it hides itself the day after its date.
- `data/trace.json` — extra facts for the Traceability Passport on fish pages (gear, habitat, scientific name, with the article each comes from) and the kaskazi/kusi months. Only add what we can stand behind. Run `python3 build-site.py` after editing.
- `lang.js` — the EN / SW switch. Add or correct Swahili wording in its `SW` list.
- `build-site.py` also makes the 1200×630 share pictures (`images/og/`), WebP copies (`images/webp/`), structured data, breadcrumbs and `sitemap.xml`. `blog_publish.py` runs it after each new post.
