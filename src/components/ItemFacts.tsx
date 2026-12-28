import { Calendar, Clock, Film, Footprints, Layers, MapPin, Mountain, Star, TrendingUp, Wallet, LucideIcon } from 'lucide-react';
import { SwipeItem, isHikeData, isMovieData, isTVData, isRestaurantData } from '../types/categories';

type Fact = [LucideIcon, string];

const present = (facts: (Fact | false)[]) => facts.filter(Boolean) as Fact[];

/** The few facts worth seeing before you decide. */
function factsFor(item: SwipeItem): Fact[] {
  const data = item.categoryData;
  if (isHikeData(data)) {
    return [
      [Footprints, `${data.lengthKm} km`],
      [Clock, `${data.durationHours} h`],
      [TrendingUp, `${data.elevationGainM} m`],
      [Mountain, data.difficulty.charAt(0).toUpperCase() + data.difficulty.slice(1)],
    ];
  }
  if (isMovieData(data)) {
    return present([
      data.rating > 0 && [Star, data.rating.toFixed(1)],
      [Calendar, String(data.year)],
      [Clock, `${data.runtime} min`],
    ]);
  }
  if (isTVData(data)) {
    return present([
      data.rating > 0 && [Star, data.rating.toFixed(1)],
      [Layers, `${data.seasons} ${data.seasons === 1 ? 'season' : 'seasons'}`],
      [Film, data.network],
    ]);
  }
  if (isRestaurantData(data)) {
    return present([
      data.rating > 0 && [Star, data.rating.toFixed(1)],
      !!data.priceRange && [Wallet, data.priceRange],
      [MapPin, data.location],
    ]);
  }
  return [];
}

export function tagsFor(item: SwipeItem): string[] {
  const data = item.categoryData;
  if (isHikeData(data)) return [data.scenery, data.pathType].filter(Boolean);
  if (isMovieData(data) || isTVData(data)) return (data.genres || []).slice(0, 3);
  if (isRestaurantData(data)) return (data.cuisine || []).slice(0, 3);
  return [];
}

export default function ItemFacts({ item, className = '' }: { item: SwipeItem; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-3.5 gap-y-1 font-medium ${className}`}>
      {factsFor(item).map(([Icon, text]) => (
        <span key={text} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Icon size={15} strokeWidth={2.2} className="opacity-70" />
          {text}
        </span>
      ))}
    </div>
  );
}
