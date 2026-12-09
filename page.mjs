import { beerFacts, beers, copy, giftBoxes, identity, sectionIds, subjectKeys } from './content.mjs';
import { heroLiquid } from './hero-liquid.mjs';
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
const splitHeading = ([first, second]) => `<span>${first}</span><em>${second}</em>`;
const localize = (value, lang) => (typeof value === 'object' && value !== null ? value[lang] : value);

const heroBeers = beers.slice(0, 2);

function heroCans(lang) {
  return heroBeers.map((beer, index) => `
          <a class="hero-can" href="#beer-${escapeHtml(beer.id)}" data-hero-can data-side="${index ? 'after' : 'active'}"${index ? ' aria-hidden="true" tabindex="-1"' : ''}>
            <img src="${escapeHtml(beer.image)}" width="672" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang) || '')}" decoding="async"${index ? '' : ' fetchpriority="high"'}>
          </a>`).join('');
}

// The two can stickers stacked in the white sidebar (a row on phones). The page script turns them into the beer selector.
const beerTabs = (t) => `
        <div class="beer-tabs" data-beer-tabs aria-label="${t.beersTabs}" hidden>${beers.map((beer) => `
          <button type="button" class="beer-tab" data-beer-tab="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}" lang="en" aria-label="${escapeHtml(beer.tagline)}">
            <img src="${escapeHtml(beer.sticker)}" width="240" height="477" alt="" decoding="async">
          </button>`).join('')}
        </div>`;

function beerStage(lang, t) {
  if (!beers.length) return `<div class="beer-empty"><h3>${t.beerPendingTitle}</h3><p>${t.beerPendingText}</p></div>`;

  const panels = beers.map((beer, index) => {
    const abv = localize(beer.abv, lang);
    const lines = [beer.tagline.split(' ')[0], beer.tagline.split(' ').slice(1).join(' ')].filter(Boolean);

    return `
          <article class="beer-panel${index ? '' : ' is-active'}" id="beer-${escapeHtml(beer.id)}" data-beer-panel="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}">
            <div class="beer-can">
              <img src="${escapeHtml(beer.image)}" width="672" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang))}" loading="lazy" decoding="async">
            </div>
            <div class="beer-copy">
              <p class="beer-hashtag" lang="en">${identity.hashtag}</p>
              <h3 lang="en"><span class="beer-style">${escapeHtml(localize(beer.name, lang))}</span> <span class="beer-name">${lines.map((line) => `<span>${escapeHtml(line)}</span>`).join(' ')}</span></h3>
              <p class="beer-description">${escapeHtml(localize(beer.description, lang))}</p>
              <ul class="beer-facts">${abv ? `<li class="beer-abv"><strong>${escapeHtml(abv)}</strong> <span lang="en">Alc. by vol</span></li>` : ''}${beerFacts.map((fact) => `<li lang="en">${escapeHtml(fact)}</li>`).join('')}</ul>
              <a class="button button-dark" href="#contact" data-topic="beer">${t.askBeer} ${arrow()}</a>
            </div>
          </article>`;
  }).join('');

  return `
        <div class="beer-stage">${panels}
        </div>`;
}

// The logo with a present bow tied on top of it, above "BRAVE". It stands in the white strip on wide screens and beside the heading on phones.
const giftRibbonLogo = `<span class="gift-ribbon"><img src="${identity.heroLogo}" width="512" height="1020" alt="" loading="lazy" decoding="async"><svg viewBox="0 0 100 200" focusable="false"><g fill="#d4512b" stroke="#000" stroke-width="2.6" stroke-linejoin="round"><path d="M47 4 33 24 46 19 52 4Z"/><path d="M53 4 67 24 54 19 48 4Z"/><path d="M50 0C38-28 6-24 12-6 16 6 40 6 50 0Z"/><path d="M50 0C62-28 94-24 88-6 84 6 60 6 50 0Z"/><rect x="43" y="-7" width="14" height="15" rx="3.5"/></g></svg></span>`;

// Informational only: the heading with the logo beside it (phones), the copy under them, and two photos shown side by side.
function giftSection(lang, t) {
  const photos = giftBoxes.map((box) => `
          <figure class="gift-photo">
            <img src="${escapeHtml(box.image)}" width="${Number(box.width)}" height="${Number(box.height)}" alt="${escapeHtml(localize(box.alt, lang) || '')}" loading="lazy" decoding="async">
          </figure>`).join('');

  return `
    <section id="gift-boxes" class="section gift-section" aria-labelledby="gift-title">
      <div class="gift-mark" aria-hidden="true">${giftRibbonLogo}</div>
      <div class="container gift-layout">
        <div class="gift-copy">
          <div class="gift-head">
            <h2 id="gift-title" lang="en">${t.giftTitle}</h2>
            <div class="gift-badge" aria-hidden="true">${giftRibbonLogo}</div>
          </div>
          <p class="gift-lead">${t.giftLead}</p>
          <p>${t.giftContents}</p>
          <p class="gift-choose">${t.giftChoose}</p>
        </div>${photos ? `
        <div class="gift-photos">${photos}
        </div>` : ''}
      </div>
    </section>`;
}

