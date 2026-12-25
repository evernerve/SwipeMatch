/**
 * My Contributions Page
 * View, edit, and delete user's contributed items
 */

import { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';
import { getUserContributions, deleteUserContribution } from '../lib/firestoreHelpers';
import { Plus } from 'lucide-react';
import { CATEGORIES, SwipeItem, CategoryType } from '../types/categories';
import Spinner from '../components/Spinner';
import ContributionCard from '../components/ContributionCard';
import AddItemModal from '../components/AddItemModal';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';

type FilterType = 'all' | CategoryType;

export default function MyContributions() {
  const user = auth.currentUser;
  const [contributions, setContributions] = useState<SwipeItem[]>([]);
  const [filteredContributions, setFilteredContributions] = useState<SwipeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  
  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SwipeItem | null>(null);
  
  // Add modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addCategory, setAddCategory] = useState<CategoryType>('hikes');
  
  // Delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingItem, setDeletingItem] = useState<SwipeItem | null>(null);
  
  // Toast state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  // Load contributions
  useEffect(() => {
    loadContributions();
  }, [user]);

  // Filter contributions
  useEffect(() => {
    if (filter === 'all') {
      setFilteredContributions(contributions);
    } else {
      setFilteredContributions(contributions.filter(item => item.category === filter));
    }
  }, [filter, contributions]);

  const loadContributions = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const items = await getUserContributions(user.uid);
      // Filter out any null/invalid items and log warnings
      const validItems = items.filter(item => {
        if (!item || !item.id || !item.name || !item.category) {
          console.warn('Filtering out invalid contribution:', item);
          return false;
        }
        return true;
      });
      setContributions(validItems);
      
      // If we filtered out items, show a warning
      if (items.length !== validItems.length) {
        const filteredCount = items.length - validItems.length;
        showToastMessage(`${filteredCount} incomplete item${filteredCount > 1 ? 's' : ''} hidden. Please edit or delete them.`, 'error');
      }
    } catch (error) {
      console.error('Error loading contributions:', error);
      showToastMessage('Failed to load contributions', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item: SwipeItem) => {
    setEditingItem(item);
    setShowEditModal(true);
  };

  const handleDeleteClick = (item: SwipeItem) => {
    setDeletingItem(item);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingItem) return;
    
    try {
      await deleteUserContribution(deletingItem.id, deletingItem.category);
      showToastMessage('Item deleted successfully!', 'success');
      setShowDeleteConfirm(false);
      setDeletingItem(null);
      // Refresh list
      loadContributions();
    } catch (error: any) {
      console.error('Error deleting contribution:', error);
      showToastMessage(error.message || 'Failed to delete item', 'error');
    }
  };

  const showToastMessage = (message: string, type: 'success' | 'error') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
  };

  const getCategoryStats = () => {
    const stats = {
      all: contributions.length,
      hikes: contributions.filter(i => i.category === 'hikes').length,
      movies: contributions.filter(i => i.category === 'movies').length,
      tv: contributions.filter(i => i.category === 'tv').length,
      restaurants: contributions.filter(i => i.category === 'restaurants').length,
    };
    return stats;
  };

  const stats = getCategoryStats();

  if (!user) return null;

  const filters: { id: typeof filter; label: string }[] = [
    { id: 'all', label: 'All' },
    ...CATEGORIES.map(({ id, shortName }) => ({ id, label: shortName })),
  ];

  const openAddModal = () => {
    setAddCategory(filter !== 'all' ? filter : 'hikes');
    setShowAddModal(true);
  };

  return (
    <main className="flex flex-1 flex-col pb-8">
      <div className="page flex items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Your cards</h1>
          <p className="text-gray-500">Things you added for your friends</p>
        </div>
        <button onClick={openAddModal} className="btn-primary mb-1 h-11 px-4 py-0">
          <Plus size={18} strokeWidth={2.6} /> Add
        </button>
      </div>

      <div className="no-scrollbar mx-auto mt-3 flex w-full max-w-4xl gap-1.5 overflow-x-auto px-4 py-1.5">
        {filters.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={`h-10 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-colors ${
              filter === id ? 'bg-ink text-white' : 'bg-white text-gray-600 shadow-card'
            }`}
          >
            {label} <span className="opacity-50">{stats[id]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : filteredContributions.length === 0 ? (
        <div className="grid flex-1 place-items-center px-6 text-center">
          <div>
            <h2 className="text-[22px] font-bold tracking-[-0.025em]">Nothing here yet</h2>
            <p className="mb-5 mt-1 text-gray-500">Add a hike, a film or a place your friends should see.</p>
            <button onClick={openAddModal} className="btn-secondary">Add a card</button>
          </div>
        </div>
      ) : (
        <div className="page grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredContributions.map((item) => (
            <ContributionCard key={item.id} item={item} onEdit={handleEdit} onDelete={handleDeleteClick} />
          ))}
        </div>
      )}

      {/* Edit Modal */}
      <AddItemModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingItem(null);
        }}
        activeCategory={editingItem?.category || 'hikes'}
        onSuccess={() => {
          showToastMessage('Item updated successfully!', 'success');
          loadContributions();
        }}
        editMode={true}
        editItem={editingItem || undefined}
      />

      {/* Add Modal */}
      <AddItemModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
        }}
        activeCategory={addCategory}
        onSuccess={() => {
          showToastMessage('Item added successfully!', 'success');
          loadContributions();
          setShowAddModal(false);
        }}
        editMode={false}
      />

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Delete Contribution"
        message={`Are you sure you want to delete "${deletingItem?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setDeletingItem(null);
        }}
        type="warning"
      />

      {/* Toast */}
      <Toast
        isOpen={showToast}
        message={toastMessage}
        type={toastType}
        onClose={() => setShowToast(false)}
      />
    </main>
  );
}
