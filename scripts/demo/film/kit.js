// Pieces shared by the film and the stills: easing, a phone that plays recorded takes, headlines.
const params = new URLSearchParams(location.search);
const TAKES = params.get('takes') || '../../../.film/takes';
const PHOTOS = '../photos';
const FPS = 60;

// ---- time helpers ----
export const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
export const inOut = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
export const out = (t) => 1 - (1 - t) ** 4;
export const into = (t) => t ** 3;
/** 0 to 1 between two moments. */
export const span = (t, from, to, ease = inOut) => ease(clamp((t - from) / (to - from)));
/** A spring that starts at `from` and settles at 1. */
export const spring = (t, from, stiffness = 190, damping = 19) => {
  const s = t - from;
  if (s <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * s) * (1 + w * s);
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + ((z * w) / d) * Math.sin(d * s));
};

// ---- building blocks ----
export const el = (parent, tag, className = '', html = '', style = '') => {
  const node = document.createElement(tag);
  node.className = className;
  if (html) node.innerHTML = html;
  node.style.cssText = style;
  parent.append(node);
  return node;
};
export const show = (node, visible) => ((node.style.display = visible ? '' : 'none'), visible);
export const mark = `<svg width="300" viewBox="84 110 344 290"><rect x="104" y="124" width="174" height="246" rx="44" fill="#1DB870" transform="rotate(-10 191 247)"/><rect x="234" y="124" width="174" height="246" rx="44" fill="#FF6B57" transform="rotate(10 321 247)"/><path d="M256 330c-44-31-69-56-69-88 0-23 18-40 39-40 13 0 24 7 30 18 6-11 17-18 30-18 21 0 39 17 39 40 0 32-25 57-69 88z" fill="#fff"/></svg>`;
const icons = `<svg width="146" height="36" viewBox="0 0 73 18" fill="currentColor"><rect y="10" width="3.2" height="5" rx="1"/><rect x="4.8" y="7.600" width="3.200" height="7.400" rx="1"/><rect x="9.600" y="5" width="3.200" height="10" rx="1"/><rect x="14.400" y="2" width="3.200" height="13" rx="1"/><path d="M30 4.300c2.400 0 4.600 1 6.200 2.500l1.300-1.400A10.800 10.800 0 0 0 30 2.400c-2.900 0-5.500 1.100-7.500 3l1.300 1.400A9 9 0 0 1 30 4.300zm0 4.200c1.300 0 2.400.5 3.300 1.300l1.400-1.400A6.700 6.700 0 0 0 30 6.500c-1.800 0-3.500.7-4.700 1.900l1.400 1.400c.9-.8 2-1.300 3.300-1.300zm0 4c-.7 0-1.300.3-1.800.7L30 15l1.800-1.800c-.5-.4-1.100-.7-1.800-.7z"/><rect x="43.500" y="2.500" width="23" height="12" rx="3.600" fill="none" stroke="currentColor" opacity=".45"/><rect x="45.300" y="4.300" width="19.400" height="8.400" rx="2.100"/><path d="M68 6.500v4c.9-.3 1.500-1.100 1.500-2s-.6-1.700-1.500-2z" opacity=".5"/></svg>`;

const decoding = [];
export const setImage = (img, src) => {
  if (img.dataset.src === src) return;
  img.dataset.src = src;
  img.src = src;
  decoding.push(img.decode());
};

/** A photo as light: blurred until only its colours are left, dark towards the edges. */
export const ambient = async (parent, name, { strength = 0.75, place = '50% 45%', edge = 1, size: [w, h] = [480, 270], blur = 34 } = {}) => {
  const image = new Image();
  image.src = `${PHOTOS}/${name}.jpg`;
  await image.decode();
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const pen = canvas.getContext('2d');
  pen.filter = `blur(${blur}px) saturate(1.5)`;
  // Drawn larger than the canvas, so that the blur does not fade out at the edges.
  const zoom = Math.max((w + blur * 5) / image.width, (h + blur * 5) / image.height);
  pen.drawImage(image, (w - image.width * zoom) / 2, (h - image.height * zoom) / 2, image.width * zoom, image.height * zoom);
  return el(parent, 'div', 'layer', '', `background:radial-gradient(80% 105% at ${place}, rgb(8 12 10 / ${1 - strength}), rgb(8 12 10 / ${edge})), url(${canvas.toDataURL()}) center / cover`);
};

const takes = {};
for (const name of ['swipe', 'categories', 'match-alex', 'match-sam', 'matches', 'friends']) {
  takes[name] = await fetch(`${TAKES}/${name}/take.json`).then((r) => r.json());
}

