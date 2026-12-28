# BraveHops Brewing

A bilingual brewery website. Bulgarian is at `/` and English is at `/en/`.

## Run locally

Requires Node.js 20.6 or newer. There are no package dependencies.

```sh
npm start
```

The server listens on port 3000 by default. Set `PORT` to change it.

## Update brewery content

- `content.mjs` contains the translations, public contact information and beer catalogue.
- The "Нашите бири" selector shows the first two entries of `beers`. Each needs an `id`, a `name` (beer style), a `tagline` (can name), a `theme` (`lime` or `gold`: accent and circle colours in `public/site.css`), a can `image`, a `sticker` (selects the beer from the white rail), a `glass` image (the branded glass poured with that beer's liquid colour), `imageAlt`, `glassAlt`, `days`, `ibu` (a number), `abv` and `plato` (the "Basic information" facts), and `quality`, `aroma`, `color` and an optional `taste` (the "Characteristics" tab; `**text**` is shown in bold). Use a string for shared values or `{ bg, en }` for localized copy. Product images go in `public/images/`; give a replacement image a new file name, because images are cached for 7 days.
- Age gate: every page opens with a full-screen "Ready to enjoy a can of BraveHops?" overlay (the two hero cans, "Yes, I’m 18 or older" / "Not yet 18"). "Yes" is stored in the browser's `localStorage` (`bravehopsAdult`), so the overlay does not appear again in that browser; "No" shows a message and nothing is stored. The text is `age*` in `copy` in `content.mjs`; the logic is `public/age-gate.js` (bump its `?v=` in `page.mjs` when editing). Without JavaScript the overlay is not shown.
- The Gift Box section is informational only: a two-line headline, one product picture (`public/images/gift-box-desktop-cans.webp` and `gift-box-mobile-cans.webp`), a two-line description, three icons with labels (2 or 4 beers, glass, bottle opener) and an "Ask about availability" link to the contact section. All text is in `copy` in `content.mjs` (`giftHeadline`, `giftDescription`, `giftContents`, `giftImageAlt`, Bulgarian and English); give a replacement image a new file name because images are cached for 7 days.
- The "Къде да ни намериш" section lists the places that serve BraveHops. Add a place by appending an object to `public/locations.json` (`id`, `name`, optional `shortName` (the shorter title shown on the card; search still reads `name`), `city`, optional `district` and `address`, `category` of `bar`, `restaurant`, `cafe` or `shop`, `googleMapsUrl`, and `lat` and `lng` for the "Близо до мен" button), with the city written in Bulgarian; add its English name to `cityNames` in `content.mjs`, bump the `?v=` in `locationsUrl` in `page.mjs` and restart the server so the city list refreshes. The page opens on all cities; cities, search and the Заведения/Магазини tabs are built from that file; the page makes no other request for them. Where the source (the former Google My Maps layer) had no street address, the entry has none; fill it in when it is confirmed.
- The hero is a peach composition: the white rail with the logo (`identity.heroLogo`) and the Instagram, Facebook and Untappd links, the headline and sub-headline (`heroTitle`, `heroSub` in `copy`), the button to the beer selector (`heroAction`) and the two cans with slowly floating bubbles (still under reduced motion). It has no slider, timer or ordering button.
- The site icon (`public/images/bravehops-icon.png`, set in `identity.logo`) is the green stacked BRAVE HOPS sticker logo on a transparent square. It is also the logo in the page's structured data; the touch icon is the same logo on white (`public/images/apple-touch-icon.png`, 180x180). The header and footer show the hero logo (`identity.heroLogo`) in white. The footer links to Instagram, Facebook and Untappd.

## Enable contact delivery

Set these variables in the hosting service or pass a local environment file with `node --env-file=.env server.mjs`. Keep credentials outside version control.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key with permission to send from the chosen domain |
| `CONTACT_FROM` | Sender on that verified domain, for example `BraveHops <website@example.com>` |
| `SITE_URL` | Public origin used in canonical URLs, language alternates, social metadata and the sitemap |
| `FORM_SECRET` | Stable, high-entropy secret shared across server processes. Without it, form tokens expire on restart |
| `TRUST_PROXY` | Set to `1` only behind a trusted reverse proxy that appends the client IP to the forwarded-for header |

The delivery service sends every accepted inquiry to `bravehops@gmail.com` and sets Reply-To to the visitor’s address. The form uses server-side validation, a signed ticket, a honeypot and per-IP rate limiting. The limiter is in memory. Configure equivalent shared enforcement at the proxy when deploying more than one process. The page currently shows no contact form, only the direct email address; the `POST /api/contact` endpoint stays available but nothing on the page submits to it.
