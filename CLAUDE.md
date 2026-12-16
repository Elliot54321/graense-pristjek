# Prisgrænsen (formerly Grænse Pris) – border shopping price comparison

@AGENTS.md

## What this is

A website for people in Denmark who shop at the German border. The user writes a
shopping list in Danish (e.g. "24 dåser cola, 2 kg kaffe") and the site tells them
which shop gives the cheapest total basket.

**Core principle:** prove the idea works before polishing it. The hard part is
reliable price data and correct product matching, not the website. Prefer simple,
working solutions over clever ones.

The full plan lives in `border-shopping-roadmap.md` – this repo copy is the source
of truth. Read it when deciding what to work on.

**Keep the roadmap current as part of every task** (not as a separate step):
- Tick a checkbox when its item is done; add a short note in brackets if it's only
  partly done.
- Record findings and decisions in "Notes and findings" (dated), e.g. what a shop's
  data looks like or why an approach was chosen.
- Update the "Current phase" line below when the phase changes.
- Commit roadmap updates together with the work they describe.

**Current phase:** Phase 3 (first usable version). Phase 1 (data pipeline) finished 2026-10-25
after 8 unattended nightly runs; Phase 2 (matching) is largely done.
- Data: Fleggaard and Calle prices come from their newsletters (their websites must not be scraped), imported nightly.
  Every current issue, web-only ones included, can be read as structured offers from eTilbudsavis
  (`flyer:etilbudsavis`, decided 2026-11-19: Fleggaard allows newsletter use); PDF issues by hand
  (`data/newsletters/`, git-ignored) remain the fallback and the only source of Calle's coupon offers.
  Current issues run until 2027-01-05 (several overlapping issues per shop). A new issue may only appear once the old one expires, so
  expect a gap of up to a night with no Fleggaard/Calle prices until the nightly import picks it up. Some
  Calle offers are coupon prices ("KUPONTILBUD") - always shown with a "Kuponpris" badge. Poetzsch, BorderShop (Puttgarden and Rostock) and Scandinavian Park scraped nightly on GitHub Actions
  (`.github/workflows/scrape.yml`: scrape -> EAN matching -> `match:new` for new products;
  scheduled 02:00 UTC, GitHub usually starts it ~06:45),
  ~9,800 products. Fleggaard/Calle sit behind Cloudflare bot protection – never try to
  bypass it.
  Fleggaard has said no to data scraping (2026-10-22) - don't scrape their sites at all.
- Matching: EAN plus a full LLM run (families with search words; 117/120 common
  items linked across all shops on 2026-11-05). Review page at `/admin`; going through it is
  deferred to the final stages – don't push the user to review matches before then.
- Phase 3 started: search (`/`) and shopping list comparison (`/liste`, was `/kurv`) are live at
  https://www.prisgraensen.dk (Vercel, deploys on every push to `main`; prisgraensen.dk redirects there). Also next: LLM matching for new products in the nightly run. Broad coverage is the goal – comparing
  prices is the whole point of the site.

## Stack

- **Next.js** (App Router, TypeScript, `src/` dir, Tailwind CSS v4), deployed on Vercel
- **Supabase** (Postgres, EU region) for shops, products, product families, prices and matches
- **Scrapers:** one module per shop, run on a schedule (GitHub Actions or Vercel Cron)
- **LLM API** for interpreting the Danish shopping list and fuzzy product matching

## Commands

- `npm run dev` – dev server on http://localhost:3000
- `npm run build` – production build (run before committing larger changes)
- `npm run lint` – ESLint
- `npm run match:ean` – one `products` row per EAN, links shop products to it
  (idempotent; runs nightly after scraping)
- `npm run match:coverage [-- --names]` – for every shop: share of each category comparable with
  another shop, and which shops sell and link each item in `src/matching/common-items.ts`
  (only products on sale count; category rules shared with `match:new` in `src/matching/groups.ts`)
- `npm run check:data` – nightly data check (last workflow job): fails, so GitHub emails, when a shop
  run is missing/broken/shrunk or a newsletter has expired (`src/monitoring/check.ts`)
- `npm run scrape -- <shop> [--limit N] [--save]` – run a shop scraper; saves JSON
  to `data/scrapes/` (git-ignored), and with `--save` writes to Supabase and logs
  the run in `scrape_runs`. Needs the variables in `.env.example` set in `.env.local`.
  Use `--limit 20` while developing to keep load on shops low.

## Scraper layout

