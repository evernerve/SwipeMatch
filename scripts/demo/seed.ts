// Fills the local emulators with made-up people, places and titles for `npm run demo`.
// Nothing here is real user data, and it refuses to run against a real project.
import { landscape, poster, table, Palette, Motif, Dish } from './art';

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error('Demo data only goes into the emulators. Run it with `npm run demo`.');
  process.exit(1);
}

const { db, auth, Timestamp } = await import('../admin');

export const PASSWORD = 'demo-password';
const people = [
  { uid: 'demo-alex', username: 'alex', displayName: 'Alex' },
  { uid: 'demo-sam', username: 'sam', displayName: 'Sam' },
  { uid: 'demo-robin', username: 'robin', displayName: 'Robin' },
  { uid: 'demo-kim', username: 'kim', displayName: 'Kim' },
];

const dawn: Palette = { sky: ['#31456a', '#d9788a', '#ffd59e'], far: '#6b6f99', mid: '#45547a', near: '#1f3044', sun: '#fff0c2' };
const noon: Palette = { sky: ['#2f80c9', '#8ec9ea', '#e8f6ee'], far: '#6f93a8', mid: '#4c7f6a', near: '#1f4a37', sun: '#fff7d6' };
const gold: Palette = { sky: ['#4a5a8a', '#e59a5f', '#ffe3a8'], far: '#8a6f86', mid: '#96603f', near: '#40321f', sun: '#fff2c4' };

// Listed in the order they should appear: the app shows the last document ID first.
const hikes = [
  ['Mirror Lake Loop', 'An easy loop around a still alpine lake with a jetty for lunch.', 9, 2.5, 'easy', 180, 'Seewald', 55, 65, 'Lake and peaks', 'Lakeside path', noon, true],
  ['Larch Ridge', 'A golden ridge walk above the treeline with views both ways.', 12, 4.5, 'moderate', 720, 'Oberried', 72, 80, 'Autumn larches', 'Ridge trail', gold, false],
  ['Sunrise Horn', 'A short, steep climb that pays off before breakfast.', 7, 3.5, 'difficult', 910, 'Hinterau', 88, 95, 'Summit panorama', 'Rocky path', dawn, false],
  ['Otter Gorge', 'Footbridges and boardwalks along a turquoise stream.', 6, 2, 'easy', 120, 'Klammbach', 38, 45, 'Gorge and stream', 'Boardwalk', noon, false],
  ['Twin Tarns', 'Two small mountain lakes and a hut known for its cake.', 14, 5, 'moderate', 640, 'Almkirchen', 80, 90, 'Tarns and meadows', 'Mountain trail', dawn, true],
] as const;

const films: [string, string, string[], number, number, Motif, [string, string, string]][] = [
  ['The Long Orbit', 'A repair crew has one pass left to bring a silent station home.', ['Sci-Fi', 'Drama'], 118, 7.9, 'orbit', ['#10142b', '#3a2c63', '#f2a65a']],
  ['Saltwater Summer', 'Two siblings reopen a swimming pier the town gave up on.', ['Comedy', 'Family'], 101, 7.4, 'waves', ['#f4a261', '#1d6f8a', '#ffe8a3']],
  ['Night Tram', 'The last tram of the night keeps stopping at a station that closed years ago.', ['Mystery', 'Thriller'], 109, 8.1, 'city', ['#1b2450', '#6a3d7c', '#ffd166']],
  ['Paper Mountains', 'A mapmaker sets out to find a valley that only appears on one chart.', ['Adventure'], 124, 7.7, 'peaks', ['#e76f51', '#264653', '#f4e1c1']],
];

const series: [string, string, string[], number, string, Motif, [string, string, string]][] = [
  ['Low Tide', 'A harbour detective reads the secrets the sea leaves behind.', ['Crime'], 3, 'Northlight', 'waves', ['#22333b', '#0a5c66', '#e8d9b5']],
  ['Second Shift', 'The night staff of a tiny bakery solve everyone else’s problems.', ['Comedy'], 2, 'Cedar', 'eclipse', ['#3d2645', '#a14a3b', '#ffcf7d']],
  ['Umbrella Office', 'A lost-property clerk returns things people did not know they lost.', ['Drama'], 1, 'Northlight', 'rain', ['#243447', '#5b7c99', '#f26a4b']],
];

const restaurants: [string, string, string[], string, string, number, Dish, [string, string]][] = [
  ['Noodle Harbour', 'Slow-cooked broth and hand-pulled noodles at a long wooden counter.', ['Japanese', 'Ramen'], '€€', 'Old Town', 4.6, 'ramen', ['#284b63', '#153243']],
  ['Forno Verde', 'Wood-fired pizza and a courtyard full of herbs.', ['Italian', 'Pizza'], '€€', 'Riverside', 4.4, 'pizza', ['#4f772d', '#31572c']],
  ['The Daily Leaf', 'Big seasonal salads with bread baked in the morning.', ['Vegetarian'], '€', 'Market Quarter', 4.3, 'salad', ['#d08c60', '#997b66']],
  ['Little Lantern', 'Dumplings folded to order, with a chilli oil worth the queue.', ['Chinese', 'Dumplings'], '€', 'Station District', 4.7, 'dumplings', ['#9e2a2b', '#540b0e']],
  ['Marigold Kitchen', 'Generous curries and a warm, noisy room.', ['Indian'], '€€', 'University', 4.5, 'curry', ['#6d597a', '#355070']],
];

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const id = (order: number, name: string) => `${String(90 - order)}-${slug(name)}`;

