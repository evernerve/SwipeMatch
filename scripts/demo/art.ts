// Original, code-generated artwork for the demo data, so that the demo needs no
// third-party photos or posters. Every drawing is deterministic.

const W = 800;
const H = 1100;

function random(seed: number) {
  let s = seed * 2654435761;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return Math.abs(s) / 4294967296;
  };
}

const svg = (body: string, defs = '') =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`
  ).toString('base64')}`;

const gradient = (id: string, stops: string[]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;

function ridge(rand: () => number, base: number, height: number, steps: number): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const peak = i % 2 ? height : height * 0.35;
    return [(W / steps) * i, base - peak * (0.55 + rand() * 0.45)] as [number, number];
  });
}

const area = (points: [number, number][], fill: string) =>
  `<path d="M0 ${H} ${points.map(([x, y]) => `L${x.toFixed(0)} ${y.toFixed(0)}`).join(' ')} L${W} ${H}Z" fill="${fill}"/>`;

const pine = (x: number, y: number, size: number, fill: string) =>
  `<path d="M${x} ${y - size} l${size * 0.3} ${size * 0.5} h-${size * 0.14} l${size * 0.3} ${size * 0.5} h-${size * 0.92} l${size * 0.3} -${size * 0.5} h-${size * 0.14}z" fill="${fill}"/>`;

export interface Palette {
  sky: string[];
  far: string;
  mid: string;
  near: string;
  sun: string;
}

/** A layered alpine scene: sky, sun, three ridges, optional lake, pine forest and a trail. */
export function landscape(seed: number, p: Palette, lake = false) {
  const rand = random(seed);
  const sunX = 180 + rand() * 440;
  const far = ridge(rand, 640, 340, 7);
  const snow = far
    .map(([x, y], i) =>
      i % 2 ? `<path d="M${x} ${y} l48 62 l-26 -12 l-20 22 l-22 -24 l-28 14z" fill="#fff" opacity=".85"/>` : ''
    )
    .join('');
  const water = lake
    ? `<rect y="690" width="${W}" height="170" fill="url(#water)"/>` +
      Array.from({ length: 26 }, () => {
        const x = rand() * W;
        const y = 705 + rand() * 140;
        return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(30 + rand() * 90).toFixed(0)}" height="3" rx="1.5" fill="#fff" opacity=".35"/>`;
      }).join('')
    : '';
  const trees = Array.from({ length: 46 }, () => {
    const x = rand() * W;
    const y = 840 + rand() * 90;
    return pine(x, y, 45 + rand() * 75, p.near);
  }).join('');

  return svg(
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>
     <circle cx="${sunX}" cy="250" r="130" fill="${p.sun}" opacity=".25"/>
     <circle cx="${sunX}" cy="250" r="74" fill="${p.sun}"/>
     ${area(far, p.far)}${snow}
     ${area(ridge(rand, 720, 210, 9), p.mid)}
     ${water}
     ${area(ridge(rand, lake ? 900 : 850, 90, 6), p.near)}
     ${trees}
     <path d="M330 1100 C420 1010 300 960 420 920 S470 870 455 850" fill="none" stroke="#f5e6c4" stroke-width="16" stroke-linecap="round" stroke-dasharray="2 34"/>`,
    gradient('sky', p.sky) + gradient('water', [p.far, p.sky[p.sky.length - 1]])
  );
}

export type Motif = 'orbit' | 'waves' | 'city' | 'eclipse' | 'peaks' | 'rain';

/** A poster for an invented film or series. */
export function poster(seed: number, motif: Motif, colors: [string, string, string]) {
  const rand = random(seed);
  const [top, bottom, accent] = colors;
  let art = '';
  if (motif === 'orbit') {
    art =
      [300, 225, 150].map((r) => `<ellipse cx="400" cy="420" rx="${r}" ry="${r * 0.36}" fill="none" stroke="${accent}" stroke-width="3" transform="rotate(-18 400 420)"/>`).join('') +
      `<circle cx="400" cy="420" r="96" fill="${accent}"/><circle cx="660" cy="335" r="22" fill="#fff"/>`;
  } else if (motif === 'waves') {
    art =
      `<circle cx="400" cy="330" r="150" fill="${accent}"/>` +
      Array.from({ length: 9 }, (_, i) => {
        const y = 420 + i * 38;
        return `<path d="M-20 ${y} q100 -40 200 0 t200 0 t200 0 t240 0 v60 h-840z" fill="${bottom}" opacity="${0.45 + i * 0.06}"/>`;
      }).join('');
  } else if (motif === 'city') {
    let x = 0;
    while (x < W) {
      const w = 56 + rand() * 80;
      const h = 180 + rand() * 420;
      art += `<rect x="${x}" y="${760 - h}" width="${w - 6}" height="${h}" fill="#0b1020"/>`;
      for (let wy = 780 - h; wy < 740; wy += 34)
        for (let wx = x + 10; wx < x + w - 24; wx += 24)
          if (rand() > 0.72) art += `<rect x="${wx}" y="${wy}" width="10" height="16" fill="${accent}"/>`;
      x += w;
    }
  } else if (motif === 'eclipse') {
    art = `<circle cx="400" cy="420" r="230" fill="${accent}" opacity=".3"/><circle cx="400" cy="420" r="185" fill="${accent}"/><circle cx="436" cy="394" r="175" fill="${top}"/>`;
  } else if (motif === 'peaks') {
    art =
      area(ridge(rand, 740, 400, 5), accent) + area(ridge(rand, 800, 260, 7), bottom);
  } else {
    art = Array.from({ length: 140 }, () => {
      const x = rand() * W;
      const y = rand() * 700;
      return `<path d="M${x} ${y} l-14 52" stroke="${accent}" stroke-width="3" opacity="${0.2 + rand() * 0.6}"/>`;
    }).join('') + `<path d="M230 500 a170 150 0 0 1 340 0z" fill="${accent}"/><path d="M400 500 v200 q0 34 -34 34" fill="none" stroke="#fff" stroke-width="10"/>`;
  }
  return svg(
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>${art}`,
    gradient('bg', [top, bottom])
  );
}

