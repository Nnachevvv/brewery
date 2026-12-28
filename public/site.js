document.documentElement.classList.add('js');

// Touch browsers resize the viewport as their toolbars slide in and out, and in-app browsers apply that to svh too, so the hero
// would rescale while scrolling. Fix the height unit (--sh) at load and re-measure only when the width changes (rotation).
if (matchMedia('(pointer: coarse)').matches) {
  let sizedWidth = 0;
  const fixHeight = () => {
    if (innerWidth === sizedWidth) return;
    sizedWidth = innerWidth;
    document.documentElement.style.setProperty('--sh', `${innerHeight / 100}px`);
  };
  fixHeight();
  addEventListener('resize', fixHeight);
}

const header = document.querySelector('.site-header');
const navMenu = header.querySelector('.nav-menu');
const menu = navMenu.querySelector('.menu-toggle');
const navigation = navMenu.querySelector('.site-nav');
const language = document.querySelector('[data-language]');

let menuOpen = false;
let lastInput = 'pointer';

function setMenu(open) {
  if (open === menuOpen) return;
  menuOpen = open;
  menu.setAttribute('aria-expanded', String(open));
  navMenu.classList.toggle('is-open', open);
}

menu.hidden = false;
// On wide screens the links stay inline and CSS never shows this button; on narrow screens the links open from it.
menu.addEventListener('click', () => setMenu(!menuOpen));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
navMenu.addEventListener('focusout', (event) => {
  if (menuOpen && lastInput === 'keyboard' && !navMenu.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener('pointerdown', (event) => {
  lastInput = event.pointerType;
  if (menuOpen && !navMenu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  lastInput = 'keyboard';
  if (event.key === 'Escape' && menuOpen) {
    setMenu(false);
    menu.focus();
  }
});

// The language link keeps the chosen beer (?beer=) and the section (#hash) in its address; the nav link of the section on screen is marked.
const languagePath = language.getAttribute('href');
function updateAnchor() {
  language.setAttribute('href', languagePath + location.search + location.hash);
}
updateAnchor();
window.addEventListener('hashchange', updateAnchor);

const navTargets = [...navigation.querySelectorAll('a')].map((link) => [link, document.getElementById(link.hash.slice(1))]).filter(([, target]) => target);
let spyFrame = 0;
function markCurrent() {
  spyFrame = 0;
  const line = Math.max(120, innerHeight * 0.3);
  let current = navTargets[0]?.[0];
  for (const [link, target] of navTargets) if (target.getBoundingClientRect().top <= line) current = link;
  for (const [link] of navTargets) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
const scheduleCurrent = () => { spyFrame ||= requestAnimationFrame(markCurrent); };
addEventListener('scroll', scheduleCurrent, { passive: true });
addEventListener('resize', scheduleCurrent);
markCurrent();

// Both languages have the same sections in the same order, so the place on the page is stored as a section index plus the offset inside it.
const pageSections = [...document.querySelectorAll('main section, footer')];
const scrollKey = 'bravehopsScroll';
language.addEventListener('click', () => {
  let index = 0;
  pageSections.forEach((section, i) => { if (section.getBoundingClientRect().top <= 1) index = i; });
  const offset = -pageSections[index].getBoundingClientRect().top;
  try { sessionStorage.setItem(scrollKey, JSON.stringify({ index, offset, top: scrollY, at: Date.now() })); } catch {}
});
function restoreScroll() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(scrollKey));
    sessionStorage.removeItem(scrollKey);
  } catch {}
  if (!saved || Date.now() - saved.at > 15000) return;
  const place = () => {
    const section = pageSections[saved.index];
    const top = section ? section.getBoundingClientRect().top + scrollY + saved.offset : saved.top;
    scrollTo({ top, behavior: 'instant' });
  };
  place();
  addEventListener('load', place, { once: true });
}

// "Нашите бири": the stickers in the rail, the chevrons, the arrow keys and a horizontal swipe over the product choose the beer; the info tabs
// choose what is shown about it. Both are only state: this script sets data-state / data-theme / aria-* and the CSS does the motion.
function setupBeers(section) {
  const picks = [...section.querySelectorAll('[data-beer-pick]')];
  const stepButtons = [...section.querySelectorAll('[data-beer-step]')];
  const tabList = section.querySelector('[data-info-tabs]');
  const picker = section.querySelector('[data-beer-picker]');
  const visual = section.querySelector('[data-beer-visual]');
  if (!picks.length || !tabList || !picker || !visual) return;
  const ids = picks.map((pick) => pick.dataset.beerPick);
  // Every stacked piece (product pair, heading, info text) knows which beer it belongs to.
  const staged = [...section.querySelectorAll('[data-beer-product], [data-beer-heading], [data-info-beer]')]
    .map((element) => [element, ids.indexOf(element.dataset.beerProduct || element.dataset.beerHeading || element.dataset.infoBeer)]);
  const tabs = [...tabList.querySelectorAll('[data-info-tab]')];
  const panels = [...section.querySelectorAll('[data-info-panel]')];
  const status = section.querySelector('[data-beer-status]');
  const disc = section.querySelector('.beer-disc');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = -1;

  function selectBeer(index, announce = true) {
    index = (index + ids.length) % ids.length;
    if (index === active) return;
    const first = active < 0;
    active = index;
    for (const [element, owner] of staged) element.dataset.state = owner === active ? 'active' : owner < active ? 'before' : 'after';
    picks.forEach((pick, i) => pick.setAttribute('aria-pressed', String(i === active)));
    // The page's accent (selection colour, hovers on black) and the selector's colours follow the beer.
    const theme = picks[active].dataset.theme;
    section.dataset.theme = theme;
    document.documentElement.dataset.theme = theme;
    if (announce && status) {
      const heading = section.querySelector(`[data-beer-heading="${ids[active]}"]`);
      status.textContent = `${heading.querySelector('.beer-name').textContent}, ${heading.querySelector('.beer-style').textContent}`;
    }
    // The address always names the beer on show (?beer=), so a reload or the language link opens on the same beer.
    const url = new URL(location.href);
    if (active === 0) url.searchParams.delete('beer');
    else url.searchParams.set('beer', ids[active]);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    updateAnchor();
    // The circle shrinks a little while the products swap.
    if (!first && !reduceMotion.matches && disc.animate) {
      disc.animate([{ scale: 1 }, { scale: 0.92, offset: 0.5 }, { scale: 1 }], { duration: 750, easing: 'ease-in-out' });
    }
  }

  function selectTab(key, focus = false) {
    for (const tab of tabs) {
      const on = tab.dataset.infoTab === key;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    }
    for (const panel of panels) panel.dataset.state = panel.dataset.infoPanel === key ? 'active' : 'inactive';
    tabList.dataset.selected = key;
  }

  picks.forEach((pick, i) => pick.addEventListener('click', () => selectBeer(i)));
  for (const button of stepButtons) button.addEventListener('click', () => selectBeer(active + Number(button.dataset.beerStep)));
  tabs.forEach((tab) => tab.addEventListener('click', () => selectTab(tab.dataset.infoTab)));
  // The tabs have their own arrow-key navigation; it never reaches the product handler below.
  tabList.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -tabs.length, End: tabs.length }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const current = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    selectTab(tabs[Math.min(tabs.length - 1, Math.max(0, current + step))].dataset.infoTab, true);
  });
  // Left and right arrows change the beer while the selector is on screen (not from the tabs, and not while the menu is open).
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented || menuOpen) return;
    if (event.target.closest('[data-info-tabs], input, textarea, select, [contenteditable]')) return;
    const box = section.getBoundingClientRect();
    if (box.top > innerHeight / 2 || box.bottom < innerHeight / 2) return;
    event.preventDefault();
    selectBeer(active + (event.key === 'ArrowRight' ? 1 : -1));
  });
  // A horizontal swipe over the product; vertical movement stays a normal page scroll (CSS touch-action: pan-y).
  let start = null;
  visual.addEventListener('pointerdown', (event) => { start = event.isPrimary && event.pointerType !== 'mouse' ? { x: event.clientX, y: event.clientY } : null; });
  visual.addEventListener('pointercancel', () => { start = null; });
  visual.addEventListener('pointerup', (event) => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) selectBeer(active + (dx < 0 ? 1 : -1));
  });

  // Links and addresses such as /#beer-session-ale choose the beer too.
  function fromHash() {
    const index = ids.indexOf(location.hash.startsWith('#beer-') ? location.hash.slice(6) : '');
    if (index >= 0) selectBeer(index);
  }
  window.addEventListener('hashchange', fromHash);

  // The first state is set with transitions off, so the page never opens mid-switch.
  section.classList.add('no-motion');
  selectTab('basic');
  const requested = ids.indexOf(new URLSearchParams(location.search).get('beer'));
  selectBeer(requested >= 0 ? requested : 0, false);
  fromHash();
  for (const element of [picker, ...stepButtons]) element.hidden = false;
  tabList.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => section.classList.remove('no-motion')));
}

