import { readFileSync } from 'node:fs';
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
const localize = (value, lang) => (typeof value === 'object' && value !== null ? value[lang] : value);

const heroBeers = beers.slice(0, 2);

// Hero bubbles: translucent rings scattered over the peach area, plain absolutely positioned elements whose sizes are fixed px and
// positions are percentages, so the sizes stay the same on every screen. (Not SVG: WebKit animates transforms inside SVG on the main
// thread, which made the page scroll drift by itself on iPhones.) The generator is seeded (same page every time) and keeps clear of the
// `quiet` boxes ([x1, y1, x2, y2] in %) where the headline, sub-headline and button sit. Wide screens and phones get their own set. Each
// `.bubble` is floated upward by site.css (six speed/sway variants chosen by position in the set). The CSP forbids style attributes, so
// each bubble's size, opacity and position is a generated rule in `bubbleStyles`, which server.mjs serves as /bubbles.css.
const bubbleRules = [];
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
  circles.forEach(({ x, y, r, opacity }, index) => {
    bubbleRules.push(`.hero-bubbles-${id} > .bubble:nth-child(${index + 1}){--r:${r}px;--o:${opacity};left:${x.toFixed(1)}%;top:${y.toFixed(1)}%}`);
  });
  return `<div class="hero-bubbles hero-bubbles-${id}" aria-hidden="true">${circles.map(({ r }) => `<span class="bubble${r >= 8 ? ' bubble-shine' : ''}"></span>`).join('')}</div>`;
}
const heroBubbles = bubbles('wide', 80, [[3, 26, 58, 80]], 7) + bubbles('tall', 60, [[0, 12, 100, 36], [10, 80, 90, 94]], 11);
export const bubbleStyles = bubbleRules.join('\n');

const heroCans = (lang) => heroBeers.map((beer, index) => `
          <span class="hero-can hero-can-${index ? 'right' : 'left'}">
            <img src="${escapeHtml(beer.image)}" width="${index ? 693 : 672}" height="1300" alt="${escapeHtml(localize(beer.imageAlt, lang) || localize(beer.name, lang) || '')}" decoding="async" fetchpriority="high">
          </span>`).join('');

// Age gate: a full-screen peach overlay that is only shown when /age-gate.js (loaded in <head>, so there is no flash of the page) finds no
// stored "of age" answer in this browser. Without JS it never shows. The same two cans as the hero stand on either side of the question.
const ageGate = (lang, t, alternate) => `
  <div class="age-gate" role="dialog" aria-modal="true" aria-labelledby="age-title" data-age-gate>
    <a class="age-lang" href="${alternate}" hreflang="${lang === 'bg' ? 'en' : 'bg'}" lang="${lang === 'bg' ? 'en' : 'bg'}" aria-label="${t.language}">${lang === 'bg' ? 'EN' : 'BG'}</a>
    <span class="age-can age-can-left"><img src="${escapeHtml(heroBeers[0].image)}" width="672" height="1300" alt=""></span>
    <div class="age-panel">
      <img class="age-logo" src="${identity.heroLogo}" width="512" height="1020" alt="${identity.name}">
      <div data-age-ask>
        <h2 class="age-title" id="age-title" lang="${lang}">${t.ageTitle}</h2>
        <div class="age-actions">
          <button class="age-btn age-btn-yes" type="button" data-age-yes><span class="age-tick" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M5.5 12.5l4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>${t.ageYes}</button>
          <button class="age-btn age-btn-no" type="button" data-age-no>${t.ageNo}</button>
        </div>
      </div>
      <div data-age-denied hidden>
        <p class="age-title" tabindex="-1" role="alert" data-age-denied-title>${t.ageDeniedTitle}</p>
        <p class="age-note">${t.ageDeniedText}</p>
        <div class="age-actions"><button class="age-btn age-btn-no" type="button" data-age-back>${t.ageBack}</button></div>
      </div>
    </div>
    <span class="age-can age-can-right"><img src="${escapeHtml(heroBeers[1].image)}" width="693" height="1300" alt=""></span>
  </div>`;

