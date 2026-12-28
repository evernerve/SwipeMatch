import { ReactNode, useRef, useState } from 'react';
import { ChevronDown, Info, X } from 'lucide-react';
import { SwipeItem, isHikeData, isMovieData, isTVData, isRestaurantData } from '../types/categories';
import { orPoster } from '../lib/poster';
import ItemFacts, { tagsFor } from './ItemFacts';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-1.5 text-[13px] font-semibold text-gray-500">{title}</h3>
      <div className="text-[15px] leading-relaxed text-gray-700">{children}</div>
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((text) => (
        <li key={text} className="flex gap-2.5">
          <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
          {text}
        </li>
      ))}
    </ul>
  );
}

function Pills({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((text) => (
        <span key={text} className="rounded-full bg-gray-100 px-3 py-1 text-[13px] font-medium text-gray-700">{text}</span>
      ))}
    </div>
  );
}

function Table({ rows }: { rows: [string, string | number | undefined][] }) {
  return (
    <dl className="mt-6 grid grid-cols-2 gap-2.5">
      {rows.filter(([, value]) => value).map(([label, value]) => (
        <div key={label} className="rounded-2xl bg-paper px-3.5 py-3">
          <dt className="text-[12px] text-gray-500">{label}</dt>
          <dd className="text-[15px] font-semibold tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Details({ item }: { item: SwipeItem }) {
  const data = item.categoryData;

  if (isHikeData(data)) {
    return (
      <>
        <Section title="About this trail">{data.detailedDescription || item.description}</Section>
        {data.specialFeature && <Section title="What makes it special">{data.specialFeature}</Section>}
        {data.highlights && data.highlights.length > 0 && <Section title="Highlights"><List items={data.highlights} /></Section>}
        <Table rows={[
          ['From Munich', `${data.distanceFromMunichKm} km`],
          ['Public transport', data.publicTransportTime ? `${data.publicTransportTime} min` : undefined],
          ['Trail type', data.pathType],
          ['Scenery', data.scenery],
        ]} />
      </>
    );
  }

  if (isMovieData(data) || isTVData(data)) {
    const cast = (data.cast || []).slice(0, 5);
    return (
      <>
        <Section title="Plot">{data.plot}</Section>
        {cast.length > 0 && <Section title="Cast">{cast.join(', ')}</Section>}
        {data.streamingPlatforms && data.streamingPlatforms.length > 0 && (
          <Section title="Available on"><Pills items={data.streamingPlatforms} /></Section>
        )}
        <Table rows={
          isMovieData(data)
            ? [['Director', data.director], ['Year', data.year], ['Runtime', `${data.runtime} min`], ['Rating', data.rating > 0 ? `${data.rating}/10` : undefined]]
            : [['Creator', data.creator], ['Network', data.network], ['Episodes', data.episodes], ['Rating', data.rating > 0 ? `${data.rating}/10` : undefined]]
        } />
      </>
    );
  }

  if (isRestaurantData(data)) {
    return (
      <>
        <Section title="About">{item.description}</Section>
        {data.specialties?.length > 0 && <Section title="Specialties"><List items={data.specialties} /></Section>}
        {data.dietaryOptions?.length > 0 && <Section title="Dietary options"><Pills items={data.dietaryOptions} /></Section>}
        {data.ambiance?.length > 0 && <Section title="Ambiance"><Pills items={data.ambiance} /></Section>}
        <Table rows={[
          ['Location', data.location],
          ['Address', data.address],
          ['Price range', data.priceRange],
          ['Rating', data.rating > 0 ? `${data.rating.toFixed(1)}/5` : undefined],
          ['Phone', data.phone],
        ]} />
      </>
    );
  }

  return <Section title="About">{item.description || 'No details were added for this item.'}</Section>;
}

export default function CategoryCard({ item }: { item: SwipeItem }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const pressedAt = useRef({ x: 0, y: 0 });

  // A drag also ends in a click, so only turn the card over if the finger stayed put
  const flipOnTap = (flipped: boolean) => ({
    onPointerDown: (e: React.PointerEvent) => { pressedAt.current = { x: e.clientX, y: e.clientY }; },
    onClick: (e: React.MouseEvent) => {
      if (Math.hypot(e.clientX - pressedAt.current.x, e.clientY - pressedAt.current.y) < 10) setIsFlipped(flipped);
    },
  });

  return (
    <div className="h-full w-full" style={{ perspective: '1400px' }}>
      <div
        className="relative h-full w-full transition-transform duration-700"
        style={{
          transformStyle: 'preserve-3d',
          transitionTimingFunction: 'cubic-bezier(.3,1.25,.4,1)',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        <div
          className="absolute inset-0 cursor-pointer overflow-hidden rounded-[32px] bg-gray-800 shadow-lift"
          style={{ backfaceVisibility: 'hidden' }}
          {...flipOnTap(true)}
        >
          <img {...orPoster(item)} alt={item.name} className="h-full w-full object-cover" draggable={false} decoding="async" />
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 pb-7 text-white">
            <h2 className="text-[34px] font-bold leading-[1.05] tracking-[-0.035em]">{item.name}</h2>
            <p className="mt-2 line-clamp-2 text-[15px] leading-snug text-white/85">{item.description}</p>
            <ItemFacts item={item} className="mt-4 text-[14px]" />
            <div className="mt-3.5 flex flex-wrap gap-2">
              {tagsFor(item).map((tag) => (
                <span key={tag} className="rounded-full bg-white/20 px-3 py-1 text-[13px] font-medium backdrop-blur-md">{tag}</span>
              ))}
            </div>
          </div>
          <span className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md">
            <Info size={18} strokeWidth={2.4} />
          </span>
        </div>

        <div
          className="absolute inset-0 overflow-hidden rounded-[32px] bg-white shadow-lift"
          aria-hidden={!isFlipped}
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', pointerEvents: isFlipped ? 'auto' : 'none' }}
        >
          <div className="no-scrollbar h-full overflow-y-auto overscroll-contain pb-8" style={{ touchAction: 'pan-y' }}>
            <div className="relative h-52 cursor-pointer" {...flipOnTap(false)}>
              <img {...orPoster(item)} alt="" className="h-full w-full object-cover" draggable={false} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent to-70%" />
              <h2 className="absolute inset-x-6 bottom-4 text-[28px] font-bold leading-tight tracking-[-0.03em] text-white">{item.name}</h2>
            </div>
            <div className="px-6">
              <Details item={item} />
              {item.credits && (
                <p className="mt-5 text-[12px] leading-relaxed text-gray-400">
                  {item.credits.map(({ text, url }) => (
                    <span key={text} className="block">
                      {url ? <a href={url} target="_blank" rel="noreferrer" className="underline" tabIndex={isFlipped ? 0 : -1}>{text}</a> : text}
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => setIsFlipped(false)}
            className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur-md"
            aria-label="Close details"
            tabIndex={isFlipped ? 0 : -1}
          >
            <X size={18} strokeWidth={2.6} />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-14 items-end justify-center bg-gradient-to-t from-white to-transparent pb-2 text-gray-400">
            <ChevronDown size={18} />
          </div>
        </div>
      </div>
    </div>
  );
}
