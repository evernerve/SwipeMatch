// Step 2 of the film: everything on screen is a function of the time `t` in seconds, so any frame can
// be drawn on its own, in any order. render.mjs asks for the frames and joins them.
import { ambient, clamp, el, Headline, into, mix, out, Phone, photo, ready, show, span, spring } from './kit.js';

const stage = document.getElementById('stage');
const layer = (style = '') => el(stage, 'div', 'layer', '', style);

/** The light in the room, taken from the photo on the card. */
class Light {
  constructor(sheets) { this.sheets = sheets; }
  at(weights) {
    this.sheets.forEach((sheet, i) => { sheet.style.opacity = weights[i] || 0; show(sheet, weights[i] > 0.002); });
  }
}
const light = async (parent, names, options) => new Light(await Promise.all(names.map((name) => ambient(parent, name, options))));

// ---- scene 1: nobody decides ----
// A sea of options drifts by behind the whole conversation.
const sea = layer();
const plane = el(sea, 'div', '', '', 'position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d');
const SEA = ['rose', 'orbit', 'pizza', 'falls', 'violet', 'summer', 'lake', 'ramen', 'keeper', 'glen', 'watch', 'salad', 'tide', 'paper', 'bridge', 'dumplings'];
for (let row = 0; row < 6; row++) {
  for (let column = 0; column < 10; column++) {
    const img = photo(plane, SEA[(row * 5 + column * 3) % SEA.length], 330, 440);
    img.style.boxShadow = 'none';
    img.style.transform = `translate(${(column - 4.5) * 366 + (row % 2) * 183}px, ${(row - 2.5) * 476}px)`;
  }
}
const seaShade = el(sea, 'div', 'layer');
function sceneSea(t) {
  if (!show(sea, t < 5.6)) return;
  const calm = span(t, 2.8, 3.6);
  const gone = span(t, 4.7, 5.5);
  plane.style.transform = `perspective(1900px) translateZ(${-120 + t * 26 + gone * 500}px) rotateX(${38 - t * 1.6}deg) rotateZ(${-17 + t * 1.2}deg) translate(${-t * 34}px, ${-t * 46}px)`;
  const dark = mix(mix(1, 0.3, span(t, 0, 0.7)), 0.72, calm);
  seaShade.style.background = `radial-gradient(75% 90% at 50% 50%, rgb(8 12 10 / ${mix(dark, 1, gone)}), rgb(8 12 10 / ${mix(Math.min(dark + 0.42, 1), 1, gone)}))`;
}

const chat = layer();
const bubbles = [
  ['Where should we go on Saturday?', -1, 0.2],
  ['I’m easy, you pick', 1, 0.95],
  ['No, you pick', -1, 1.6],
  ['Honestly, anything', 1, 2.1],
].map(([text, side, from]) => ({
  side, from,
  node: el(chat, 'div', 'bubble', text, side < 0 ? 'background:#fff' : 'background:var(--leaf);color:#fff'),
}));
function sceneChat(t) {
  if (!show(chat, t < 3.3)) return;
  const leave = span(t, 2.85, 3.2, into);
  bubbles.forEach((b, i) => {
    const s = spring(t, b.from, 260, 22);
    // Each new line pushes the ones before it up.
    const rows = bubbles.slice(i + 1).reduce((sum, next) => sum + spring(t, next.from, 240, 26), 0);
    const y = 235 - rows * 190 - leave * 700;
    b.node.style.opacity = clamp((t - b.from) / 0.1);
    b.node.style.transformOrigin = b.side < 0 ? '0 100%' : '100% 100%';
    b.node.style.transform = `translate(${b.side < 0 ? -780 : 780}px, ${y}px) translateX(${b.side < 0 ? 0 : -100}%) scale(${mix(0.6, 1, s)})`;
  });
}

// ---- scene 2: the words themselves get swiped ----
const words = layer();
const wordCard = (text, colour, background) =>
  el(words, 'div', 'at big', text, `width:1500px;height:560px;margin:-280px 0 0 -750px;border-radius:90px;display:grid;place-items:center;font-size:196px;color:${colour};background:${background};box-shadow:0 60px 140px -30px #000b`);