for (const section of document.querySelectorAll('[data-beers]')) setupBeers(section);

// "Къде да ни намериш": the venues come from /locations.json and are filtered here by city, search text and type; the grid shows one page
// (6 cards, 4 on phones) and "Покажи още" adds the next. The server already rendered the first cards, so without JS (or if the file does
// not load) those stay and the controls stay hidden.
// Search text and query go through the same fold: lower case, Latin diacritics dropped, Cyrillic written in Latin letters (the official
// Streamlined System) and c read as k, so "craft" finds "крафт" and "pileto" finds "Пилето" from either keyboard.
const latin = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya' };
const fold = (value) => value.toLocaleLowerCase().normalize('NFD').replace(/(?<=[a-z])[\u0300-\u036f]+/g, '').normalize('NFC')
  .replace(/[а-я]/g, (letter) => latin[letter]).replace(/c/g, 'k');

async function setupLocations(section) {
  const tools = section.querySelector('[data-find-tools]');
  const citySelect = section.querySelector('[data-find-city]');
  const search = section.querySelector('[data-find-search]');
  const clear = section.querySelector('[data-find-clear]');
  const tabs = [...section.querySelectorAll('[data-find-tab]')];
  const count = section.querySelector('[data-find-count]');
  const grid = section.querySelector('[data-find-grid]');
  const empty = section.querySelector('[data-find-empty]');
  const more = section.querySelector('[data-find-more]');
  const template = section.querySelector('[data-find-template]');
  const near = section.querySelector('[data-find-near]');
  const nearLabel = near.querySelector('[data-find-near-label]');
  const note = section.querySelector('[data-find-note]');
  const text = JSON.parse(section.dataset.text);
  const number = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 });
  const phone = matchMedia('(max-width: 700px)');
  const pageSize = () => (phone.matches ? 4 : 6);

  let places;
  try {
    const response = await fetch(section.dataset.src);
    if (!response.ok) return;
    places = await response.json();
  } catch {
    return;
  }
  const cityName = (place) => text.cities[place.city] ?? place.city;
  const lookup = places.map((place) => fold([place.name, place.shortName, place.district, place.address, place.city, cityName(place), text.latin[place.city], text.types[place.category]].filter(Boolean).join(' ')));
  let group = 'all';
  let started = false;
  let matches = [];
  let shown = 0;
  let distances = null;
  const nearText = nearLabel.textContent;
  let locating = false;

  // "Near me" is opt-in: the browser asks for permission when the button is pressed, the position is only used here to measure and sort,
  // and it is neither stored nor sent anywhere. Venues without coordinates go last.
  const rad = Math.PI / 180;
  function kilometres(from, place) {
    const a = Math.sin((place.lat - from.lat) * rad / 2) ** 2
      + Math.cos(from.lat * rad) * Math.cos(place.lat * rad) * Math.sin((place.lng - from.lng) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
  }
  function away(km) {
    const [m, k] = text.near.units;
    const distance = km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)} ${m}` : `${number.format(km < 10 ? km : Math.round(km))} ${k}`;
    return text.near.away.replace('{d}', distance);
  }
  function say(message, state = '') {
    note.hidden = !message;
    note.textContent = message;
    note.dataset.state = state;
  }

  function card(place) {
    const item = template.content.firstElementChild.cloneNode(true);
    const link = item.querySelector('.loc-go');
    const name = item.querySelector('.loc-name');
    const street = place.address || place.district;
    link.href = place.googleMapsUrl;
    item.querySelector('.loc-card').dataset.category = place.category;
    item.querySelector('.loc-icon use').setAttribute('href', `#loc-${place.category}`);
    item.querySelector('.loc-type').textContent = text.types[place.category];
    name.textContent = place.shortName || place.name;
    item.querySelector('.loc-sr-name').textContent = name.textContent;
    name.title = place.name;
    // The city is added when every city is listed, or when a venue has neither an address nor a district; with one city chosen the district leads the street.
    item.querySelector('.loc-address').textContent = citySelect.value && street
      ? [place.address && place.district, street].filter(Boolean).join(' · ')
      : [street, cityName(place)].filter(Boolean).join(', ');
    const km = distances?.get(place);
    item.querySelector('.loc-distance').textContent = km === undefined ? '' : away(km);
    return item;
  }

  function draw(from) {
    const fragment = document.createDocumentFragment();
    for (const place of matches.slice(from, shown)) fragment.append(card(place));
    if (from) grid.append(fragment);
    else grid.replaceChildren(fragment);
    grid.removeAttribute('data-first');
    grid.hidden = !matches.length;
    empty.hidden = matches.length > 0;
    more.hidden = shown >= matches.length;
    count.textContent = text.count[matches.length === 1 ? 0 : 1].replace('{n}', matches.length);
  }

  // Every change of a filter starts again from the first page.
  function update() {
    // A shorter list can pull the page up (browser scroll anchoring, or the document running out); put the field back where the visitor had it.
    const before = started ? search.getBoundingClientRect().top : 0;
    const words = fold(search.value).split(/\s+/).filter(Boolean);
    clear.hidden = !search.value;
    matches = places.filter((place, index) => (!citySelect.value || place.city === citySelect.value)
      && (group === 'all' || (group === 'shops') === (place.category === 'shop'))
      && words.every((word) => lookup[index].includes(word)));
    if (distances) matches.sort((a, b) => (distances.get(a) ?? Infinity) - (distances.get(b) ?? Infinity));
    shown = pageSize();
    draw(0);
    if (started) {
      const drift = search.getBoundingClientRect().top - before;
      if (drift) window.scrollBy({ top: drift, behavior: 'instant' });
    }
    started = true;
  }

  citySelect.addEventListener('change', update);
  search.addEventListener('input', update);
  clear.addEventListener('click', () => {
    search.value = '';
    update();
    search.focus();
  });
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      group = tab.dataset.findTab;
      for (const other of tabs) other.setAttribute('aria-pressed', String(other === tab));
      update();
    });
  }
  function nearOff() {
    distances = null;
    near.setAttribute('aria-pressed', 'false');
    say('');
  }
  function nearDone() {
    locating = false;
    near.removeAttribute('aria-busy');
    nearLabel.textContent = nearText;
  }
  near.hidden = !navigator.geolocation;
  near.addEventListener('click', () => {
    if (locating) return;
    if (distances) {
      nearOff();
      update();
      return;
    }
    locating = true;
    near.setAttribute('aria-busy', 'true');
    nearLabel.textContent = text.near.busy;
    say('');
    navigator.geolocation.getCurrentPosition((position) => {
      const from = { lat: position.coords.latitude, lng: position.coords.longitude };
      distances = new Map(places.filter((place) => Number.isFinite(place.lat) && Number.isFinite(place.lng)).map((place) => [place, kilometres(from, place)]));
      // The nearest place is the nearest anywhere, so the city filter is lifted.
      citySelect.value = '';
      nearDone();
      near.setAttribute('aria-pressed', 'true');
      say(text.near.on);
      update();
    }, (error) => {
      nearDone();
      say(error.code === error.PERMISSION_DENIED ? text.near.denied : text.near.failed, 'error');
    }, { timeout: 10000, maximumAge: 300000 });
  });
  section.querySelector('[data-find-reset]').addEventListener('click', () => {
    nearOff();
    citySelect.value = '';
    search.value = '';
    group = 'all';
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.findTab === 'all'));
    update();
    search.focus();
  });
  more.addEventListener('click', () => {
    const from = shown;
    shown += pageSize();
    draw(from);
    grid.children[from]?.querySelector('a').focus();
  });

  update();
  tools.hidden = false;
  count.hidden = false;
}

