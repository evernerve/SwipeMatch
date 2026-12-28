import { SwipeItem, isHikeData, isMovieData, isRestaurantData, isTVData } from '../types/categories';

// Pictures that need no internet: drawn from what the card is about and its name.
const palettes = [
  ['#0E8A53', '#0A2E2A'], ['#FF6B57', '#4A1638'], ['#F2A541', '#6B2A1A'],
  ['#3E7BFA', '#141B4D'], ['#8E5BEF', '#241046'], ['#17A2A2', '#0B2540'],
  ['#E2557F', '#3A1244'], ['#5B8DB8', '#17263F'], ['#B8562F', '#33141C'],
];

const white = (opacity: number) => `fill="#fff" opacity="${opacity}"`;
const line = (width: number, opacity: number) =>
  `fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"`;
const dots = (points: number[][], opacity: number) =>
  points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${white(opacity)}/>`).join('');

const plate = `<circle cx="300" cy="290" r="190" ${white(0.18)}/><circle cx="300" cy="290" r="140" ${white(0.85)}/>`;

const motifs = {
  mountains:
    `<circle cx="430" cy="210" r="62" ${white(0.85)}/><path d="M0 520 150 330 250 450 390 270 600 540V900H0Z" ${white(0.16)}/>` +
    '<path d="M0 620 190 470 330 600 460 500 600 640V900H0Z" fill="#000" opacity=".22"/>',
  lake:
    `<circle cx="180" cy="190" r="54" ${white(0.85)}/><path d="M0 420 130 320 240 390 400 260 600 420V440H0Z" ${white(0.2)}/>` +
    `<path d="M70 500H330M250 550H540M120 600H420" ${line(14, 0.4)}/>`,
  spotlight:
    `<path d="M300 90 40 620H560Z" ${white(0.16)}/><path d="M300 90 170 620H430Z" ${white(0.18)}/><circle cx="300" cy="120" r="46" ${white(0.9)}/>`,
  space:
    `<circle cx="300" cy="300" r="120" ${white(0.85)}/><ellipse cx="300" cy="300" rx="230" ry="58" transform="rotate(-18 300 300)" ${line(16, 0.45)}/>` +
    dots([[80, 120, 6], [500, 100, 8], [540, 440, 6], [120, 500, 8], [420, 540, 5], [200, 70, 5]], 0.7),
  horror:
    `<circle cx="300" cy="260" r="130" ${white(0.85)}/><path d="M60 700V330L20 270M60 420 120 340M540 700V300L580 230M540 430 470 350M540 520 590 460" ` +
    'fill="none" stroke="#000" stroke-width="20" stroke-linecap="round" opacity=".35"/>',
  love: `<circle cx="235" cy="290" r="130" ${white(0.5)}/><circle cx="365" cy="290" r="130" ${white(0.5)}/>`,
  blinds:
    [130, 210, 290, 370, 450, 530].map((y) => `<path d="M60 ${y} 540 ${y - 50}V${y - 14}L60 ${y + 36}Z" ${white(0.22)}/>`).join('') +
    '<circle cx="330" cy="300" r="82" fill="#000" opacity=".3"/><path d="M190 640C190 460 260 400 330 400S470 460 470 640Z" fill="#000" opacity=".3"/>',
  confetti:
    dots([[120, 160, 26], [300, 110, 16], [470, 190, 34], [210, 300, 44], [400, 330, 22], [110, 430, 18], [330, 470, 30], [510, 450, 16]], 0.7) +
    `<path d="M60 280 100 250M430 90 470 60M260 210 310 190M480 300 530 320M180 520 230 540M400 420 440 390" ${line(14, 0.45)}/>`,
  desert:
    `<circle cx="300" cy="300" r="120" ${white(0.85)}/><path d="M0 440C150 370 260 470 380 420S540 380 600 410V900H0Z" ${white(0.2)}/>` +
    '<path d="M0 540C140 480 300 590 600 500V900H0Z" fill="#000" opacity=".22"/>',
  castle:
    `<circle cx="450" cy="160" r="46" ${white(0.85)}/>` +
    `<path d="M140 560V300L190 220 240 300V360H260V240L300 150 340 240V360H360V300L410 220 460 300V560Z" ${white(0.32)}/>`,
  keyhole: `<circle cx="300" cy="250" r="96" ${white(0.85)}/><path d="M262 310 220 560H380L338 310Z" ${white(0.85)}/>`,
  music: `<path d="M90 300V340M150 230V410M210 270V370M270 150V490M330 220V420M390 180V460M450 260V380M510 300V340" ${line(28, 0.75)}/>`,
  screen:
    `<rect x="90" y="150" width="420" height="270" rx="36" ${white(0.2)}/><rect x="120" y="180" width="360" height="210" rx="20" ${white(0.75)}/>` +
    `<path d="M230 470H370" ${line(18, 0.5)}/>`,
  plate: `${plate}<circle cx="300" cy="290" r="96" fill="#000" opacity=".08"/>`,
  bowl:
    `<path d="M110 300H490C490 440 400 510 300 510S110 440 110 300Z" ${white(0.85)}/><path d="M330 260 500 90M380 260 540 130" ${line(16, 0.6)}/>` +
    `<path d="M190 230C160 190 220 170 190 120M260 230C230 190 290 170 260 120" ${line(12, 0.4)}/>`,
  pizza:
    `<path d="M130 200C240 140 360 140 470 200L300 540Z" ${white(0.85)}/><path d="M118 180C240 110 360 110 482 180" ${line(30, 0.5)}/>` +
    '<g fill="#000" opacity=".18"><circle cx="250" cy="250" r="28"/><circle cx="350" cy="270" r="28"/><circle cx="296" cy="370" r="26"/></g>',
  beer:
    `<rect x="180" y="210" width="200" height="300" rx="26" ${white(0.7)}/><path d="M380 270H430Q470 270 470 310V390Q470 430 430 430H380" ${line(26, 0.6)}/>` +
    dots([[200, 200, 38], [260, 176, 46], [326, 184, 42], [370, 210, 30]], 0.95) +
    '<path d="M235 290V450M280 290V450M325 290V450" stroke="#000" stroke-width="12" stroke-linecap="round" opacity=".12"/>',
  sushi:
    [[190, 220], [390, 220], [290, 400]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="86" fill="#000" opacity=".35"/><circle cx="${x}" cy="${y}" r="70" ${white(0.9)}/><circle cx="${x}" cy="${y}" r="26" fill="#000" opacity=".2"/>`)
      .join(''),
  burger:
    `<path d="M140 290C140 180 220 140 300 140S460 180 460 290Z" ${white(0.85)}/><path d="M130 335C170 305 190 365 230 335S290 365 330 335 390 365 430 335 460 330 470 335" ${line(22, 0.55)}/>` +
    `<rect x="140" y="370" width="320" height="44" rx="22" fill="#000" opacity=".28"/><path d="M140 440H460V460Q460 500 420 500H180Q140 500 140 460Z" ${white(0.85)}/>`,
  wine:
    `<path d="M210 130H390C400 260 370 330 300 330S200 260 210 130Z" ${white(0.35)}/><path d="M207 210H393C388 290 360 330 300 330S212 290 207 210Z" ${white(0.85)}/>` +
    `<path d="M300 330V500M230 510H370" ${line(18, 0.7)}/>`,
};
type Motif = keyof typeof motifs;

