import { beers, copy, identity, sectionIds } from './content.mjs';
import { socialIcon } from './social-icons.mjs';

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const instagramLink = 'target="_blank" rel="noopener noreferrer"';
const arrow = (direction = 'diagonal') => `<span aria-hidden="true" class="arrow arrow-${direction}"></span>`;
const eyebrow = (label) => `<p class="eyebrow"><span aria-hidden="true"></span>${label}</p>`;
// Every arrow is the same CSS-drawn glyph. Links wrap it in a ring ("chip"); stand-alone controls use .arrow-btn.
const arrowChip = (direction) => `<span class="arrow-chip" aria-hidden="true">${arrow(direction)}</span>`;
// The brand mark is the hero logo (black outline on transparent); on the black header and footer CSS turns it white.
const logo = (home) => `
  <a class="wordmark" href="${home}" aria-label="${identity.name}">
    <img src="${identity.heroLogo}" width="512" height="1020" alt="">
  </a>`;
const homeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" d="M3.5 11.2 12 4l8.5 7.2V20h-5.6v-5.4H9.1V20H3.5z"/></svg>';
const heroArrow = '<svg class="hero-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3V20M5 13l7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const splitHeading = ([first, second]) => `<span>${first}</span><em>${second}</em>`;
const localize = (value, lang) => (typeof value === 'object' && value !== null ? value[lang] : value);

const heroBeers = beers.slice(0, 2);

// Hero bubbles: translucent rings scattered over the peach area, drawn in an SVG whose sizes are fixed px and positions are percentages,
// so the sizes stay the same on every screen. The generator is seeded (same page every time) and keeps clear of the `quiet` boxes
// ([x1, y1, x2, y2] in %) where the headline, sub-headline and button sit. Wide screens and phones get their own set. Each bubble sits in a
// `.bubble` group that site.css floats upward (six speed/sway variants chosen by position in the set).
function bubbles(id, count, quiet, seed) {
  let state = seed;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const radii = [3, 4, 5, 6, 8, 10, 13, 17, 22];
  const circles = [];
  for (let tries = 0; circles.length < count && tries < 2000; tries++) {
    const x = 1 + random() * 98;
    const y = 1 + random() * 98;
    const r = radii[Math.floor(random() * random() * radii.length)];
    const opacity = (0.35 + random() * 0.55).toFixed(2);
    if (quiet.some(([x1, y1, x2, y2]) => x > x1 && x < x2 && y > y1 && y < y2)) continue;
    if (circles.some((c) => Math.hypot((c.x - x) * 14, (c.y - y) * 9) < 46)) continue;
    circles.push({ x, y, r, opacity });
  }
  return `<svg class="hero-bubbles hero-bubbles-${id}" aria-hidden="true" focusable="false"><defs><radialGradient id="bubble-${id}" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></radialGradient></defs>${circles.map(({ x, y, r, opacity }) => `<svg x="${x.toFixed(1)}%" y="${y.toFixed(1)}%" width="1" height="1" overflow="visible" opacity="${opacity}"><g class="bubble"><circle r="${r}" fill="url(#bubble-${id})" stroke="#fff" stroke-opacity=".85"/>${r >= 8 ? `<circle cx="${(-r * 0.38).toFixed(1)}" cy="${(-r * 0.4).toFixed(1)}" r="${(r * 0.14).toFixed(1)}" fill="#fff" fill-opacity=".8"/>` : ''}</g></svg>`).join('')}</svg>`;
}
const heroBubbles = bubbles('wide', 80, [[3, 26, 58, 80]], 7) + bubbles('tall', 60, [[0, 12, 100, 36], [10, 80, 90, 94]], 11);

const heroCans = (lang) => heroBeers.map((beer, index) => `
          <span class="hero-can hero-can-${index ? 'right' : 'left'}">
            <img src="${escapeHtml(beer.image)}" width="${index ? 693 : 672}" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang) || '')}" decoding="async" fetchpriority="high">
          </span>`).join('');

