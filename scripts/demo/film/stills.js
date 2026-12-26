// The pictures: README hero, App Store panels and social preview. stills.mjs renders them.
import { ambient, el, mark, Phone, photo, ready } from './kit.js';

const stage = document.getElementById('stage');
const { view, theme } = Object.fromEntries(new URLSearchParams(location.search));
const dark = theme === 'dark';

const title = (parent, lines, style = '') => el(parent, 'div', 'big', lines.join('<br>'), style);
const phone = (parent, picture, light, place) => {
  const node = new Phone(parent);
  node.picture(picture, light);
  node.place(place);
  return node;
};
const card = (parent, name, x, y, turn, tilt, scale = 1) => {
  const img = photo(parent, name, 420, 560);
  img.style.transform = `perspective(2600px) translate(${x}px, ${y}px) rotateY(${tilt}deg) rotateZ(${turn}deg) scale(${scale})`;
  return img;
};

const views = {
  // 2000 x 900
  hero() {
    const root = el(stage, 'div', 'layer hero', '', dark
      ? 'color:#F4F3EE;background:radial-gradient(900px 700px at 62% 100%, #14563a 0%, #14563a00 100%), radial-gradient(900px 720px at 100% 60%, #7a2f27 0%, #7a2f2700 100%), #0D1310'
      : 'background:radial-gradient(900px 700px at 62% 100%, #b9edd0 0%, #b9edd000 100%), radial-gradient(900px 720px at 100% 60%, #ffcabf 0%, #ffcabf00 100%), #F6F5F1');
    el(root, 'div', '', mark.replace('width="300"', 'width="118"'), 'position:absolute;left:104px;top:118px');
    title(root, ['SwipeMatch'], 'left:100px;top:252px;font-size:136px');
    title(root, ['Stop asking. Start swiping.'], `left:108px;top:414px;font-size:51px;letter-spacing:-.04em;font-weight:650`);
    el(root, 'div', 'soft', 'Hikes, movies, series and dinner.<br>When a friend likes it too, it’s a match.', `left:108px;top:500px;font-size:35px;color:${dark ? '#A9B1AB' : '#555C56'}`);
    el(root, 'div', 'soft', 'Installable web app · React, TypeScript, Firebase', `left:108px;top:744px;font-size:26px;color:${dark ? '#7d8780' : '#747A74'}`);
    phone(root, 'matches.png', 0, { x: 152, y: 330, scale: 0.42, ry: 20, rz: -9 });
    phone(root, 'movies.png', 0, { x: 836, y: 330, scale: 0.42, ry: -20, rz: 9 });
    phone(root, 'match.png', 1, { x: 496, y: 280, scale: 0.5 });
  },
  // 1280 x 640
  social() {
    const root = el(stage, 'div', 'layer', '', 'color:#fff;background:radial-gradient(700px 500px at 70% 100%, #14563a 0%, #14563a00 100%), radial-gradient(640px 520px at 100% 40%, #7a2f27 0%, #7a2f2700 100%), #0D1310');
    el(root, 'div', '', mark.replace('width="300"', 'width="96"'), 'position:absolute;left:76px;top:120px');
    title(root, ['SwipeMatch'], 'left:72px;top:232px;font-size:104px');
    title(root, ['Stop asking. Start swiping.'], 'left:78px;top:358px;font-size:40px;letter-spacing:-.04em;font-weight:620;color:#cfd5d0');
    phone(root, 'discover.png', 0, { x: 420, y: 190, scale: 0.36, ry: -14, rz: 6 });
    phone(root, 'match.png', 1, { x: 200, y: 250, scale: 0.36, ry: 12, rz: -6 });
  },
  // 1290 x 2796 each: one idea, one screen, in the light of its photo
  async 'store-1'() {
    const root = await panel('rose', ['Stop asking.', 'Start swiping.'], 'Right if you’d go. Left if you wouldn’t.');
    const node = phone(root, 'swipe/0110.jpg', 0, { x: -60, y: 560, scale: 1.1 });
    node.throwCard('swipe', 77 / 60, { rest: 29, release: 74, side: 1 });
  },
  async 'store-2'() {
    const root = await panel('tide', ['You both like it?', 'It’s a match.'], 'You both find out at the same moment.');
    phone(root, 'match.png', 1, { y: 560, scale: 1.1 });
  },
  async 'store-3'() {
    const root = await panel('orbit', ['Not just hikes.', 'Movies, too.'], 'And series. And where to eat.');
    card(root, 'watch', -470, 60, -9, 18, 1.25);
    card(root, 'summer', 480, 40, 8, -18, 1.25);
    card(root, 'paper', -500, 900, 7, 18, 1.25);
    card(root, 'violet', 500, 880, -7, -18, 1.25);
    phone(root, 'movies.png', 0, { y: 520, scale: 0.9 });
  },
  async 'store-4'() {
    const root = await panel('lake', ['Curious?', 'Turn it over.'], 'The details are on the back of every card.');
    phone(root, 'swipe/0225.jpg', 0, { x: 0, y: 580, scale: 1.08, ry: -16, rz: 5 });
  },
  async 'store-5'() {
    const root = await panel('glen', ['Every yes', 'in one place.'], 'A list you can actually plan from.');
    phone(root, 'matches.png', 0, { x: 0, y: 580, scale: 1.08, ry: 16, rz: -5 });
  },
  async 'store-6'() {
    const root = el(stage, 'div', 'layer store', '', 'color:#fff;background:#0A0E0C');
    el(root, 'div', '', mark.replace('width="300"', 'width="380"'), 'position:absolute;left:96px;top:330px');
    title(root, ['Hikes.', 'Movies.', 'Series.', 'Dinner.', '<span style="color:var(--leaf)">Together.</span>'], 'top:910px;font-size:226px');
    el(root, 'div', 'soft', 'Free and open source.', 'left:108px;top:2260px;font-size:58px;color:#B9C0BA');
  },
};
async function panel(name, lines, support) {
  const root = el(stage, 'div', 'layer store', '', 'color:#fff;background:#0A0E0C');
  await ambient(root, name, { strength: 0.92, edge: 0.4, place: '50% 40%', size: [270, 585], blur: 15 });
  el(root, 'div', 'layer', '', 'background:linear-gradient(rgb(8 12 10 / .38), transparent 36%)');
  title(root, lines, 'top:190px');
  el(root, 'div', 'soft', support, 'left:108px;top:558px;font-size:54px;color:#ffffffd0');
  return root;
}
await views[view]();
await document.fonts.load('700 100px "Inter Variable"');
await ready();
window.ready = true;