export type Dish = 'ramen' | 'pizza' | 'salad' | 'dumplings' | 'cake' | 'curry';

/** A top-down view of a set table with one dish. */
export function table(seed: number, dish: Dish, cloth: [string, string]) {
  const rand = random(seed);
  const scatter = (n: number, radius: number, draw: (x: number, y: number, a: number) => string) =>
    Array.from({ length: n }, () => {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * radius;
      return draw(400 + Math.cos(a) * r, 500 + Math.sin(a) * r, rand() * 360);
    }).join('');
  const leaf = (color: string) => (x: number, y: number, a: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="30" ry="14" fill="${color}" transform="rotate(${a} ${x} ${y})"/>`;
  const dot = (color: string, r: number) => (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

  const food: Record<Dish, () => string> = {
    ramen: () =>
      `<circle cx="400" cy="500" r="215" fill="#c8792f"/>` +
      scatter(60, 180, (x, y, a) => `<path d="M${x} ${y} q30 -20 60 0 t60 0" fill="none" stroke="#f4d27a" stroke-width="7" transform="rotate(${a} ${x} ${y})"/>`) +
      `<circle cx="330" cy="440" r="56" fill="#fff6e0"/><circle cx="330" cy="440" r="28" fill="#f29f05"/>` +
      scatter(24, 170, leaf('#4f8a3c')),
    pizza: () =>
      `<circle cx="400" cy="500" r="222" fill="#d99a4e"/><circle cx="400" cy="500" r="194" fill="#c73e1d"/>` +
      scatter(26, 160, dot('#fbefd2', 30)) + scatter(18, 165, leaf('#3f7d3a')),
    salad: () => scatter(110, 195, leaf('#6aa84f')) + scatter(70, 180, leaf('#98c379')) + scatter(16, 160, dot('#e0533d', 24)) + scatter(20, 160, dot('#f7f0da', 13)),
    dumplings: () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const x = i === 6 ? 400 : 400 + Math.cos(a) * 130;
        const y = i === 6 ? 500 : 500 + Math.sin(a) * 130;
        return `<circle cx="${x}" cy="${y}" r="62" fill="#f3e2bd" stroke="#cfae72" stroke-width="5"/><path d="M${x - 40} ${y} q40 -46 80 0" fill="none" stroke="#cfae72" stroke-width="7"/>`;
      }).join('') + scatter(30, 190, dot('#4f8a3c', 6)),
    cake: () =>
      `<path d="M250 620 L560 560 L360 310 Z" fill="#7a4426"/><path d="M285 580 L505 537 L365 360 Z" fill="#f2d6a2"/>` +
      scatter(9, 80, dot('#c22f4e', 22)) + `<circle cx="580" cy="370" r="66" fill="#fff"/><circle cx="580" cy="370" r="48" fill="#6f4330"/>`,
    curry: () =>
      `<circle cx="400" cy="500" r="212" fill="#e0991f"/><path d="M400 288 a212 212 0 0 0 0 424 q-90 -212 0 -424z" fill="#fbf6e9"/>` +
      scatter(22, 150, dot('#b8531c', 24)) + scatter(18, 170, leaf('#4f8a3c')),
  };

  const weave = Array.from({ length: 14 }, (_, i) => `<rect x="${i * 64}" width="32" height="${H}" fill="#fff" opacity=".07"/>`).join('');
  return svg(
    `<rect width="${W}" height="${H}" fill="url(#cloth)"/>${weave}
     <circle cx="412" cy="520" r="300" fill="#000" opacity=".18"/>
     <circle cx="400" cy="500" r="296" fill="#fdfaf4"/><circle cx="400" cy="500" r="240" fill="#efe9dc"/>
     ${food[dish]()}
     <rect x="52" y="290" width="18" height="430" rx="9" fill="#e9e4da"/><rect x="730" y="290" width="18" height="430" rx="9" fill="#e9e4da"/>`,
    gradient('cloth', cloth)
  );
}