// The fact and characteristics icons are masks (`/images/fact-*.webp` and `/images/trait-*.webp`, painted in the `.trait-icon-*` rules of site.css) so they take the beer's accent colour.
const maskIcon = (key) => `<span class="fact-icon trait-icon trait-icon-${key}" aria-hidden="true"></span>`;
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
                  <div class="fact">${maskIcon(key)}<dt>${t.factLabels[key]}</dt><dd>${escapeHtml(value)}</dd>${bar}</div>`).join('')}
                </dl>`)
    + panel('traits', (beer) => `
                <dl class="facts">${traitRows(beer).map((key) => `
                  <div class="fact trait">${maskIcon(key)}<dt>${t.traitLabels[key]}</dt><dd>${richText(localize(beer[key], lang))}</dd></div>`).join('')}
                </dl>`);

  return `
      <div class="beer-picker" role="group" aria-label="${t.beersTabs}" data-beer-picker hidden>${beers.map((beer, index) => `
        <button type="button" class="beer-pick" data-beer-pick="${escapeHtml(beer.id)}" data-theme="${escapeHtml(beer.theme)}" data-beer-name="${escapeHtml(beer.tagline)}" data-beer-topic="${escapeHtml(beer.topic)}" aria-pressed="${index === first}" lang="en" aria-label="${escapeHtml(beer.tagline)}">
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
        <a class="beer-cta" href="#contact" data-contact-context="beer"><span>${t.askBeer}</span>${arrowNE}</a>
      </div>
      <p class="sr-only" role="status" aria-live="polite" data-beer-status></p>`;
}

// The logo with an overlay drawn on top of it (a present bow for Gift Box, a map pin for Locations). It stands in the white strip on wide screens and beside the heading on phones.
const markedLogo = (overlay) => `<span class="mark-logo"><img src="${identity.heroLogo}" width="512" height="1020" alt="" loading="lazy" decoding="async"><svg viewBox="0 0 100 200" focusable="false">${overlay}</svg></span>`;
// Contact uses a finished picture instead: the logo with a phone and an envelope, ink on a transparent background.
const contactLogo = '<span class="mark-logo"><img src="/images/contact-logo-ring.webp" width="332" height="628" alt="" loading="lazy" decoding="async"></span>';
const giftRibbonLogo = markedLogo('<g fill="#d4512b" stroke="#000" stroke-width="2.6" stroke-linejoin="round"><path d="M47 4 33 24 46 19 52 4Z"/><path d="M53 4 67 24 54 19 48 4Z"/><path d="M50 0C38-28 6-24 12-6 16 6 40 6 50 0Z"/><path d="M50 0C62-28 94-24 88-6 84 6 60 6 50 0Z"/><rect x="43" y="-7" width="14" height="15" rx="3.5"/></g>');
const locationPinLogo = markedLogo('<g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"><path d="M50-2C42-14 32-20 32-30A18 18 0 0 1 68-30C68-20 58-14 50-2Z"/><circle cx="50" cy="-30" r="7"/></g>');

// Gift Box: the headline, one product picture, the description, what the box holds and a link to the contact section. Informational only.
const giftIcons = ['gift-beers', 'gift-glass', 'gift-opener'];

function giftSection(lang, t) {
  const items = giftIcons.map((icon, index) => `
            <li><img src="/images/${icon}.svg" width="72" height="56" alt="" loading="lazy" decoding="async"><span>${t.giftContents[index]}</span></li>`).join('');

  return `
    <section id="gift-boxes" class="section gift-section" aria-labelledby="gift-title">
      <div class="gift-mark" aria-hidden="true">${giftRibbonLogo}</div>
      <div class="container gift-layout">
        <div class="gift-head">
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
          <a class="gift-cta" href="#contact" data-contact-context="gift"><span>${t.askBeer}</span>${arrowNE}</a>
        </div>
      </div>
    </section>`;
}

// Contact: the intro (heading, text, the public address, two clinking cans) beside one cream postcard holding the form. site.js sends it to
// POST /api/contact as JSON; the CTAs elsewhere on the page carry data-contact-context and give the message a starting text. Everything
// decorative (cans, stamp, stripe) is aria-hidden. The visible texts are all in `copy`; the page hands the drafts to site.js in data-drafts.
const lineIcon = (paths, className) => `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
const envelopeIcon = lineIcon('<rect x="2.25" y="4.25" width="19.5" height="15.5" rx="2.5"/><path d="m3.3 5.7 7.3 6.05a2.18 2.18 0 0 0 2.8 0l7.3-6.05"/>', 'contact-envelope');
const planeIcon = lineIcon('<path d="m21 3-6.4 18-4.1-7.5L3 9.4 21 3Z M10.5 13.5 21 3"/>', 'contact-plane');
const checkIcon = lineIcon('<path d="m5 12 4 4L19 6"/>', 'contact-check');
const brushUnderline = '<svg class="contact-brush" viewBox="0 0 140 18" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2 14C28 3 98 -4 136 5Q143 8 136 9C83 9 44 14 8 17Q1 18 2 14Z"/></svg>';
const clinkMarks = '<svg class="contact-clink" viewBox="0 0 92 64" aria-hidden="true" focusable="false"><path fill="currentColor" d="M44 41q-2-2-4-28-1-8 5-9 5 0 4 9l-1 26q0 6-4 2M29 51 9 35q-8-7-3-11 4-4 10 3l16 21q2 5-3 3m31-3 15-24q5-7 10-3 5 4-2 11L63 51q-5 3-3-3"/></svg>';
const cancelMarks = '<svg class="contact-cancel" viewBox="0 0 112 56" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M3 14c33-23 51 20 104-3M3 25c33-23 51 20 104-3M3 36c33-23 51 20 104-3M3 47c33-23 51 20 104-3"/></svg>';
const mailLink = `<a href="mailto:${identity.email}">${identity.email}</a>`;

