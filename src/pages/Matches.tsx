import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Users } from 'lucide-react';
import { Match, subscribeToMatches, getConnections } from '../lib/firestoreHelpers';
import { orPoster } from '../lib/poster';
import { auth } from '../lib/firebase';
import { useCategory } from '../context/CategoryContext';
import AvatarPair from '../components/AvatarPair';
import CategorySelector from '../components/CategorySelector';
import ItemFacts from '../components/ItemFacts';
import Spinner from '../components/Spinner';

export default function Matches() {
  const { activeCategory } = useCategory();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectedUserIds, setConnectedUserIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!auth.currentUser) return;

    loadConnectionsAndMatches();

    // Subscribe to real-time match updates
    const unsubscribe = subscribeToMatches(auth.currentUser.uid, async (newMatches) => {
      // Filter matches to only show those with connected users
      const filteredMatches = newMatches.filter(match => {
        // Check if any other user in the match is connected
        return match.userIds.some(uid => 
          uid !== auth.currentUser?.uid && connectedUserIds.has(uid)
        );
      });
      
      setMatches(filteredMatches);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [connectedUserIds]);

  const loadConnectionsAndMatches = async () => {
    if (!auth.currentUser) return;

    try {
      // Load connections
      const connections = await getConnections();
      const connectedIds = new Set(connections.map(c => c.connectedUserId));
      setConnectedUserIds(connectedIds);
    } catch (error) {
      console.error('Error loading connections:', error);
      setLoading(false);
    }
  };

  if (loading) return <Spinner />;

  if (matches.length === 0) {
    return (
      <main className="grid flex-1 place-items-center px-6 text-center">
        <div className="max-w-xs">
          <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-coral-50 text-coral-500">
            <Heart size={30} strokeWidth={2.2} />
          </span>
          <h1 className="text-[28px] font-bold tracking-[-0.03em]">No matches yet</h1>
          <p className="mb-6 mt-2 text-gray-500">
            {connectedUserIds.size === 0
              ? 'Connect with a friend first, then start swiping together.'
              : 'When you and a friend both like the same thing, it appears here.'}
          </p>
          <Link to={connectedUserIds.size === 0 ? '/connections' : '/'} className="btn-primary">
            {connectedUserIds.size === 0 ? <><Users size={18} /> Find friends</> : 'Keep swiping'}
          </Link>
        </div>
      </main>
    );
  }

  // Matches without a category are hikes from before the other categories existed
  const filteredMatches = matches
    .filter((match) => match.item && (match.category || 'hikes') === activeCategory)
    .sort((a, b) => b.matchedAt.toMillis() - a.matchedAt.toMillis());

  return (
    <main className="flex-1 pb-8">
      <div className="page">
        <h1 className="page-title">Matches</h1>
        <p className="mb-2 text-gray-500">Things you and a friend both like</p>
      </div>
      <CategorySelector />

      <div className="page grid gap-4 md:grid-cols-2">
        {filteredMatches.length === 0 && (
          <p className="py-16 text-center text-gray-500 md:col-span-2">No matches in this category yet.</p>
        )}
        {filteredMatches.map((match) => {
          const item = match.item!;
          const friend = match.userProfiles?.find((p) => p.uid !== auth.currentUser?.uid);
          const friendName = friend?.displayName || friend?.username || 'Friend';

          return (
            <article key={`${item.id}-${match.userIds.join()}`} className="panel animate-rise">
              <div className="relative h-52">
                <img {...orPoster(item)} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute inset-x-5 bottom-4 text-white">
                  <h2 className="text-[25px] font-bold leading-tight tracking-[-0.03em]">{item.name}</h2>
                  <ItemFacts item={item} className="mt-1.5 text-[13px] text-white/90" />
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3.5">
                <AvatarPair friend={friendName} />
                <p className="flex-1 truncate text-[15px] font-semibold tracking-tight">You and {friendName}</p>
                <time className="text-[13px] text-gray-400">{match.matchedAt.toDate().toLocaleDateString()}</time>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
