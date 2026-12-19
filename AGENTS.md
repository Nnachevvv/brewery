# Repository Guidelines

## Project Overview
BraveHops is a bilingual (Bulgarian `/`, English `/en/`) one-page brewery site; the contact section is the contact email link only (no form on the page). Plain Node ESM on `node:http`, **zero npm dependencies**, no build step. HTML is rendered server-side as template strings; content is hardcoded JS data.

## Architecture & Data Flow
```
request -> server.mjs (headers, routing)
             ├─ GET / | /en/   -> page.mjs renderPage({lang,...}) using content.mjs data
             ├─ POST /api/contact -> contact.mjs receiveContact -> Resend email API
             ├─ /robots.txt, /sitemap.xml (generated from siteOrigin(req))
             └─ other GET -> static file from public/ (extension allow-list)
```
- `server.mjs`: entry point, no exports. Security headers, CSP (`default-src 'self'`, no inline script/style, no CDNs), routing, static serving with `resolve` + `startsWith(publicDir + sep)` traversal guard, only extensions in the `mime` map are served. `GET /en` 308s to `/en/`. Body parsing: only `application/x-www-form-urlencoded`, ≤42000 bytes. Returns JSON `{code, token?}` if `Accept` has `application/json`, otherwise re-renders the page with `feedback`.
- `page.mjs`: `renderPage({ lang, origin })`, plus `escapeHtml`. Internal helpers `heroCans`, `beerSection`. **Escape with `escapeHtml` anything that comes from a visitor or from data fields rendered as plain text (`beer.*`). `copy` strings (`t.*`) and `identity.*` are trusted and interpolated raw (some contain markup), so never put user input in them.**
- `content.mjs`: `identity`, `beers`, `copy`, `sectionIds`, `subjectKeys`. Bilingual values are `{bg, en}` objects or `[bg, en]` tuples; shared values are plain strings. `page.mjs` resolves localized values by `lang`.
- `contact.mjs`: `deliveryReady`, `formToken`, `receiveContact`. Token = `timestamp.nonce.HMAC-SHA256` (24h validity, single-use: the nonce is held in `usedTokens` while sending and kept on success, released on Resend failure), honeypot field `website`, in-memory per-IP rate limit (8 / 15 min, IPv6 keyed by /64, max 10000 tracked IPs with an on-demand sweep when full), global send cap (40 / hour), Resend call with 8s timeout and `Idempotency-Key`.
- `hero-liquid.mjs`: `heroLiquid(index, theme, active)` returns the two drip sheets (a cream "foam" sheet and a colour sheet) that the hero slider drops over the previous beer. `social-icons.mjs`: `socialIcon(name)` returns the Instagram, Facebook and Untappd glyphs (Simple Icons, CC0) used by the hero links; the URLs are `identity.instagram`, `identity.facebook` and `identity.untappd`.

`receiveContact` check order (changing it changes status codes): cross-site `Sec-Fetch-Site` 403 → rate limit 429 `slow` → bad or already-used token 403 `expired` → honeypot 422 → validation 422 `invalid` → no delivery config 503 `unavailable` → global send cap 429 `slow` → Resend failure 502 `error` → 200 `sent`. The page no longer has a contact form, so nothing in `page.mjs` or `public/site.js` calls this endpoint; `POST /api/contact`, `contact.mjs` and the form copy in `content.mjs` (`fields`, `subjects`, `statuses`, ...) are kept dormant for a future form. `server.mjs` issues a fresh token with `sent` and `expired` JSON responses; the client must use it for the next submit.

## Key Directories
- `/` (root): all server modules (`*.mjs`), `README.md`, `package.json`.
- `public/`: static assets served as-is: `site.css`, `fonts.css`, `site.js`.
- `public/images/`: transparent can renders `*-can.webp` (hero and beer section), `*-sticker.webp` (the two transparent sticker logos that select a beer), `bravehops-outline.webp` (hero logo: black thick-outline sticker logo on a transparent background, interior and surroundings transparent, so it sits directly on the white hero strip), `favicon.png` (the same logo on a white rounded tile; `identity.logo`, used as favicon, touch icon, footer mark and structured-data logo), `hero-sunlit-1200.webp` (social preview image only)
- `public/fonts/`: self-hosted Manrope and Oswald `.woff2` (cyrillic / latin-ext / latin subsets) and OFL licenses.

## Development Commands
```bash
npm start                                  # node server.mjs, http://localhost:3000
PORT=4000 npm start                        # override port
node --env-file=.env server.mjs            # load local env file (.env* is gitignored)
```
No build, lint, format, dev-watch or test scripts exist.

Environment variables: `PORT` (3000), `HOST` (0.0.0.0, undocumented in README), `SITE_URL` (canonical/sitemap origin; else derived from `X-Forwarded-*`/`Host`), `FORM_SECRET` (random per process if unset, so tokens break across restarts or instances), `TRUST_PROXY=1` (use last `X-Forwarded-For` for rate limiting), `RESEND_API_KEY` + `CONTACT_FROM` (both required for `deliveryReady`; otherwise the form returns 503).

