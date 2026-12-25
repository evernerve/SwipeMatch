import { Clapperboard, Mountain, Tv, UtensilsCrossed, LucideProps } from 'lucide-react';
import { CategoryType } from '../types/categories';

const icons = { hikes: Mountain, movies: Clapperboard, tv: Tv, restaurants: UtensilsCrossed };

export default function CategoryIcon({ category, ...props }: { category: CategoryType } & LucideProps) {
  const Icon = icons[category];
  return <Icon size={18} strokeWidth={2.2} {...props} />;
}
