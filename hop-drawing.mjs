// Botanical plate of Humulus lupulus for the "A closer look at hops" explorer, generated as inline SVG line art.
// Colours come from CSS classes (public/site.css), never from attributes. Everything that belongs to one of the six
// anatomical parts sits in <g class="hop-part" data-part="N">, N matching the order of `hopGuide` in content.mjs.
// The numbered hotspots are drawn last so they sit on top; site.js binds them through data-hop-spot.

const R = (n) => Math.round(n * 10) / 10;
const P = (x, y) => `${R(x)} ${R(y)}`;
const poly = (points) => `M${points.map(([x, y]) => P(x, y)).join('L')}`;
const rad = (degrees) => (degrees * Math.PI) / 180;
const part = (n, body) => `<g class="hop-part" data-part="${n}">${body}</g>`;

// Small deterministic generator so the drawing is identical on every request.
function random(seed) {
  let state = seed;
  return () => (state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function bezier([x0, y0], [x1, y1], [x2, y2], [x3, y3], steps = 22) {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    points.push([
      u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
    ]);
  }
  return points;
}

// A stem drawn as an outlined tube: dark edge below, tinted core above (the core takes the highlight colour).
const tube = (points, edge, core) => `<path class="hp-edge" d="${poly(points)}" stroke-width="${edge}"/><path class="hp-core" d="${poly(points)}" stroke-width="${core}"/>`;

// The fine climbing hairs that cover bines and stalks: short ticks leaning forward on both sides.
function hairs(points, half, length, every = 2) {
  let d = '';
  for (let i = 1; i < points.length - 1; i += every) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i + 1];
    const [x, y] = points[i];
    const m = Math.hypot(x1 - x0, y1 - y0) || 1;
    const ux = (x1 - x0) / m;
    const uy = (y1 - y0) / m;
    for (const side of [-1, 1]) {
      const nx = -uy * side;
      const ny = ux * side;
      d += `M${P(x + nx * half, y + ny * half)}l${R(nx * length + ux * 1.8)} ${R(ny * length + uy * 1.8)}`;
    }
  }
  return `<path class="hp-fine" d="${d}"/>`;
}

// One serrate lobe of a hop leaf: teeth point towards the tip. Returns the outline and its veins.
function lobe(ox, oy, angle, length, width) {
  const a = rad(angle);
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const at = (u, v) => [ox + u * ca - v * sa, oy + u * sa + v * ca];
  const half = (p) => width * Math.sin(Math.PI * Math.pow(p, 0.72));
  const teeth = Math.max(5, Math.round(length / 9));
  const left = [];
  const right = [];
  for (let k = 0; k < teeth; k++) {
    for (const [p, tooth] of [[k / teeth, 0.8], [(k + 0.96) / teeth, 1]]) {
      left.push(at(p * length, half(p) * tooth));
      right.push(at(p * length, -half(p) * tooth));
    }
  }
  const outline = `${poly([at(0, 0), ...left, at(length, 0), ...right.reverse()])}Z`;
  let veins = `M${P(...at(0, 0))}L${P(...at(length * 0.94, 0))}`;
  const pairs = Math.max(3, Math.round(length / 17));
  for (let j = 1; j <= pairs; j++) {
    const u = length * (0.1 + 0.78 * (j / pairs));
    const reach = Math.min(0.98, u / length + 0.13);
    for (const side of [-1, 1]) veins += `M${P(...at(u, 0))}L${P(...at(reach * length, side * half(reach) * 0.74))}`;
  }
  return { outline, veins };
}

// A palmate leaf on a petiole that leaves the bine at (nx, ny).
function leaf(nx, ny, axis, length, lobeCount, petiole = 30) {
  const a = rad(axis);
  const bx = nx + Math.cos(a) * petiole;
  const by = ny + Math.sin(a) * petiole;
  const lobes = lobeCount === 5
    ? [[-60, 0.55], [60, 0.55], [-30, 0.8], [30, 0.8], [0, 1]]
    : [[-36, 0.72], [36, 0.72], [0, 1]];
  let out = `<path class="hp-stalk" d="M${P(nx, ny)}Q${P((nx + bx) / 2, (ny + by) / 2 - 7)} ${P(bx, by)}"/>`;
  for (const [offset, scale] of lobes) {
    const l = length * scale;
    const { outline, veins } = lobe(bx, by, axis + offset, l, l * 0.2);
    out += `<path class="hp-leaf" d="${outline}"/><path class="hp-vein" d="${veins}"/>`;
  }
  return out;
}

