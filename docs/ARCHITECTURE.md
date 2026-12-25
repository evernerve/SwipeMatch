# Architecture

The app is a single-page React client. There is no custom server: Firebase Authentication handles accounts and Firestore stores everything, so the security rules are the backend's only line of defence.

```mermaid
flowchart LR
  UI["React pages<br/>Discover · Swipes · Friends · Matches · Mine"] --> H["firestoreHelpers.ts"]
  H --> A[("Firebase Auth")]
  H --> F[("Firestore")]
  R["firestore.rules"] -. guards .-> F
  S["seed scripts (Admin SDK)"] --> F
```

## Data

| Collection | Document ID | Who can read it |
|---|---|---|
| `usernames` | the username | anyone, one name at a time (used for login) |
| `users` | user ID | signed-in users; no email stored here |
| `trails`, `movies`, `tvShows`, `restaurants` | item ID | signed-in users |
| `userSwipes/{user}/swipes` | item ID | the owner and their friends |
| `connectionRequests` | `from_to` | sender and recipient |
| `connections` | `user_friend` (one per direction) | the two friends |
| `matches` | `userA_userB_item` | the two members |
| `resetRequests` | `from_to_category` | sender and recipient |
| `userContributions` | generated | the contributor |

The IDs are predictable on purpose: rules can only look documents up by path, so "are these two friends?" has to be a single path.

## Matching

```mermaid
sequenceDiagram
  participant A as Alex
  participant DB as Firestore
  participant S as Sam
  S->>DB: like "Mirror Lake Loop"
  A->>DB: like "Mirror Lake Loop"
  A->>DB: for each friend, did they like it?
  A->>DB: create match (rules re-check both likes)
  DB-->>S: listener delivers the new match
```

Accepting a friend request runs the same check over earlier likes.

Because the client creates matches, the rules verify the claim: a match is accepted only if both members really liked the item and the writer is one of them.

## Resetting a category

One friend asks; the other accepts. Only while that request exists may the second friend delete the first one's likes in that category. The request is removed once the reset is done.

## Two item shapes

Curated trails are stored flat, everything else as `{ name, image, description, categoryData }`. `toSwipeItem` in `firestoreHelpers.ts` converts both into one shape.