const genres: [RegExp, Motif][] = [
  [/horror/i, 'horror'], [/sci/i, 'space'], [/western|war|adventure/i, 'desert'], [/fantasy|animation|family/i, 'castle'],
  [/music/i, 'music'], [/romance/i, 'love'], [/myster/i, 'keyhole'], [/crime|thriller/i, 'blinds'], [/comedy/i, 'confetti'],
];
const kitchens: [RegExp, Motif][] = [
  [/sushi/i, 'sushi'], [/burger/i, 'burger'], [/pizza|italian/i, 'pizza'], [/bavarian|german|beer/i, 'beer'],
  [/ramen|japan|vietnam|chin|korea|thai|asia|malay|soup|noodle/i, 'bowl'], [/french|spanish|greek|portug|georgian|mediterranean/i, 'wine'],
];
const pick = (rules: [RegExp, Motif][], words: string[] = [], otherwise: Motif) =>
  rules.find(([rule]) => words.some((word) => rule.test(word)))?.[1] ?? otherwise;

function motifOf({ category, categoryData: data }: SwipeItem): Motif {
  if (isMovieData(data)) return pick(genres, data.genres, 'spotlight');
  if (isTVData(data)) return pick(genres, data.genres, 'screen');
  if (isRestaurantData(data)) return pick(kitchens, data.cuisine, 'plate');
  if (isHikeData(data)) return /lake/i.test(data.scenery) ? 'lake' : 'mountains';
  return ({ hikes: 'mountains', movies: 'spotlight', tv: 'screen', restaurants: 'plate' } as const)[category];
}

export function poster(item: SwipeItem): string {
  const sum = [...item.name].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const [light, dark] = palettes[sum % palettes.length];
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x2=".4" y2="1">` +
      `<stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>` +
      `<rect width="600" height="900" fill="url(#g)"/>${motifs[motifOf(item)]}</svg>`
  )}`;
}

/** For cards without a picture of their own, or one that cannot be loaded. */
export const orPoster = (item: SwipeItem) => ({
  src: item.image || poster(item),
  onError: (event: { currentTarget: HTMLImageElement }) => {
    const drawn = poster(item);
    if (event.currentTarget.src !== drawn) event.currentTarget.src = drawn;
  },
});
