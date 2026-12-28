import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, X } from 'lucide-react';
import { orPoster } from '../lib/poster';
import { auth, db } from '../lib/firebase';
import { collection, getDocs, doc, deleteDoc, query, where } from 'firebase/firestore';
import { getItem } from '../lib/firestoreHelpers';
import { useCategory } from '../context/CategoryContext';
import { SwipeItem, CategoryType } from '../types/categories';
import CategorySelector from '../components/CategorySelector';
import ConfirmModal from '../components/ConfirmModal';
import ItemFacts from '../components/ItemFacts';
import Spinner from '../components/Spinner';
import Toast from '../components/Toast';

interface SwipeWithItem {
  itemId: string;
  liked: boolean;
  swipedAt: Date;
  item?: SwipeItem;
  category: CategoryType;
}

export default function MySwipes() {
  const { activeCategory } = useCategory();
  const [swipes, setSwipes] = useState<SwipeWithItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    loadSwipes();
  }, []);

  const loadSwipes = async () => {
    if (!auth.currentUser) return;

    try {
      const swipesRef = collection(db, 'userSwipes', auth.currentUser.uid, 'swipes');
      const swipesSnapshot = await getDocs(swipesRef);

      const swipesData: SwipeWithItem[] = [];
      
      for (const swipeDoc of swipesSnapshot.docs) {
        const swipeData = swipeDoc.data();
        const category = (swipeData.category || 'hikes') as CategoryType;
        
        // Fetch the actual item from the appropriate collection
        let item: SwipeItem | undefined;
        try {
          item = (await getItem(category, swipeDoc.id)) ?? undefined;
        } catch (error) {
          console.error(`Error fetching item ${swipeDoc.id}:`, error);
        }
        
        swipesData.push({
          itemId: swipeDoc.id,
          liked: swipeData.liked,
          swipedAt: swipeData.swipedAt?.toDate() || new Date(),
          item,
          category,
        });
      }

      // Sort by date (most recent first)
      swipesData.sort((a, b) => b.swipedAt.getTime() - a.swipedAt.getTime());
      
      setSwipes(swipesData);
    } catch (error) {
      console.error('Error loading swipes:', error);
    } finally {
      setLoading(false);
    }
  };

  const confirmResetAllSwipes = async () => {
    if (!auth.currentUser) return;

    setShowResetModal(false);
    setResetting(true);

    try {
      const userId = auth.currentUser.uid;

      // Delete all swipes
      const swipesRef = collection(db, 'userSwipes', userId, 'swipes');
      const swipesSnapshot = await getDocs(swipesRef);
      
      for (const swipeDoc of swipesSnapshot.docs) {
        await deleteDoc(doc(db, 'userSwipes', userId, 'swipes', swipeDoc.id));
      }

      // Delete all matches where this user is involved
      const matchesRef = query(collection(db, 'matches'), where('userIds', 'array-contains', userId));
      const matchesSnapshot = await getDocs(matchesRef);
      
      for (const matchDoc of matchesSnapshot.docs) {
        const matchData = matchDoc.data();
        if (matchData.userIds) {
          await deleteDoc(doc(db, 'matches', matchDoc.id));
        }
      }

      setSwipes([]);
      setToast({ message: 'All swipes and matches reset! You can start fresh.', type: 'success' });
    } catch (error) {
      console.error('Error resetting swipes:', error);
      setToast({ message: 'Failed to reset swipes. Please try again.', type: 'error' });
    } finally {
      setResetting(false);
    }
  };

  const confirmDeleteSwipe = async () => {
    if (!auth.currentUser || !deleteItemId) return;

    setDeleteItemId(null);

    try {
      const userId = auth.currentUser.uid;

      // Delete the swipe
      await deleteDoc(doc(db, 'userSwipes', userId, 'swipes', deleteItemId));

      // Delete any matches involving this user and item
      const matchesRef = query(collection(db, 'matches'), where('userIds', 'array-contains', userId));
      const matchesSnapshot = await getDocs(matchesRef);
      
      for (const matchDoc of matchesSnapshot.docs) {
        const matchData = matchDoc.data();
        if (matchData.trailId === deleteItemId) {
          await deleteDoc(doc(db, 'matches', matchDoc.id));
        }
      }

      // Update UI
      setSwipes(swipes.filter(s => s.itemId !== deleteItemId));
      setToast({ message: 'Swipe deleted!', type: 'success' });
    } catch (error) {
      console.error('Error deleting swipe:', error);
      setToast({ message: 'Failed to delete swipe. Please try again.', type: 'error' });
    }
  };

  if (loading) return <Spinner />;

  const filteredSwipes = swipes.filter(s => s.item && s.category === activeCategory);
  const groups = [
    { title: 'Liked', icon: Heart, swipes: filteredSwipes.filter(s => s.liked) },
    { title: 'Passed', icon: X, swipes: filteredSwipes.filter(s => !s.liked) },
  ];

  return (
    <main className="flex-1 pb-8">
      <div className="page flex items-end justify-between">
        <div>
          <h1 className="page-title">Your swipes</h1>
          <p className="mb-2 text-gray-500">Remove one to see its card again</p>
        </div>
      </div>
      <CategorySelector />

      <div className="page">
        {filteredSwipes.length === 0 && (
          <div className="py-16 text-center">
            <p className="mb-5 text-gray-500">You haven't swiped on anything here yet.</p>
            <Link to="/" className="btn-primary">Start swiping</Link>
          </div>
        )}

        {groups.map(({ title, icon: Icon, swipes: group }) => group.length > 0 && (
          <section key={title} className="mb-6">
            <h2 className="mb-2.5 flex items-center gap-2 text-[17px] font-semibold tracking-tight">
              <Icon size={17} strokeWidth={2.6} fill={title === 'Liked' ? 'currentColor' : 'none'} className={title === 'Liked' ? 'text-primary-500' : 'text-gray-400'} />
              {title}
              <span className="text-gray-400">{group.length}</span>
            </h2>
            <div className="grid gap-2.5 md:grid-cols-2">
              {group.map(({ itemId, item, liked }) => (
                <div key={itemId} className="panel flex items-center gap-3.5 p-2.5 pr-3">
                  <img {...orPoster(item!)} alt="" loading="lazy" className={`h-[68px] w-[68px] shrink-0 rounded-[18px] object-cover ${liked ? '' : 'grayscale'}`} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[16px] font-semibold tracking-tight">{item!.name}</h3>
                    <ItemFacts item={item!} className="mt-1 max-h-5 overflow-hidden text-[13px] text-gray-500" />
                  </div>
                  <button onClick={() => setDeleteItemId(itemId)} className="btn-icon" title="Delete this swipe" aria-label={`Delete swipe on ${item!.name}`}>
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}

        {swipes.length > 0 && (
          <button
            onClick={() => setShowResetModal(true)}
            disabled={resetting}
            className="mx-auto mt-8 block text-[15px] font-semibold text-coral-700 disabled:opacity-50"
          >
            {resetting ? 'Resetting...' : 'Reset all swipes and matches'}
          </button>
        )}
      </div>

      {/* Modals */}
      <ConfirmModal
        isOpen={showResetModal}
        title="Reset All Swipes?"
        message="This will delete all your swipes and matches. This action cannot be undone!"
        confirmText="Reset All"
        cancelText="Cancel"
        onConfirm={confirmResetAllSwipes}
        onCancel={() => setShowResetModal(false)}
        type="warning"
      />

      <ConfirmModal
        isOpen={deleteItemId !== null}
        title="Delete This Swipe?"
        message="You can swipe on this item again after deleting."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDeleteSwipe}
        onCancel={() => setDeleteItemId(null)}
        type="info"
      />

      {/* Toast */}
      {toast && (
        <Toast
          isOpen={true}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </main>
  );
}