async function seed() {
  const now = Timestamp.now();

  for (const p of people) {
    const email = `${p.username}@example.com`;
    await auth.createUser({ uid: p.uid, email, password: PASSWORD, displayName: p.displayName });
    await db.doc(`usernames/${p.username}`).set({ uid: p.uid, email });
    await db.doc(`users/${p.uid}`).set({ ...p, createdAt: now });
  }

  const put = (collection: string, category: string, docId: string, name: string, image: string, description: string, categoryData: object) =>
    db.doc(`${collection}/${docId}`).set({ id: docId, category, name, image, description, categoryData, createdAt: now });

  for (const [i, h] of hikes.entries()) {
    const [name, description, lengthKm, durationHours, difficulty, elevationGainM, location, distanceFromMunichKm, publicTransportTime, scenery, pathType, palette, lake] = h;
    await put('trails', 'hikes', id(i, name), name, landscape(i + 3, palette, lake), description, {
      lengthKm, durationHours, difficulty, elevationGainM, location, distanceFromMunichKm, publicTransportTime, scenery, pathType,
      specialFeature: 'A made-up trail for the demo.',
      detailedDescription: `${description} The path is well marked from the village, and the descent follows the same valley back to the bus stop.`,
      highlights: ['Signposted from the village', 'Bench at the viewpoint', 'Bus back every hour'],
    });
  }
  for (const [i, [name, plot, genres, runtime, rating, motif, colors]] of films.entries()) {
    await put('movies', 'movies', id(i, name), name, poster(i + 11, motif, colors), plot, {
      title: name, year: 2024, runtime, genres, director: 'Demo Studio', cast: [], rating, voteCount: 0,
      plot, language: 'English', country: 'Demo', tmdbId: 0,
    });
  }
  for (const [i, [name, plot, genres, seasons, network, motif, colors]] of series.entries()) {
    await put('tvShows', 'tv', id(i, name), name, poster(i + 21, motif, colors), plot, {
      title: name, startYear: 2023, status: 'ongoing', seasons, episodes: seasons * 8, genres,
      creator: 'Demo Studio', cast: [], rating: 8, voteCount: 0, plot, network, tmdbId: 0,
    });
  }
  for (const [i, [name, description, cuisine, priceRange, location, rating, dish, cloth]] of restaurants.entries()) {
    await put('restaurants', 'restaurants', id(i, name), name, table(i + 31, dish, cloth), description, {
      restaurantName: name, cuisine, priceRange, location, address: 'Demo address', rating, reviewCount: 0,
      specialties: [], dietaryOptions: [], ambiance: ['Casual'],
    });
  }

  // Alex is already friends with Sam and Robin; Kim is waiting for an answer.
  const connect = async (a: (typeof people)[number], b: (typeof people)[number]) => {
    await db.doc(`connectionRequests/${a.uid}_${b.uid}`).set({
      id: `${a.uid}_${b.uid}`, fromUserId: a.uid, fromUsername: a.username, fromDisplayName: a.displayName,
      toUserId: b.uid, toUsername: b.username, status: 'accepted', createdAt: now,
    });
    for (const [x, y] of [[a, b], [b, a]]) {
      await db.doc(`connections/${x.uid}_${y.uid}`).set({
        userId: x.uid, connectedUserId: y.uid, connectedUsername: y.username, connectedDisplayName: y.displayName, connectedAt: now,
      });
    }
  };
  const [alex, sam, robin, kim] = people;
  await connect(alex, sam);
  await connect(alex, robin);
  await db.doc(`connectionRequests/${kim.uid}_${alex.uid}`).set({
    id: `${kim.uid}_${alex.uid}`, fromUserId: kim.uid, fromUsername: kim.username, fromDisplayName: kim.displayName,
    toUserId: alex.uid, toUsername: alex.username, status: 'pending', createdAt: now,
  });

  // What the friends liked: as Alex likes the same things, matches appear.
  const likes = (uid: string, category: string, ids: string[]) =>
    Promise.all(
      ids.map((itemId) =>
        db.doc(`userSwipes/${uid}/swipes/${itemId}`).set({ userId: uid, itemId, trailId: itemId, category, liked: true, swipedAt: now })
      )
    );
  await likes(sam.uid, 'hikes', [id(0, hikes[0][0]), id(2, hikes[2][0]), id(4, hikes[4][0])]);
  await likes(robin.uid, 'hikes', [id(0, hikes[0][0])]);
  await likes(sam.uid, 'movies', [id(0, films[0][0]), id(2, films[2][0])]);
  await likes(robin.uid, 'restaurants', [id(0, restaurants[0][0]), id(3, restaurants[3][0])]);
  await likes(sam.uid, 'tv', [id(1, series[1][0])]);

  console.log(`\nDemo data ready. Log in as "alex" (or "sam") with password "${PASSWORD}".\n`);
}

await seed();
process.exit(0);
