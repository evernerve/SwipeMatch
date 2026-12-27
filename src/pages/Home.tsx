import { useState, useEffect } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { getUnswipedCategoryItems, recordCategorySwipe } from '../lib/firestoreHelpers';
import { SwipeItem } from '../types/categories';
import { auth } from '../lib/firebase';
import { useCategory } from '../context/CategoryContext';
import CategorySelector from '../components/CategorySelector';
import AddItemModal from '../components/AddItemModal';
import Deck from '../components/Deck';
import { SwipeDirection } from '../components/SwipeCard';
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

  return (
    <main className="flex flex-1 flex-col overflow-x-clip">
      <CategorySelector />

      <Deck
        items={items}
        index={currentIndex}
        loading={loading}
        onSwipe={swiped}
        empty={
          <>
            <p className="mb-6 mt-2 max-w-[260px] text-gray-500">Check your matches, try another category or add something new.</p>
            <button onClick={loadItems} className="btn-secondary">
              <RotateCcw size={17} strokeWidth={2.4} /> Reload
            </button>
          </>
        }
      >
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