function contactForm(lang, t, deliveryReady, token, feedback) {
  const values = feedback?.values ?? {};
  const v = (key) => escapeHtml(values[key] ?? '');
  const options = subjectKeys.map((key, index) => (
    `<option value="${key}"${values.topic === key ? ' selected' : ''}>${t.subjects[index]}</option>`
  )).join('');

  return `
    <form class="contact-form" method="post" action="/api/contact#contact" data-labels="${escapeHtml(JSON.stringify(t.statuses))}">
      <input type="hidden" name="lang" value="${lang}">
      <input type="hidden" name="token" value="${escapeHtml(token)}">
      <div class="form-trap" aria-hidden="true">
        <label for="website">${t.trap}</label><input id="website" name="website" tabindex="-1" autocomplete="off">
      </div>
      <div class="form-row">
        <label for="name">${t.fields[0]} <span aria-hidden="true">*</span>
          <input id="name" name="name" placeholder="${t.fieldHints[0]}" maxlength="100" autocomplete="name" value="${v('name')}" required>
        </label>
        <label for="email">${t.fields[1]} <span aria-hidden="true">*</span>
          <input id="email" name="email" type="email" placeholder="${t.fieldHints[1]}" maxlength="254" autocomplete="email" value="${v('email')}" required>
        </label>
      </div>
      <label for="topic">${t.fields[2]} <span aria-hidden="true">*</span>
        <select id="topic" name="topic" required>
          <option value="" disabled${values.topic ? '' : ' selected'}>${t.fieldHints[2]}</option>${options}
        </select>
      </label>
      <label for="message">${t.fields[3]} <span aria-hidden="true">*</span>
        <textarea id="message" name="message" minlength="10" maxlength="4000" rows="4" placeholder="${t.fieldHints[3]}" required>${v('message')}</textarea>
      </label>
      <div class="form-submit">
        <button class="button button-dark" type="submit">${t.submit} ${arrow('right')}</button>
        <p>${t.formNote}</p>
      </div>
      <p class="form-status" role="status" aria-live="polite" tabindex="-1" data-status="${feedback?.code ?? ''}">${feedback ? t.statuses[feedback.code] : ''}</p>
      ${deliveryReady ? '' : `<p class="delivery-note">${t.deliveryPending}</p>`}
    </form>`;
}

export function renderPage({ lang, origin, deliveryReady, token, feedback }) {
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
  <link rel="stylesheet" href="/fonts.css?v=3">
  <link rel="stylesheet" href="/site.css?v=72">
  <script type="application/ld+json">${schema}</script>
  <script src="/site.js?v=16" defer></script>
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
    <section class="hero is-intro" aria-labelledby="hero-title">
      <div class="hero-stage" aria-hidden="true">${heroBeers.map((beer, index) => heroLiquid(index, beer.theme, index === 0)).join('')}
      </div>
      <div class="hero-strip">
        <img class="hero-mark" src="${identity.heroLogo}" width="512" height="1020" alt="${identity.name}" fetchpriority="high">
        <ul class="social-links hero-social" aria-label="${t.social}">${['instagram', 'facebook', 'untappd'].map((name) => `
          <li><a href="${identity[name]}" ${instagramLink} aria-label="${t.socialNames[name]}" title="${t.socialNames[name]}">${socialIcon(name)}</a></li>`).join('')}
        </ul>
      </div>
      <div class="hero-copy">
        <h1 class="hero-title" id="hero-title" lang="en">${identity.headline.map((line) => `<span class="line"><span>${line}</span></span>`).join(' ')}</h1>
        <a class="text-link hero-link" href="${heroBeers.length ? `#beer-${escapeHtml(heroBeers[0].id)}` : '#beers'}" data-hero-details>${t.heroAction} ${arrowChip('down')}</a>
      </div>
      <div class="hero-cans">${heroBeers.length > 1 ? `
        <button type="button" class="arrow-btn hero-step" data-hero-step="-1" aria-label="${t.heroSlider.previous}" hidden>${arrow('left')}</button>` : ''}
        <div class="hero-can-stage">${heroCans(lang)}
        </div>${heroBeers.length > 1 ? `
        <button type="button" class="arrow-btn hero-step" data-hero-step="1" aria-label="${t.heroSlider.next}" hidden>${arrow('right')}</button>` : ''}
      </div>
    </section>
    <div class="rail">
    <section id="beers" class="section beers-section" aria-labelledby="beers-title" data-beers>
      <div class="container">
        <h2 id="beers-title" class="beers-title">${t.beersTitle}</h2>${beers.length ? beerTabs(t) : ''}${beerStage(lang, t)}
      </div>
    </section>${giftSection(lang, t)}
    <section id="find-us" class="section find-section" aria-labelledby="find-title">
      <div class="container">
        <div class="section-heading">
          <div>${eyebrow(t.findLabel)}<h2 id="find-title">${t.findTitle}<i>.</i></h2></div>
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
                <a class="text-link" href="#contact" data-topic="${index === 0 ? 'venues' : 'shops'}">${action} ${arrowChip('right')}</a>
              </article>`).join('')}
          </div>
        </div>
      </div>
    </section>
    <section id="contact" class="section contact-section" aria-labelledby="contact-title">
      <div class="container contact-grid">
        <div class="contact-copy">
          ${eyebrow(t.contactLabel)}
          <h2 id="contact-title">${splitHeading(t.contactTitle)}</h2>
          <p>${t.contactText}</p>
          <a class="text-link email-link" href="mailto:${identity.email}">${identity.email} ${arrowChip('diagonal')}</a>
        </div>
        ${contactForm(lang, t, deliveryReady, token, feedback)}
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
