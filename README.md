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
- The "Our Craft Beer" section shows one panel per entry in `beers`. The beer's transparent `sticker` image stands in the white strip on the left (a row on phones) and selects it; the section turns green (`lime` theme) or orange (`gold` theme) to match. Each entry needs an `id`, a `name` (the beer style), a `tagline` (the can name), a `theme`, a can `image`, a `sticker`, an `imageAlt` and a `description`; `abv` is optional. `beerFacts` and `identity.hashtag` appear on every beer. Use a string for shared values or `{ bg, en }` for localized copy. Product images go in `public/images/`; give a replacement image a new file name, because images are cached for 7 days. The first beer is selected by default.
- The Gift Box section is informational only: the heading "GIFT BOX" (the logo with a present bow stands in the white strip on wide screens and beside the heading on phones), three lines of copy (`giftLead`, `giftContents`, `giftChoose`, Bulgarian and English in `copy`) and the photos in `giftBoxes` in `content.mjs` (`id`, `image`, `width`, `height`, `alt`; portrait 3:4 images shown side by side). Add or replace a photo by editing that list; give a replacement image a new file name because images are cached for 7 days.
- The hero is a full-screen slider of the first two entries of `beers`. Each slide is a flat colour sampled from the can label (`--green` and `--orange` in `public/site.css`, chosen by the beer's `theme`: `lime` or `gold`); if a label changes, update those two values. The white strip at the left holds the logo (`public/images/bravehops-outline.webp`, set in `identity.heroLogo`) and the Instagram, Facebook and Untappd links. The headline and sub-headline are `heroTitle` and `heroSub` in `copy` (Bulgarian and English). The previous/next arrows beside the can, a swipe or a timer change the beer (the timer is off for visitors who prefer reduced motion and stops after the first manual change). The page has no ordering button, because the site presents the brand and products. The links in the top bar are the entries of `sectionIds`; add a label to `nav` in both languages when adding a section.
- The site icon (`public/images/favicon.png`, set in `identity.logo`) is the black-and-white logo on a white tile. It is also used for the touch icon and as the logo in the page's structured data. The header and footer show the hero logo (`identity.heroLogo`) in white. The footer links to Instagram, Facebook and Untappd.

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
