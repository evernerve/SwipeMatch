import { useCategory } from '../context/CategoryContext';
import { CATEGORIES } from '../types/categories';
import CategoryIcon from './CategoryIcon';

export default function CategorySelector() {
  const { activeCategory, setActiveCategory } = useCategory();

  return (
    <div className="no-scrollbar mx-auto flex max-w-md justify-between gap-1.5 overflow-x-auto px-4 py-1.5 sm:justify-center">
      {CATEGORIES.map(({ id, shortName }) => {
        const active = activeCategory === id;
        return (
          <button
            key={id}
            onClick={() => setActiveCategory(id)}
            aria-pressed={active}
            className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[14px] font-semibold tracking-tight transition-colors duration-300 ${
              active ? 'bg-ink text-white' : 'bg-white text-gray-600 shadow-card hover:text-ink'
            }`}
          >
            <CategoryIcon category={id} size={16} />
            {shortName}
          </button>
        );
      })}
    </div>
  );
}