export class Phone {
  constructor(parent) {
    this.node = el(parent, 'div', 'phone');
    this.screen = el(this.node, 'div', 'screen');
    this.image = el(this.screen, 'img');
    this.status = el(this.screen, 'div', 'status', `<span>9:41</span>${icons}`);
    this.home = el(this.screen, 'div', 'home');
    this.dot = el(this.screen, 'div', 'touch');
    this.glare = el(this.screen, 'div', 'glare');
    el(this.screen, 'div', 'island');
    this.back = el(this.node, 'div', 'back', mark);
    show(this.back, false);
  }
  /** Show the app as it was `seconds` into a take. */
  play(name, seconds, light = 0) {
    const take = takes[name];
    const frame = clamp(Math.round(seconds * FPS), 0, take.frames - 1);
    setImage(this.image, `${TAKES}/${name}/${String(frame).padStart(4, '0')}.jpg`);
    // The finger fades in and out over a few frames instead of blinking.
    let strength = 0;
    let where = null;
    for (let d = -7; d <= 7; d++) {
      const touch = take.touches[frame + d];
      if (touch && 1 - Math.abs(d) / 8 > strength) [strength, where] = [1 - Math.abs(d) / 8, touch];
    }
    this.dot.style.opacity = strength;
    if (where) this.dot.style.transform = `translate(${where[0] * 2}px, ${where[1] * 2}px) scale(${mix(1.5, 1, strength)})`;
    const colour = light > 0.5 ? '#fff' : '#101814';
    this.status.style.color = this.home.style.color = colour;
  }
  /**
   * Let a swiped card leave the screen instead of ending at its edge. The card is cut out of the take
   * just before it moves, then follows the finger and the throw with the numbers of SwipeCard.tsx.
   */
  throwCard(name, seconds, { rest, release, side }) {
    this.flights ??= {};
    const key = `${name}${rest}`;
    const flight = (this.flights[key] ??= this.cutOut(name, rest, release, side));
    const frame = seconds * FPS;
    const k = Math.round(frame) - rest;
    if (!show(flight.node, k >= 0 && k < flight.path.length)) return;
    const [x, y] = flight.path[k];
    if (k > release - rest) this.dot.style.opacity = 0;
    // Past the edge of the screen it keeps its speed and comes a little closer.
    const extra = Math.max(Math.abs(x) - 300, 0);
    const far = side * extra * 1.9;
    flight.node.style.transform = `translate(${(x + far) * 2}px, ${y * 2}px) rotate(${x / 22}deg) scale(${1 + Math.min(extra, 150) * 0.0008})`;
    flight.node.style.boxShadow = `0 60px 100px -30px rgb(0 0 0 / ${clamp(Math.abs(x) / 150) * 0.6})`;
    flight.label.style.opacity = clamp((Math.abs(x) - 16) / 60);
  }
  cutOut(name, rest, release, side) {
    const take = takes[name];
    const node = el(this.node, 'div', 'flying');
    setImage(el(node, 'img'), `${TAKES}/${name}/${String(rest).padStart(4, '0')}.jpg`);
    const label = el(node, 'b', '', side > 0 ? 'Like' : 'Pass', side > 0 ? 'left:40px;background:var(--leaf);transform:rotate(-12deg)' : 'right:40px;background:var(--ink);transform:rotate(12deg)');
    const path = [];
    const start = take.touches[release] && take.touches[rest + 1];
    let [x, y] = [0, 0];
    for (let f = rest; f <= release; f++) {
      if (start && take.touches[f]) [x, y] = [take.touches[f][0] - start[0], (take.touches[f][1] - start[1]) * 0.4];
      path.push([x, y]);
    }
    const goal = [side * (393 / 2 + 420), y + 40];
    const speed = [side * 1.6, side * 1.6];
    for (let f = 0; f < 60; f++) {
      for (let ms = 0; ms < 1000 / FPS; ms++) {
        [x, y] = [x, y].map((value, i) => {
          speed[i] += -120e-6 * (value - goal[i]) - 26e-3 * speed[i];
          return value + speed[i];
        });
      }
      path.push([x, y]);
    }
    return { node, label, path };
  }
  /** Show one saved picture from the takes folder. */
  picture(path, light = 0) {
    setImage(this.image, `${TAKES}/${path}`);
    this.dot.style.opacity = 0;
    this.status.style.color = this.home.style.color = light ? '#fff' : '#101814';
  }
  place({ x = 0, y = 0, scale = 0.5, rx = 0, ry = 0, rz = 0, opacity = 1 }) {
    this.node.style.transform = `perspective(2600px) translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`;
    this.node.style.opacity = opacity;
    this.glare.style.opacity = clamp(0.35 + ry / 40, 0, 1);
  }
}

/** Words that rise into place one after the other, then leave together. */
export class Headline {
  constructor(parent, lines, style) {
    this.node = el(parent, 'div', 'big', '', style);
    this.words = lines.flatMap((line) => {
      const row = el(this.node, 'div');
      return line.split(' ').map((word) => el(row, 'span', '', word.replace(/_/g, '&nbsp;'), 'display:inline-block;margin-right:.23em;white-space:pre'));
    });
  }
  at(t, from, to) {
    if (!show(this.node, t >= from && t < to + 0.35)) return;
    const leave = span(t, to, to + 0.3, into);
    this.words.forEach((word, i) => {
      const s = spring(t, from + i * 0.055, 150, 22);
      word.style.opacity = clamp((t - from - i * 0.055) / 0.22) * (1 - leave);
      word.style.transform = `translateY(${(1 - s) * 70 - leave * 46}px)`;
    });
  }
}

export const photo = (parent, name, w, h) => {
  const img = el(parent, 'img', 'card', '', `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`);
  setImage(img, `${PHOTOS}/${name}.jpg`);
  return img;
};

/** Resolves once every picture asked for so far is ready to be drawn. */
export const ready = () => Promise.all(decoding.splice(0));
