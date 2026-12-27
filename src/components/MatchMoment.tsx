import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Match, subscribeToMatches } from '../lib/firestoreHelpers';
import { auth } from '../lib/firebase';
import { useCategory } from '../context/CategoryContext';
import { CategoryType } from '../types/categories';
import Moment from './Moment';

const keyOf = (match: Match) => `${match.itemId || match.trailId}:${[...match.userIds].sort().join()}`;

/** Celebrates each match that arrives while the app is open. */
export default function MatchMoment() {
  const navigate = useNavigate();
  const { setActiveCategory } = useCategory();
  const seen = useRef<Set<string> | null>(null);
  const [queue, setQueue] = useState<Match[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    return subscribeToMatches(auth.currentUser.uid, (matches) => {
      const known = seen.current;
      // Keep what was seen before: a slower, older answer may arrive after a newer one
      seen.current = new Set([...(known ?? []), ...matches.map(keyOf)]);
      if (!known) return; // the first answer lists matches from earlier visits
      const fresh = matches.filter((match) => match.item && !known.has(keyOf(match)));
      if (fresh.length) setQueue((waiting) => [...waiting, ...fresh]);
    });
  }, []);

  const match = queue[0];
  if (!match) return null;
  const profile = match.userProfiles?.find((p) => p.uid !== auth.currentUser?.uid);
  const close = () => setQueue((waiting) => waiting.slice(1));
  return (
    <Moment
      key={keyOf(match)}
      item={match.item!}
      friend={profile?.displayName || profile?.username || 'your friend'}
      onClose={close}
      onSeeMatches={() => {
        setActiveCategory((match.category || 'hikes') as CategoryType);
        close();
        navigate('/matches');
      }}
    />
  );
}
