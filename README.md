<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/hero-dark.webp">
    <img src="docs/media/hero-light.webp" alt="SwipeMatch. Stop asking. Start swiping. Three phones show a match list, the match moment and a film card.">
  </picture>
</p>

<p align="center">
  <a href="docs/media/film.mp4"><b>Watch the film</b></a> ·
  <a href="#try-it-locally">Try it locally</a> ·
  <a href="docs/ARCHITECTURE.md">How it works</a>
</p>

## Why

"Where should we go on Saturday?" "I'm easy, you pick." SwipeMatch ends that conversation. You and your friends swipe on the same hikes, movies, series and restaurants, and only what you both like comes back, as a match.

## Demo

<a href="docs/media/film.mp4"><img src="docs/media/loop.webp" width="100%" alt="A card leaves the phone to the right, four kinds of plans pass by, and two phones show the same match"></a>

**[Watch the 32-second film](docs/media/film.mp4)** (1080p, 60 fps, no sound)

<img src="docs/media/store/1.webp" width="32%" alt="Stop asking. Start swiping."> <img src="docs/media/store/2.webp" width="32%" alt="You both like it? It’s a match."> <img src="docs/media/store/3.webp" width="32%" alt="Not just hikes. Movies, too.">
<img src="docs/media/store/4.webp" width="32%" alt="Curious? Turn it over."> <img src="docs/media/store/5.webp" width="32%" alt="Every yes in one place."> <img src="docs/media/store/6.webp" width="32%" alt="Hikes. Movies. Series. Dinner. Together.">

The screens are real, captured from the app running on local Firebase emulators. The motion around them is animated for the film. People, places and titles are invented ([photo credits](scripts/demo/photos/CREDITS.md)).

## What it does

- **Swipe** by drag or button, and turn a card over for the details
- **Match live.** When a friend likes the same thing, both phones say so, including for likes made before you became friends
- **Four kinds of plans**: hikes, movies, series and restaurants, with more than 350 cards ready to swipe
- **Filter the deck** by difficulty, distance, genre, length, cuisine and more. In a Wi-Fi room the filter counts for everyone
- **Friends only.** You connect by username, and your swipes and matches stay between friends
- **Add your own**, through a form or by pasting an AI assistant's answer to a ready-made prompt (no AI API or key involved)
- **Start a category over** with a friend, once you both agree
- **Swipe over Wi-Fi** with people in the same place: no account, no internet
- **Install it** from the browser, or [download the Android app](https://github.com/evernerve/SwipeMatch/releases/latest) for Wi-Fi rooms

## How it works

There is no server of its own. The React app talks to Firebase, and the security rules decide what each person may read and write.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/diagrams/architecture-dark.webp">
  <img src="docs/media/diagrams/architecture-light.webp" alt="Architecture: the React app, Firebase Auth, Firestore and its security rules">
</picture>

The path from a swipe to a match, who can read what, and the screen flow are drawn in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Try it locally

You need Node.js 20 or newer and Java 21 or newer (for the Firebase emulators). No Firebase account is needed.

```bash
npm install
npm run demo
```

Open <http://localhost:5173> and log in as `alex` or `sam` with password `demo-password`. To see both sides, use a second browser or a private window. The data resets every time you restart.

## Run it against your own Firebase project

1. Create a project, enable **Email/Password** sign-in and **Firestore**.
2. `cp .env.example .env` and fill in your web app configuration.
3. Put your project ID in `.firebaserc`, then publish the security rules: `npx firebase-tools deploy --only firestore:rules`.
4. Optionally seed the curated catalogue (Munich-area trails and restaurants, well-known films and series):
   `GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json npm run seed:all`.
   Keep that key file outside the repository.
5. `npm run dev`, or `npm run build` and host `dist/`.

## Android app

The same code runs as an Android app through [Capacitor](https://capacitorjs.com). It needs Android 8.0 or newer.

**Swipe over Wi-Fi:** one person starts a room in the Android app. Everyone else on the same Wi-Fi or hotspot scans the QR code and joins in the browser, on Android or iPhone. The phone that started the room hands out the app and keeps the swipes in memory until the room ends. The cards come from the curated catalogue, with drawn pictures when there is no internet. Guest Wi-Fi networks that keep devices apart don't work; use a hotspot there. Traffic inside the room is not encrypted.

**Release build on GitHub:** add the repository secrets below, then run the *Android app* workflow. It publishes a signed `SwipeMatch.apk` as a release.

| Secret | Content |
|---|---|
| `FIREBASE_ENV` | The whole content of your `.env` file. Leave it out for an app with Wi-Fi rooms only |
| `ANDROID_KEYSTORE_BASE64` | A PKCS12 signing key with the alias `swipematch`, base64 encoded |
| `ANDROID_KEYSTORE_PASSWORD` | Its password |

Keep the signing key safe: Android only accepts an update that is signed with the same key.

**Local build** (Node.js 22, Java 21 and the Android SDK): `npm run android:sync`, then `./gradlew assembleDebug` in `android/`.

The *Android test* workflow logs in, swipes and matches on Android 13 and 16 emulators with demo data.

## Development

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the cards, the filters and the quick-add parser |
| `npm run test:rules` | Security-rule tests on the Firestore emulator |
| `npm run lint` | ESLint |
| `npm run build` | Type-check and production build |
| `npm run android:sync` | Build the web app and copy it into the Android project |
| `docs/diagrams/render.sh` | Redraw the diagrams |

### Making the film and pictures

This needs Playwright and ffmpeg, and a freshly started `npm run demo`.

```bash
node scripts/demo/film/record.mjs                   # film the app screens
node scripts/demo/film/render.mjs .film/film.mp4    # compose the film, 60 fps
node scripts/demo/film/stills.mjs                   # hero, store and preview pictures
scripts/demo/film/publish.sh .film/film.mp4         # write docs/media
```

### Where the cards come from

- **Hikes** around Munich: most routes are the shortest walk to the summit on paths from [OpenStreetMap](https://www.openstreetmap.org/copyright) (via [Overture Maps](https://overturemaps.org)), or a loop around a lake or a signed trail. The climb comes from the [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) elevation data. Check conditions and a proper map before you go.
- **Restaurants**: OpenStreetMap, © OpenStreetMap contributors, under the [ODbL](https://opendatacommons.org/licenses/odbl/).
- **Films and series**: facts from [Wikidata](https://www.wikidata.org), descriptions written for this app.
- **Mountain photos**: Wikimedia Commons. The author and licence are on the back of each card. Cards without a photo get a drawn picture.

## Limitations

- A signed-out visitor who already knows a username can look up that account's email address. Username-only login needs this without a server.
- Items added by users are hidden from non-friends by the app, not by the security rules.
- Matches are between pairs, so two friends liking the same trail shows two cards.
- Accounts and friendships created with earlier versions of this data model are not migrated.
- Curated entries link to third-party images, which may change or disappear.

## License

[MIT](LICENSE) for the code. Card data and photos keep the licences named under [Where the cards come from](#where-the-cards-come-from). The demo photos are CC BY 2.0, credited in [scripts/demo/photos/CREDITS.md](scripts/demo/photos/CREDITS.md).
