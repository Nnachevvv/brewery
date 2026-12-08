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
- The "Our Craft Beer" section is a black-and-white stage with one tab per entry in `beers`. Each entry needs an `id`, a `name` (shown as the title, e.g. the beer style), a `tagline` (the tab name), a `theme` (`gold` or `lime`), a can `image`, a tab `label` image and a `description`; `abv`, `notes` and `ingredients` are optional, and a detail with no value is hidden. Use a string for shared values or `{ bg, en }` for localized copy. Product images go in `public/images/`; give a replacement image a new file name, because images are cached for 7 days. The first beer is selected by default.
- The hop slideshow ("A closer look at hops") is built from the `hopGuide` entries in `content.mjs`: the title and description are live text in both languages, and the artwork is `public/images/hop-guide/<image>.webp`. Replace the venue placeholders with approved details once available.
- The hero shows the black-and-white BraveHops logo (`public/images/bravehops-black.webp`, set in `identity.heroLogo`), the slogan in `identity.slogan` and the first two entries of `beers` as cans that link to their panels. The page has no ordering button, because the site presents the brand and products. The menu behind the beer-can icon (`public/images/can-icon.png`) lists `sectionIds`; add a label to `nav` in both languages when adding a section.
- The site icon (`public/images/favicon.png`, set in `identity.logo`) is the black-and-white logo on a white tile. It is also used for the touch icon, the footer mark and as the logo in the page's structured data.

## Enable contact delivery

Set these variables in the hosting service or pass a local environment file with `node --env-file=.env server.mjs`. Keep credentials outside version control.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key with permission to send from the chosen domain |
| `CONTACT_FROM` | Sender on that verified domain, for example `BraveHops <website@example.com>` |
| `SITE_URL` | Public origin used in canonical URLs, language alternates, social metadata and the sitemap |
| `FORM_SECRET` | Stable, high-entropy secret shared across server processes. Without it, form tokens expire on restart |
| `TRUST_PROXY` | Set to `1` only behind a trusted reverse proxy that appends the client IP to the forwarded-for header |

The delivery service sends every accepted inquiry to `bravehops@gmail.com` and sets Reply-To to the visitor’s address. The form uses server-side validation, a signed ticket, a honeypot and per-IP rate limiting. The limiter is in memory. Configure equivalent shared enforcement at the proxy when deploying more than one process. Without email service credentials, the contact section displays the direct email address and explains that form delivery is pending.
