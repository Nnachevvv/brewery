document.documentElement.classList.add('js');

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
  // The hero hides its arrows and holds its timer while the dropdown is open.
  document.documentElement.classList.toggle('menu-open', open);
  document.dispatchEvent(new CustomEvent('menutoggle', { detail: open }));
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

// The language link keeps the chosen beer (?beer=) and the section (#hash) in its address, and remembers where on the page the visitor is.
const languagePath = language.getAttribute('href');
function updateAnchor() {
  language.setAttribute('href', languagePath + location.search + location.hash);
  for (const link of navigation.querySelectorAll('a')) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
updateAnchor();
window.addEventListener('hashchange', updateAnchor);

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
    // The address always names the beer on show (?beer=), so a reload or the language link opens on the same beer.
    const url = new URL(location.href);
    if (id === tabs[0].dataset.beerTab) url.searchParams.delete('beer');
    else url.searchParams.set('beer', id);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    updateAnchor();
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
  const requested = new URLSearchParams(location.search).get('beer');
  select(tabs.some((tab) => tab.dataset.beerTab === requested) ? requested : tabs[0].dataset.beerTab);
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
  // The timer also waits while the dropdown menu is open; the autoplay choice itself is left alone, so it resumes as it was.
  let menuHold = false;
  document.addEventListener('menutoggle', (event) => { menuHold = event.detail; });
  if (indexOf(want) > 0) autoplay = false;

  const liquids = (index) => [...sheets[index].querySelectorAll('.liquid')];
  // Apply a change with no transition, e.g. to park a beer on its entry side before it glides in.
  function silently(elements, change) {
    for (const element of elements) element.classList.add('no-anim');
    change();
    void section.offsetWidth;
    for (const element of elements) element.classList.remove('no-anim');
  }

  // Opened on the second beer (a reload or the language link keeps ?beer=): start on it instead of gliding over from the first.
  const initial = indexOf(want);
  if (initial > 0) {
    silently([...cans, ...sheets.flatMap((_, index) => liquids(index))], () => {
      cans.forEach((can, index) => {
        can.dataset.side = index === initial ? 'active' : index < initial ? 'before' : 'after';
        can.setAttribute('aria-hidden', String(index !== initial));
        can.tabIndex = index === initial ? 0 : -1;
      });
      sheets.forEach((sheet, index) => {
        sheet.classList.toggle('is-top', index === initial);
        for (const liquid of liquids(index)) liquid.classList.toggle('is-in', index === initial);
      });
    });
    details.setAttribute('href', cans[initial].getAttribute('href'));
    current = initial;
  }

  // Foreground colours follow the liquid. Each piece of text, logo, arrow and icon is pinned (as custom properties on itself) and, on every
  // frame of the drip, takes the colours of whichever sheet has passed its centre: the old beer's colours below the drip, ink on the
  // cream foam, and the new beer's colours once its colour sheet is over it. Nothing is ever cream on cream or dark on green.
  const tones = { gold: ['var(--ink)', 'var(--apricot)', '0'], lime: ['var(--cream)', 'var(--pine)', '1'] };
  const tinted = [header, section.querySelector('.hero-mark'), ...section.querySelectorAll('.hero-title .line'), section.querySelector('.hero-sub'), details, section.querySelector('.hero-social'), ...steps].filter(Boolean);
  const applied = new Map();
  const tone = (element, theme) => {
    if (applied.get(element) === theme) return;
    applied.set(element, theme);
    const [fg, bg, invert] = tones[theme] || tones.lime;
    element.style.setProperty('--hero-fg', fg);
    element.style.setProperty('--hero-bg', bg);
    element.style.setProperty('--hero-invert', invert);
  };
  let colourFrame = 0;
  function syncColours(from, to) {
    cancelAnimationFrame(colourFrame);
    const fromTheme = sheets[from].dataset.theme;
    const toTheme = sheets[to].dataset.theme;
    const foam = sheets[to].querySelector('.liquid-foam .liquid-body');
    const color = sheets[to].querySelector('.liquid-color .liquid-body');
    const edge = sheets[to].querySelector('.liquid-edge').getBoundingClientRect().height;
    // A sheet is solid under a piece once its body, plus the flat top of the drippy edge (about a quarter of it), is below the piece's centre (the piece is half on each colour for about half the time instead of most of it).
    const covers = (body, y) => body.getBoundingClientRect().bottom + edge * 0.25 >= y;
    const targets = tinted.map((element) => [element, element === header ? language : element]);
    const started = performance.now();
    const frame = (now) => {
      for (const [element, target] of targets) {
        const box = target.getBoundingClientRect();
        const y = box.top + box.height / 2;
        tone(element, covers(color, y) ? toTheme : covers(foam, y) ? 'gold' : fromTheme);
        // While a drip front is inside the piece it is half on each colour: a halo in the other tone keeps both halves readable.
        const front = (body) => { const edgeY = body.getBoundingClientRect().bottom + edge * 0.25; return edgeY > box.top && edgeY < box.bottom; };
        element.classList.toggle('is-crossing', front(foam) || front(color));
      }
      if (now - started < 1800) {
        colourFrame = requestAnimationFrame(frame);
      } else {
        for (const element of tinted) {
          for (const name of ['--hero-fg', '--hero-bg', '--hero-invert']) element.style.removeProperty(name);
          element.classList.remove('is-crossing');
        }
        applied.clear();
      }
    };
    frame(started);
  }

  function show(to, step) {
    if (busy || to === current) return;
    busy = true;
    const from = current;
    current = to;
    syncColours(from, to);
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
    if (autoplay && !held && !menuHold && !busy && !document.hidden && !section.classList.contains('is-paused')) move(1);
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

// After a language switch, return to the section and offset the visitor was reading.
restoreScroll();
