import { describe, expect, it } from 'vitest';
import { parseText } from './textParser';

describe('quick add parser', () => {
  it('reads a restaurant from key: value text', () => {
    const result = parseText('NAME: Noodle Harbour\nCUISINE: Japanese, Ramen\nPRICE_RANGE: €€\nADDRESS: 1 Demo Street', 'restaurants');
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ restaurantName: 'Noodle Harbour', cuisine: ['Japanese', 'Ramen'], priceRange: '€€' });
  });

  it('refuses text without a name', () => {
    expect(parseText('CUISINE: Ramen', 'restaurants').success).toBe(false);
  });
});
