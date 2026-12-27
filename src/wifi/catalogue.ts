import { hikes } from '../data/hikes';
import { movies } from '../data/movies';
import { restaurants } from '../data/restaurants';
import { tvShows } from '../data/tv';
import { CategoryType, SwipeItem } from '../types/categories';

// Pictures that need no internet: drawn from the category and the name.
const palettes = [
  ['#0E8A53', '#0A2E2A'], ['#FF6B57', '#4A1638'], ['#F2A541', '#6B2A1A'],
  ['#3E7BFA', '#141B4D'], ['#8E5BEF', '#241046'], ['#17A2A2', '#0B2540'],
];

const motifs: Record<CategoryType, string> = {
  hikes:
    '<circle cx="430" cy="210" r="62" fill="#fff" opacity=".85"/>' +
    '<path d="M0 520 150 330 250 450 390 270 600 540V900H0Z" fill="#fff" opacity=".16"/>' +
    '<path d="M0 620 190 470 330 600 460 500 600 640V900H0Z" fill="#000" opacity=".22"/>',
  movies:
    '<path d="M300 90 40 620H560Z" fill="#fff" opacity=".16"/><path d="M300 90 170 620H430Z" fill="#fff" opacity=".18"/>' +
    '<circle cx="300" cy="120" r="46" fill="#fff" opacity=".9"/>',
  tv:
    '<rect x="90" y="150" width="420" height="270" rx="36" fill="#fff" opacity=".2"/>' +
    '<rect x="120" y="180" width="360" height="210" rx="20" fill="#fff" opacity=".75"/>' +
    '<path d="M230 470H370" stroke="#fff" stroke-width="18" stroke-linecap="round" opacity=".5"/>',
  restaurants:
    '<circle cx="300" cy="290" r="190" fill="#fff" opacity=".18"/><circle cx="300" cy="290" r="140" fill="#fff" opacity=".85"/>' +
    '<circle cx="300" cy="290" r="96" fill="#000" opacity=".08"/>',
};

function poster(category: CategoryType, id: string) {
  const [light, dark] = palettes[[...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % palettes.length];
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x2=".4" y2="1">` +
      `<stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>` +
      `<rect width="600" height="900" fill="url(#g)"/>${motifs[category]}</svg>`
  )}`;
}

export interface RoomItem extends SwipeItem {
  /** The online picture, for rooms that do have internet */
  photo: string;
}

const withPoster = (item: SwipeItem): RoomItem => ({ ...item, photo: item.image, image: poster(item.category, item.id) });
const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const catalogue: RoomItem[] = [
  ...hikes.map(({ id, name, image, description, ...categoryData }) => ({ id, name, image, description, categoryData, category: 'hikes' as const })),
  ...[...movies, ...tvShows, ...restaurants].map((item) => ({ ...item, id: `${item.category}-${idOf(item.name)}` })),
].map(withPoster);
