# BraveHops Brewing

A bilingual brewery website. Bulgarian is at `/` and English is at `/en/`.

## Run locally

Requires Node.js 20.6 or newer. The only dependency is the official `resend` SDK (`npm install` once).

```sh
npm install
npm start
npm test      # contact endpoint tests with a mocked Resend client
```

The server listens on port 3000 by default. Set `PORT` to change it.

## Update brewery content

- `content.mjs` contains the translations, public contact information and beer catalogue.
- The "Нашите бири" selector shows the first two entries of `beers`. Each needs an `id`, a `name` (beer style), a `tagline` (can name), a `theme` (`lime` or `gold`: accent and circle colours in `public/site.css`), a can `image`, a `sticker` (selects the beer from the white rail), a `topic` (`easy` or `share`, the enquiry context sent with the form), a `glass` image (the branded glass poured with that beer's liquid colour), `imageAlt`, `glassAlt`, `days`, `ibu` (a number), `abv` and `plato` (the "Basic information" facts), and `quality`, `aroma`, `color` and an optional `taste` (the "Characteristics" tab; `**text**` is shown in bold). Use a string for shared values or `{ bg, en }` for localized copy. Product images go in `public/images/`; give a replacement image a new file name, because images are cached for 7 days.
- Age gate: every page opens with a full-screen "Ready to enjoy a can of BraveHops?" overlay (the two hero cans, "Yes, I’m 18 or older" / "Not yet 18"). "Yes" is stored in the browser's `localStorage` (`bravehopsAdult`), so the overlay does not appear again in that browser; "No" shows a message and nothing is stored. The text is `age*` in `copy` in `content.mjs`; the logic is `public/age-gate.js` (bump its `?v=` in `page.mjs` when editing). Without JavaScript the overlay is not shown.
- The Gift Box section is informational only: a two-line headline, one product picture (`public/images/gift-box-desktop-cans.webp` and `gift-box-mobile-cans.webp`), a two-line description, three icons with labels (2 or 4 beers, glass, bottle opener) and an "Ask about availability" link to the contact section (it pre-fills the message with a gift box question; the beer button, "Suggest it" and the contact nav link do the same with their own drafts, texts in `contactDrafts` in `content.mjs`). All text is in `copy` in `content.mjs` (`giftHeadline`, `giftDescription`, `giftContents`, `giftImageAlt`, Bulgarian and English); give a replacement image a new file name because images are cached for 7 days.
- The "Къде да ни намериш" section lists the places that serve BraveHops. Add a place by appending an object to `public/locations.json` (`id`, `name`, optional `shortName` (the shorter title shown on the card; search still reads `name`), `city`, optional `district` and `address`, `category` of `bar`, `restaurant`, `cafe` or `shop`, `googleMapsUrl`, and `lat` and `lng` for the "Близо до мен" button), with the city written in Bulgarian; add its English name to `cityNames` in `content.mjs`, bump the `?v=` in `locationsUrl` in `page.mjs` and restart the server so the city list refreshes. The page opens on all cities; cities, search and the Заведения/Магазини tabs are built from that file; the page makes no other request for them. Where the source (the former Google My Maps layer) had no street address, the entry has none; fill it in when it is confirmed.
- The hero is a peach composition: the white rail with the logo (`identity.heroLogo`) and the Instagram, Facebook and Untappd links, the headline and sub-headline (`heroTitle`, `heroSub` in `copy`), the button to the beer selector (`heroAction`) and the two cans with slowly floating bubbles (still under reduced motion). It has no slider, timer or ordering button.
- The site icon (`public/images/bravehops-icon.png`, set in `identity.logo`) is the green stacked BRAVE HOPS sticker logo on a transparent square. It is also the logo in the page's structured data; the touch icon is the same logo on white (`public/images/apple-touch-icon.png`, 180x180). The header and footer show the hero logo (`identity.heroLogo`) in white. The footer links to Instagram, Facebook and Untappd.

## Enable contact delivery

The contact section is a postcard form (name, email, message) that posts JSON to `POST /api/contact`. The server validates it again, then sends one plain-text notification through Resend. The sender, recipient and subject are fixed on the server; the visitor's address is only the Reply-To. Nothing is stored and visitors get no auto-reply or marketing.

Set these variables in the hosting service, or locally copy `.env.example` to `.env` and run `node --env-file=.env server.mjs`. Keep credentials outside version control and out of any public (`NEXT_PUBLIC_`-style) prefix.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key, preferably "sending access" limited to the verified domain |
| `CONTACT_FROM_EMAIL` | Sender on a verified domain, for example `Brave Hops <contact@mail.example.com>` (replace the example) |
| `CONTACT_TO_EMAIL` | Inbox that receives enquiries (proposed: `bravehops@gmail.com`; confirm with the owner before going live) |
| `SITE_URL` | Public origin for canonical URLs and the sitemap; also an accepted form origin. The host that served the page is accepted too |
| `TRUST_PROXY` | Set to `1` only behind a trusted reverse proxy that appends the client IP to `X-Forwarded-For` |

Without all three Resend variables the endpoint answers 503 and the form shows the error with the public address `bravehops@gmail.com` (`identity.email`), which is separate from `CONTACT_TO_EMAIL` and always stays as a mailto link.

Setup steps that need a person:

1. In Resend, add a brewery-owned domain or subdomain (Domains), publish the DNS records Resend gives you and wait until it shows Verified. The Gmail inbox does not change.
2. Create a sending-only API key for that domain and set the three variables in the host (on Vercel: Project Settings, Environment Variables; use a separate test key or leave unset for Preview).
3. Verify Reply-To: send a test enquiry from the site using an address you control, open the notification in the receiving inbox and press Reply; the reply must go to that address.
4. Shared rate limit: the app keeps an in-memory limit (5 attempts per 10 minutes per client, 40 sends per hour overall), which is per process and cannot be shared across serverless instances or several servers. On Vercel also add a firewall rule (Project, Firewall, Custom Rules): path equals `/api/contact` and method `POST`, action Rate Limit, 5 requests per 10 minutes per IP. On other hosts do the same at the proxy. On Vercel the client address is read from `x-vercel-forwarded-for`.

Request contract: `Content-Type: application/json`, body up to 16 KiB, same-origin `Origin` header. Fields: `name`, `email`, `message`, `locale` (`bg`/`en`), `context` (`general`, `easy`, `share`, `gift`, `venue`), `submissionId` (UUID; the Resend idempotency key is `contact/<id>`) and the empty honeypot `website`. Answers: 200 `sent`, 400 `invalid` (with `fields`), 403 `forbidden`, 413 `too-large`, 415 `invalid`, 429 `slow` (with `Retry-After`), 502 `error`, 503 `unavailable`. Try it locally with `curl -H 'Origin: http://localhost:3000' -H 'Content-Type: application/json' -d '{...}' localhost:3000/api/contact`.
