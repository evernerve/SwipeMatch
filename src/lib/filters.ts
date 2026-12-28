import { CategoryType, SwipeItem, isHikeData, isMovieData, isRestaurantData, isTVData } from '../types/categories';

/** Chosen options per group, for example { difficulty: ['easy'], transport: ['60'] } */
export type Selection = Record<string, string[]>;
export type Filters = Partial<Record<CategoryType, Selection>>;

interface Option {
  id: string;
  label: string;
  test: (item: SwipeItem) => boolean;
}

export interface FilterGroup {
  id: string;
  label: string;
  options: Option[];
}

const hike = (item: SwipeItem) => (isHikeData(item.categoryData) ? item.categoryData : null);
const film = (item: SwipeItem) => (isMovieData(item.categoryData) ? item.categoryData : null);
const series = (item: SwipeItem) => (isTVData(item.categoryData) ? item.categoryData : null);
const place = (item: SwipeItem) => (isRestaurantData(item.categoryData) ? item.categoryData : null);

const between = (value: number | undefined, from: number, to: number) => !!value && value >= from && value < to;
const genresOf = (item: SwipeItem) => (film(item) ?? series(item))?.genres ?? [];
const cuisinesOf = (item: SwipeItem) => place(item)?.cuisine ?? [];
const offers = (item: SwipeItem, diet: RegExp) => !!place(item)?.dietaryOptions?.some((text) => diet.test(text) && !/limited/i.test(text));

/** The values these cards really have, most common first. */
function common(items: SwipeItem[], valuesOf: (item: SwipeItem) => string[]): Option[] {
  const counts = new Map<string, number>();
  for (const value of items.flatMap(valuesOf)) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value]) => ({ id: value, label: value, test: (item) => valuesOf(item).includes(value) }));
}

const groups: Record<CategoryType, (items: SwipeItem[]) => FilterGroup[]> = {
  hikes: () => [
    {
      id: 'difficulty',
      label: 'Difficulty',
      options: [
        { id: 'easy', label: 'Easy', test: (i) => hike(i)?.difficulty === 'easy' },
        { id: 'moderate', label: 'Moderate', test: (i) => hike(i)?.difficulty === 'moderate' },
        { id: 'difficult', label: 'Difficult', test: (i) => hike(i)?.difficulty === 'difficult' },
      ],
    },
    {
      id: 'length',
      label: 'Length',
      options: [
        { id: 'short', label: 'Under 10 km', test: (i) => between(hike(i)?.lengthKm, 0, 10) },
        { id: 'medium', label: '10 to 15 km', test: (i) => between(hike(i)?.lengthKm, 10, 15) },
        { id: 'long', label: '15 km or more', test: (i) => between(hike(i)?.lengthKm, 15, Infinity) },
      ],
    },
    {
      id: 'distance',
      label: 'From Munich',
      options: [
        { id: 'near', label: 'Under 50 km', test: (i) => between(hike(i)?.distanceFromMunichKm, 0, 50) },
        { id: 'middle', label: '50 to 80 km', test: (i) => between(hike(i)?.distanceFromMunichKm, 50, 80) },
        { id: 'far', label: '80 km or more', test: (i) => between(hike(i)?.distanceFromMunichKm, 80, Infinity) },
      ],
    },
  ],
  movies: (items) => [
    { id: 'genre', label: 'Genre', options: common(items, genresOf) },
    {
      id: 'runtime',
      label: 'Length',
      options: [
        { id: 'short', label: 'Under 1 h 45', test: (i) => between(film(i)?.runtime, 0, 105) },
        { id: 'medium', label: '1 h 45 to 2 h 15', test: (i) => between(film(i)?.runtime, 105, 136) },
        { id: 'long', label: 'Longer', test: (i) => between(film(i)?.runtime, 136, Infinity) },
      ],
    },
    {
      id: 'year',
      label: 'From',
      options: [
        { id: 'new', label: '2010 or later', test: (i) => between(film(i)?.year, 2010, Infinity) },
        { id: 'recent', label: '1990 to 2009', test: (i) => between(film(i)?.year, 1990, 2010) },
        { id: 'classic', label: 'Before 1990', test: (i) => between(film(i)?.year, 0, 1990) },
      ],
    },
  ],
  tv: (items) => [
    { id: 'genre', label: 'Genre', options: common(items, genresOf) },
    {
      id: 'seasons',
      label: 'Seasons',
      options: [
        { id: 'one', label: 'Just one', test: (i) => series(i)?.seasons === 1 },
        { id: 'few', label: '2 to 4', test: (i) => between(series(i)?.seasons, 2, 5) },
        { id: 'many', label: '5 or more', test: (i) => between(series(i)?.seasons, 5, Infinity) },
      ],
    },
  ],
  restaurants: (items) => [
    { id: 'cuisine', label: 'Cuisine', options: common(items, cuisinesOf) },
    {
      id: 'diet',
      label: 'Has options for',
      options: [
        { id: 'vegetarian', label: 'Vegetarians', test: (i) => offers(i, /vegetarian|vegan/i) },
        { id: 'vegan', label: 'Vegans', test: (i) => offers(i, /vegan/i) },
        { id: 'gluten', label: 'Gluten-free', test: (i) => offers(i, /gluten/i) },
      ],
    },
    {
      id: 'price',
      label: 'Price',
      options: ['€', '€€', '€€€', '€€€€'].map((price) => ({ id: price, label: price, test: (i) => place(i)?.priceRange === price })),
    },
  ],
};

export const countOf = (selection: Selection = {}) => Object.values(selection).reduce((sum, ids) => sum + ids.length, 0);

/** The options worth offering for these cards. A chosen option stays, so it can always be removed. */
export function filterGroups(category: CategoryType, items: SwipeItem[], selection: Selection = {}): FilterGroup[] {
  return groups[category](items)
    .map((group) => {
      const chosen = selection[group.id] ?? [];
      const useful = group.options.filter((option) => chosen.includes(option.id) || items.some(option.test));
      const gone = chosen
        .filter((id) => !useful.some((option) => option.id === id))
        .map((id) => ({ id, label: id, test: () => false }));
      return { ...group, options: [...useful.slice(0, 14), ...useful.slice(14).filter((option) => chosen.includes(option.id)), ...gone] };
    })
    .filter((group) => {
      // A filter for something most cards do not tell would only hide them
      const known = items.filter((item) => group.options.some((option) => option.test(item))).length;
      return (group.options.length > 1 && known * 2 >= items.length) || selection[group.id]?.length;
    });
}

/** One of the chosen options in every group has to fit. Nothing chosen in a group means anything goes. */
export function applyFilters<T extends SwipeItem>(category: CategoryType, items: T[], selection: Selection = {}): T[] {
  const active = groups[category](items).filter((group) => selection[group.id]?.length);
  const missing = Object.entries(selection).some(([id, ids]) => ids.length && !active.some((group) => group.id === id));
  if (missing) return [];
  return items.filter((item) =>
    active.every((group) => group.options.some((option) => selection[group.id].includes(option.id) && option.test(item)))
  );
}
