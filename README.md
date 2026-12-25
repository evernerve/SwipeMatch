# HikeMatch · SwipeMatch

**Swipe on hikes, films, series and restaurants. When a friend likes the same one, it's a match.**

It began as a way to agree on a hike (HikeMatch) and grew into four categories under the app name SwipeMatch. It is an installable web app built with React, TypeScript and Firebase.

![Four screens: a trail card, its details, a friend's match list and a film card](docs/media/hero.png)

## See it work

Alex swipes on the left. Sam's match list on the right updates by itself.

![Two phones side by side: swipes on one create matches on the other](docs/media/demo.gif)

[Watch as video (MP4)](docs/media/demo.mp4). The recording is the real app running on local Firebase emulators with invented people and places and code-drawn artwork, played at 1.5× speed.

## Features

- **Swipe cards** for four categories, by drag or button, with a flip side for details
- **Friends** through username requests; matches, swipes and shared items stay between friends
- **Live matches** through Firestore listeners, including likes made before you became friends
- **Your own items**, added through a form or by pasting an AI assistant's answer to a ready-made prompt (no AI API or key involved)
- **Reset a category** with a friend, only after both agree
- **Installable** as a progressive web app

![The four categories](docs/media/categories.png)
![Login, friends, matches and swipe history](docs/media/social.png)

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

## Development

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the quick-add parser |
| `npm run test:rules` | Security-rule tests on the Firestore emulator |
| `npm run lint` | ESLint |
| `npm run build` | Type-check and production build |
| `node scripts/demo/capture.mjs` | Re-record the media above (needs a fresh `npm run demo`, Playwright and ffmpeg) |

How the data, matching and security rules fit together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Limitations

- A signed-out visitor who already knows a username can look up that account's email address. Username-only login needs this without a server.
- Items added by users are hidden from non-friends by the app, not by the security rules.
- Matches are between pairs, so two friends liking the same trail shows two cards.
- Accounts and friendships created with earlier versions of this data model are not migrated.
- Curated entries link to third-party images, which may change or disappear.

## License

[MIT](LICENSE)