function contactSection(lang, t) {
  const [name, email, message] = ['name', 'email', 'message'].map((key) => [key, ...t.contactFields[key]]);
  const field = ([key, label, hint], control) => `
            <div class="contact-field">
              <label for="contact-${key}">${label}</label>${control(key, hint)}
              <span class="contact-error" id="contact-${key}-error" data-contact-error="${key}" hidden>${t.contactErrors[key]}</span>
            </div>`;
  const input = (attributes) => (key, hint) => `
              <input id="contact-${key}" name="${key}" placeholder="${escapeHtml(hint)}" aria-describedby="contact-${key}-error" required ${attributes}>`;
  const drafts = escapeHtml(JSON.stringify(t.contactDrafts));

  return `
    <section id="contact" class="section contact-section" aria-labelledby="contact-title">
      <div class="contact-mark" aria-hidden="true">${contactLogo}</div>
      <div class="contact-layout">
        <div class="contact-intro">
          <h2 id="contact-title"><span>${t.contactTitle[0]}</span> <em>${t.contactTitle[1]}${brushUnderline}</em></h2>
          <p>${t.contactIntro}</p>
          <a class="contact-mail" href="mailto:${identity.email}">${envelopeIcon}<span>${identity.email}</span></a>
        </div>
        <div class="contact-toast" aria-hidden="true">
          <div class="contact-pair">
            <img class="contact-can-green" src="${escapeHtml(heroBeers[0].image)}" width="672" height="1300" alt="" loading="lazy" decoding="async">
            <img class="contact-can-gold" src="${escapeHtml(heroBeers[1].image)}" width="693" height="1300" alt="" loading="lazy" decoding="async">${clinkMarks}
          </div>
        </div>
        <div class="contact-letter" data-contact data-drafts="${drafts}" data-sending="${escapeHtml(t.contactSending)}" aria-labelledby="contact-to" role="group">
          <div class="letter-address">
            <h3 id="contact-to"><span>${t.contactTo[0]}</span> <em>${t.contactTo[1]}</em></h3>
            <div class="letter-post" aria-hidden="true">
              <div class="letter-stamp"><div><img src="${identity.heroLogo}" width="512" height="1020" alt="" loading="lazy" decoding="async"></div></div>${cancelMarks}
            </div>
          </div>
          <form class="letter-form" method="post" action="/api/contact" novalidate data-contact-form>${field(name, input('type="text" maxlength="80" autocomplete="name"'))}${field(email, input('type="email" inputmode="email" maxlength="254" autocomplete="email" autocapitalize="off" spellcheck="false"'))}${field(message, (key, hint) => `
              <textarea id="contact-${key}" name="${key}" rows="3" maxlength="2000" placeholder="${escapeHtml(hint)}" aria-describedby="contact-${key}-error" required></textarea>`)}
            <div class="contact-trap" aria-hidden="true"><label>${t.trap}<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
            <div class="letter-actions">
              <button class="letter-send" type="submit" data-contact-send><span data-contact-send-label>${t.contactSend}</span>${planeIcon}</button>
            </div>
            <div class="letter-failed" role="alert" data-contact-failed hidden>
              <p data-contact-failure="failed" hidden>${t.contactFailed.replace('{email}', mailLink)}</p>
              <p data-contact-failure="slow" hidden>${t.contactSlow.replace('{email}', mailLink)}</p>
            </div>
          </form>
          <div class="letter-done" role="group" aria-labelledby="contact-done-title" tabindex="-1" data-contact-done hidden>
            <span class="letter-check" aria-hidden="true">${checkIcon}</span>
            <h3 id="contact-done-title">${t.contactDone[0]}</h3>
            <p>${t.contactDone[1]}</p>
            <button class="letter-send" type="button" data-contact-again>${t.contactAgain}</button>
          </div>
          <p class="sr-only" role="status" aria-live="polite" data-contact-status></p>
        </div>
      </div>
    </section>`;
}

