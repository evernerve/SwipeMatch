import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { animated, to, useSpring, useTrail } from '@react-spring/web';
import { Heart } from 'lucide-react';
import { Match, subscribeToMatches } from '../lib/firestoreHelpers';
import { auth } from '../lib/firebase';
import { useCategory } from '../context/CategoryContext';
import { CategoryType } from '../types/categories';
import Avatar from './Avatar';

const keyOf = (match: Match) => `${match.itemId || match.trailId}:${[...match.userIds].sort().join()}`;

/** Celebrates each match that arrives while the app is open. */
export default function MatchMoment() {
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
  return <Moment key={keyOf(match)} match={match} onClose={() => setQueue((waiting) => waiting.slice(1))} />;
}

function Moment({ match, onClose }: { match: Match; onClose: () => void }) {
  const navigate = useNavigate();
  const { setActiveCategory } = useCategory();
  const item = match.item!;
  const profile = match.userProfiles?.find((p) => p.uid !== auth.currentUser?.uid);
  const friend = profile?.displayName || profile?.username || 'your friend';

  // Everything starts after the liked card has left the screen
  const { shade } = useSpring({ from: { shade: 0 }, to: { shade: 1 }, delay: 350, config: { duration: 260 } });
  const { join } = useSpring({ from: { join: 0 }, to: { join: 1 }, delay: 350, config: { tension: 170, friction: 17 } });
  const { beat } = useSpring({ from: { beat: 0 }, to: { beat: 1 }, delay: 680, config: { tension: 420, friction: 13 } });
  const lines = useTrail(3, { from: { up: 0 }, to: { up: 1 }, delay: 650, config: { tension: 220, friction: 24 } });

  const card = (side: 1 | -1) => ({
    transform: join.to((j) => `translateX(${side * (42 + (1 - j) * 300)}px) rotate(${side * (7 + (1 - j) * 22)}deg)`),
  });
  const lift = (i: number) => ({
    opacity: lines[i].up,
    transform: lines[i].up.to((u) => `translateY(${(1 - u) * 26}px)`),
  });

  return (
    <div
      role="dialog"
      aria-label={`You and ${friend} both like ${item.name}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-white"
    >
      <animated.div className="absolute inset-0 bg-ink" style={{ opacity: shade }}>
        <img src={item.image} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/10" />
      </animated.div>

      <div className="relative h-[290px] w-full max-w-sm">
        {([-1, 1] as const).map((side) => (
          <animated.div
            key={side}
            className="absolute left-1/2 top-0 -ml-[92px] h-[264px] w-[184px] overflow-hidden rounded-[28px] border-[5px] border-white bg-gray-800 shadow-lift"
            style={card(side)}
          >
            <img src={item.image} alt="" className="h-full w-full object-cover" />
            <Avatar name={side < 0 ? 'You' : friend} friend={side > 0} className="absolute left-3 top-3 h-10 w-10 text-[16px] ring-[3px] ring-white" />
          </animated.div>
        ))}
        <animated.span
          className="absolute left-1/2 top-[178px] -ml-10 grid h-20 w-20 place-items-center rounded-full bg-white text-coral-500 shadow-lift"
          style={{ transform: to(beat, (b) => `scale(${b})`) }}
        >
          <Heart size={40} fill="currentColor" strokeWidth={0} className="translate-y-0.5" />
        </animated.span>
      </div>

      <animated.h2 style={lift(0)} className="relative mt-5 text-[46px] font-extrabold leading-none tracking-[-0.035em]">
        It's a match
      </animated.h2>
      <animated.p style={lift(1)} className="relative mt-3 text-center text-[17px] leading-snug text-white/80">
        You and {friend} both like<br />
        <span className="font-semibold text-white">{item.name}</span>
      </animated.p>
      <animated.div style={lift(2)} className="relative mt-8 flex w-full max-w-xs flex-col gap-2.5">
        <button
          onClick={() => {
            setActiveCategory((match.category || 'hikes') as CategoryType);
            onClose();
            navigate('/matches');
          }}
          className="h-[52px] rounded-full bg-white text-[17px] font-semibold text-ink transition active:scale-[.98]"
        >
          See your matches
        </button>
        <button onClick={onClose} className="h-[52px] rounded-full bg-white/15 text-[17px] font-semibold backdrop-blur-md transition active:scale-[.98]">
          Keep swiping
        </button>
      </animated.div>
    </div>
  );
}
