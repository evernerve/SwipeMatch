import { useState, useEffect, useRef } from 'react';
import { Heart, Plus, RotateCcw, X } from 'lucide-react';
import { getUnswipedCategoryItems, recordCategorySwipe } from '../lib/firestoreHelpers';
import { SwipeItem } from '../types/categories';
import { auth } from '../lib/firebase';
import { useCategory } from '../context/CategoryContext';
import CategoryCard from '../components/CategoryCard';
import CategorySelector from '../components/CategorySelector';
import AddItemModal from '../components/AddItemModal';
import SwipeCard, { SwipeCardHandle, SwipeDirection } from '../components/SwipeCard';
import Toast from '../components/Toast';

export default function Home() {
  const { activeCategory } = useCategory();
  const [items, setItems] = useState<SwipeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    loadItems();
  }, [activeCategory]); // Reload when category changes

  const loadItems = async () => {
    setLoading(true);
    try {
      if (!auth.currentUser) return;
      const unswipedItems = await getUnswipedCategoryItems(auth.currentUser.uid, activeCategory);
      setItems(unswipedItems);
      setCurrentIndex(unswipedItems.length - 1);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  const swiped = async (direction: SwipeDirection, item: SwipeItem, index: number) => {
    // Move on as soon as the card is thrown, so a quick next tap is not lost
    setCurrentIndex(index - 1);

    if (!auth.currentUser) return;

    const liked = direction === 'right';
    
    try {
      await recordCategorySwipe(auth.currentUser.uid, item.id, activeCategory, liked);
    } catch (error) {
      console.error('Error recording swipe:', error);
    }
  };

  const topCard = useRef<SwipeCardHandle>(null);
  const canSwipe = currentIndex >= 0;

  return (
    <main className="flex flex-1 flex-col overflow-x-clip">
      <CategorySelector />

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-2.5 sm:pt-6">
        <div className="relative min-h-[430px] flex-1 select-none sm:max-h-[640px]">
          {loading ? (
            <div className="absolute inset-0 animate-pulse rounded-[32px] bg-gray-200" />
          ) : (
            <>
              {!canSwipe && (
                <div className="animate-rise absolute inset-0 flex flex-col items-center justify-center text-center">
                  <h2 className="text-[28px] font-bold tracking-[-0.03em]">That's everything</h2>
                  <p className="mb-6 mt-2 max-w-[260px] text-gray-500">Check your matches, try another category or add something new.</p>
                  <button onClick={loadItems} className="btn-secondary">
                    <RotateCcw size={17} strokeWidth={2.4} /> Reload
                  </button>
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
                    onSwipe={(direction) => swiped(direction, item, index)}
                  >
                    <CategoryCard item={item} />
                  </SwipeCard>
                );
              })}
            </>
          )}
        </div>

        <div className="flex items-center justify-center gap-5 pb-4 pt-9">
          <button
            onClick={() => topCard.current?.swipe('left')}
            disabled={!canSwipe}
            title="Pass"
            aria-label="Pass"
            className="grid h-16 w-16 place-items-center rounded-full bg-white text-ink shadow-card transition active:scale-90 disabled:opacity-40"
          >
            <X size={28} strokeWidth={2.6} />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            title="Add your own"
            aria-label="Add new item to this category"
            className="grid h-12 w-12 place-items-center rounded-full bg-white text-gray-500 shadow-card transition active:scale-90"
          >
            <Plus size={22} strokeWidth={2.4} />
          </button>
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

      <AddItemModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        activeCategory={activeCategory}
        onSuccess={() => {
          setToastMessage('Your card has been added');
          setShowToast(true);
          loadItems(); // Reload items to show the new one
        }}
      />

      <Toast
        isOpen={showToast}
        message={toastMessage}
        type="success"
        onClose={() => setShowToast(false)}
      />
    </main>
  );
}
