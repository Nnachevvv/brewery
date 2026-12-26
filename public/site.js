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

// The header is transparent over the hero and turns solid once the hero has scrolled away.
const hero = document.querySelector('.hero');
if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => header.classList.toggle('is-solid', !entry.isIntersecting), { rootMargin: '-90px 0px 0px 0px' }).observe(hero);
} else {
  header.classList.add('is-solid');
}

// After a language switch, return to the section and offset the visitor was reading.
restoreScroll();
