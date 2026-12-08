import { beers, brewingSteps, copy, hopGuide, identity, sectionIds, subjectKeys } from './content.mjs';
import { brewingDrawing } from './brewing-drawings.mjs';
import { hopDrawing } from './hop-drawing.mjs';
import { socialIcon } from './social-icons.mjs';

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const instagramLink = 'target="_blank" rel="noopener noreferrer"';
const arrow = (direction = 'diagonal') => `<span aria-hidden="true" class="arrow arrow-${direction}"></span>`;
const eyebrow = (label) => `<p class="eyebrow"><span aria-hidden="true"></span>${label}</p>`;
const logo = (home) => `
  <a class="wordmark" href="${home}" aria-label="${identity.name}">
    <img src="${identity.logo}" width="256" height="256" alt="">
    <span><strong>BRAVEHOPS</strong><small>BREWING</small></span>
  </a>`;
const splitHeading = ([first, second]) => `<span>${first}</span><em>${second}</em>`;
const localize = (value, lang) => (typeof value === 'object' && value !== null ? value[lang] : value);
// Beer-can menu icon: a line-art mask (public/images/can-icon.png) painted in the button's text colour.
const canIcon = '<span class="can-icon" aria-hidden="true"></span>';

function heroCans(lang) {
  return beers.slice(0, 2).map((beer) => `
          <a class="hero-can" href="#beer-${escapeHtml(beer.id)}">
            <img src="${escapeHtml(beer.image)}" width="672" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang) || '')}" decoding="async">
          </a>`).join('');
}

function beerSection(lang, t) {
  if (!beers.length) return `<div class="beer-empty"><h3>${t.beerPendingTitle}</h3><p>${t.beerPendingText}</p></div>`;

  const tabs = beers.map((beer) => `
          <button type="button" class="beer-tab" data-beer-tab="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}" lang="en" aria-label="${escapeHtml(beer.tagline)}">
            <img src="${escapeHtml(beer.label)}" width="560" height="105" alt="" decoding="async">
          </button>`).join('');

  const panels = beers.map((beer, index) => {
    const details = ['abv', 'notes', 'ingredients'].map((key, field) => {
      const value = localize(beer[key], lang);
      return value ? `<div><dt>${t.beerFields[field]}</dt><dd>${escapeHtml(value)}</dd></div>` : '';
    }).join('');

    return `
          <article class="beer-panel${index ? '' : ' is-active'}" id="beer-${escapeHtml(beer.id)}" data-beer-panel="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}">
            <div class="beer-can">
              <img src="${escapeHtml(beer.image)}" width="672" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang))}" loading="lazy" decoding="async">
            </div>
            <div class="beer-copy">
              <h3>${escapeHtml(localize(beer.name, lang))}</h3>
              <p class="beer-description">${escapeHtml(localize(beer.description, lang))}</p>
              <dl class="beer-details">${details}</dl>
              <a class="button button-light" href="#contact" data-topic="beer">${t.askBeer} ${arrow()}</a>
            </div>
          </article>`;
  }).join('');

  return `
        <div class="beer-tabs" data-beer-tabs aria-label="${t.beersTabs}" hidden>${tabs}
        </div>
        <div class="beer-stage">${panels}
        </div>`;
}

function carouselControls(trackId, labels) {
  return `
    <div class="carousel-controls" data-carousel-controls hidden>
      <p class="carousel-status" aria-live="polite" data-single="${labels.single}" data-range="${labels.range || labels.single}"></p>
      <div class="carousel-buttons">
        <button type="button" aria-controls="${trackId}" aria-label="${labels.previous}" aria-disabled="true" value="-1">${arrow('left')}</button>
        <button type="button" aria-controls="${trackId}" aria-label="${labels.next}" value="1">${arrow('right')}</button>
      </div>
    </div>`;
}