// Locations: the dataset is public/locations.json, one object per venue, and the same file is what site.js filters in the browser. The server
// reads it only to build the city list and the first cards (what a visitor without JS sees), so a new city or venue shows up after a restart.
// `category` is bar, restaurant, cafe or shop; everything but a shop is a "venue" in the filter tabs.
const locations = JSON.parse(readFileSync(new URL('./public/locations.json', import.meta.url), 'utf8'));
const locationsUrl = '/locations.json?v=3';
const firstPage = 6;

// Line icons for the four kinds of place, referenced from the cards with <use>. Bars, restaurants and cafés are orange, shops olive (site.css).
const locationSprite = `<svg class="loc-sprite" aria-hidden="true" focusable="false">
        <symbol id="loc-bar" viewBox="0 0 24 24"><path d="M6 9.5h9V19a1.2 1.2 0 0 1-1.2 1.2H7.2A1.2 1.2 0 0 1 6 19zM15 11h2.2a1.8 1.8 0 0 1 1.8 1.8v2.4a1.8 1.8 0 0 1-1.8 1.8H15M9.2 12.5v4.5M11.8 12.5v4.5M6 9.5a2.3 2.3 0 0 1 .6-4.4 2.9 2.9 0 0 1 5-.9 2.5 2.5 0 0 1 3.4 2.4v2.9"/></symbol>
        <symbol id="loc-restaurant" viewBox="0 0 24 24"><path d="M6 3.5v5.2a2.6 2.6 0 0 0 5.2 0V3.5M8.6 3.5v17M17.5 20.5v-17c-2.4 1.5-3.4 4.1-3.4 7.3 0 1.9 1 3.2 3.4 3.2"/></symbol>
        <symbol id="loc-cafe" viewBox="0 0 24 24"><path d="M4.5 9.5h11.2v4.8a5.4 5.4 0 0 1-5.4 5.4h-.4a5.4 5.4 0 0 1-5.4-5.4zM15.7 11h1.6a2.5 2.5 0 0 1 0 5h-2M8 3.6c-.9 1 .9 1.7 0 3M11.6 3.6c-.9 1 .9 1.7 0 3M3.5 21.2h13.2"/></symbol>
        <symbol id="loc-shop" viewBox="0 0 24 24"><path d="M5.2 8.2h13.6l-1 12H6.2zM8.8 8.2V7a3.2 3.2 0 0 1 6.4 0v1.2"/></symbol>
        <symbol id="loc-pin" viewBox="0 0 24 24"><path d="M12 21.2c-3.7-3.9-6.2-7-6.2-10.3a6.2 6.2 0 0 1 12.4 0c0 3.3-2.5 6.4-6.2 10.3z"/><circle cx="12" cy="10.8" r="2.3"/></symbol>
      </svg>`;
