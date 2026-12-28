import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Heart, Layers, LucideIcon, UserPlus, WifiOff, X } from 'lucide-react';
import qrcode from 'qrcode-generator';
import { CategoryProvider, useCategory } from '../context/CategoryContext';
import Avatar from '../components/Avatar';
import CategorySelector from '../components/CategorySelector';
import Deck from '../components/Deck';
import FilterButton from '../components/FilterButton';
import ItemFacts from '../components/ItemFacts';
import Logo from '../components/Logo';
import Moment from '../components/Moment';
import Spinner from '../components/Spinner';
import { SwipeDirection } from '../components/SwipeCard';
import { applyFilters, countOf, Selection } from '../lib/filters';
import { SwipeItem } from '../types/categories';
import { catalogue, RoomItem, shuffled } from './catalogue';
import { orPoster } from '../lib/poster';
import { canHost, checkCode, hostPlugin, isGuest, RoomLink, useRoom, wifiOnly } from './room';

const leave = () => {
  window.location.hash = '';
};

/** Swiping with people on the same Wi-Fi: no account, no server, no internet. */
export default function WifiRoom() {
  const [link, setLink] = useState<RoomLink | null>(null);
  const [name, setName] = useState(() => localStorage.getItem('wifi-name') ?? '');

  if (!link || !name) {
    return (
      <Entrance
        onEnter={(room, myName) => {
          localStorage.setItem('wifi-name', myName);
          setName(myName);
          setLink(room);
        }}
      />
    );
  }
  return (
    <CategoryProvider>
      <Room
        link={link}
        name={name}
        onEnd={async () => {
          await hostPlugin.stop();
          setLink(null);
          leave();
        }}
      />
    </CategoryProvider>
  );
}

function Entrance({ onEnter }: { onEnter: (link: RoomLink, name: string) => void }) {
  const invited = isGuest ? window.location.hash.slice(1).toUpperCase() : '';
  const [name, setName] = useState(() => localStorage.getItem('wifi-name') ?? '');
  const [code, setCode] = useState(invited);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const enter = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (canHost) return onEnter(await hostPlugin.start(), name.trim());
      const letters = code.trim().toUpperCase();
      await checkCode(letters);
      window.history.replaceState(null, '', `#${letters}`);
      onEnter({ url: window.location.origin, code: letters }, name.trim());
    } catch (problem) {
      const text = problem instanceof Error ? problem.message : '';
      if (canHost) setError(text);
      else setError(text === '403' ? 'That code does not belong to this room.' : 'The room does not answer. Are you on the same Wi-Fi?');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center px-5 py-10" style={{ paddingTop: 'calc(var(--safe-top) + 24px)' }}>
      <form onSubmit={enter} className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo className="mx-auto mb-4 h-24 w-24" />
          <h1 className="text-[38px] font-extrabold leading-none tracking-[-0.045em]">{canHost ? 'Swipe over Wi-Fi' : 'Join the room'}</h1>
          <p className="mx-auto mt-3 max-w-[300px] text-[17px] leading-snug text-gray-500">
            {canHost
              ? 'Start a room, and friends on the same Wi-Fi join by scanning a code. No account or internet needed.'
              : 'Swipe together and see what you both like.'}
          </p>
        </div>
        {error && <p role="alert" className="mb-4 rounded-2xl bg-coral-50 p-3 text-[14px] text-coral-700">{error}</p>}
        <label className="mb-1.5 block text-[14px] font-medium text-gray-600" htmlFor="wifi-name">Your name</label>
        <input id="wifi-name" className="input-field" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="given-name" required />
        {isGuest && !invited && (
          <>
            <label className="mb-1.5 mt-4 block text-[14px] font-medium text-gray-600" htmlFor="wifi-code">Room code</label>
            <input id="wifi-code" className="input-field uppercase tracking-widest" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} autoComplete="off" required />
          </>
        )}
        <button type="submit" disabled={busy || !name.trim()} className="btn-primary mt-5 h-[52px] w-full disabled:opacity-50">
          {canHost ? 'Start a room' : 'Join'}
        </button>
        {canHost && !wifiOnly && (
          <button type="button" onClick={leave} className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 text-[15px] font-semibold text-gray-500">
            <ArrowLeft size={17} /> Back
          </button>
        )}
      </form>
    </div>
  );
}