const second = wordCard('Start swiping.', '#fff', 'var(--leaf)');
const first = wordCard('Stop asking.', 'var(--ink)', '#fff');
function sceneWords(t) {
  if (!show(words, t > 3 && t < 5.75)) return;
  const rise = spring(t, 3.05, 170, 21);
  const left = span(t, 3.85, 4.4, (k) => k ** 2.2);
  const right = span(t, 4.95, 5.6, (k) => k ** 2.2);
  const promote = spring(t, 4.05, 200, 20);
  first.style.transform = `translate(${-left * 1900}px, ${(1 - rise) * 900 + left * 60}px) rotate(${-left * 26}deg)`;
  second.style.transform = `translate(${right * 1900}px, ${(1 - rise) * 900 + mix(44, 0, promote) + right * 60}px) rotate(${right * 26}deg) scale(${mix(0.93, 1, promote)})`;
}

// ---- scene 3: one phone, three gestures ----
const solo = layer();
const soloLight = await light(solo, ['rose', 'lake', 'falls'], { strength: 1, edge: 0.82 });
const SOLO = 5.15;
const soloText = [
  [new Headline(solo, ['Like it?', 'Swipe right.'], 'left:1010px;top:384px;font-size:152px'), 5.75, 7.15],
  [new Headline(solo, ['Curious?', 'Turn it over.'], 'left:1010px;top:384px;font-size:152px'), 7.5, 9.6],
  [new Headline(solo, ['Not for you?', 'Let it go.'], 'left:130px;top:384px;font-size:152px'), 10.35, 12.0],
];
for (const word of soloText[0][0].words.slice(2)) word.style.color = 'var(--leaf)';
const soloPhone = new Phone(solo);
function sceneSolo(t) {
  if (!show(solo, t > 5 && t < 12.6)) return;
  const s = t - SOLO;
  const rise = spring(t, 5.05, 70, 15.5);
  const settle = span(t, 5.1, 7.4);
  const close = span(t, 7.3, 8.5) - span(t, 9.3, 10.4);
  const cross = span(t, 9.55, 10.75);
  const leave = span(t, 12.0, 12.6);
  show(soloPhone.node, t < KINDS); // from here the phone belongs to the next scene
  soloPhone.play('swipe', s);
  soloPhone.throwCard('swipe', s, { rest: 29, release: 74, side: 1 });
  soloPhone.throwCard('swipe', s, { rest: 296, release: 296, side: 1 });
  soloPhone.throwCard('swipe', s, { rest: 338, release: 380, side: -1 });
  soloPhone.place({
    x: mix(-440, SOLO_END, cross),
    y: (1 - rise) * 1150 + close * 90,
    scale: mix(0.62, 0.57, settle) + close * 0.1,
    rx: mix(10, 0, settle),
    ry: mix(mix(-24, 13, settle) - close * 5, -11, cross),
    rz: mix(-7, 0, settle),
  });
  const b = span(s, 1.2, 1.6), c = span(s, 5.0, 5.6);
  const all = span(t, 5.1, 5.9) * (1 - leave);
  soloLight.at([all, b * all, c * all]);
  for (const [headline, from, to] of soloText) headline.at(t, from, to);
}
const SOLO_END = 440;

