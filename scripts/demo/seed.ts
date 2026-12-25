// Fills the local emulators with made-up people, places and titles for `npm run demo`.
// Nothing here is real user data, and it refuses to run against a real project.
import { readFileSync } from 'node:fs';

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

const photo = (name: string) =>
  `data:image/jpeg;base64,${readFileSync(new URL(`./photos/${name}.jpg`, import.meta.url)).toString('base64')}`;

// Listed in the order they should appear: the app shows the last document ID first.
const hikes = [
  ['Rose Peak', 'A steep climb to the ridge that turns pink before breakfast.', 11, 5, 'difficult', 980, 'Hinterau', 88, 95, 'Summit panorama', 'Rocky path', 'rose'],
  ['Mirror Lake', 'An easy loop around a lake so still it doubles the mountains.', 9, 2.5, 'easy', 180, 'Seewald', 55, 65, 'Lake and peaks', 'Lakeside path', 'lake'],
  ['Ropewalk Trail', 'Across the gorge on a hanging bridge, back through the pines.', 13, 4.5, 'moderate', 620, 'Oberried', 72, 80, 'Gorge and forest', 'Mountain trail', 'bridge'],
  ['Twin Falls', 'Two waterfalls, one after the other, and a picnic rock below.', 6, 2, 'easy', 150, 'Klammbach', 38, 45, 'Waterfalls', 'Forest path', 'falls'],
  ['Fern Hollow', 'Follow the stream uphill until the trees open around the falls.', 8, 3, 'easy', 240, 'Almkirchen', 49, 58, 'Forest stream', 'Riverside path', 'glen'],
] as const;

const films: [string, string, string[], number, number, string][] = [
  ['The Long Orbit', 'A repair crew has one pass left to bring a silent station home.', ['Sci-Fi', 'Drama'], 118, 7.9, 'orbit'],
  ['Saltwater Summer', 'Two siblings reopen a beach club the town gave up on.', ['Comedy', 'Family'], 101, 7.4, 'summer'],
  ['The Last Watchtower', 'Every night one light answers from a ruin nobody has entered.', ['Mystery', 'Thriller'], 109, 8.1, 'watch'],
  ['Paper Mountains', 'A mapmaker sets out to find a valley that only appears on one chart.', ['Adventure'], 124, 7.7, 'paper'],
];

const series: [string, string, string[], number, string, string][] = [
  ['Low Tide', 'A harbour detective reads the secrets the sea leaves behind.', ['Crime'], 3, 'Northlight', 'tide'],
  ['Violet Hour', 'Strangers meet on the same beach on the one night the stars go out.', ['Drama', 'Sci-Fi'], 2, 'Cedar', 'violet'],
  ['Keeper’s Light', 'A city chef inherits a lighthouse and all of its guests.', ['Comedy'], 1, 'Northlight', 'keeper'],
  ['Under Pressure', 'Four researchers share one hut and a geyser that refuses to be on time.', ['Comedy', 'Drama'], 2, 'Cedar', 'geyser'],
];

const restaurants: [string, string, string[], string, string, number, string][] = [
  ['Noodle Harbour', 'Slow-cooked broth and hand-pulled noodles at a long wooden counter.', ['Japanese', 'Ramen'], '€€', 'Old Town', 4.6, 'ramen'],
  ['Forno Verde', 'Wood-fired pizza and a courtyard full of herbs.', ['Italian', 'Pizza'], '€€', 'Riverside', 4.4, 'pizza'],
  ['Little Lantern', 'Dumplings folded to order, with a chilli oil worth the queue.', ['Chinese', 'Dumplings'], '€', 'Station District', 4.7, 'dumplings'],
  ['The Blue Plate', 'Whatever the market had this morning, piled high.', ['Seasonal', 'Salads'], '€€', 'Market Quarter', 4.3, 'salad'],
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
    const [name, description, lengthKm, durationHours, difficulty, elevationGainM, location, distanceFromMunichKm, publicTransportTime, scenery, pathType, image] = h;
    await put('trails', 'hikes', id(i, name), name, photo(image), description, {
      lengthKm, durationHours, difficulty, elevationGainM, location, distanceFromMunichKm, publicTransportTime, scenery, pathType,
      detailedDescription: `${description} The path is well marked from the village, and the descent follows the same valley back to the bus stop.`,
      highlights: ['Signposted from the village', 'Bench at the viewpoint', 'Bus back every hour'],
    });
  }
  for (const [i, [name, plot, genres, runtime, rating, image]] of films.entries()) {
    await put('movies', 'movies', id(i, name), name, photo(image), plot, {
      title: name, year: 2024, runtime, genres, director: 'Demo Studio', cast: [], rating, voteCount: 0,
      plot, language: 'English', country: 'Demo', tmdbId: 0,
    });
  }
  for (const [i, [name, plot, genres, seasons, network, image]] of series.entries()) {
    await put('tvShows', 'tv', id(i, name), name, photo(image), plot, {
      title: name, startYear: 2023, status: 'ongoing', seasons, episodes: seasons * 8, genres,
      creator: 'Demo Studio', cast: [], rating: 8, voteCount: 0, plot, network, tmdbId: 0,
    });
  }
  for (const [i, [name, description, cuisine, priceRange, location, rating, image]] of restaurants.entries()) {
    await put('restaurants', 'restaurants', id(i, name), name, photo(image), description, {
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
  await likes(sam.uid, 'hikes', [id(0, hikes[0][0]), id(1, hikes[1][0]), id(3, hikes[3][0])]);
  await likes(robin.uid, 'hikes', [id(4, hikes[4][0])]);
  await likes(sam.uid, 'movies', [id(0, films[0][0]), id(2, films[2][0])]);
  await likes(robin.uid, 'restaurants', [id(0, restaurants[0][0]), id(2, restaurants[2][0])]);
  await likes(sam.uid, 'tv', [id(1, series[1][0])]);

  console.log(`\nDemo data ready. Log in as "alex" (or "sam") with password "${PASSWORD}".\n`);
}

await seed();
process.exit(0);
