import { describe, expect, it } from 'vitest';
import { applyFilters, filterGroups } from '../lib/filters';
import { poster } from '../lib/poster';
import { CATEGORIES, isHikeData, isMovieData, isRestaurantData, isTVData } from '../types/categories';
import { catalogue, shuffled } from '../wifi/catalogue';

const isOwnKind = { hikes: isHikeData, movies: isMovieData, tv: isTVData, restaurants: isRestaurantData };

describe('the cards', () => {
  it('have their own id, a text and the facts of their category', () => {
    expect(new Set(catalogue.map((card) => card.id)).size).toBe(catalogue.length);
    for (const card of catalogue) {
      expect(card.name && card.description, card.id).toBeTruthy();
      expect(isOwnKind[card.category](card.categoryData), card.id).toBe(true);
    }
  });

  it('never repeat a name within a category', () => {
    const names = catalogue.map((card) => `${card.category} ${card.name.toLowerCase()}`);
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });

  it('have sensible numbers', () => {
    for (const { id, categoryData: data } of catalogue) {
      if (isHikeData(data)) {
        expect(data.lengthKm, id).toBeGreaterThan(1);
        expect(data.lengthKm / data.durationHours, id).toBeLessThan(6);
      } else if (isMovieData(data)) {
        expect(data.runtime, id).toBeGreaterThan(75);
        expect(data.runtime, id).toBeLessThan(240);
      } else if (isTVData(data)) {
        expect(data.episodes, id).toBeGreaterThanOrEqual(data.seasons);
      }
    }
  });

  it('name the author of every photo from Wikimedia', () => {
    for (const card of catalogue.filter(({ photo }) => photo.includes('wikimedia'))) {
      expect(card.credits?.some(({ text, url }) => /^Photo: .+, .+/.test(text) && url), card.id).toBe(true);
    }
  });

  it('are found by every filter that is offered', () => {
    for (const { id: category } of CATEGORIES) {
      const cards = catalogue.filter((card) => card.category === category);
      for (const group of filterGroups(category, cards)) {
        for (const option of group.options) {
          expect(applyFilters(category, cards, { [group.id]: [option.id] }).length, `${group.id} ${option.id}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('a room', () => {
  it('has the same order on every phone, and another one next time', () => {
    const order = (room: string) => shuffled(room).map((card) => card.id);
    expect(order('ABC123')).toEqual(order('ABC123'));
    expect(order('ABC123')).not.toEqual(order('XYZ789'));
    expect([...order('ABC123')].sort()).toEqual(catalogue.map((card) => card.id).sort());
  });
});

it('draws a picture for every card', () => {
  for (const card of catalogue) expect(decodeURIComponent(poster(card)), card.id).not.toMatch(/undefined|NaN/);
});