- `src/scrapers/types.ts` – `ScrapedProduct` shape every shop scraper returns
- `src/scrapers/http.ts` – polite fetch (bot User-Agent, 2 s between requests, backoff)
- `src/scrapers/quantity.ts` – number/quantity parsing and `unitPrice` (price ÷ content;
  shops' own unit prices are sometimes wrong, so only used when content is unknown)
- `src/scrapers/<shop>.ts` – one module per shop; export the page parser separately
  (`poetzsch.ts`, `bordershop.ts` – one scraper per BorderShop store, `bordershop` = Puttgarden and
  `bordershop-rostock`; `scandipark.ts` – the last walks category pages, since product
  pages carry no category; ~5,000 products take ~3 h, so the job timeout is 350 min)
- `src/scrapers/save.ts` – writes to Supabase with the secret key: upserts products,
  adds a price row only when price/offer changed, warns on >50% price jumps
- `src/scrapers/run.ts` – CLI that runs a scraper, writes JSON and optionally saves
- `src/db/admin.ts` – Supabase admin client (secret key) and `fetchAll` pager
- `src/matching/ean.ts` – EAN matching; same EAN with different content gets
  confidence 0.6 for review. One barcode = one product: copies follow a human decision, else a shown
  LLM link, else the majority (`--dry-run` lists moves)
- `src/matching/llm.ts` – LLM matching (families, variants, search words) with
  structured output; `llm-test.ts` scores models on known pairs
  (`npm run match:llm-test -- <model>`). Sonnet 5.5 chosen: 21/22 hard pairs vs Haiku 7/22.
- `src/matching/llm-run.ts` – full LLM matching (`npm run match:llm -- plan | run | submit |
  collect <batch-id>`). Only saves a link when confidence is high/medium, prices are within
  40% and names don't mix bottle/can; otherwise writes a suggestion note on the match.
  Always `--dry-run` first and read `data/llm-batches/last-links.txt` before saving.
- `src/flyers/import.ts` – `npm run flyer:import -- <offers.json> --shop fleggaard --valid-to <date>
  [--section 26-38:<date>]`: newsletter offers -> shop products/prices (with `listed_until`,
  multi-buy, "spar %"). Then run `npm run match:new`. Check its "! p.." warnings: a deal without a printed
  single price is stored at the deal price per item - add the printed "Pr. stk. X" to `limit_note` if missed.
- `src/matching/llm-new.ts` – `npm run match:new [-- --dry-run]`: matches unmatched shop products
  (and products without family) against existing products with Sonnet 5.5; shared safety
  rules in `src/matching/safety.ts`. First copies reviewed or shown newsletter decisions onto reworded offers
  and joins identical Fleggaard/Calle offers into one product, or a new offer to its matched twin
  (`carry-over.ts`). Unreviewed LLM links below 0.8 confidence are held back from the site (`matched_prices`).
- `src/matching/units.ts` – comparison unit per grocery/household family (`plan | rules | submit | collect |
  apply [--save]`; `nightly --max-usd 0.5` for new families); `pieces.ts [--save]` copies listings'
  `piece_count` onto products (nightly, idempotent); `audit-pieces.ts` checks piece families (wrong counts,
  mixed sizes). `audit.ts` / `audit-baskets.ts` – `npm run match:audit -- <basket>|all`, trust audit of
  realistic baskets.
- `src/flyers/extract.ts` – reads a PDF newsletter page by page with Claude vision
  (`npm run flyer:extract -- <pdf> [--pages ...] [--direct]`), writes `<pdf>.offers.json` for review.
  Uses the Batch API by default (half price; waits for the result, rerun the same command to resume);
  `--direct` for the normal API.
  Newsletters live in `data/newsletters/` (git-ignored). Needs poppler (`pdftoppm`, `pdftotext`).
- `src/flyers/etilbudsavis.ts` – `npm run flyer:etilbudsavis -- <fleggaard|calle> [--skip ids] [--dry-run]`:
  reads every current issue of the shop from eTilbudsavis (Tjek's public squid API, unofficial - crawl lightly),
  raw data in `data/etilbudsavis/` (git-ignored), and imports with the `flyer:import` rules (cheaper offer wins
  across issues, never overwrites a cheaper PDF price). The API has no coupon flag (Calle KUPONTILBUD) and no
  category; Claude splits combined headings into product names. Then run `npm run match:new`.
  Nightly: `flyer:etilbudsavis -- --new` (own `newsletters` job before `match-new`) makes one catalogue request
  per shop and imports issues not seen before (noted on `scrape_runs`); when offers ended since the last import
  it re-imports every current issue, so an offer held back by a cheaper row takes over when that row ends (a cheaper
  row stays; at equal price the longer-listed wins); estimated name-split cost over
  $3 fails the job without importing. Offers changed inside an already-imported issue are not picked up.
- `src/catalog/` – website data: `data.ts` (cached reads with the publishable key: search,
  packs for a basket, shops), `ranking.ts` (search scoring; bestsellers in `common-items.ts`),
  `compare.ts` (basket price per shop), `import-limits.ts` (Danish guide amounts for alcohol,
  source and date in the file – recheck yearly), `trips.ts` (shops grouped by crossing, store locations, rough
  distance from a postcode, car-type costs), `plan.ts` (shopping options: every shop plus the best
  split per trip, priced as basket + driving between stores; home driving and ferry are info only), `postcodes.json` (GeoNames, CC BY 4.0), `types.ts`
- `src/app/page.tsx` – front page (hero, category row, popular items; static - it must not read the URL, so it stays
  prerendered); `src/app/sog/` – search results (`/sog?q=`; `/?q=` redirects); `/api/popular` – further popular pages,
  CDN-cached; `/api/families` – further search/category result pages (12 per page, `src/catalog/pages.ts`), CDN-cached; `src/app/kategori/[slug]/` – category
  pages (`src/catalog/categories.ts` maps Danish slugs to `product_families.category`; result cards in
  `src/components/family-list.tsx`); `src/app/liste/` – shopping list ("indkøbsliste"; "basket" in code) (client; `shopping-options.tsx` is the ranked
  list) + `src/app/api/compare/`
- `src/components/basket.ts` – basket in localStorage (`useBasket`, `addToBasket`, ...)
- `src/db/public.ts` – read-only Supabase client (publishable key) for website code
- `src/catalog/interpret.ts` – free-text list interpretation; **shelved, not used** (roadmap 2026-10-25)
- `src/lib/site.ts` – site URL, name, description and contact email (change `SITE_URL` with the domain);
  `src/app/opengraph-image.tsx`, `robots.ts`, `sitemap.ts`; `src/lib/rate-limit.ts` (in-memory, per IP)
- `src/app/kontakt/` – contact page and error-report form (`feedback` table; "Fejl?" links pre-fill it, `/fejl` redirects
  here); `src/app/guide/` – "Sådan gør du" steps; `src/app/om/` – about page ("Om os"); header links in
  `src/components/site-nav.tsx`; `src/db/log.ts` –
  search log (`search_log`). Both tables are private (secret key only).
- `src/app/admin/` – review page `/admin` (password `ADMIN_PASSWORD`): error reports, search stats, winning newsletter
  offers (`winners.ts`: unreviewed and cheapest in their family - the ones worth checking), LLM suggestions
  (Link / Ikke den samme) and unreviewed LLM links (Bekræft / Fjern link). Server actions
  in `actions.ts` write with the secret key and must each call `requireAdmin()` first.

## Database

- Schema lives in `supabase/migrations/` – add a new dated file for every change and
  run it in the Supabase SQL Editor. Never edit a migration that has been applied.
- Tables: `shops`, `shop_products` (a product as one shop lists it), `prices`
  (history, one row per change), `products` + `product_matches` (cross-shop matching),
  `scrape_runs` (private run log), `product_families`. `current_prices` = latest price
  of every shop product (used by the scrapers); `matched_prices` and the best-price
  views only include shop products **seen in the last 3 days**, so products a shop
  removed are never recommended.
- New tables/views get service_role access by default (since 2026-10-22); still grant
  the public roles explicitly when something should be readable by the website.
- RLS is on everywhere: public key = read only; secret key (`SUPABASE_SECRET_KEY`)
  is for scrapers/server code only and must never reach the browser.

## Domain rules (get these right)

- **Prices are in DKK** at the border shops (Poetzsch, Fleggaard, Calle, BorderShop, Scandinavian Park).
  Store the currency per price anyway, in case a future shop uses EUR. Scandinavian Park is read from
  its Danish click & collect shop (DKK, store prices); its German webshop prices drinks for German
  delivery and must not be used.
- **Pfand (deposit):** with an *eksporterklæring* (export declaration), most cans
  carry no deposit. Store any Pfand separately from the shelf price, but don't assume
  it applies. The declaration is filled out in the shop, so the user needn't prepare anything.
- **Multi-buy offers** ("Ta' 5 for 99,99") are common – store them separately from
  the single-unit price.
  Comparisons **assume the deal rate** for every piece, even below the deal quantity (2 of a
  "3 for 199,99" = 133,33), because border shoppers buy in bulk (decision 2026-11-12). The list's
  recommendation offers "Brug stk.-pris" per item (`singlePrice`), which prices the exact quantity
  in every shop and re-ranks. Deals that don't beat the single price are ignored.
- **Coupon prices** (Calle's "KUPONTILBUD": needs the newsletter coupon, max 1 per household
  per day) are stored per price (`prices.coupon`) and must be disclosed wherever shown.
- **Compare per unit** (per liter / per kg) – pack sizes differ between shops.
- **Match by EAN first.** Fuzzy/LLM matches need a confidence score, and uncertain
  matches must be reviewable. Matches are stored and reused: matching steps only
  process unlinked shop products and never change human-reviewed matches.
- **Compare families by price per liter/kg, not exact packs.** Shoppers want the
  cheapest cola, not specifically 0,33 l cans. Products belong to a product family
  (same item regardless of pack size); baskets pick the cheapest pack(s) for the
  wanted amount and show both "cheapest per liter" and "cheapest for your amount".
- **Count-type items are compared per piece** (decided 2026-11-19): a family's `compare_unit` is
  `l`, `kg` or `piece` (null = from the products), with `piece_label` ("stk.", "vask", "kapsel",
  "rulle"...). In a piece family a pack is priced per piece only when its `piece_count` is known
  (smaller of listing and product); otherwise "for pakken", never per kg/l. One family = one size:
  a 50 l bag and a 120 l sack, or Maxi and XL nappies, are separate families (else the small one
  wins "per piece"). A wrong piece count is worse than none.
- **Search before comparing:** searching e.g. "cola" lists families with their best
  price per liter and best price per specific pack; the user picks one, then the
  basket compares. Best prices come from database views (`product_best_prices`,
  `family_best_prices`) so they're never stale; families carry search words. A wrong match gives a wrong "cheapest" answer, which
  is the worst failure this product can have.
- **Show the user what was matched** and let them correct it before calculating.
- **Danish import limits** apply to alcohol and tobacco – warn when a basket exceeds them.
- Online prices are assumed to match the shelf (decided 2026-10-24) – don't ask the user
  to verify them in store. Keep the short "may differ in store" note on the site.

## Scraping rules

- Respect each shop's `robots.txt` and terms of service.
- Crawl slowly – once or twice a day at most.
- Identify the bot in the User-Agent with a contact email.
- Prefer, in order: hidden JSON API → JSON-LD → sitemap → HTML parsing → headless browser.
- One module per shop so a broken shop never breaks the others. Validate output
  (alert on zero products or price changes over 50%).

## Conventions

- UI text is in **Danish**; code, comments and commit messages in **English**.
- Mobile-first UI – people use this on their phone, in the car or in the shop.
- The Claude API key expires around 2027-01-11 (renewed 2026-12-12) and lives in `.env.local` **and** as a GitHub
  secret (nightly `match-new`) – replace both (see roadmap "Keys and accounts to renew").
- Never commit secrets. Keys go in `.env.local` (git-ignored) locally and in GitHub
  repository secrets for the workflow. **The repo is public** – never commit
  anything you wouldn't want the shops or the internet to read.
- Work in small, testable steps and explain non-obvious code.

## How we work (chats)

The project runs as one **architect chat** plus **area chats** (set up 2026-11-14).

- **Architect chat:** decides what's next from the roadmap, writes the brief for each area chat
  (starting it as a linked session), checks what comes back, and keeps CLAUDE.md and the roadmap
  true. It does little hands-on work itself.
- **Area chats** each own a set of files and only edit those. All chats share this one folder
  (no worktrees), so two chats must never edit the same file at the same time:

  | Area | Owns |
  |---|---|
  | UI | `src/app/` pages except `admin/` and `api/` (`page.tsx`, `sog/`, `kategori/`, `liste/`, `om/`, `guide/`, `kontakt/`, `layout.tsx`, `globals.css`, OG image), `src/components/` |
  | Admin | `src/app/admin/` |
  | Data & newsletters | `src/scrapers/`, `src/flyers/`, `src/monitoring/`, `.github/workflows/`, monthly newsletter imports |
  | Matching | `src/matching/` |
  | Catalog & small features | `src/catalog/`, `src/app/api/`, `src/db/`, `src/lib/`, `supabase/migrations/` – one task at a time |

  A task that needs another area's files: finish what you're doing, then ask the user (or the
  architect) instead of editing them.
- **Everyone** reads CLAUDE.md and `border-shopping-roadmap.md` first; chats forget, those files
  don't. Record findings and decisions in the roadmap with the work, and pull/commit in small steps
  so other chats see a clean tree (`git status` before starting; never commit another chat's
  uncommitted files).
- Ask the user before committing, as always.