function brewingSection(lang, t) {
  const { brewing } = t;
  return `
    <section id="brewing" class="section brewing-section" aria-labelledby="brewing-title" data-carousel data-brew-journey>
      <div class="container">
        <div class="brew-heading" data-brew-reveal>
          <div>${eyebrow(brewing.label)}<h2 id="brewing-title">${brewing.title}<i>?</i></h2></div>
          <p>${brewing.intro}</p>
        </div>
        <div class="brew-timeline" data-carousel-choices data-brew-reveal role="group" aria-label="${brewing.timeline}" hidden>
          <div class="brew-rail">
            <progress class="brew-progress" max="${brewingSteps.length - 1}" value="0" data-carousel-progress aria-label="${brewing.progress}"></progress>
            ${brewingSteps.map(({ [lang]: [title, , label] }, index) => `
              <button type="button" class="brew-choice" data-carousel-index="${index}" aria-controls="brewing-steps" aria-label="${index + 1}. ${title}">
                <span aria-hidden="true"></span>${label}
              </button>`).join('')}
          </div>
        </div>
        <div class="brew-story" data-brew-reveal>
          ${carouselControls('brewing-steps', brewing)}
          <ol class="carousel-track brewing-track" id="brewing-steps" tabindex="0" role="list" aria-labelledby="brewing-title" data-carousel-track>
            ${brewingSteps.map(({ stage, [lang]: [title, description] }) => `
              <li class="brewing-step" data-brew-stage="${stage}">
                <div class="brewing-diagram">${brewingDrawing(stage)}</div>
                <div class="brew-step-copy"><h3>${title}</h3><p>${description}</p></div>
              </li>`).join('')}
          </ol>
        </div>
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
  const links = sectionIds.map((id, index) => `<a href="#${id}"${id === 'contact' ? ' class="nav-cta"' : ''}>${t.nav[index]}</a>`).join('');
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
  <link rel="stylesheet" href="/site.css?v=42">
  <link rel="stylesheet" href="/brewing.css?v=4">
  <script type="application/ld+json">${schema}</script>
  <script src="/site.js?v=9" defer></script>
</head>
<body id="top">
  <a class="skip-link" href="#main">${t.skip}</a>
  <header class="site-header">
    <div class="container header-inner">
      <div class="nav-menu">
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="${t.menu}" hidden>${canIcon}</button>
        <nav class="site-nav" id="site-nav" aria-label="${t.navigation}">${links}</nav>
      </div>
      <div class="header-actions">
        <ul class="social-links" aria-label="${t.social}">${['instagram', 'facebook', 'untappd'].map((name) => `
          <li><a href="${identity[name]}" ${instagramLink} aria-label="${t.socialNames[name]}" title="${t.socialNames[name]}">${socialIcon(name)}</a></li>`).join('')}
        </ul>
        <a class="language" href="${alternate}" data-language aria-label="${t.language}" hreflang="${lang === 'bg' ? 'en' : 'bg'}"><span aria-hidden="true" class="globe"></span>${lang === 'bg' ? 'EN' : 'BG'}</a>
      </div>
    </div>
  </header>
  <main id="main">
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero-grid">
        <div class="hero-brand">
          <h1 class="hero-logo" id="hero-title"><img src="${identity.heroLogo}" width="503" height="1010" alt="${identity.name}" fetchpriority="high"></h1>
          <p class="hero-slogan" lang="en">${splitHeading(identity.slogan)}</p>
          <a class="text-link hero-link" href="#beers">${t.heroAction} ${arrow('down')}</a>
        </div>
        <div class="hero-cans">
          <span class="hero-glow" aria-hidden="true"></span>${heroCans(lang)}
        </div>
      </div>
    </section>
    <section id="beers" class="section beers-section" aria-labelledby="beers-title" data-beers>
      <div class="container">
        <h2 id="beers-title" class="beers-title">${t.beersTitle}</h2>${beerSection(lang, t)}
      </div>
    </section>
    <section id="story" class="section hop-guide" aria-labelledby="hop-guide-title" data-hops>
      <div class="container">
        <div class="hop-head">
          <h2 id="hop-guide-title">${t.hopGuideTitle}<i>.</i></h2>
          <p class="hop-subtitle">${t.hopSubtitle}</p>
        </div>
        <div class="hop-explorer">
          <figure class="hop-figure">
            ${hopDrawing(t.hopExplorer.figure)}
            <figcaption lang="la">Humulus lupulus L.</figcaption>
          </figure>
          <div class="hop-detail">
            <div class="hop-notes">
              ${hopGuide.map(({ [lang]: [title, description] }, index) => `
              <article class="hop-note" id="hop-note-${index + 1}" data-hop-note>
                <p class="hop-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}<small>/ ${String(hopGuide.length).padStart(2, '0')}</small></p>
                <h3>${escapeHtml(title)}</h3>
                <p class="hop-description">${escapeHtml(description)}</p>
              </article>`).join('')}
            </div>
            <div class="hop-nav" data-hop-nav hidden>
              <div class="hop-numbers" data-hop-numbers aria-label="${t.hopExplorer.choices}">
                ${hopGuide.map(({ [lang]: [title] }, index) => `
                <button type="button" class="hop-tab" data-hop-tab aria-label="${index + 1}. ${escapeHtml(title)}">${String(index + 1).padStart(2, '0')}</button>`).join('')}
              </div>
              <div class="hop-steps">
                <button type="button" data-hop-step="-1" aria-label="${t.hopExplorer.previous}" aria-disabled="true">${arrow('left')}</button>
                <button type="button" data-hop-step="1" aria-label="${t.hopExplorer.next}">${arrow('right')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    ${brewingSection(lang, t)}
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
                <a class="text-link" href="#contact" data-topic="${index === 0 ? 'venues' : 'shops'}">${action} ${arrow()}</a>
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
          <a class="text-link email-link" href="mailto:${identity.email}">${identity.email} ${arrow()}</a>
        </div>
        ${contactForm(lang, t, deliveryReady, token, feedback)}
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div>${logo(home)}<p>${t.footerTagline}</p></div>
      <div class="footer-links">
        <a href="${identity.instagram}" ${instagramLink}><span class="instagram-icon" aria-hidden="true"></span> Instagram ${arrow()}</a>
        <a href="#top">${t.footerTop} ${arrow('up')}</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}
