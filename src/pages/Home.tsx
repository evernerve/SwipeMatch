import { useState, useEffect, useRef } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { getUnswipedCategoryItems, recordCategorySwipe } from '../lib/firestoreHelpers';
import { applyFilters, countOf, Filters, Selection } from '../lib/filters';
import { SwipeItem } from '../types/categories';
import { auth } from '../lib/firebase';
import { useCategory } from '../context/CategoryContext';
import CategorySelector from '../components/CategorySelector';
import AddItemModal from '../components/AddItemModal';
import Deck from '../components/Deck';
import FilterButton from '../components/FilterButton';
import { SwipeDirection } from '../components/SwipeCard';
import Toast from '../components/Toast';

export default function Home() {
  const { activeCategory } = useCategory();
  const [items, setItems] = useState<SwipeItem[]>([]);
  const [filters, setFilters] = useState<Filters>({});
  const remaining = useRef<SwipeItem[]>([]); // not swiped yet, before filtering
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
      remaining.current = unswipedItems;
      deal(filters[activeCategory]);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  const deal = (selection?: Selection) => {
    const cards = applyFilters(activeCategory, remaining.current, selection);
    setItems(cards);
    setCurrentIndex(cards.length - 1);
  };

  const changeFilter = (selection: Selection) => {
    setFilters((all) => ({ ...all, [activeCategory]: selection }));
    deal(selection);
  };

  const filtered = countOf(filters[activeCategory]) > 0;

  const swiped = async (direction: SwipeDirection, item: SwipeItem, index: number) => {
    // Move on as soon as the card is thrown, so a quick next tap is not lost
    setCurrentIndex(index - 1);
    remaining.current = remaining.current.filter(({ id }) => id !== item.id);

    if (!auth.currentUser) return;

    const liked = direction === 'right';
    
    try {
      await recordCategorySwipe(auth.currentUser.uid, item.id, activeCategory, liked);
    } catch (error) {
      console.error('Error recording swipe:', error);
    }
  };

  return (
    <main className="flex flex-1 flex-col overflow-x-clip">
      <CategorySelector />

      <Deck
        items={items}
        index={currentIndex}
        loading={loading}
        onSwipe={swiped}
        emptyTitle={filtered ? 'No more cards here' : undefined}
        empty={filtered ? (
          <>
            <p className="mb-6 mt-2 max-w-[260px] text-gray-500">You've seen everything that fits your filters.</p>
            <button onClick={() => changeFilter({})} className="btn-secondary">Clear filters</button>
          </>
        ) : (
          <>
            <p className="mb-6 mt-2 max-w-[260px] text-gray-500">Check your matches, try another category or add something new.</p>
            <button onClick={loadItems} className="btn-secondary">
              <RotateCcw size={17} strokeWidth={2.4} /> Reload
            </button>
          </>
        )}
      >
        <FilterButton key={activeCategory} category={activeCategory} items={remaining.current} selection={filters[activeCategory]} onChange={changeFilter} />
        <button
          onClick={() => setShowAddModal(true)}
          title="Add your own"
          aria-label="Add new item to this category"
          className="grid h-12 w-12 place-items-center rounded-full bg-white text-gray-500 shadow-card transition active:scale-90"
        >
          <Plus size={22} strokeWidth={2.4} />
        </button>
      </Deck>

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