const searchIcon = '<svg class="find-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
const pinIcon = '<svg class="find-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21.2c-3.7-3.9-6.2-7-6.2-10.3a6.2 6.2 0 0 1 12.4 0c0 3.3-2.5 6.4-6.2 10.3z"/><circle cx="12" cy="10.8" r="2.3"/></svg>';
const locateIcon = '<svg class="find-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2.5v3.3M12 18.2v3.3M2.5 12h3.3M18.2 12h3.3"/></svg>';
const caretIcon = '<svg class="find-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9.5 6 6 6-6"/></svg>';
const clearIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6.5 6.5 11 11m0-11-11 11"/></svg>';

// The grey line under a venue's name: its street address, else its district, else its city; every city is named when all cities are listed,
// and the district leads the street once a single city is chosen.
const placeLine = (place, t, showCity) => {
  const city = t.cityNames?.[place.city] ?? place.city;
  const street = place.address || place.district;
  if (showCity || !street) return [street, city].filter(Boolean).join(', ');
  return [place.address && place.district, street].filter(Boolean).join(' · ');
};

// One card; only its badge links to the venue in Google Maps. site.js clones the empty one in <template> for every card it adds.
const locationCard = (place, t, line) => `
          <li class="loc-item"><div class="loc-card" data-category="${place.category}">
            <span class="loc-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><use href="#loc-${place.category}"/></svg></span>
            <span class="loc-text">
              <span class="loc-type">${t.findTypes[place.category]}</span>
              <span class="loc-name" title="${escapeHtml(place.name)}">${escapeHtml(place.shortName || place.name)}</span>
              <span class="loc-address">${escapeHtml(line)}</span>
              <span class="loc-distance"></span>
            </span>
            <a class="loc-go" href="${escapeHtml(place.googleMapsUrl)}" target="_blank" rel="noopener noreferrer">
              <img class="loc-badge" src="/images/open-in-maps.webp" alt="" width="48" height="48">
              <span class="loc-tip"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#loc-pin"/></svg>${t.findOpenMaps}</span>
              <span class="sr-only"> — <span class="loc-sr-name">${escapeHtml(place.shortName || place.name)}</span> (${t.findOpens})</span>
            </a>
          </div></li>`;