for (const section of document.querySelectorAll('[data-locations]')) setupLocations(section);

// "Пиши ни": the postcard form. Details are checked here for the visitor's sake and again by POST /api/contact, which owns the sender, recipient and
// subject. Links to #contact give the message a starting text in the current language (only into an empty or still untouched message), and a language
// switch carries the form over to the other page. One submission id per logical send: it is kept for a retry of the same data and renewed when it changes.
function setupContact(section) {
  const form = section.querySelector('[data-contact-form]');
  const done = section.querySelector('[data-contact-done]');
  const status = section.querySelector('[data-contact-status]');
  const failed = section.querySelector('[data-contact-failed]');
  const send = section.querySelector('[data-contact-send]');
  const sendLabel = send.querySelector('[data-contact-send-label]');
  const trap = form.elements.website;
  const fields = ['name', 'email', 'message'].map((key) => section.querySelector(`#contact-${key}`));
  const [nameField, emailField, messageField] = fields;
  const errors = Object.fromEntries(fields.map((field) => [field.name, section.querySelector(`[data-contact-error="${field.name}"]`)]));
  const drafts = JSON.parse(section.dataset.drafts);
  const lang = document.documentElement.lang === 'en' ? 'en' : 'bg';
  const idleLabel = sendLabel.textContent;
  const sendingLabel = section.dataset.sending || '';
  const emailPattern = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
  const valid = {
    name: (value) => value.length > 0 && value.length <= 80,
    email: (value) => value.length <= 254 && emailPattern.test(value),
    message: (value) => value.length > 0 && value.length <= 2000,
  };
  const draftKey = 'bravehopsDraft';
  const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (digit) => (digit ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> digit / 4).toString(16));

  let busy = false;
  let attempt = null;
  // `generated` is the last starting text put into the message; while the message still equals it (or is empty), the next link may replace it.
  let generated = '';
  let draft = null;
  let context = 'general';

  const value = (field) => (field === messageField ? field.value.replace(/\r\n?/g, '\n') : field.value).trim();
  function check(field) {
    const ok = valid[field.name](value(field));
    if (ok) field.removeAttribute('aria-invalid');
    else field.setAttribute('aria-invalid', 'true');
    errors[field.name].hidden = ok;
    return ok;
  }
  function showFailure(kind) {
    for (const message of failed.children) message.hidden = message.dataset.contactFailure !== kind;
    failed.hidden = !kind;
  }
  function clearProblems() {
    for (const field of fields) {
      field.removeAttribute('aria-invalid');
      errors[field.name].hidden = true;
    }
    showFailure('');
  }
  function reset() {
    form.reset();
    clearProblems();
    generated = '';
    draft = null;
    context = 'general';
    attempt = null;
    done.hidden = true;
    form.hidden = false;
    status.textContent = '';
  }

  fields.forEach((field) => field.addEventListener('input', () => {
    if (field.hasAttribute('aria-invalid')) check(field);
  }));

  // Starting texts from the links elsewhere on the page. Typed text is never replaced; the name and email are never touched.
  function offer(kind, topic, beer) {
    if (messageField.value.trim() && messageField.value !== generated) return;
    context = topic;
    draft = kind === 'general' ? null : { kind, topic, beer };
    generated = kind === 'general' ? '' : drafts[kind].replace('{beer}', beer || '');
    messageField.value = generated;
    if (messageField.hasAttribute('aria-invalid')) check(messageField);
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href="#contact"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!done.hidden) reset();
    const kind = link.dataset.contactContext || 'general';
    if (kind === 'beer') {
      const pick = document.querySelector('[data-beer-pick][aria-pressed="true"]');
      if (pick) offer('beer', pick.dataset.beerTopic, pick.dataset.beerName);
    } else {
      offer(kind, kind, '');
    }
  });

  // A language switch reloads the page; keep what was typed (and the untouched starting text, translated) for the next page for a few seconds.
  for (const link of document.querySelectorAll('[data-language], .age-lang')) {
    link.addEventListener('click', () => {
      const typed = messageField.value === generated ? '' : messageField.value;
      if (!nameField.value && !emailField.value && !typed && !draft) return;
      try { sessionStorage.setItem(draftKey, JSON.stringify({ name: nameField.value, email: emailField.value, message: typed, draft, context, at: Date.now() })); } catch {}
    });
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey));
    sessionStorage.removeItem(draftKey);
    if (saved && Date.now() - saved.at <= 15000) {
      nameField.value = saved.name || '';
      emailField.value = saved.email || '';
      if (saved.draft) offer(saved.draft.kind, saved.draft.topic, saved.draft.beer);
      else if (saved.message) messageField.value = saved.message;
      if (saved.context) context = saved.context;
    }
  } catch {}

  function finish() {
    busy = false;
    form.removeAttribute('aria-busy');
    send.disabled = false;
    sendLabel.textContent = idleLabel;
    for (const field of fields) field.readOnly = false;
    status.textContent = '';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    showFailure('');
    const invalid = fields.filter((field) => !check(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    const data = { name: value(nameField), email: value(emailField), message: value(messageField), locale: lang, context, website: trap.value };
    const signature = JSON.stringify([data.name, data.email, data.message, data.context, data.locale]);
    if (!attempt || attempt.signature !== signature) attempt = { signature, id: uuid() };

    busy = true;
    form.setAttribute('aria-busy', 'true');
    send.disabled = true;
    for (const field of fields) field.readOnly = true;
    status.textContent = sendLabel.textContent = sendingLabel;

    let response = null;
    let body = null;
    try {
      response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, submissionId: attempt.id }),
        signal: AbortSignal.timeout?.(15000),
      });
      body = await response.json();
    } catch {}
    finish();

    if (response?.ok && body?.code === 'sent') {
      reset();
      form.hidden = true;
      done.hidden = false;
      done.focus();
      return;
    }
    const wrong = response?.status === 400 && Array.isArray(body?.fields) ? fields.filter((field) => body.fields.includes(field.name)) : [];
    if (wrong.length) {
      for (const field of wrong) {
        field.setAttribute('aria-invalid', 'true');
        errors[field.name].hidden = false;
      }
      wrong[0].focus();
      return;
    }
    showFailure(response?.status === 429 ? 'slow' : 'failed');
    if (document.activeElement === document.body) send.focus();
  });

  section.querySelector('[data-contact-again]').addEventListener('click', () => {
    reset();
    nameField.focus();
  });
}

for (const section of document.querySelectorAll('[data-contact]')) setupContact(section);

// The header is transparent over the hero and turns solid once the hero has scrolled away.
const hero = document.querySelector('.hero');
if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => header.classList.toggle('is-solid', !entry.isIntersecting), { rootMargin: '-90px 0px 0px 0px' }).observe(hero);
} else {
  header.classList.add('is-solid');
}

// After a language switch, return to the section and offset the visitor was reading.
restoreScroll();