// The line icons of the facts and characteristics (drawn in a 60 x 70 box, stroked in the beer's accent colour).
const iconPaths = {
  days: '<path d="M-11 -22 Q-11 -28 0 -28 Q11 -28 11 -22 V-4 L5 5 H-5 L-11 -4 Z M-11 -17 H11 M-5 5 L-9 24 M5 5 L9 24 M-8 11 L9 23 M8 11 L-9 23 M-12 24 H-6 M6 24 H12" stroke-width="2.4"/>',
  ibu: '<path d="M0 -26 Q-17 -21 -16 -5 Q-14 9 0 24 Q14 9 16 -5 Q17 -21 0 -26 Z M-16 -5 Q-7 -3 0 -13 Q7 -3 16 -5 M-11 7 Q-5 8 0 -1 Q5 8 11 7 M-5 16 Q-2 17 0 11 Q2 17 5 16 M0 -26 V-13 M0 -26 Q1 -32 8 -31" stroke-width="2.4"/>',
  abv: '<path d="M-14 1 H14" stroke-width="2.4"/><text x="-14" y="-5" textLength="28" lengthAdjust="spacing" fill="currentColor" stroke="none">ALC</text><text x="-14" y="19" textLength="28" lengthAdjust="spacing" fill="currentColor" stroke="none">VOL</text>',
  plato: '<path d="M0 -30 Q-5 -25 0 -19 Q5 -25 0 -30 M0 -8 Q-12 -9 -11 -20 Q-1 -19 0 -8 M0 -8 Q12 -9 11 -20 Q1 -19 0 -8 M0 3 Q-12 2 -11 -9 Q-1 -8 0 3 M0 3 Q12 2 11 -9 Q1 -8 0 3 M0 14 Q-12 13 -11 2 Q-1 3 0 14 M0 14 Q12 13 11 2 Q1 3 0 14 M0 -19 V28" stroke-width="2.4"/>',
  quality: '<path d="M-9 -20 Q-10 -3 0 1 Q10 -3 9 -20 Z M-9 -20 Q-12 -25 -7 -26 Q-5 -31 0 -28 Q5 -31 7 -26 Q12 -25 9 -20 M0 1 V23 M-8 25 H8" stroke-width="2.4"/><circle cx="-3" cy="-11" r="1.1" fill="currentColor" stroke="none"/><circle cx="3" cy="-6" r="1.1" fill="currentColor" stroke="none"/>',
  aroma: '<path d="M-4 -28 Q-6 -10 -15 5 Q-20 14 -12 16 Q0 19 9 15 Q15 11 13 5 Q11 -1 6 1 Q2 3 5 9 Q7 11 10 9" stroke-width="2.4"/>',
  color: '<g transform="translate(0 4)"><path d="M-25 2 Q0 -19 25 2 Q0 23 -25 2 Z M0 -12 V-20 M-13.5 -9 L-17 -16 M13.5 -9 L17 -16 M-21 -5 L-26 -11 M21 -5 L26 -11" stroke-width="2.4"/><circle cy="2" r="7" stroke-width="2.4"/><circle cy="2" r="2.4" fill="currentColor" stroke="none"/></g>',
  taste: '<g transform="translate(0 -4)"><path d="M-26 3 Q-15 -9 -6 -9 Q0 -5 6 -9 Q15 -9 26 3 Q14 17 0 17 Q-14 17 -26 3 Z M-26 3 Q-12 7 0 4 Q12 7 26 3" stroke-width="2.4"/></g>',
};
const factIcon = (path) => `<svg class="fact-icon" viewBox="-30 -40 60 70" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${path}</g></svg>`;
// `**bold**` in content strings becomes <strong>; the text is escaped first, so only that marker produces markup.
const richText = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
// The bitterness bar: a track and a fill, as SVG so no inline style is needed. 70 IBU fills it.
const ibuBar = (ibu) => `<svg class="fact-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="fact-bar-track" width="100" height="6" rx="3"/><rect class="fact-bar-fill" width="${Math.round(Math.min(ibu / 70, 1) * 100)}" height="6" rx="3"/></svg>`;
const chevron = (direction) => `<svg viewBox="-12 -20 24 40" aria-hidden="true" focusable="false"><path d="${direction < 0 ? 'M7 -16 L-9 0 L7 16' : 'M-7 -16 L9 0 L-7 16'}" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const arrowNE = '<svg class="cta-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1 15 15 1M2 1H15V14" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const state = (index, active) => (index === active ? 'active' : index < active ? 'before' : 'after');

// "Нашите бири": product pairs (a can and its glass) and headings stacked in one grid cell each, the stickers in the white rail,
// a chevron on each side and the info tabs. site.js only changes data-state / data-beer / aria-*; the stacking keeps the layout fixed.
function beerSelector(lang, t) {
  const first = 0;
  const startTab = 0;
  const factRows = (beer) => [
    ['days', localize(beer.days, lang), ''],
    ['ibu', `${beer.ibu} IBU`, ibuBar(beer.ibu)],
    ['abv', localize(beer.abv, lang), ''],
    ['plato', localize(beer.plato, lang), ''],
  ];
  const traitRows = (beer) => ['quality', 'aroma', 'color', 'taste'].filter((key) => beer[key]);

  const products = beers.map((beer, index) => `
            <div class="beer-product" id="beer-${escapeHtml(beer.id)}" data-beer-product="${escapeHtml(beer.id)}" data-state="${state(index, first)}">
              <span class="beer-shadow beer-shadow-can" aria-hidden="true"></span>
              <span class="beer-shadow beer-shadow-glass" aria-hidden="true"></span>
              <img class="beer-can" src="${escapeHtml(beer.image)}" width="${index ? 693 : 672}" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang))}" decoding="async">
              <img class="beer-glass" src="${escapeHtml(beer.glass)}" width="560" height="1400" alt="${escapeHtml(localize(beer.glassAlt, lang) || '')}" decoding="async">
            </div>`).join('');

  const headings = beers.map((beer, index) => `
            <div class="beer-heading" data-beer-heading="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}" data-state="${state(index, first)}">
              <h3 class="beer-name${beer.tagline.length > 11 ? ' is-long' : ''}" lang="en">${escapeHtml(beer.tagline.toUpperCase())}</h3>
              <p class="beer-style" lang="en">${escapeHtml(localize(beer.name, lang).toUpperCase())}</p>
            </div>`).join('');

  const panel = (key, content) => `
            <div class="info-panel" id="info-panel-${key}" role="tabpanel" aria-labelledby="info-tab-${key}" data-info-panel="${key}" data-state="${key === 'basic' ? 'active' : 'inactive'}">${beers.map((beer, index) => `
              <div class="info-beer" data-info-beer="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}" data-state="${state(index, first)}">${content(beer)}
              </div>`).join('')}
            </div>`;

  const panels = panel('basic', (beer) => `
                <dl class="facts">${factRows(beer).map(([key, value, bar]) => `
                  <div class="fact">${factIcon(iconPaths[key])}<dt>${t.factLabels[key]}</dt><dd>${escapeHtml(value)}</dd>${bar}</div>`).join('')}
                </dl>`)
    + panel('traits', (beer) => `
                <dl class="facts">${traitRows(beer).map((key) => `
                  <div class="fact trait">${factIcon(iconPaths[key])}<dt>${t.traitLabels[key]}</dt><dd>${richText(localize(beer[key], lang))}</dd></div>`).join('')}
                </dl>`);

  return `
      <div class="beer-picker" role="group" aria-label="${t.beersTabs}" data-beer-picker hidden>${beers.map((beer, index) => `
        <button type="button" class="beer-pick" data-beer-pick="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}" aria-pressed="${index === first}" lang="en" aria-label="${escapeHtml(beer.tagline)}">
          <img src="${escapeHtml(beer.sticker)}" width="240" height="477" alt="" decoding="async">
        </button>`).join('')}
      </div>
      <button type="button" class="beer-step beer-step-prev" data-beer-step="-1" aria-label="${t.beerNav.previous}" hidden>${chevron(-1)}</button>
      <button type="button" class="beer-step beer-step-next" data-beer-step="1" aria-label="${t.beerNav.next}" hidden>${chevron(1)}</button>
      <div class="beer-visual" data-beer-visual>
        <div class="beer-box">
          <span class="beer-disc" aria-hidden="true"></span>${products}
        </div>
      </div>
      <div class="beer-info">
        <div class="beer-headings">${headings}
        </div>
        <div class="info-tabs" role="tablist" aria-label="${t.infoTabs}" data-info-tabs data-selected="basic" hidden>${['basic', 'traits'].map((key, index) => `
          <button type="button" class="info-tab" id="info-tab-${key}" role="tab" data-info-tab="${key}" aria-controls="info-panel-${key}" aria-selected="${index === startTab}" tabindex="${index === startTab ? 0 : -1}">${t.infoTabNames[index]}</button>`).join('')}
        </div>
        <div class="info-panels">${panels}
        </div>
        <a class="beer-cta" href="#contact"><span>${t.askBeer}</span>${arrowNE}</a>
      </div>
      <p class="sr-only" role="status" aria-live="polite" data-beer-status></p>`;
}

// The logo with an overlay drawn on top of it (a present bow for Gift Box, a map pin for Locations). It stands in the white strip on wide screens and beside the heading on phones.
const markedLogo = (overlay) => `<span class="mark-logo"><img src="${identity.heroLogo}" width="512" height="1020" alt="" loading="lazy" decoding="async"><svg viewBox="0 0 100 200" focusable="false">${overlay}</svg></span>`;
// Contact uses a finished picture instead: the logo with a phone and an envelope, ink on a transparent background.
const contactLogo = '<span class="mark-logo"><img src="/images/contact-logo-ring.webp" width="332" height="628" alt="" loading="lazy" decoding="async"></span>';
const giftRibbonLogo = markedLogo('<g fill="#d4512b" stroke="#000" stroke-width="2.6" stroke-linejoin="round"><path d="M47 4 33 24 46 19 52 4Z"/><path d="M53 4 67 24 54 19 48 4Z"/><path d="M50 0C38-28 6-24 12-6 16 6 40 6 50 0Z"/><path d="M50 0C62-28 94-24 88-6 84 6 60 6 50 0Z"/><rect x="43" y="-7" width="14" height="15" rx="3.5"/></g>');
const locationPinLogo = markedLogo('<g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"><path d="M50-2C42-14 32-20 32-30A18 18 0 0 1 68-30C68-20 58-14 50-2Z"/><circle cx="50" cy="-30" r="7"/></g>');

// Gift Box: the eyebrow and headline, one product picture, the description, what the box holds and a link to the contact section. Informational only.
const giftIcons = ['gift-beers', 'gift-glass', 'gift-opener'];

function giftSection(lang, t) {
  const items = giftIcons.map((icon, index) => `
            <li><img src="/images/${icon}.svg" width="72" height="56" alt="" loading="lazy" decoding="async"><span>${t.giftContents[index]}</span></li>`).join('');

  return `
    <section id="gift-boxes" class="section gift-section" aria-labelledby="gift-title">
      <div class="gift-mark" aria-hidden="true">${giftRibbonLogo}</div>
      <div class="container gift-layout">
        <div class="gift-head">
          <p class="gift-eyebrow">${t.giftEyebrow}</p>
          <h2 id="gift-title"><span class="gift-line">${t.giftHeadline[0]}</span> <span class="gift-line gift-line-em">${t.giftHeadline[1]}</span></h2>
        </div>
        <picture class="gift-art">
          <source media="(max-width: 900px)" srcset="/images/gift-box-mobile-cans.webp" width="1020" height="852">
          <img src="/images/gift-box-desktop-cans.webp" width="1536" height="1216" alt="${escapeHtml(t.giftImageAlt)}" loading="lazy" decoding="async">
        </picture>
        <div class="gift-body">
          <p class="gift-desc"><span>${t.giftDescription[0]}</span> <span>${t.giftDescription[1]}</span></p>
          <ul class="gift-items">${items}
          </ul>
          <a class="gift-cta" href="#contact"><span>${t.askBeer}</span>${arrowNE}</a>
        </div>
      </div>
    </section>`;
}

export function renderPage({ lang, origin }) {
  const t = copy[lang];
  const home = lang === 'bg' ? '/' : '/en/';
  const alternate = lang === 'bg' ? '/en/' : '/';
  const base = escapeHtml(origin);
  const title = escapeHtml(t.title);
  const description = escapeHtml(t.description);
  const links = `<a class="nav-home" href="#top">${homeIcon}<span>${t.home}</span></a>` + sectionIds.map((id, index) => `<a href="#${id}">${t.nav[index]}</a>`).join('');
  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: identity.name,
    url: origin,
    email: identity.email,
    sameAs: [identity.instagram],
    logo: origin + identity.logo,
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fff6e2">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${base}${home}">
  <link rel="alternate" hreflang="bg" href="${base}/">
  <link rel="alternate" hreflang="en" href="${base}/en/">
  <link rel="alternate" hreflang="x-default" href="${base}/">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${lang === 'bg' ? 'bg_BG' : 'en_GB'}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${base}${home}">
  <meta property="og:image" content="${base}/images/hero-sunlit-1200.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${identity.logo}" type="image/png">
  <link rel="apple-touch-icon" href="${identity.logo}">
  <link rel="stylesheet" href="/fonts.css?v=7">
  <link rel="stylesheet" href="/site.css?v=146">
  <script type="application/ld+json">${schema}</script>
  <script src="/site.js?v=28" defer></script>
</head>
<body id="top">
  <a class="skip-link" href="#main">${t.skip}</a>
  <header class="site-header">
    <div class="header-inner">
      ${logo(home)}
      <div class="nav-menu">
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" hidden><span>${t.menu}</span><span class="menu-bars" aria-hidden="true"></span></button>
        <nav class="site-nav" id="site-nav" aria-label="${t.navigation}">${links}</nav>
      </div>
      <a class="language" href="${alternate}" data-language aria-label="${t.language}" hreflang="${lang === 'bg' ? 'en' : 'bg'}"><span aria-hidden="true" class="globe"></span>${lang === 'bg' ? 'EN' : 'BG'}</a>
    </div>
  </header>
  <main id="main">
    <section class="hero" aria-labelledby="hero-title">
      ${heroBubbles}
      <div class="hero-strip">
        <img class="hero-mark" src="${identity.heroLogo}" width="512" height="1020" alt="${identity.name}" fetchpriority="high">
        <ul class="social-links hero-social" aria-label="${t.social}">${['instagram', 'facebook', 'untappd'].map((name) => `
          <li><a href="${identity[name]}" ${instagramLink} aria-label="${t.socialNames[name]}" title="${t.socialNames[name]}">${socialIcon(name)}</a></li>`).join('')}
        </ul>
      </div>
      <div class="hero-copy">
        <h1 class="hero-title" id="hero-title" lang="${lang}"><span class="hero-line">${t.heroTitle[0]}</span> <em class="hero-line">${t.heroTitle[1]}</em></h1>
        <p class="hero-sub" lang="${lang}">${t.heroSub}</p>
        <a class="hero-link" href="#beers">${t.heroAction} ${heroArrow}</a>
      </div>
      <div class="hero-cans">${heroCans(lang)}
      </div>
    </section>
    <div class="rail">
    <section id="beers" class="section beers-section" aria-labelledby="beers-title" data-beers data-theme="${escapeHtml(beers[0].theme)}">
      <h2 id="beers-title" class="sr-only">${t.beersTitle}</h2>${beerSelector(lang, t)}
    </section>${giftSection(lang, t)}
    <section id="find-us" class="section find-section" aria-labelledby="find-title">
      <div class="find-mark" aria-hidden="true">${locationPinLogo}</div>
      <div class="container">
        <div class="section-heading">
          <p class="gift-eyebrow section-eyebrow">${t.findEyebrow}</p>
          <div class="find-head">
            <h2 id="find-title">${t.findTitle}</h2>
          </div>
          <p>${t.findText}</p>
        </div>
        <div class="find-grid">
          <aside class="social-card" aria-labelledby="social-title">
            <p class="soon-badge">${t.findSoon}</p>
            <h3 id="social-title">${t.socialTitle}</h3>
            <p>${t.socialText}</p>
            <div class="social-foot">
              <a class="button button-dark" href="${identity.instagram}" ${instagramLink}>${t.socialAction} ${arrow()}</a>
              <p class="social-handle"><span class="instagram-icon" aria-hidden="true"></span>${identity.handle}</p>
            </div>
          </aside>
          <div class="places-grid">
            ${t.places.map(([title, detail, action], index) => `
              <article class="place">
                <span class="place-icon ${['pin', 'bag'][index]}" aria-hidden="true"></span>
                <h3>${title}</h3>
                <p>${detail}</p>
                <a class="text-link" href="#contact">${action} ${arrowChip('right')}</a>
              </article>`).join('')}
          </div>
        </div>
      </div>
    </section>
    <section id="contact" class="section contact-section" aria-labelledby="contact-title">
      <div class="contact-mark" aria-hidden="true">${contactLogo}</div>
      <div class="container contact-copy">
        <p class="gift-eyebrow section-eyebrow">${t.contactEyebrow}</p>
        <div class="contact-head">
          <h2 id="contact-title">${splitHeading(t.contactTitle)}</h2>
        </div>
        <p>${t.contactText}</p>
        <a class="text-link email-link" href="mailto:${identity.email}">${identity.email} ${arrowChip('diagonal')}</a>
      </div>
    </section>
    </div>
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">${logo(home)}<p>${t.footerTagline}</p></div>
      <div class="footer-links">${['instagram', 'facebook', 'untappd'].map((name) => `
        <a href="${identity[name]}" ${instagramLink} aria-label="${t.socialNames[name]}">${socialIcon(name)}<span>${name === 'instagram' ? 'Instagram' : name === 'facebook' ? 'Facebook' : 'Untappd'}</span></a>`).join('')}
        <a href="#top">${t.footerTop} ${arrow('up')}</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}
