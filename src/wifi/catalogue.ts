import { hikes } from '../data/hikes';
import { movies } from '../data/movies';
import { restaurants } from '../data/restaurants';
import { tvShows } from '../data/tv';
import { poster } from '../lib/poster';
import { SwipeItem } from '../types/categories';

export interface RoomItem extends SwipeItem {
  /** The online picture, for rooms that do have internet */
  photo: string;
}

const withPoster = (item: SwipeItem): RoomItem => ({ ...item, photo: item.image, image: poster(item) });
const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const catalogue: RoomItem[] = [
  ...hikes.map(({ id, name, image, description, credits, ...categoryData }) => ({ id, name, image, description, credits, categoryData, category: 'hikes' as const })),
  ...[...movies, ...tvShows, ...restaurants].map((item) => ({ ...item, id: `${item.category}-${idOf(item.name)}` })),
].map(withPoster);

/** Its own order for every room, and the same one on every phone in it. */
export function shuffled(room: string): RoomItem[] {
  const place = (id: string) => {
    let hash = 2166136261;
    for (const letter of room + id) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    return (hash ^ (hash >>> 13)) >>> 0;
  };
  return [...catalogue].sort((a, b) => place(a.id) - place(b.id));
}