function locationsSection(t) {
  const cityList = [...new Set(locations.map((place) => place.city))];
  const cityLabel = (city) => t.cityNames?.[city] ?? city;
  cityList.sort((a, b) => cityLabel(a).localeCompare(cityLabel(b), t === copy.bg ? 'bg' : 'en'));
  const options = [['', t.findAllCities], ...cityList.map((name) => [name, cityLabel(name)])]
    .map(([value, label]) => `<option value="${escapeHtml(value)}"${value ? '' : ' selected'}>${escapeHtml(label)}</option>`).join('');
  const cards = locations.slice(0, firstPage).map((place) => locationCard(place, t, placeLine(place, t, true))).join('');
  const near = { busy: t.findNearBusy, on: t.findNearOn, denied: t.findNearDenied, failed: t.findNearFailed, away: t.findAway, units: t.findUnits };
  const text = escapeHtml(JSON.stringify({ count: t.findCount, types: t.findTypes, latin: copy.en.cityNames, near, cities: Object.fromEntries(cityList.map((name) => [name, cityLabel(name)])) }));

  return `
    <section id="find-us" class="section find-section" aria-labelledby="find-title" data-locations data-src="${locationsUrl}" data-text="${text}">
      <div class="find-mark" aria-hidden="true">${locationPinLogo}</div>
      ${locationSprite}
      <div class="find-wrap">
        <div class="find-head">
          <h2 id="find-title"><span>${t.findTitle[0]}</span> <span class="find-accent">${t.findTitle[1]}</span></h2>
        </div>
        <div class="find-tools" data-find-tools hidden>
          <label class="find-field find-city">
            <span class="sr-only">${t.findCity}</span>${pinIcon}
            <select data-find-city autocomplete="off">${options}</select>${caretIcon}
          </label>
          <button type="button" class="find-near" data-find-near aria-pressed="false">${locateIcon}<span data-find-near-label>${t.findNear}</span></button>
          <div class="find-field find-search">
            ${searchIcon}
            <input type="search" data-find-search placeholder="${escapeHtml(t.findSearch)}" aria-label="${escapeHtml(t.findSearchLabel)}" autocomplete="off" spellcheck="false" enterkeyhint="search">
            <button type="button" class="find-clear" data-find-clear aria-label="${escapeHtml(t.findClear)}" hidden>${clearIcon}</button>
          </div>
          <div class="find-tabs" role="group" aria-label="${escapeHtml(t.findTypeLabel)}">${['all', 'venues', 'shops'].map((key, index) => `
            <button type="button" class="find-tab" data-find-tab="${key}" aria-pressed="${index === 0}">${t.findTabs[index]}</button>`).join('')}
          </div>
        </div>
        <p class="find-note" data-find-note role="status" hidden></p>
        <p class="find-count" data-find-count role="status" hidden></p>
        <ul class="loc-grid" data-find-grid data-first>${cards}
        </ul>
        <div class="loc-empty" data-find-empty hidden>
          <p class="loc-empty-title">${t.findEmpty}</p>
          <p>${t.findEmptyHint}</p>
          <button type="button" class="loc-button" data-find-reset>${t.findReset}</button>
        </div>
        <button type="button" class="loc-button loc-more" data-find-more hidden><span>${t.findMore}</span>${arrow('down')}</button>
        <p class="find-ask"><span>${t.findAsk[0]}</span> <a href="#contact" data-contact-context="venue">${t.findAsk[1]}</a></p>
        <template data-find-template>${locationCard({ name: '', category: 'bar', googleMapsUrl: '#' }, t, '')}
        </template>
      </div>
    </section>`;
}

// Vercel serves these two scripts only on its platform (and only once enabled in the dashboard); elsewhere they would 404.
const vercelScripts = process.env.VERCEL
  ? '<script src="/_vercel/insights/script.js" defer></script>\n  <script src="/_vercel/speed-insights/script.js" defer></script>'
  : '';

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
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: identity.name,
        url: `${origin}/`,
        email: identity.email,
        sameAs: [identity.instagram, identity.facebook, identity.untappd],
        logo: origin + identity.logo,
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: identity.name,
        url: `${origin}/`,
        inLanguage: ['bg', 'en'],
        publisher: { '@id': `${origin}/#organization` },
      },
      {
        '@type': 'WebPage',
        url: origin + home,
        name: t.title,
        description: t.description,
        inLanguage: lang,
        isPartOf: { '@id': `${origin}/#website` },
        about: { '@id': `${origin}/#organization` },
        primaryImageOfPage: { '@type': 'ImageObject', url: `${origin}/images/og-logo-1200.png`, width: 1200, height: 630 },
      },
    ],
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fff6e2">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${base}${home}">
  <link rel="alternate" hreflang="bg" href="${base}/">
  <link rel="alternate" hreflang="en" href="${base}/en/">
  <link rel="alternate" hreflang="x-default" href="${base}/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeHtml(identity.name)}">
  <meta property="og:locale" content="${lang === 'bg' ? 'bg_BG' : 'en_GB'}">
  <meta property="og:locale:alternate" content="${lang === 'bg' ? 'en_GB' : 'bg_BG'}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${base}${home}">
  <meta property="og:image" content="${base}/images/og-logo-1200.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(identity.name)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${identity.logo}" type="image/png">
  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
  <link rel="stylesheet" href="/fonts.css?v=7">
  <link rel="stylesheet" href="/site.css?v=175">
  <link rel="stylesheet" href="/bubbles.css?v=1">
  <script type="application/ld+json">${schema}</script>
  <script src="/age-gate.js?v=3"></script>
  <script src="/site.js?v=38" defer></script>
  <script src="/_vercel/insights/script.js" defer></script>
</head>
<body id="top">${ageGate(lang, t, alternate)}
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
    ${locationsSection(t)}
    ${contactSection(lang, t)}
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
