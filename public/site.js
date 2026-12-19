document.documentElement.classList.add('js');

const header = document.querySelector('.site-header');
const navMenu = header.querySelector('.nav-menu');
const menu = navMenu.querySelector('.menu-toggle');
const navigation = navMenu.querySelector('.site-nav');
const language = document.querySelector('[data-language]');

let menuOpen = false;
let lastInput = 'pointer';

function setMenu(open) {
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

const languagePath = language.getAttribute('href');
function updateAnchor() {
  language.setAttribute('href', languagePath + location.hash);
  for (const link of navigation.querySelectorAll('a')) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
updateAnchor();
window.addEventListener('hashchange', updateAnchor);

// "Our Craft Beer": the can stickers in the sidebar swap the can, text and section colour together; without JS both panels simply stack.
function setupBeers(section) {
  const tabList = section.querySelector('[data-beer-tabs]');
  if (!tabList) return;
  const tabs = [...tabList.querySelectorAll('[data-beer-tab]')];
  const panels = [...section.querySelectorAll('[data-beer-panel]')];

  function select(id, focus = false, fromHero = false) {
    for (const tab of tabs) {
      const on = tab.dataset.beerTab === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    }
    for (const panel of panels) {
      const on = panel.dataset.beerPanel === id;
      panel.classList.toggle('is-active', on);
      if (on) {
        // The whole page takes the beer's colour (CSS reads data-theme on <html>).
        document.documentElement.dataset.theme = panel.dataset.theme;
        // The hero follows a picked beer so the colours stay in step; a change that came from the hero is not echoed back.
        document.documentElement.dataset.beerPick = id;
        if (!fromHero) document.dispatchEvent(new CustomEvent('beerpick', { detail: id }));
      }
    }
  }

  tabList.setAttribute('role', 'tablist');
  // Stacked in the sidebar on wide screens, a row on phones.
  const narrow = matchMedia('(max-width: 760px)');
  const orient = () => tabList.setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
  orient();
  narrow.addEventListener('change', orient);
  for (const tab of tabs) {
    tab.setAttribute('role', 'tab');
    tab.id = `beer-tab-${tab.dataset.beerTab}`;
    tab.setAttribute('aria-controls', `beer-${tab.dataset.beerTab}`);
    tab.addEventListener('click', () => select(tab.dataset.beerTab));
  }
  for (const panel of panels) {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `beer-tab-${panel.dataset.beerPanel}`);
  }
  tabList.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Home: -tabs.length, End: tabs.length }[event.key];
    if (!step) return;
    event.preventDefault();
    const current = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    select(tabs[Math.min(tabs.length - 1, Math.max(0, current + step))].dataset.beerTab, true);
  });

  // The hero cans and shared links such as /#beer-session-ale choose the beer too.
  function fromHash() {
    const id = location.hash.startsWith('#beer-') ? location.hash.slice(6) : '';
    if (tabs.some((tab) => tab.dataset.beerTab === id)) select(id);
  }
  for (const link of document.querySelectorAll('a[href^="#beer-"]')) {
    link.addEventListener('click', () => select(link.getAttribute('href').slice(6)));
  }
  window.addEventListener('hashchange', fromHash);
  // The beer the hero shows is the beer this section opens on.
  document.addEventListener('heropick', (event) => select(event.detail, false, true));
  select(tabs[0].dataset.beerTab);
  fromHash();
  tabList.hidden = false;
  section.classList.add('is-tabbed');
}

for (const section of document.querySelectorAll('[data-beers]')) setupBeers(section);

// The header is transparent over the hero and turns solid once the hero has scrolled away; the hero pauses off-screen.
const hero = document.querySelector('.hero');
if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => hero.classList.toggle('is-paused', !entry.isIntersecting)).observe(hero);
  new IntersectionObserver(([entry]) => header.classList.toggle('is-solid', !entry.isIntersecting), { rootMargin: '-90px 0px 0px 0px' }).observe(hero);
} else {
  header.classList.add('is-solid');
}

