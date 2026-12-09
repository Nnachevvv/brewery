// The liquid that floods the hero when the beer changes. Each beer owns two sheets: a cream "foam" sheet that leads and a
// sheet in the beer's own colour that follows. A sheet is a flat body plus a drippy lower edge (an SVG of hanging fingers),
// so site.css can slide it down over the previous beer. Colours come from CSS (`data-theme` on the wrapper), never from here.

const WIDTH = 1600;
const HEIGHT = 240;

function random(seed) {
  let state = seed;
  return () => (state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

// A lower edge of rounded fingers of varying length, separated by gently undulating gaps.
function edgePath(seed, lengthScale) {
  const rnd = random(seed);
  const fillet = 20;
  const round = (n) => Math.round(n * 10) / 10;
  let baseline = 46 + rnd() * 22;
  let d = `M0 0V${round(baseline)}`;
  let x = 0;
  let cx = 36 + rnd() * 70;
  while (cx < WIDTH - 60) {
    const half = 15 + rnd() * 20;
    const length = (46 + rnd() * 140) * lengthScale;
    const start = cx - half - fillet;
    const y = baseline;
    d += `Q${round((x + start) / 2)} ${round(y + (rnd() - 0.5) * 22)} ${round(start)} ${round(y)}`;
    d += `Q${round(cx - half)} ${round(y)} ${round(cx - half)} ${round(y + fillet)}`;
    d += `V${round(y + length - half)}A${round(half)} ${round(half)} 0 0 0 ${round(cx + half)} ${round(y + length - half)}`;
    d += `V${round(y + fillet)}Q${round(cx + half)} ${round(y)} ${round(cx + half + fillet)} ${round(y)}`;
    x = cx + half + fillet;
    baseline = 46 + rnd() * 22;
    cx = x + 50 + rnd() * 150;
  }
  d += `Q${round((x + WIDTH) / 2)} ${round(baseline + (rnd() - 0.5) * 22)} ${WIDTH} ${round(baseline)}V0Z`;
  return d;
}

const edge = (seed, lengthScale) => `<svg class="liquid-edge" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMin slice" focusable="false"><path d="${edgePath(seed, lengthScale)}"/></svg>`;

// The two sheets of beer number `index`; `theme` ("lime" or "gold") picks the colour in CSS.
export const heroLiquid = (index, theme, active) => `
    <div class="slide-liquids${active ? ' is-top' : ''}" data-slide-liquid data-theme="${theme}">
      <div class="liquid liquid-foam${active ? ' is-in' : ''}"><span class="liquid-body"></span>${edge(11 + index * 7, 1.05)}</div>
      <div class="liquid liquid-color${active ? ' is-in' : ''}"><span class="liquid-body"></span>${edge(5 + index * 13, 0.9)}</div>
    </div>`;