## Code Conventions & Common Patterns
- 2-space indent, single quotes, semicolons, trailing commas in multi-line literals. No formatter configured; match surrounding code.
- camelCase everywhere, including module-level constants (`formSecret`, `rateWindow`). Mix of `function` declarations and arrows.
- Imports: only `node:` built-ins and relative `./x.mjs`. Use global `fetch` / `AbortSignal.timeout`. Do not add dependencies without asking.
- Errors: a top-level `try/catch` in the request handler logs `error.code || error.name` (never bodies or secrets) and returns 500 if headers are unsent; ENOENT on static reads becomes 404.
- State: module-level only (`hits` Map with an unref'd cleanup `setInterval`, `formSecret`, `deliveryReady` computed at import). No database, no sessions.
- Cache busting is manual: bump `?v=` on `site.css` (currently 92), `fonts.css` (currently 3) and `site.js` (currently 19) in `page.mjs` when editing them. Static caching in `server.mjs`: `.woff2` 1 year immutable, images 7 days, everything else 1 hour, so rename an image file when replacing it with a different one. Text responses are gzipped on request (not POST re-renders).
- Adding a beer: add an entry in `content.mjs` `beers` with `id`, `name` (the beer style), `tagline` (the can name, shown big and split after its first word), `theme` (`gold` or `lime`; a new theme needs colours in `public/site.css`: `--green`/`--orange` style tokens and the `:root[data-theme]`, `.beer-panel[data-theme]` and `.slide-liquids[data-theme]` rules), `image` (can), `sticker` (transparent selector image), `imageAlt`, `description`, and optionally `abv`. `beerFacts` ("Drink local", "Serve cold") and `identity.hashtag` are printed for every beer. Put the images in `public/images/`. The first entry is selected by default and is the first hero slide.
- Adding a language-dependent string: add to `copy` in `content.mjs` as `{bg, en}`; always provide both.

### Frontend (`public/`)
- `site.js` is a classic deferred script (no imports; top-level `const`s share global scope, so avoid names like `status`, `form`, `labels`, `send`). Adds `js` class to `<html>`; CSS gates JS-only styling on `.js`.
- Behavior is bound via `data-*` hooks emitted by `page.mjs` (`data-beers`, `data-beer-*`, `data-language`) and the header classes `.nav-menu`, `.menu-toggle`, `.site-nav`. New JS hooks must match markup in `page.mjs`.
- Contact section: centred eyebrow, heading, text and the `identity.email` mailto link (`.contact-copy`). No form markup or form JS; the find-section place links just jump to `#contact`.
- CSS: tokens in `:root` of `site.css` (`--ink`, `--cream`, `--amber`, `--green`, `--orange`, `--strip`, `--glide`, ...). Hyphenated BEM-lite class names (`.beer-tab`, `.hero-can`); state via `is-*` classes, ARIA attributes (`aria-current`, `aria-disabled`, `aria-selected`) or `data-*`. Max-width breakpoints: 1100/900/860/800/760/700/350. Honor `prefers-reduced-motion`. Arrows are one CSS-drawn glyph (`.arrow`, rotated by `.arrow-left/right/up/down`): `arrowChip(direction)` rings it for text links (a down arrow means scroll to a section below), `.arrow-btn` is the round stand-alone control (hero previous/next, 56px, 48px on phones).
- Asset URLs are root-absolute (`/images/...`, `/fonts/...`). No inline scripts/styles (CSP).
- Header: transparent over the hero, with plain uppercase text links (`sectionIds` plus the `nav` labels in `content.mjs`; keep both the same length and order as the page) and the language switch. `site.js` adds `is-solid` (black bar) once the hero has scrolled away, and only then shows the small header logo (`identity.heroLogo`, inverted to white by CSS; the footer uses the same image). The first nav link is a Home link (house icon, `t.home`, `#top`). Under 860px the links collapse into a `Menu` button (`.menu-toggle`, hamburger lines) that opens a black dropdown; Escape, an outside tap and a link click close it. Without JS the links stay inline.
- Hero: a full-screen beer slider. A white left strip holds the logo (`identity.heroLogo`) and the Instagram, Facebook and Untappd icons; the headline (`identity.headline`, English on both pages) sits on a flat colour sampled from the current can's label (`--green` #afb63b, `--orange` #e89d22 on `.hero`, mapped by each beer's `theme`: `lime` or `gold`). The first two `beers` are the slides. `site.js` `setupHero` changes slide with the up/down arrows, a horizontal swipe, or a 6.5 s timer that stops for good after the first manual use, pauses on hover and focus, off-screen and in hidden tabs, and never runs under `prefers-reduced-motion`. A change slides the old can out and the new one in while the foam sheet and then the colour sheet (`hero-liquid.mjs`) drip down over the old colour; `data-side` (`before`/`active`/`after`) places the cans and `.is-in` brings a sheet down. `.hero-link` follows the active beer's `#beer-<id>` panel. All hero animation lives in the `prefers-reduced-motion: no-preference` block at the end of `site.css`. There is no ordering button.
- Section headings (Our Craft Beer, Gift Box, Brave Hops Locations) are centred under each section's notch; the Find us heading (`findTitle`: "Brave Hops ЛОКАЦИИ" in Bulgarian, "Brave Hops Locations" in English, no trailing dot) and its lead text are centred too.
- Beers section: the white strip (`--strip`, also the hero's strip) runs down the left edge of the whole page below the hero (`.rail`). The two sticker images (`data-beer-tab`) stand in it, vertically on wide screens and as a row above the beer on phones (`aria-orientation` follows), and one panel per beer (`data-beer-panel`) fills the coloured area. `setupBeers` in `site.js` adds the ARIA roles, arrow-key/Home/End navigation, switches panels and sets `data-theme` (`lime`/`gold`) on `<html>`, which only drives small accents (`--theme`/`--theme-deep`: selection, hovers on black). Only the hero (`--pine` / `--apricot` sheets; text, header, arrows and phone logo take `--hero-fg`/`--hero-bg`/`--hero-invert` from `:root`, cream on pine and espresso on apricot, switched by `data-theme`) and the beer panels (a deep pine or apricot disc behind the can, `--panel-bg`) follow the beer. Every other section has a fixed identity: Our beers warm cream (`--cream`), Gift Box `--gift` cream with two soft light/warm patches (no grid texture), Where to find us `--pine` with cream text and no card backgrounds (the place cards and the social card are open blocks under a cream rule), Contact the darker `--pine-deep`, with cream text, footer espresso (`--ink`). Every section opens with a straight edge and a small notch hanging down in the colour of the section above it (`--notch`, set per section: `--hero-bg` for the beers, `--cream`, `--gift`, `--pine`, `--pine-deep` for the footer; the beers' notch is recoloured after the hero's drip); there are no bands, and neighbouring sections need different colours or their notch vanishes (so Gift Box is `--gift`, a deeper cream than the beers' `--cream`); all panels share one grid cell so the layout never shifts. `#beer-<id>` links (the hero link) select a beer. The hero and this section always show the same beer: picking a beer fires `beerpick` (the hero follows), and every hero change fires `heropick` (the section follows, so it never opens on the other colour). `.rail` waits 1s before changing colour so it matches the hero once the drip has finished.
- Gift Box (`#gift-boxes`, third section): informational only. The `<h2>` "GIFT BOX" comes first. On wide screens the logo (`identity.heroLogo`) with an orange present bow tied on top (`giftRibbonLogo` in `page.mjs`) stands in the white strip (`.gift-mark`); on phones, where the strip is gone, the same ribbon logo sits on the heading's right (`.gift-badge`). Then the three copy lines (`giftLead`, `giftContents`, `giftChoose` in `copy`). The two photos come from `giftBoxes` in `content.mjs` (`{ id, image, width, height, alt: {bg, en} }`, 3:4 portrait, `public/images/gift-box-*.webp`) and sit side by side (centred, at most 760px wide), stacked under 560px. The whole section is centred under its notch: the heading first, then the copy lines (centred text), then the photos. The logo wrapped in a present ribbon and bow (`.gift-mark`: `identity.heroLogo` plus an inline SVG overlay in `page.mjs`, ribbon colour `#d4512b` = `--orange-deep`) stands in the white strip beside the section and is hidden under 760px, where the strip is gone. The nav label is separate (`nav` in `copy`).

