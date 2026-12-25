/**
 * Card component for displaying user contributions in grid view
 */

import { Pencil, Trash2 } from 'lucide-react';
import { SwipeItem } from '../types/categories';
import CategoryIcon from './CategoryIcon';
import ItemFacts from './ItemFacts';

interface ContributionCardProps {
  item: SwipeItem;
  onEdit: (item: SwipeItem) => void;
  onDelete: (item: SwipeItem) => void;
}

export default function ContributionCard({ item, onEdit, onDelete }: ContributionCardProps) {
  // Check if item has valid data
  if (!item || !item.name || !item.category) {
    console.warn('Invalid item data:', item);
    return null;
  }

  return (
    <article className="panel">
      <div className="relative h-44 bg-gray-200">
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
        <span className="absolute left-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white shadow-card">
          <CategoryIcon category={item.category} size={17} />
        </span>
        {!item.categoryData && (
          <span className="absolute right-4 top-4 rounded-full bg-coral-500 px-3 py-1 text-[13px] font-semibold text-white">Incomplete</span>
        )}
      </div>
      <div className="p-5">
        <h3 className="truncate text-[19px] font-bold tracking-[-0.02em]">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-[15px] leading-snug text-gray-500">{item.description || 'No description provided'}</p>
        <ItemFacts item={item} className="mt-3 text-[13px] text-gray-600" />
        <div className="mt-4 flex gap-2">
          <button onClick={() => onEdit(item)} className="btn-secondary flex-1 px-3 py-2.5 text-[15px]">
            <Pencil size={16} /> Edit
          </button>
          <button onClick={() => onDelete(item)} className="btn-secondary flex-1 px-3 py-2.5 text-[15px] text-coral-700">
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </div>
    </article>
  );
}
