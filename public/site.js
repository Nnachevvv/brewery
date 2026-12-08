document.documentElement.classList.add('js');

const navMenu = document.querySelector('.nav-menu');
const menu = navMenu.querySelector('.menu-toggle');
const navigation = navMenu.querySelector('.site-nav');
const language = document.querySelector('[data-language]');

let menuOpen = false;
let menuPinned = false;
let closeTimer = 0;
let lastInput = 'pointer';

function setMenu(open, pinned = false) {
  clearTimeout(closeTimer);
  menuOpen = open;
  menuPinned = open && pinned;
  menu.setAttribute('aria-expanded', String(open));
  navMenu.classList.toggle('is-open', open);
}

menu.hidden = false;
// A mouse opens the menu on hover and a click pins it open; touch and keyboard simply toggle it.
navMenu.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse') return;
  clearTimeout(closeTimer);
  if (!menuOpen) setMenu(true);
});
navMenu.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'mouse' || menuPinned) return;
  closeTimer = setTimeout(() => setMenu(false), 180);
});
menu.addEventListener('click', () => {
  if (menuOpen && !menuPinned && lastInput === 'mouse') setMenu(true, true);
  else setMenu(!menuOpen, true);
});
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

function setupCarousel(carousel) {
  const track = carousel.querySelector('[data-carousel-track]');
  const cards = [...track.children];
  const controls = carousel.querySelector('[data-carousel-controls]');
  const status = controls.querySelector('[data-single]');
  const buttons = controls.querySelectorAll('button');
  const choiceGroup = carousel.querySelector('[data-carousel-choices]');
  const choices = carousel.querySelectorAll('[data-carousel-index]');
  const progress = carousel.querySelector('[data-carousel-progress]');
  let activeStage = -1;

  function position() {
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const stride = cards[0].getBoundingClientRect().width + gap;
    const visible = Math.max(1, Math.round((track.clientWidth + gap) / stride));
    const last = Math.max(0, cards.length - visible);
    const first = Math.min(last, Math.max(0, Math.round(track.scrollLeft / stride)));
    return { first, last, visible, stride };
  }

  function updateRange() {
    const { first, last, visible } = position();
    const start = first + 1;
    const range = visible === 1 ? start : `${start}–${first + visible}`;
    const format = visible === 1 ? status.dataset.single : status.dataset.range;
    const label = format.replace('{range}', range).replace('{total}', cards.length);
    if (status.textContent !== label) status.textContent = label;
    if (progress && activeStage !== first) {
      cards[activeStage]?.removeAttribute('data-brew-current');
      cards[first].setAttribute('data-brew-current', '');
      progress.value = first;
      progress.setAttribute('aria-valuetext', label);
      activeStage = first;
    }
    buttons[0].setAttribute('aria-disabled', String(first === 0));
    buttons[1].setAttribute('aria-disabled', String(first === last));
    for (const [index, choice] of choices.entries()) {
      if (index === first) choice.setAttribute('aria-current', 'true');
      else choice.removeAttribute('aria-current');
    }
    if (choiceGroup && choiceGroup.scrollWidth > choiceGroup.clientWidth) {
      const bounds = choices[first].getBoundingClientRect();
      const group = choiceGroup.getBoundingClientRect();
      const overflow = bounds.left < group.left ? bounds.left - group.left : Math.max(0, bounds.right - group.right);
      if (overflow) choiceGroup.scrollBy({ left: overflow });
    }
  }

  function move(by) {
    const { first, last, stride } = position();
    const target = Math.min(last, Math.max(0, first + by));
    track.scrollTo({ left: target * stride });
  }

  controls.hidden = false;
  if (choiceGroup) choiceGroup.hidden = false;
  updateRange();
  new ResizeObserver(updateRange).observe(track);
  track.addEventListener('scroll', updateRange, { passive: true });

  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'false') move(Number(button.value));
    });
  }
  for (const [index, choice] of choices.entries()) {
    choice.addEventListener('click', () => move(index - position().first));
  }

  const keys = { ArrowLeft: -1, ArrowRight: 1, Home: -cards.length, End: cards.length };
  track.addEventListener('keydown', (event) => {
    const change = keys[event.key];
    if (!change) return;
    event.preventDefault();
    move(change);
  });
  if (progress) {
    choiceGroup.addEventListener('keydown', (event) => {
      const change = keys[event.key];
      const index = Number(event.target.dataset.carouselIndex);
      if (!change || !Number.isInteger(index)) return;
      event.preventDefault();
      const target = Math.min(choices.length - 1, Math.max(0, index + change));
      choices[target].focus({ preventScroll: true });
      move(target - position().first);
    });
  }
}

