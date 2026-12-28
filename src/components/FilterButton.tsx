import { useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { CategoryType, SwipeItem } from '../types/categories';
import { applyFilters, countOf, filterGroups, Selection } from '../lib/filters';

interface FilterProps {
  category: CategoryType;
  /** The cards still to swipe */
  items: SwipeItem[];
  selection: Selection | undefined;
  onChange: (selection: Selection) => void;
  note?: string;
}

/** The round button under the cards, and the sheet it opens. */
export default function FilterButton(props: FilterProps) {
  const [open, setOpen] = useState(false);
  const count = countOf(props.selection);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Filter"
        aria-label={count ? `Filter, ${count} active` : 'Filter'}
        className="relative grid h-12 w-12 place-items-center rounded-full bg-white text-gray-500 shadow-card transition active:scale-90"
      >
        <SlidersHorizontal size={20} strokeWidth={2.4} />
        {count > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[12px] font-bold text-white">{count}</span>
        )}
      </button>
      {open && <FilterSheet {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function FilterSheet({ category, items, selection, onChange, note, onClose }: FilterProps & { onClose: () => void }) {
  const [draft, setDraft] = useState<Selection>(selection ?? {});
  const found = applyFilters(category, items, draft).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (group: string, option: string) => {
    const chosen = draft[group] ?? [];
    setDraft({ ...draft, [group]: chosen.includes(option) ? chosen.filter((id) => id !== option) : [...chosen, option] });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-5" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filters"
        onClick={(e) => e.stopPropagation()}
        className="animate-rise flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-[32px] bg-white shadow-lift sm:rounded-[32px]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div>
            <h2 className="text-[26px] font-bold tracking-[-0.03em]">Filters</h2>
            {note && <p className="mt-0.5 text-[14px] text-gray-500">{note}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="btn-icon"><X size={19} strokeWidth={2.4} /></button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-2">
          {filterGroups(category, items, draft).map((group) => (
            <fieldset key={group.id} className="mt-5">
              <legend className="mb-2.5 text-[15px] font-semibold tracking-tight">{group.label}</legend>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const active = draft[group.id]?.includes(option.id) ?? false;
                  return (
                    <button
                      key={option.id}
                      onClick={() => toggle(group.id, option.id)}
                      aria-pressed={active}
                      className={`h-10 rounded-full px-4 text-[14px] font-semibold tracking-tight transition-colors ${active ? 'bg-ink text-white' : 'bg-gray-100 text-gray-700'}`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="flex gap-2.5 px-6 pt-4" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
          <button onClick={() => setDraft({})} disabled={!countOf(draft)} className="btn-secondary px-5 disabled:opacity-40">Clear</button>
          <button
            onClick={() => {
              onChange(draft);
              onClose();
            }}
            disabled={!found && countOf(draft) > 0}
            className="btn-primary flex-1 px-4 disabled:opacity-40"
          >
            {found || !countOf(draft) ? `Show ${found} ${found === 1 ? 'card' : 'cards'}` : 'No cards fit'}
          </button>
        </div>
      </div>
    </div>
  );
}