// ---- scene 4: four kinds of plans ----
const kinds = layer();
const KINDS = 12.0;
const groups = [
  { word: 'Hikes', from: KINDS + 0.35, light: 'falls', cards: ['falls', 'lake', 'rose', 'glen'] },
  { word: 'Movies', from: KINDS + 1.15, light: 'orbit', cards: ['summer', 'paper', 'watch', 'orbit'] },
  { word: 'Series', from: KINDS + 2.2, light: 'violet', cards: ['violet', 'keeper', 'tide', 'geyser'] },
  { word: 'Dinner', from: KINDS + 3.25, light: 'pizza', cards: ['pizza', 'salad', 'dumplings', 'ramen'] },
];
for (const group of groups) {
  group.back = await ambient(kinds, group.light, { strength: 1, place: '50% 60%' });
  group.text = el(kinds, 'div', 'at big', group.word, 'font-size:430px;color:#fff;letter-spacing:-.06em;top:21.5%');
  group.photos = group.cards.map((name) => photo(kinds, name, 330, 440));
}
const kindsPhone = new Phone(kinds);
function sceneKinds(t) {
  if (!show(kinds, t > KINDS && t < 16.95)) return;
  const enter = span(t, KINDS, KINDS + 0.6);
  const leave = span(t, 16.35, 16.9);
  groups.forEach((g, i) => {
    const next = groups[i + 1]?.from ?? 99;
    const visible = t >= g.from - 0.02 && t < next + 0.5;
    show(g.back, visible); show(g.text, visible);
    const grow = span(t, g.from, g.from + 0.5, out);
    const gone = span(t, next, next + 0.3, into);
    // Each colour opens from behind the phone.
    g.back.style.clipPath = `circle(${grow * 1300}px at 50% 70%)`;
    const s = spring(t, g.from + 0.04, 130, 17);
    g.text.style.transform = `translate(-50%, -53%) scale(${mix(0.7, 1, s) + (t - g.from) * 0.02})`;
    g.text.style.opacity = clamp((t - g.from) / 0.15) * (1 - gone);
    g.photos.forEach((img, k) => {
      if (!show(img, visible)) return;
      const side = k % 2 ? 1 : -1;
      const far = k > 1 ? 1 : 0;
      const p = spring(t, g.from + 0.06 + far * 0.07, 120, 15) - gone * 0.85;
      const drift = (t - g.from) * 14;
      img.style.opacity = clamp(p * 3) * (1 - gone);
      img.style.transform = `perspective(2200px) translate3d(${side * (mix(60, far ? 770 : 470, p) + drift)}px, ${190 + (far ? 60 : 130) * p * (side > 0 ? 1 : -0.4)}px, 0) rotateY(${-side * 24}deg) rotateZ(${side * (far ? 7 : -4)}deg) scale(${mix(0.5, far ? 0.92 : 1, p)})`;
    });
  });
  kindsPhone.play('categories', t - (KINDS + 0.72));
  kindsPhone.place({
    scale: mix(0.57, 0.61, enter) + Math.sin((t - KINDS) * 0.9) * 0.01,
    x: mix(SOLO_END, 0, enter),
    y: enter * 395 + leave * 1250,
    ry: mix(-11, Math.sin((t - KINDS - 0.6) * 1.5) * 7, enter),
  });
}

// ---- scene 5: the match ----
const pair = layer('background:#0A0E0C');
const pairLight = new Light([el(pair, 'div', 'layer', '', 'background:radial-gradient(1300px 950px at 50% 30%, #5A2F3A, #0A0E0C)')]);
const PAIR = 17.0;
const pairText = [
  [new Headline(pair, ['Alex liked Rose Peak.'], 'left:0;right:0;text-align:center;top:84px;font-size:118px'), 16.95, 18.0],
  [new Headline(pair, ['Now Sam does too.'], 'left:0;right:0;text-align:center;top:84px;font-size:118px'), 18.25, 19.35],
];
pairText[0][0].words[0].style.color = 'var(--leaf)';
pairText[1][0].words[1].style.color = 'var(--coral)';
const matchText = el(pair, 'div', 'at big', 'It’s a match.', 'font-size:236px;top:19%');
const names = [['Alex', 'A', 'var(--leaf)'], ['Sam', 'S', 'var(--coral)']].map(([name, letter, colour]) =>
  el(pair, 'div', 'name', `<i style="background:${colour}">${letter}</i>${name}`));
