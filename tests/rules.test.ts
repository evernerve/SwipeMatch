// Run with `npm run test:rules` (starts the Firestore emulator).
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-swipematch',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => env.cleanup());

beforeEach(async () => {
  users.clear();
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'usernames/ann'), { uid: 'ann', email: 'ann@example.com' });
    await setDoc(doc(db, 'trails/curated'), { name: 'Curated trail' });
    await setDoc(doc(db, 'userSwipes/ann/swipes/curated'), { userId: 'ann', liked: true, category: 'hikes' });
  });
});

// One Firestore instance per user and test; asking a context twice throws.
const users = new Map<string, ReturnType<ReturnType<RulesTestEnvironment['authenticatedContext']>['firestore']>>();
const as = (uid: string) => {
  if (!users.has(uid)) users.set(uid, env.authenticatedContext(uid, { email: `${uid}@example.com` }).firestore());
  return users.get(uid)!;
};

const befriend = () =>
  env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'connections/bob_ann'), { userId: 'bob', connectedUserId: 'ann' });
    await setDoc(doc(db, 'connections/ann_bob'), { userId: 'ann', connectedUserId: 'bob' });
  });

const match = { userIds: ['ann', 'bob'], itemId: 'curated' };

describe('firestore.rules', () => {
  it('lets a visitor look up one username but not list them', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, 'usernames/ann')));
    await assertFails(getDocs(collection(db, 'usernames')));
  });

  it('does not let anyone take over a username', async () => {
    await assertFails(setDoc(doc(as('bob'), 'usernames/ann'), { uid: 'bob', email: 'bob@example.com' }));
  });

  it('keeps curated items read-only and hidden from visitors', async () => {
    await assertSucceeds(getDoc(doc(as('bob'), 'trails/curated')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'trails/curated')));
    await assertFails(updateDoc(doc(as('bob'), 'trails/curated'), { name: 'Changed' }));
  });

  it('shows swipes to friends only', async () => {
    await assertFails(getDoc(doc(as('bob'), 'userSwipes/ann/swipes/curated')));
    await befriend();
    await assertSucceeds(getDoc(doc(as('bob'), 'userSwipes/ann/swipes/curated')));
  });

  it('creates a match only when two friends both liked the item', async () => {
    await befriend();
    await assertFails(setDoc(doc(as('bob'), 'matches/ann_bob_curated'), match));
    await setDoc(doc(as('bob'), 'userSwipes/bob/swipes/curated'), { userId: 'bob', liked: true, category: 'hikes' });
    await assertSucceeds(setDoc(doc(as('bob'), 'matches/ann_bob_curated'), match));
    await assertFails(getDoc(doc(as('eve'), 'matches/ann_bob_curated')));
    await assertSucceeds(getDocs(query(collection(as('bob'), 'matches'), where('userIds', 'array-contains', 'bob'))));
  });

  it('needs an accepted request before a connection exists', async () => {
    const connection = { userId: 'bob', connectedUserId: 'ann' };
    await assertFails(setDoc(doc(as('bob'), 'connections/bob_ann'), connection));
    await setDoc(doc(as('bob'), 'connectionRequests/bob_ann'), { fromUserId: 'bob', toUserId: 'ann', status: 'pending' });
    await assertFails(updateDoc(doc(as('bob'), 'connectionRequests/bob_ann'), { status: 'accepted' }));
    await assertSucceeds(updateDoc(doc(as('ann'), 'connectionRequests/bob_ann'), { status: 'accepted' }));
    await assertSucceeds(setDoc(doc(as('bob'), 'connections/bob_ann'), connection));
    await assertSucceeds(getDocs(query(collection(as('bob'), 'connections'), where('userId', '==', 'bob'))));
  });

  it('lets a friend delete a like only after the owner asked for a reset', async () => {
    await befriend();
    const like = doc(as('bob'), 'userSwipes/ann/swipes/curated');
    await assertFails(deleteDoc(like));
    await setDoc(doc(as('ann'), 'resetRequests/ann_bob_hikes'), {
      fromUserId: 'ann', toUserId: 'bob', category: 'hikes', status: 'pending',
    });
    await assertSucceeds(deleteDoc(like));
  });
});