## Important Files
- `server.mjs`: entry, routing, headers/CSP.
- `page.mjs`: all HTML templates (and `?v=` cache-bust values).
- `content.mjs`: all copy, beers, contact identity (`email`, Instagram URL).
- `contact.mjs`: form security and email delivery.
- `public/site.js`, `public/site.css`, `public/fonts.css`.
- `README.md`: run instructions, env table, content editing notes. `package.json`: `"type": "module"`, `engines.node >=20.6`.

## Runtime/Tooling Preferences
- Node ≥ 20.6 (needed for `--env-file`), ESM only (`.mjs`). No lockfile, no `node_modules`, no package manager features in use; `npm start` is the only script.
- Never commit `.env*`. Never log secrets, tokens, or message bodies.

## Testing & QA
- No tests, linter, formatter, type checker or CI exist. Do not claim "tests pass".
- Verify manually: `npm start`, then `curl -i localhost:3000/`, `/en/`, `/robots.txt`, `/sitemap.xml`; exercise `POST /api/contact` (without `RESEND_API_KEY`/`CONTACT_FROM` expect 503 `unavailable` after token/validation checks).
- Check both languages after any `content.mjs` or `page.mjs` change, and the browser console for CSP violations after frontend changes.
- Known quirks: a `response.json()` failure in `sendEmail` is logged as "could not be reached" (misleading); rate limit and `FORM_SECRET` are per-process, so multi-instance deployments need shared limiting at the proxy and a fixed `FORM_SECRET`.