const left = new Phone(pair);
const right = new Phone(pair);
const burst = Array.from({ length: 46 }, (_, i) => {
  const heart = i % 3 === 0;
  const colour = ['#1DB870', '#FF6B57', '#FFFFFF'][i % 3];
  return el(pair, 'div', 'at', heart
    ? `<svg width="44" height="44" viewBox="0 0 24 24" fill="${colour}"><path d="M12 21C5.500 16.300 2 13 2 8.600 2 5.500 4.400 3 7.300 3c1.900 0 3.700 1 4.700 2.700C13 4 14.800 3 16.700 3 19.600 3 22 5.500 22 8.600c0 4.400-3.500 7.700-10 12.400z"/></svg>`
    : `<div style="width:26px;height:36px;border-radius:8px;background:${colour}"></div>`);
});
function scenePair(t) {
  if (!show(pair, t > 16.3 && t < 23.4)) return;
  const enter = span(t, 16.35, 16.95);
  pair.style.clipPath = enter < 1 ? `inset(${(1 - enter) * 100}% 0 0 0)` : '';
  const take = t - PAIR - 0.9;
  const hit = PAIR + 0.9 + 1.78; // when the two cards meet in the app
  const rise = spring(t, 16.42, 80, 17);
  const together = spring(t, hit - 0.12, 150, 14);
  const close = span(t, hit + 0.15, hit + 1.5);
  const leave = span(t, 22.6, 23.3);
  left.play('match-alex', take, take > 1.7 ? 1 : 0);
  right.play('match-sam', take, take > 1.7 ? 1 : 0);
  right.throwCard('match-sam', take, { rest: 29, release: 74, side: 1 });
  const focus = span(t, 17.7, 18.6) * (1 - span(t, hit - 0.3, hit + 0.3));
  const base = { y: (1 - rise) * 1100 + mix(230, 262, close) + leave * -1500, rx: 0 };
  left.place({ ...base, x: mix(-330, -246, together) - focus * 60, scale: mix(0.5, 0.545, close) - focus * 0.03, ry: mix(16, 9, together), rz: mix(0, -4, together) });
  right.place({ ...base, x: mix(330, 246, together) - focus * 30, scale: mix(0.5, 0.545, close) + focus * 0.04, ry: mix(-16, -9, together), rz: mix(0, 4, together) });
  left.node.style.filter = focus > 0.01 ? `brightness(${1 - focus * 0.45})` : '';
  names.forEach((node, i) => {
    node.style.opacity = span(t, 17, 17.5) * (1 - span(t, hit - 0.4, hit - 0.1));
    node.style.transform = `translate(${i ? 1590 : 170}px, 560px)`;
  });
  pairLight.at([(0.35 + span(t, hit, hit + 0.5) * 0.65) * enter]);
  for (const [headline, from, to] of pairText) headline.at(t, from, to);
  const pop = spring(t, hit + 0.02, 210, 15);
  show(matchText, t >= hit);
  matchText.style.transform = `translate(-50%, ${-50 - leave * 300}%) scale(${mix(0.5, 1, pop)})`;
  matchText.style.opacity = clamp((t - hit) / 0.12);
  burst.forEach((node, i) => {
    const age = t - hit;
    if (!show(node, age > 0 && age < 2.6)) return;
    const angle = i * 2.39996;
    const speed = 900 + ((i * 7919) % 100) * 12;
    const drag = (1 - Math.exp(-2.6 * age)) / 2.6;
    const x = Math.cos(angle) * speed * drag * 1.5;
    const y = -40 + Math.sin(angle) * speed * drag + 330 * age * age * 0.5;
    node.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${i * 40 + age * (i % 2 ? 190 : -160)}deg) scale(${spring(t, hit, 300, 20) * (1 - span(age, 1.7, 2.6, (k) => k))})`;
  });
}

// ---- scene 6: the list, and who is in it ----
const list = layer('background:#0A0E0C');
const listLight = await light(list, ['glen', 'rose'], { strength: 1, edge: 0.82, place: '68% 45%' });
const LIST = 22.75;
const listText = [
  [new Headline(list, ['Every yes', 'in one place.'], 'left:170px;top:384px;font-size:152px'), 23.15, 25.55],
  [new Headline(list, ['Only with', 'your people.'], 'left:170px;top:384px;font-size:152px'), 25.95, 28.4],
];
const listPhone = new Phone(list);
function sceneList(t) {
  if (!show(list, t > 22.6 && t < 29)) return;
  const enter = span(t, 22.6, 23.3);
  list.style.clipPath = enter < 1 ? `inset(${(1 - enter) * 100}% 0 0 0)` : '';
  const rise = spring(t, 22.85, 75, 16);
  const turn = span(t, 25.4, 26.2);
  const leave = span(t, 28.3, 28.9, into);
  if (t < 25.8) listPhone.play('matches', Math.max(t - LIST - 0.1, 0.8));
  else listPhone.play('friends', t - 25.75);
  listPhone.place({
    x: 440 + leave * 200,
    y: (1 - rise) * 1200 + leave * 1300,
    scale: mix(0.55, 0.57, span(t, 23, 28, (k) => k)),
    // It turns once around itself, and shows the next screen when it comes back.
    ry: -14 - 356 * turn,
    rx: 2,
  });
  const angle = 14 + 356 * turn;
  show(listPhone.back, angle > 90 && angle < 270);
  const g = enter * (1 - span(t, 28.2, 28.9));
  listLight.at([g, g * turn]);
  for (const [headline, from, to] of listText) headline.at(t, from, to);
}

// ---- scene 7: two cards become the logo ----
const end = layer();
const wall = ['rose', 'orbit', 'pizza', 'lake', 'violet', 'summer', 'falls', 'ramen', 'keeper', 'glen'].map((name) => photo(end, name, 330, 440));
const logo = el(end, 'div', 'at', '', 'width:0;height:0');
const logoCard = (colour) => el(logo, 'div', '', '', `position:absolute;left:-85px;top:-122px;width:170px;height:244px;border-radius:46px;background:${colour}`);
const green = logoCard('linear-gradient(#37d98c,#14a562)');
const coral = logoCard('linear-gradient(#ff8a72,#fb5540)');
const heart = el(logo, 'div', '', '<svg width="138" height="130" viewBox="187 202 138 128"><path d="M256 330c-44-31-69-56-69-88 0-23 18-40 39-40 13 0 24 7 30 18 6-11 17-18 30-18 21 0 39 17 39 40 0 32-25 57-69 88z" fill="#fff"/></svg>', 'position:absolute;left:-69px;top:-45px');
const wordmark = new Headline(end, ['SwipeMatch'], 'left:0;right:0;text-align:center;top:560px;font-size:190px');
const promise = el(end, 'div', '', 'Swipe, match, experience together.', 'position:absolute;left:0;right:0;top:778px;text-align:center;font-size:44px;letter-spacing:-.025em;color:#B9C0BA');
const facts = el(end, 'div', '', 'Open source. Built with React, TypeScript and Firebase.', 'position:absolute;left:0;right:0;top:968px;text-align:center;font-size:27px;letter-spacing:-.01em;color:#858D87');
const END = 28.6;
function sceneEnd(t) {
  if (!show(end, t > END)) return;
  // All the cards fly in, stack up left and right, and become the two cards of the logo.
  const stack = span(t, END + 0.55, END + 1.25);
  wall.forEach((img, i) => {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2);
    const s = spring(t, END + i * 0.035, 110, 17);
    const x = side * mix(1500, 300 + ((row * 270) % 610), s);
    const y = ((row * 317) % 760) - 380;
    img.style.transform = `translate(${mix(x, side * 72, stack)}px, ${mix(y, -190, stack)}px) rotate(${mix(side * (6 - row * 3), side * 10, stack)}deg) scale(${mix(0.95, 0.53, stack)})`;
    show(img, t < END + 1.27);
  });
  const meet = spring(t, END + 1.2, 170, 15);
  show(logo, t > END + 1.18);
  logo.style.transform = 'translateY(-190px)';
  green.style.transform = `translateX(${mix(-72, -58, meet)}px) rotate(-10deg)`;
  coral.style.transform = `translateX(${mix(72, 58, meet)}px) rotate(10deg)`;
  const beat = spring(t, END + 1.32, 320, 14);
  heart.style.transform = `scale(${beat})`;
  wordmark.at(t, END + 1.4, 99);
  promise.style.opacity = span(t, END + 1.75, END + 2.2);
  promise.style.transform = `translateY(${(1 - spring(t, END + 1.7, 120, 20)) * 30}px)`;
  facts.style.opacity = span(t, END + 2.1, END + 2.6);
}

window.DURATION = 32.4;
window.render = async (t) => {
  for (const scene of [sceneSea, sceneChat, sceneWords, sceneSolo, sceneKinds, scenePair, sceneList, sceneEnd]) scene(t);
  await ready();
};
await document.fonts.load('700 100px "Inter Variable"');
await window.render(0);
window.ready = true;