function Room({ link, name, onEnd }: { link: RoomLink; name: string; onEnd: () => void }) {
  const { me, ready, lost, add, names, swipes, filters } = useRoom(link.code);
  const { activeCategory, setActiveCategory } = useCategory();
  const [page, setPage] = useState<'swipe' | 'matches'>('swipe');
  const [inviting, setInviting] = useState(canHost);
  const [deck, setDeck] = useState<RoomItem[]>([]);
  const [index, setIndex] = useState(-1);
  const [queue, setQueue] = useState<{ item: RoomItem; friend: string }[]>([]);
  const celebrated = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (ready && names.get(me) !== name) add({ type: 'join', id: me, name });
  }, [ready, me, name]);

  const cards = useMemo(() => shuffled(link.code), [link.code]);
  const selection = filters[activeCategory];
  const filterKey = JSON.stringify(selection ?? {});
  const unswiped = () => cards.filter((item) => item.category === activeCategory && !swipes.get(item.id)?.has(me)).reverse();
  const changeFilter = (next: Selection) => add({ type: 'filter', category: activeCategory, selection: next });

  // The cards I have not swiped yet; the last one is on top
  useEffect(() => {
    if (!ready) return;
    const left = applyFilters(activeCategory, unswiped(), selection);
    setDeck(left);
    setIndex(left.length - 1);
  }, [ready, activeCategory, filterKey]);

  const others = useMemo(() => [...names].filter(([id]) => id !== me), [names, me]);
  const matches = useMemo(
    () =>
      catalogue
        .map((item) => ({ item, fans: [...(swipes.get(item.id) ?? [])].filter(([id, liked]) => liked && names.has(id)).map(([id]) => id) }))
        .filter(({ fans }) => fans.includes(me) && fans.length > 1)
        .sort((a, b) => b.fans.length - a.fans.length),
    [swipes, names, me]
  );

  // Only the next cards, so a phone never loads the whole catalogue
  const inSight = useMemo(
    () => [...deck.slice(Math.max(0, index - 4), index + 1), ...matches.map(({ item }) => item)],
    [deck, index, matches]
  );
  const pictures = usePhotos(inSight);
  const show = <T extends SwipeItem>(item: T): T => ({ ...item, image: pictures[item.id] ?? item.image });

  useEffect(() => {
    if (!ready) return;
    const known = celebrated.current;
    celebrated.current = new Set([...(known ?? []), ...matches.map(({ item }) => item.id)]);
    if (!known) return; // matches from before a reload
    const fresh = matches.filter(({ item }) => !known.has(item.id));
    if (fresh.length) {
      setQueue((waiting) => [...waiting, ...fresh.map(({ item, fans }) => ({ item, friend: names.get(fans.find((id) => id !== me)!)! }))]);
    }
  }, [ready, matches]);

  const swiped = (direction: SwipeDirection, item: SwipeItem, at: number) => {
    setIndex(at - 1);
    add({ type: 'swipe', id: me, item: item.id, liked: direction === 'right' });
  };

  if (!ready) return lost ? <Gone /> : <Spinner />;
  const moment = queue[0];

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(64px+var(--safe-bottom))]">
      <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-xl" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <span className="flex items-center gap-2">
            <Logo className="h-8 w-8" />
            <span className="text-[19px] font-bold tracking-[-0.035em]">SwipeMatch</span>
          </span>
          <button onClick={() => setInviting(true)} aria-label="People in this room" className="flex items-center rounded-full">
            <Avatar name={name} className="h-9 w-9 text-[15px]" />
            {others.slice(0, 3).map(([id, friend]) => (
              <Avatar key={id} name={friend} friend className="-ml-2.5 h-9 w-9 text-[15px] ring-2 ring-paper" />
            ))}
            <span className="ml-1.5 grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-card">
              <UserPlus size={17} strokeWidth={2.3} />
            </span>
          </button>
        </div>
      </header>

      {lost && (
        <p role="alert" className="mx-auto mb-2 flex items-center gap-2 rounded-full bg-coral-50 px-4 py-2 text-[14px] font-medium text-coral-700">
          <WifiOff size={16} /> Lost the room, trying again
        </p>
      )}

      {page === 'swipe' ? (
        <main className="flex flex-1 flex-col overflow-x-clip">
          <CategorySelector />
          <Deck
            items={deck.map(show)}
            index={index}
            onSwipe={swiped}
            emptyTitle={countOf(selection) ? 'No more cards here' : undefined}
            empty={countOf(selection) ? (
              <>
                <p className="mb-6 mt-2 max-w-[260px] text-gray-500">You've seen everything that fits the room's filters.</p>
                <button onClick={() => changeFilter({})} className="btn-secondary">Clear filters</button>
              </>
            ) : (
              <p className="mt-2 max-w-[260px] text-gray-500">Try another category, or see what you have in common.</p>
            )}
          >
            <FilterButton key={activeCategory} category={activeCategory} items={unswiped()} selection={selection} onChange={changeFilter} note="They count for everyone in the room" />
          </Deck>
        </main>
      ) : (
        <main className="flex-1 pb-8">
          <div className="page !max-w-md">
            <h1 className="page-title">Matches</h1>
            <p className="mb-4 text-gray-500">{matches.length ? 'The most liked come first' : 'When someone here likes the same thing as you, it appears here.'}</p>
            <div className="grid gap-4">
              {matches.map(({ item, fans }) => (
                <article key={item.id} className="panel animate-rise">
                  <div className="relative h-52">
                    <img {...orPoster(show(item))} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute inset-x-5 bottom-4 text-white">
                      <h2 className="text-[25px] font-bold leading-tight tracking-[-0.03em]">{item.name}</h2>
                      <ItemFacts item={item} className="mt-1.5 text-[13px] text-white/90" />
                    </div>
                  </div>
                  <p className="truncate px-5 py-4 text-[15px] font-semibold tracking-tight">
                    {names.size > 2 && fans.length === names.size
                      ? 'Everyone likes this'
                      : listOf(['You', ...fans.filter((id) => id !== me).map((id) => names.get(id)!)])}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </main>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/5 bg-paper/90 backdrop-blur-xl" style={{ paddingBottom: 'var(--safe-bottom)' }}>
        <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
          <Tab icon={Layers} label="Swipe" active={page === 'swipe'} onClick={() => setPage('swipe')} />
          <Tab icon={Heart} label={matches.length ? `Matches (${matches.length})` : 'Matches'} active={page === 'matches'} onClick={() => setPage('matches')} />
        </div>
      </nav>

      {inviting && <Invite link={link} people={[`${name} (you)`, ...others.map(([, friend]) => friend)]} onClose={() => setInviting(false)} onEnd={onEnd} />}
      {moment && !inviting && (
        <Moment
          key={moment.item.id}
          item={show(moment.item)}
          friend={moment.friend}
          onClose={() => setQueue((waiting) => waiting.slice(1))}
          onSeeMatches={() => {
            setActiveCategory(moment.item.category);
            setPage('matches');
            setQueue([]);
          }}
        />
      )}
    </div>
  );
}

const listOf = (people: string[]) => `${people.slice(0, -1).join(', ')} and ${people[people.length - 1]}`;

function Tab({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`flex w-28 flex-col items-center gap-1 text-[11px] font-semibold ${active ? 'text-ink' : 'text-gray-400'}`}>
      <Icon size={23} strokeWidth={active ? 2.4 : 2} />
      {label}
    </button>
  );
}

function Invite({ link, people, onClose, onEnd }: { link: RoomLink; people: string[]; onClose: () => void; onEnd: () => void }) {
  const qr = useMemo(() => {
    const code = qrcode(0, 'M');
    code.addData(`${link.url}/#${link.code}`);
    code.make();
    return code.createDataURL(8, 0);
  }, [link]);

  return (
    <div role="dialog" aria-label="Invite people" className="fixed inset-0 z-50 overflow-y-auto bg-paper" style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}>
      <div className="mx-auto flex min-h-full max-w-sm flex-col px-5 pb-6 pt-4">
        <button onClick={onClose} aria-label="Close" className="btn-icon self-end"><X size={19} strokeWidth={2.4} /></button>
        <h1 className="text-center text-[34px] font-extrabold leading-tight tracking-[-0.04em]">Scan to join</h1>
        <p className="mx-auto mt-1 max-w-[290px] text-center text-[16px] leading-snug text-gray-500">Any phone on the same Wi-Fi or hotspot can join with its camera.</p>
        <div className="mx-auto mt-5 rounded-[32px] bg-white p-6 shadow-card">
          <img src={qr} alt="QR code of this room" className="h-52 w-52" style={{ imageRendering: 'pixelated' }} />
        </div>
        <p className="mt-4 text-center text-[14px] text-gray-500">
          Or open <span className="select-text font-semibold text-ink">{link.url.replace('http://', '')}</span><br />
          and enter <span className="select-text font-semibold tracking-widest text-ink">{link.code}</span>
        </p>
        <h2 className="mb-2 mt-5 text-[15px] font-semibold">In the room</h2>
        <ul className="flex flex-wrap gap-2">
          {people.map((person, i) => (
            <li key={i} className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 text-[15px] font-medium shadow-card">
              <Avatar name={person} friend={i > 0} className="h-8 w-8 text-[14px]" /> {person}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-6">
          <button onClick={onClose} className="btn-primary h-[52px] w-full">Start swiping</button>
          {canHost && <button onClick={onEnd} className="mt-2 h-11 w-full text-[15px] font-semibold text-coral-600">End the room</button>}
        </div>
      </div>
    </div>
  );
}

function Gone() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <p className="max-w-xs text-gray-500">The room does not answer. It may have ended, or you are not on the same Wi-Fi.</p>
    </main>
  );
}

/** Real photos replace the drawn ones as they arrive. Without internet nothing changes. */
function usePhotos(items: RoomItem[]) {
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const asked = useRef(new Set<string>());
  useEffect(() => {
    for (const { id, photo } of items) {
      if (!photo || asked.current.has(id)) continue;
      asked.current.add(id);
      const image = new Image();
      image.onload = () => setPhotos((all) => ({ ...all, [id]: photo }));
      image.src = photo;
    }
  }, [items]);
  return photos;
}