// Overlapping bracts of a hanging cone, drawn from the tip upwards so each row lies over the one below.
// With `halfCut` the cone is clipped to its left half (the other half is drawn as a section).
function coneBracts({ cx, top, w, h, rows, hatch = false, halfCut = false }) {
  const bh = (2.1 * h) / (rows + 1.1);
  const gap = (h - bh) / (rows - 1);
  const bw = w / 3.2;
  const step = bw * 0.82;
  const profile = (f) => (w / 2) * Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * Math.pow(f, 0.85))), 0.8);
  let shapes = '';
  let folds = '';
  let hatching = '';
  for (let r = rows - 1; r >= 0; r--) {
    const y = top + r * gap;
    const hw = profile(Math.min(1, Math.max(0, (y + bh / 2 - top) / h)));
    const offset = r % 2 ? step / 2 : 0;
    const xs = [];
    for (let k = -5; k <= 5; k++) if (Math.abs(offset + k * step) <= hw) xs.push(offset + k * step);
    xs.sort((p, q) => Math.abs(q) - Math.abs(p));
    for (const dx of xs) {
      const c = Math.max(0.4, Math.sqrt(Math.max(0, 1 - Math.pow(dx / (hw + bw * 0.35), 2))));
      const bwc = bw * c;
      const x = cx + dx;
      const l = x - bwc / 2;
      const rr = x + bwc / 2;
      shapes += `<path class="hp-bract" d="M${P(l, y)}C${P(l, y + bh * 0.55)} ${P(x - bwc * 0.16, y + bh * 0.92)} ${P(x, y + bh)}C${P(x + bwc * 0.16, y + bh * 0.92)} ${P(rr, y + bh * 0.55)} ${P(rr, y)}Q${P(x, y - bh * 0.16)} ${P(l, y)}Z"/>`;
      folds += `M${P(x, y + bh * 0.14)}Q${P(x - bwc * 0.07, y + bh * 0.5)} ${P(x, y + bh * 0.86)}`;
      if (hatch) {
        for (let j = 0; j < 3; j++) {
          const hx = l + bwc * 0.1 + j * bwc * 0.07;
          hatching += `M${P(hx, y + bh * (0.22 + j * 0.06))}l${R(bwc * 0.08)} ${R(bh * 0.2)}`;
        }
      }
    }
  }
  const lines = `<path class="hp-fine" d="${folds}${hatching}"/>`;
  return halfCut ? `<g clip-path="url(#hop-cut)">${shapes}${lines}</g>` : shapes + lines;
}

// A scale-shaped bract or bracteole of the cone section, hanging from the axis at (ax, ay).
const scale = (ax, ay, reach, drop, thin = 1) => `M${P(ax, ay)}C${P(ax + reach * 0.5, ay - drop * 0.12)} ${P(ax + reach * 1.04, ay + drop * 0.1)} ${P(ax + reach, ay + drop)}C${P(ax + reach * (1 - 0.34 * thin), ay + drop * 0.64)} ${P(ax + reach * 0.22 * thin, ay + drop * 0.28)} ${P(ax, ay)}Z`;

const stringX = 170;
const amplitude = 30;
const pitch = 124;
const bineTop = 40;
const bineBottom = 772;

// Part 1: the bine winding round its string. Back strands go under the string, front strands over it.
function bineStrands() {
  const points = [];
  for (let y = bineTop; y <= bineBottom; y += 4) {
    const theta = ((y - bineTop) / pitch) * 2 * Math.PI;
    points.push({ x: stringX + amplitude * Math.sin(theta), y, front: Math.cos(theta) > 0 });
  }
  const strands = [];
  let current = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (points[i].front !== current[0].front) {
      current.push(points[i]);
      strands.push(current);
      current = [points[i]];
    } else current.push(points[i]);
  }
  strands.push(current);
  const render = (list) => list.map((strand) => {
    const line = strand.map(({ x, y }) => [x, y]);
    return tube(line, 11, 7.6) + hairs(line, 5.6, 4);
  }).join('');
  return {
    back: part(1, render(strands.filter((strand) => !strand[0].front))),
    front: part(1, render(strands.filter((strand) => strand[0].front))),
  };
}

