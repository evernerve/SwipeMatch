import { describe, expect, it } from 'vitest';
import { hikes } from '../data/hikes';
import { restaurants } from '../data/restaurants';
import { SwipeItem } from '../types/categories';
import { applyFilters, countOf, filterGroups } from './filters';

const trails = hikes.map(({ id, name, image, description, ...categoryData }) => ({ id, name, image, description, category: 'hikes', categoryData }) as SwipeItem);
const places = restaurants.map((item) => ({ ...item, id: item.name }));

describe('filters', () => {
  it('keeps everything when nothing is chosen', () => {
    expect(applyFilters('hikes', trails, {})).toHaveLength(trails.length);
    expect(applyFilters('hikes', trails, { difficulty: [] })).toHaveLength(trails.length);
  });

  it('adds up options inside a group and narrows across groups', () => {
    const easy = applyFilters('hikes', trails, { difficulty: ['easy'] });
    const both = applyFilters('hikes', trails, { difficulty: ['easy', 'moderate'] });
    const easyAndShort = applyFilters('hikes', trails, { difficulty: ['easy'], length: ['short'] });
    expect(both.length).toBeGreaterThan(easy.length);
    expect(easyAndShort.length).toBeLessThan(easy.length);
    expect(easyAndShort.length).toBeGreaterThan(0);
  });

  it('does not count "limited vegetarian options" as vegetarian', () => {
    const names = applyFilters('restaurants', places, { diet: ['vegetarian'] }).map((item) => item.name);
    const limited = restaurants.filter((r) => (r.categoryData as { dietaryOptions: string[] }).dietaryOptions.join().includes('Limited'));
    expect(limited.length).toBeGreaterThan(0);
    for (const { name } of limited) expect(names).not.toContain(name);
  });

  it('only offers options that some card has, but keeps a chosen one', () => {
    const easyOnly = trails.filter((item) => 'difficulty' in item.categoryData && item.categoryData.difficulty === 'easy');
    const ids = (selection = {}) => filterGroups('hikes', easyOnly, selection).find((g) => g.id === 'difficulty')?.options.map((o) => o.id);
    expect(ids()).toBeUndefined();
    expect(ids({ difficulty: ['difficult'] })).toEqual(['easy', 'difficult']);
  });

  it('finds nothing for a cuisine no card has', () => {
    expect(applyFilters('restaurants', places, { cuisine: ['Martian'] })).toEqual([]);
    expect(countOf({ cuisine: ['Martian'], price: ['€', '€€'] })).toBe(3);
  });
});
