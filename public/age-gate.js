// Age gate. Loaded in <head> without defer so the overlay (.age-gate, rendered by page.mjs) shows before the first paint when this
// browser has no stored "of age" answer. "Yes" is kept in localStorage; "No" is never stored. Without JS the overlay stays hidden.
(() => {
  const key = 'bravehopsAdult';
  const root = document.documentElement;
  try {
    if (localStorage.getItem(key) === '1') return;
  } catch {
    // Storage blocked: the gate is shown on every visit.
  }
  root.classList.add('age-pending');
  // inert stops focus and clicks on the page behind the gate but not site.js's document-level key handlers (beer arrows), so stop keys first.
  window.addEventListener('keydown', (event) => {
    if (root.classList.contains('age-pending')) event.stopImmediatePropagation();
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    const gate = document.querySelector('[data-age-gate]');
    // Like the header's language link, keep the chosen beer (?beer=) and the section (#hash) when switching language.
    const language = gate.querySelector('.age-lang');
    language.href += location.search + location.hash;
    const ask = gate.querySelector('[data-age-ask]');
    const denied = gate.querySelector('[data-age-denied]');
    const yes = gate.querySelector('[data-age-yes]');
    const no = gate.querySelector('[data-age-no]');
    const back = gate.querySelector('[data-age-back]');
    const deniedTitle = gate.querySelector('[data-age-denied-title]');
    // The page behind the gate is not reachable by keyboard or screen reader until the visitor is let in.
    const page = [...document.body.children].filter((element) => element !== gate);
    page.forEach((element) => { element.inert = true; });
    yes.focus({ preventScroll: true });

    yes.addEventListener('click', () => {
      try {
        localStorage.setItem(key, '1');
      } catch {
        // Not saved: the visitor is asked again next time.
      }
      page.forEach((element) => { element.inert = false; });
      gate.classList.add('is-leaving');
      setTimeout(() => root.classList.remove('age-pending'), 350);
    });
    no.addEventListener('click', () => {
      ask.hidden = true;
      denied.hidden = false;
      deniedTitle.focus({ preventScroll: true });
    });
    back.addEventListener('click', () => {
      denied.hidden = true;
      ask.hidden = false;
      yes.focus({ preventScroll: true });
    });
  });
})();