for (const carousel of document.querySelectorAll('[data-carousel]')) setupCarousel(carousel);

// "Our Craft Beer": two tabs swap the can, title and details together; without JS both panels simply stack.
function setupBeers(section) {
  const tabList = section.querySelector('[data-beer-tabs]');
  if (!tabList) return;
  const tabs = [...tabList.querySelectorAll('[data-beer-tab]')];
  const panels = [...section.querySelectorAll('[data-beer-panel]')];

  function select(id, focus = false) {
    for (const tab of tabs) {
      const on = tab.dataset.beerTab === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    }
    for (const panel of panels) panel.classList.toggle('is-active', panel.dataset.beerPanel === id);
  }

  tabList.setAttribute('role', 'tablist');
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
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -tabs.length, End: tabs.length }[event.key];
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
  select(tabs[0].dataset.beerTab);
  fromHash();
  tabList.hidden = false;
  section.classList.add('is-tabbed');
}

for (const section of document.querySelectorAll('[data-beers]')) setupBeers(section);

// "A closer look at hops": the numbered hotspots on the plate, the numbered row and the arrows all pick one part.
// Nothing advances by itself. Without JS every note simply stays visible under the plate.
function setupHops(section) {
  const nav = section.querySelector('[data-hop-nav]');
  if (!nav) return;
  const row = nav.querySelector('[data-hop-numbers]');
  const tabs = [...nav.querySelectorAll('[data-hop-tab]')];
  const steps = [...nav.querySelectorAll('[data-hop-step]')];
  const notes = [...section.querySelectorAll('[data-hop-note]')];
  const parts = [...section.querySelectorAll('[data-part]')];
  const spots = [...section.querySelectorAll('[data-hop-spot]')];
  const plate = section.querySelector('.hop-plate');
  let current = 0;

  function select(index, focus = false) {
    current = Math.min(tabs.length - 1, Math.max(0, index));
    const id = String(current + 1);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === current));
      tab.tabIndex = i === current ? 0 : -1;
    });
    if (focus) tabs[current].focus();
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tabs[current].offsetLeft - (row.clientWidth - tabs[current].offsetWidth) / 2, behavior: 'smooth' });
    for (const part of parts) part.classList.toggle('is-active', part.dataset.part === id);
    for (const spot of spots) spot.classList.toggle('is-active', spot.dataset.hopSpot === id);
    notes.forEach((note, i) => note.classList.toggle('is-active', i === current));
    for (const step of steps) step.setAttribute('aria-disabled', String(current + Number(step.dataset.hopStep) < 0 || current + Number(step.dataset.hopStep) >= tabs.length));
  }

  row.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.id = `hop-tab-${i + 1}`;
    tab.setAttribute('aria-controls', `hop-note-${i + 1}`);
    tab.addEventListener('click', () => select(i));
  });
  notes.forEach((note, i) => {
    note.setAttribute('role', 'tabpanel');
    note.setAttribute('aria-labelledby', `hop-tab-${i + 1}`);
  });
  row.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -tabs.length, End: tabs.length }[event.key];
    if (!step) return;
    event.preventDefault();
    select(current + step, true);
  });
  for (const step of steps) step.addEventListener('click', () => select(current + Number(step.dataset.hopStep)));
  for (const spot of spots) spot.addEventListener('click', () => select(Number(spot.dataset.hopSpot) - 1));

  // A horizontal swipe over the plate or the text moves to the neighbouring part.
  let start = null;
  for (const area of [section.querySelector('.hop-figure'), section.querySelector('.hop-notes')]) {
    area.addEventListener('pointerdown', (event) => {
      start = event.pointerType === 'touch' ? { x: event.clientX, y: event.clientY } : null;
    });
    area.addEventListener('pointerup', (event) => {
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) select(current + (dx < 0 ? 1 : -1));
    });
    area.addEventListener('pointercancel', () => { start = null; });
  }

  plate.classList.add('has-active');
  select(0);
  nav.hidden = false;
}

for (const section of document.querySelectorAll('[data-hops]')) setupHops(section);

if ('IntersectionObserver' in window) {
  const brewingObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle('brew-in-view', entry.isIntersecting);
      if (entry.isIntersecting) entry.target.classList.add('brew-entered');
    }
  }, { threshold: 0.12 });
  for (const journey of document.querySelectorAll('[data-brew-journey]')) {
    journey.classList.add('brew-motion');
    brewingObserver.observe(journey);
  }
}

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