// Hero slider: one beer per screen. The next beer's colour drips down over the current one while its can slides in.
// Arrows, a swipe or a timer change the beer; using the arrows or swiping switches the timer off for good.
function setupHero(section) {
  const cans = [...section.querySelectorAll('[data-hero-can]')];
  const sheets = [...section.querySelectorAll('[data-slide-liquid]')];
  const steps = [...section.querySelectorAll('[data-hero-step]')];
  const details = section.querySelector('[data-hero-details]');
  if (cans.length < 2 || sheets.length !== cans.length || steps.length !== 2 || !details) return;
  // The section below fades in from the colour the hero is showing.
  const setTheme = (index) => { document.documentElement.dataset.heroTheme = sheets[index].dataset.theme; };
  setTheme(0);
  // Picking a beer further down the page brings the hero to the same beer, so the two colours blend.
  let want = document.documentElement.dataset.beerPick;
  const indexOf = (id) => cans.findIndex((can) => can.getAttribute('href') === `#beer-${id}`);
  let syncing = false;
  function sync() {
    const to = indexOf(want);
    if (busy || to < 0 || to === current) return;
    syncing = true;
    show(to, to > current ? 1 : -1);
    syncing = false;
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let busy = true;
  let autoplay = !reduceMotion.matches;
  let held = false;
  if (indexOf(want) > 0) autoplay = false;

  const liquids = (index) => [...sheets[index].querySelectorAll('.liquid')];
  // Apply a change with no transition, e.g. to park a beer on its entry side before it glides in.
  function silently(elements, change) {
    for (const element of elements) element.classList.add('no-anim');
    change();
    void section.offsetWidth;
    for (const element of elements) element.classList.remove('no-anim');
  }

  function show(to, step) {
    if (busy || to === current) return;
    busy = true;
    const from = current;
    current = to;
    silently([cans[to], ...liquids(to)], () => {
      cans[to].dataset.side = step > 0 ? 'after' : 'before';
      for (const liquid of liquids(to)) liquid.classList.remove('is-in');
    });
    sheets[from].classList.remove('is-top');
    sheets[to].classList.add('is-top');
    cans[to].dataset.side = 'active';
    cans[from].dataset.side = step > 0 ? 'before' : 'after';
    for (const liquid of liquids(to)) liquid.classList.add('is-in');
    cans.forEach((can, index) => {
      can.setAttribute('aria-hidden', String(index !== to));
      can.tabIndex = index === to ? 0 : -1;
    });
    details.setAttribute('href', cans[to].getAttribute('href'));
    setTheme(to);
    // The beer section below shows the same beer as the hero, so scrolling down never starts on the other colour.
    if (!syncing) {
      want = cans[to].getAttribute('href').slice(6);
      document.dispatchEvent(new CustomEvent('heropick', { detail: want }));
    }
    setTimeout(() => {
      silently(liquids(from), () => {
        for (const liquid of liquids(from)) liquid.classList.remove('is-in');
      });
      busy = false;
      sync();
    }, reduceMotion.matches ? 0 : 1500);
  }

  const move = (step) => show((current + step + cans.length) % cans.length, step);

  for (const button of steps) {
    button.hidden = false;
    button.addEventListener('click', () => {
      autoplay = false;
      move(Number(button.dataset.heroStep));
    });
  }

  // A horizontal swipe over the beers moves to the neighbouring one.
  const stage = section.querySelector('.hero-cans');
  let start = null;
  stage.addEventListener('pointerdown', (event) => {
    start = event.pointerType === 'touch' ? { x: event.clientX, y: event.clientY } : null;
  });
  stage.addEventListener('pointerup', (event) => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      autoplay = false;
      move(dx < 0 ? 1 : -1);
    }
  });
  stage.addEventListener('pointercancel', () => { start = null; });

  // The timer waits while the pointer rests on the beers or arrows, while anything in the hero has focus, off-screen and in hidden tabs.
  stage.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') held = true; });
  stage.addEventListener('pointerleave', () => { held = false; });
  section.addEventListener('focusin', () => { held = true; });
  section.addEventListener('focusout', () => { held = false; });
  reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) autoplay = false; });
  setInterval(() => {
    if (autoplay && !held && !busy && !document.hidden && !section.classList.contains('is-paused')) move(1);
  }, 6500);

  document.addEventListener('beerpick', (event) => {
    want = event.detail;
    autoplay = false;
    sync();
  });

  setTimeout(() => {
    section.classList.remove('is-intro');
    busy = false;
    sync();
  }, reduceMotion.matches ? 0 : 2100);
}

if (hero) setupHero(hero);

const form = document.querySelector('.contact-form');
const topic = form.elements.topic;

for (const link of document.querySelectorAll('[data-topic]')) {
  link.addEventListener('click', () => {
    topic.value = link.dataset.topic;
  });
}

const status = form.querySelector('.form-status');
const send = form.querySelector('button[type="submit"]');
const labels = JSON.parse(form.dataset.labels);
if (status.textContent) status.focus({ preventScroll: true });

function showStatus(code) {
  status.dataset.status = code;
  status.textContent = labels[code] || labels.error;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (send.disabled) return;
  const data = new URLSearchParams(new FormData(form));
  send.disabled = true;
  send.setAttribute('aria-busy', 'true');
  showStatus('sending');

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
    });
    const result = await response.json();
    if (result.code === 'sent') form.reset();
    if (result.token) {
      form.elements.token.value = result.token;
      form.elements.token.defaultValue = result.token;
    }
    showStatus(result.code);
  } catch {
    showStatus('error');
  } finally {
    send.disabled = false;
    send.removeAttribute('aria-busy');
    status.focus({ preventScroll: true });
  }
});