const nodeY = (k) => bineTop + k * pitch;

// Part 2: a vine reaching for a support with its tendrils.
function vineSprig() {
  const stem = bezier([stringX + 12, nodeY(4) + 6], [stringX + 70, nodeY(4) - 20], [stringX + 120, nodeY(4) + 52], [stringX + 168, nodeY(4) + 28]);
  const spiral = (cx, cy, turns, r0, dir, from) => {
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const angle = from + dir * t * turns * 2 * Math.PI;
      const radius = r0 * (1 - t * 0.86);
      pts.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
    }
    return pts;
  };
  const [tx, ty] = stem[stem.length - 1];
  const loopA = spiral(tx + 2, ty + 18, 2.2, 18, 1, -Math.PI / 2);
  const branch = bezier([stringX + 92, nodeY(4) + 7], [stringX + 104, nodeY(4) + 44], [stringX + 96, nodeY(4) + 66], [stringX + 76, nodeY(4) + 84]);
  const [bx, by] = branch[branch.length - 1];
  const loopB = spiral(bx - 14, by, 2, 15, -1, 0);
  const tendril = (pts) => `<path class="hp-edge" d="${poly(pts)}" stroke-width="3.6"/><path class="hp-core" d="${poly(pts)}" stroke-width="1.6"/>`;
  return part(2, tube(stem, 7, 4) + tube(branch, 5.4, 2.8) + tendril(loopA) + tendril(loopB) + hairs(stem, 3.6, 2.6, 3));
}

// The hop cone of the plate: exterior on the left half, a longitudinal section on the right half.
const cone = { cx: 525, top: 176, w: 206, h: 334 };
const coneProfile = (f) => (cone.w / 2) * Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * Math.pow(f, 0.85))), 0.8);

function stalk() {
  const line = bezier([cone.cx, cone.top + 12], [cone.cx - 4, cone.top - 58], [cone.cx + 30, cone.top - 86], [cone.cx + 26, 30], 26);
  const leaflets = [-1, 1].map((side) => {
    const { outline, veins } = lobe(cone.cx + side * 3, cone.top - 20, side > 0 ? -34 : 214, 52, 11);
    return `<path class="hp-leaf" d="${outline}"/><path class="hp-vein" d="${veins}"/>`;
  }).join('');
  return part(3, tube(line, 9, 5.8) + hairs(line, 4.5, 3.4, 2) + leaflets
    + `<path class="hp-cap" d="M${P(cone.cx - 16, cone.top + 12)}Q${P(cone.cx, cone.top - 8)} ${P(cone.cx + 16, cone.top + 12)}Q${P(cone.cx, cone.top + 22)} ${P(cone.cx - 16, cone.top + 12)}Z"/>`);
}

// Parts 4 to 6: the section. Per node a bract, two bracteoles and the lupulin glands at their bases.
function section() {
  const nodes = 7;
  const first = cone.top + 34;
  const spacing = (cone.h - 100) / (nodes - 1);
  const rnd = random(7);
  let axisPoints = [[cone.cx, cone.top + 10]];
  let body = '';
  for (let i = 0; i < nodes; i++) {
    const ay = first + i * spacing;
    const ax = cone.cx + (i % 2 ? 5 : -3);
    axisPoints.push([ax, ay]);
    const drop = Math.min(88, cone.top + cone.h - ay - 3);
    const reach = coneProfile((ay + drop - cone.top) / cone.h) * 0.96;
    let glands = '';
    const centre = [ax + reach * 0.22 + 6, ay + drop * 0.16 + 6];
    for (let g = 0; g < 8; g++) {
      const gx = ax + 6 + rnd() * reach * 0.34;
      const gy = ay + 2 + rnd() * drop * 0.36;
      glands += `<circle class="hp-gland" cx="${R(gx)}" cy="${R(gy)}" r="${R(2.2 + rnd() * 1.8)}"/>`;
    }
    body += part(4, `<path class="hp-bract" d="${scale(ax, ay, reach, drop, 1)}"/><path class="hp-fine" d="M${P(ax + 3, ay + 2)}Q${P(ax + reach * 0.7, ay + drop * 0.06)} ${P(ax + reach * 0.92, ay + drop * 0.94)}"/>`);
    body += part(5, `<path class="hp-bracteole" d="${scale(ax + 2, ay + 5, reach * 0.62, drop * 0.66, 0.9)}"/><path class="hp-bracteole" d="${scale(ax + 3, ay + 11, reach * 0.4, drop * 0.5, 0.9)}"/>`);
    body += part(6, `<circle class="hp-halo" cx="${R(centre[0])}" cy="${R(centre[1])}" r="20"/>${glands}`);
  }
  axisPoints.push([cone.cx, cone.top + cone.h - 16]);
  const axis = part(5, tube(axisPoints, 7, 3.6));
  return axis + body;
}

