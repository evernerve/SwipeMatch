// The pictures: README hero, App Store panels and social preview. stills.mjs renders them.
import { el, mark, Phone, photo, ready } from './kit.js';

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
  // 1290 x 2796 each
  'store-1'() {
    const root = el(stage, 'div', 'layer store', '', 'background:radial-gradient(1300px 1500px at 50% 60%, #FBE9E4, #F1BFB4)');
    title(root, ['Stop asking.', 'Start swiping.'], 'top:200px');
    phone(root, 'swipe/0068.jpg', 0, { y: 510, scale: 1.13 });
  },
  'store-2'() {
    const root = el(stage, 'div', 'layer store', '', 'color:#fff;background:radial-gradient(1200px 1300px at 50% 55%, #6b3340, #101814)');
    title(root, ['You both like it?', 'It’s a match.'], 'top:200px');
    phone(root, 'match.png', 1, { y: 510, scale: 1.13 });
  },
  'store-3'() {
    const root = el(stage, 'div', 'layer store', '', 'color:#fff;background:#E8502E');
    title(root, ['Not just hikes.', 'Movies, too.'], 'top:200px');
    card(root, 'watch', -470, 60, -9, 18, 1.25);
    card(root, 'summer', 480, 40, 8, -18, 1.25);
    card(root, 'paper', -500, 900, 7, 18, 1.25);
    card(root, 'violet', 500, 880, -7, -18, 1.25);
    phone(root, 'movies.png', 0, { y: 480, scale: 0.9 });
  },
  'store-4'() {
    const root = el(stage, 'div', 'layer store', '', 'background:radial-gradient(1300px 1500px at 50% 60%, #E3F0FB, #9FC7EC)');
    title(root, ['Curious?', 'Turn it over.'], 'top:200px');
    phone(root, 'swipe/0225.jpg', 0, { x: 0, y: 540, scale: 1.1, ry: -16, rz: 5 });
  },
  'store-5'() {
    const root = el(stage, 'div', 'layer store', '', 'background:radial-gradient(1300px 1500px at 50% 60%, #EFF7DC, #B5D683)');
    title(root, ['Every yes', 'in one place.'], 'top:200px');
    phone(root, 'matches.png', 0, { x: 0, y: 540, scale: 1.1, ry: 16, rz: -5 });
  },
  'store-6'() {
    const root = el(stage, 'div', 'layer store', '', 'color:#fff;background:radial-gradient(1200px 1500px at 50% 60%, #29CC80, #0E9A58)');
    title(root, ['Only with', 'your people.'], 'top:200px');
    phone(root, 'friends.png', 0, { y: 510, scale: 1.13 });
  },
};
views[view]();
await document.fonts.load('700 100px "Inter Variable"');
await ready();
window.ready = true;
