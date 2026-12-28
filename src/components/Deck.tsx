import { ReactNode, useRef } from 'react';
import { Heart, X } from 'lucide-react';
import { SwipeItem } from '../types/categories';
import CategoryCard from './CategoryCard';
import SwipeCard, { SwipeCardHandle, SwipeDirection } from './SwipeCard';

interface DeckProps {
  items: SwipeItem[];
  /** The card on top. The deck counts down to -1. */
  index: number;
  loading?: boolean;
  onSwipe: (direction: SwipeDirection, item: SwipeItem, index: number) => void;
  emptyTitle?: string;
  /** Shown under the title when no cards are left */
  empty: ReactNode;
  /** Extra buttons between Pass and Like */
  children?: ReactNode;
}

export default function Deck({ items, index: currentIndex, loading = false, onSwipe, emptyTitle = "That's everything", empty, children }: DeckProps) {
  const topCard = useRef<SwipeCardHandle>(null);
  const canSwipe = currentIndex >= 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-2.5 sm:pt-6">
      <div className="relative min-h-[430px] flex-1 select-none sm:max-h-[640px]">
        {loading ? (
          <div className="absolute inset-0 animate-pulse rounded-[32px] bg-gray-200" />
        ) : (
          <>
            {!canSwipe && (
              <div className="animate-rise absolute inset-0 flex flex-col items-center justify-center text-center">
                <h2 className="text-[28px] font-bold tracking-[-0.03em]">{emptyTitle}</h2>
                {empty}
              </div>
            )}
            {items.map((item, index) => {
              // The top card, the two behind it, and the one that is still flying out
              if (index < currentIndex - 2 || index > currentIndex + 1) return null;
              return (
                <SwipeCard
                  key={item.id}
                  ref={index === currentIndex ? topCard : undefined}
                  depth={currentIndex - index}
                  onSwipe={(direction) => onSwipe(direction, item, index)}
                >
                  <CategoryCard item={item} />
                </SwipeCard>
              );
            })}
          </>
        )}
      </div>

      <div className="flex items-center justify-center gap-4 pb-4 pt-9">
        <button
          onClick={() => topCard.current?.swipe('left')}
          disabled={!canSwipe}
          title="Pass"
          aria-label="Pass"
          className="grid h-16 w-16 place-items-center rounded-full bg-white text-ink shadow-card transition active:scale-90 disabled:opacity-40"
        >
          <X size={28} strokeWidth={2.6} />
        </button>
        {children}
        <button
          onClick={() => topCard.current?.swipe('right')}
          disabled={!canSwipe}
          title="Like"
          aria-label="Like"
          className="grid h-16 w-16 place-items-center rounded-full bg-primary-500 text-white shadow-[0_10px_24px_-8px_#1DB870] transition active:scale-90 disabled:opacity-40 disabled:shadow-none"
        >
          <Heart size={28} strokeWidth={2.4} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