// Part 6 magnified: a heap of lupulin glands, joined to the section by a fine leader line.
function glandDetail() {
  const rnd = random(21);
  const spots = [[520, 664, 24], [566, 646, 20], [606, 676, 22], [548, 704, 21], [592, 722, 18], [500, 712, 17], [634, 644, 15], [470, 668, 14]];
  let out = `<path class="hp-leader" d="M${P(548, 372)}C${P(560, 470)} ${P(530, 560)} ${P(540, 626)}"/>`;
  for (const [x, y, r] of spots) {
    out += `<circle class="hp-gland hp-gland-large" cx="${x}" cy="${y}" r="${r}"/><circle class="hp-fine" cx="${x}" cy="${y}" r="${R(r * 0.58)}"/><circle class="hp-shine" cx="${R(x - r * 0.3)}" cy="${R(y - r * 0.32)}" r="${R(r * 0.2)}"/>`;
  }
  return part(6, out);
}

const spot = (n, x, y) => `<g class="hop-spot" data-hop-spot="${n}" transform="translate(${x} ${y})"><circle class="hs-ring" r="30"/><circle class="hs-hit" r="56"/><circle class="hs-dot" r="19"/><text class="hs-num" dy=".35em">${n}</text></g>`;

function build() {
  const bine = bineStrands();
  const wire = `<path class="hp-wire" d="M${P(stringX - 40, 20)}H${stringX + 40}M${P(stringX - 9, 20)}v-6m18 6v-6"/>`;
  const leaves = [
    leaf(stringX - 5, nodeY(1), 214, 80, 3, 24),
    leaf(stringX + 5, nodeY(1), -34, 80, 3, 24),
    leaf(stringX - 6, nodeY(2), 199, 116, 5, 30),
    leaf(stringX + 6, nodeY(2), -19, 112, 5, 30),
    leaf(stringX - 6, nodeY(4), 186, 100, 5, 28),
    leaf(stringX - 4, nodeY(5), 150, 66, 3, 22),
  ].join('');
  // A lateral branch with two small cones on the right of the third node.
  const lateral = bezier([stringX + 10, nodeY(3)], [stringX + 50, nodeY(3) - 16], [stringX + 82, nodeY(3) - 8], [stringX + 104, nodeY(3) + 14], 18);
  const [lx, ly] = lateral[lateral.length - 1];
  const smallCones = coneBracts({ cx: lx - 8, top: ly + 4, w: 40, h: 72, rows: 6 }) + coneBracts({ cx: lx + 24, top: ly - 6, w: 34, h: 62, rows: 6 });
  return `<svg class="hop-plate" viewBox="0 0 720 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="__LABEL__" focusable="false">
<defs><clipPath id="hop-cut"><rect x="0" y="0" width="${cone.cx}" height="800"/></clipPath></defs>
${bine.back}<g class="hop-context"><path class="hp-wire" d="M${P(stringX, 20)}V790"/>${wire}</g>
${bine.front}
<g class="hop-context">${leaves}</g>
${part(3, tube(lateral, 6, 3.6) + hairs(lateral, 3, 2.4, 3))}
${part(4, smallCones)}
${vineSprig()}
${stalk()}
${part(4, coneBracts({ ...cone, rows: 9, hatch: true, halfCut: true }))}
${section()}
${glandDetail()}
${spot(1, stringX - amplitude, nodeY(2.75))}
${spot(2, stringX + 146, nodeY(4) + 34)}
${spot(3, cone.cx + 14, 112)}
${spot(4, cone.cx - 66, 360)}
${spot(5, cone.cx + 62, 398)}
${spot(6, 566, 668)}
</svg>`;
}

let drawing = '';

// `label` is the accessible name of the whole plate, supplied per language by the page.
export function hopDrawing(label) {
  drawing ||= build();
  return drawing.replace('__LABEL__', label);
}
