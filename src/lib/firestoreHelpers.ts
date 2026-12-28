import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  deleteDoc,
  writeBatch,
  Timestamp,
  onSnapshot,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { CategoryType, Credit, SwipeItem, HikeData, MovieData, TVData, RestaurantData } from '../types/categories';

// Types
export interface Trail {
  credits?: Credit[];
  id: string;
  name: string;
  image: string;
  description: string;
  lengthKm: number;
  durationHours: number;
  difficulty: 'easy' | 'moderate' | 'difficult';
  elevationGainM: number;
  location: string;
  distanceFromMunichKm: number;
  publicTransportTime?: number; // minutes from Munich Hbf
  scenery: string;
  pathType: string;
  specialFeature?: string; // What makes this trail unique
  detailedDescription?: string; // Extended description for card back
  highlights?: string[]; // Key highlights/attractions
}

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  createdAt: Timestamp;
}

export interface Swipe {
  userId: string;
  trailId: string;
  liked: boolean;
  swipedAt: Timestamp;
}

export interface Match {
  trailId: string;
  itemId?: string;
  category?: string;
  userIds: string[];
  userProfiles: { uid: string; username: string; displayName: string }[];
  matchedAt: Timestamp;
  trail?: Trail;
  item?: SwipeItem;
}

export interface ConnectionRequest {
  id: string;
  fromUserId: string;
  fromUsername: string;
  fromDisplayName: string;
  toUserId: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Timestamp;
}

export interface Connection {
  userId: string;
  connectedUserId: string;
  connectedUsername: string;
  connectedDisplayName: string;
  connectedAt: Timestamp;
}

export interface ResetRequest {
  id: string;
  fromUserId: string;
  fromUsername: string;
  fromDisplayName: string;
  toUserId: string;
  toUsername: string;
  toDisplayName: string;
  category: CategoryType;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Timestamp;
}

// Authentication Functions

/**
 * Usernames live in their own collection, keyed by name. A signed-out visitor can
 * look up one exact name (needed for username login) but cannot list them.
 */
const getUsernameRecord = async (username: string): Promise<{ uid: string; email: string } | null> => {
  const snap = await getDoc(doc(db, 'usernames', username.trim().toLowerCase()));
  return snap.exists() ? (snap.data() as { uid: string; email: string }) : null;
};

/**
 * Sign up a new user with username, email and password
 */
export const signUp = async (username: string, email: string, password: string, displayName: string): Promise<User> => {
  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  if (await getUsernameRecord(normalizedUsername)) {
    const error: any = new Error('Username is already taken');
    error.code = 'app/username-taken';
    throw error;
  }

  const { user } = await createUserWithEmailAndPassword(auth, normalizedEmail, password);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'usernames', normalizedUsername), { uid: user.uid, email: normalizedEmail });
    batch.set(doc(db, 'users', user.uid), {
      uid: user.uid,
      displayName: displayName.trim(),
      username: normalizedUsername,
      createdAt: Timestamp.now(),
    });
    await batch.commit();
  } catch (error) {
    // Someone claimed the name in the meantime: don't leave a half-created account.
    await user.delete();
    throw error;
  }

  return user;
};

/**
 * Sign in an existing user with username and password
 */
export const signIn = async (username: string, password: string): Promise<User> => {
  const record = await getUsernameRecord(username);

  if (!record) {
    const error: any = new Error('Username not found');
    error.code = 'app/username-not-found';
    throw error;
  }

  const userCredential = await signInWithEmailAndPassword(auth, record.email, password);
  return userCredential.user;
};

/**
 * Sign out the current user
 */
export const logOut = async (): Promise<void> => {
  await signOut(auth);
};

/**
 * Get user profile from Firestore
 */
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  }
  return null;
};

// Item helpers

const getCategoryCollection = (category: CategoryType): string => {
  const collectionMap: Record<CategoryType, string> = {
    hikes: 'trails',
    movies: 'movies',
    tv: 'tvShows',
    restaurants: 'restaurants',
  };
  return collectionMap[category];
};

/**
 * Turn a stored document into a SwipeItem. Curated trails are stored flat
 * (Trail shape); everything else, including user-added trails, is already a SwipeItem.
 */
export const toSwipeItem = (category: CategoryType, id: string, data: any): SwipeItem => {
  if (category === 'hikes' && !data.categoryData) {
    const { name, image, description, credits, ...categoryData } = data as Trail;
    return { id, category, name, image, description, credits, categoryData };
  }
  return { ...data, id, category } as SwipeItem;
};

export const getItem = async (category: CategoryType, itemId: string): Promise<SwipeItem | null> => {
  const snap = await getDoc(doc(db, getCategoryCollection(category), itemId));
  return snap.exists() ? toSwipeItem(category, snap.id, snap.data()) : null;
};

// Match Functions

/**
 * Create the match for two connected users and one item, if both liked it.
 */
const createMatchIfMutual = async (
  userId: string,
  friendId: string,
  itemId: string,
  category: CategoryType
): Promise<void> => {
  const friendSwipe = await getDoc(doc(db, 'userSwipes', friendId, 'swipes', itemId));
  if (!friendSwipe.exists() || !friendSwipe.data().liked) return;

  const userIds = [userId, friendId].sort();
  const matchRef = doc(db, 'matches', `${userIds.join('_')}_${itemId}`);
  if ((await getDoc(matchRef)).exists()) return;

  const profiles = await Promise.all(userIds.map(getUserProfile));
  await setDoc(matchRef, {
    itemId,
    trailId: itemId, // Keep for backward compatibility
    category,
    userIds,
    userProfiles: userIds.map((uid, i) => ({
      uid,
      username: profiles[i]?.username || '',
      displayName: profiles[i]?.displayName || '',
    })),
    matchedAt: Timestamp.now(),
  });
};

/**
 * Likes made before two users became friends still count.
 */
const createMatchesForNewFriend = async (userId: string, friendId: string): Promise<void> => {
  const liked = await getDocs(
    query(collection(db, 'userSwipes', userId, 'swipes'), where('liked', '==', true))
  );
  for (const swipe of liked.docs) {
    await createMatchIfMutual(userId, friendId, swipe.id, swipe.data().category || 'hikes');
  }
};

/**
 * Listen to real-time updates for user matches
 */
export const subscribeToMatches = (
  userId: string,
  callback: (matches: Match[]) => void
): (() => void) => {
  const matchesRef = collection(db, 'matches');
  const q = query(matchesRef, where('userIds', 'array-contains', userId));
  
  return onSnapshot(q, async (snapshot) => {
    const matches: Match[] = [];
    
    for (const docSnap of snapshot.docs) {
      const matchData = docSnap.data();
      
      const category = (matchData.category || 'hikes') as CategoryType;
      const matchedItem = await getItem(category, matchData.itemId || matchData.trailId);
      
      matches.push({
        ...matchData,
        trail: category === 'hikes' ? matchedItem : undefined, // Keep for backward compatibility
        item: matchedItem || undefined,
      } as any);
    }
    
    callback(matches);
  });
};

// Connection Functions

/**
 * Get user by username
 */
export const getUserByUsername = async (username: string): Promise<UserProfile | null> => {
  const record = await getUsernameRecord(username);
  return record ? getUserProfile(record.uid) : null;
};

/**
 * Send a connection request to another user
 * Returns 'sent' if new request created, 'connected' if auto-accepted existing request
 */
export const sendConnectionRequest = async (toUsername: string): Promise<'sent' | 'connected'> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  
  const fromUser = await getUserProfile(auth.currentUser.uid);
  if (!fromUser) throw new Error('User profile not found');
  
  const toUser = await getUserByUsername(toUsername);
  if (!toUser) throw new Error('User not found');
  
  if (fromUser.uid === toUser.uid) {
    throw new Error('Cannot send request to yourself');
  }
  
  if (await checkConnection(toUser.uid)) {
    throw new Error('Already connected with this user');
  }
  
  // If they already asked us, accept that request instead of creating a second one
  const reverse = await getDoc(doc(db, 'connectionRequests', `${toUser.uid}_${fromUser.uid}`));
  if (reverse.exists() && reverse.data().status === 'pending') {
    await acceptConnectionRequest(reverse.id);
    return 'connected';
  }
  
  const requestRef = doc(db, 'connectionRequests', `${fromUser.uid}_${toUser.uid}`);
  const existing = await getDoc(requestRef);
  if (existing.exists() && existing.data().status === 'pending') {
    throw new Error('Connection request already sent');
  }
  
  await setDoc(requestRef, {
    id: requestRef.id,
    fromUserId: fromUser.uid,
    fromUsername: fromUser.username,
    fromDisplayName: fromUser.displayName,
    toUserId: toUser.uid,
    toUsername: toUser.username,
    status: 'pending',
    createdAt: Timestamp.now()
  });
  
  return 'sent';
};

/**
 * Get connection requests sent by current user
 */
export const getSentRequests = async (): Promise<ConnectionRequest[]> => {
  if (!auth.currentUser) return [];
  
  const requestsRef = collection(db, 'connectionRequests');
  const q = query(
    requestsRef,
    where('fromUserId', '==', auth.currentUser.uid),
    where('status', '==', 'pending')
  );
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => doc.data() as ConnectionRequest);
};

/**
 * Get connection requests received by current user
 */
export const getReceivedRequests = async (): Promise<ConnectionRequest[]> => {
  if (!auth.currentUser) return [];
  
  const requestsRef = collection(db, 'connectionRequests');
  const q = query(
    requestsRef,
    where('toUserId', '==', auth.currentUser.uid),
    where('status', '==', 'pending')
  );
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => doc.data() as ConnectionRequest);
};

/**
 * Accept a connection request
 */
export const acceptConnectionRequest = async (requestId: string): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  
  const requestRef = doc(db, 'connectionRequests', requestId);
  const requestSnap = await getDoc(requestRef);
  
  if (!requestSnap.exists()) {
    throw new Error('Request not found');
  }
  
  const request = requestSnap.data() as ConnectionRequest;
  
  if (request.status !== 'pending') {
    throw new Error('Request has already been processed');
  }
  
  await updateDoc(requestRef, { status: 'accepted' });
  
  const [fromUserProfile, toUserProfile] = await Promise.all([
    getUserProfile(request.fromUserId),
    getUserProfile(request.toUserId)
  ]);
  
  // One document per direction, with a predictable ID so security rules can check it
  const batch = writeBatch(db);
  batch.set(doc(db, 'connections', `${request.fromUserId}_${request.toUserId}`), {
    userId: request.fromUserId,
    connectedUserId: request.toUserId,
    connectedUsername: request.toUsername,
    connectedDisplayName: toUserProfile?.displayName || '',
    connectedAt: Timestamp.now()
  });
  batch.set(doc(db, 'connections', `${request.toUserId}_${request.fromUserId}`), {
    userId: request.toUserId,
    connectedUserId: request.fromUserId,
    connectedUsername: request.fromUsername,
    connectedDisplayName: fromUserProfile?.displayName || request.fromDisplayName,
    connectedAt: Timestamp.now()
  });
  await batch.commit();

  await createMatchesForNewFriend(request.toUserId, request.fromUserId);
};

/**
 * Reject a connection request
 */
export const rejectConnectionRequest = async (requestId: string): Promise<void> => {
  const requestRef = doc(db, 'connectionRequests', requestId);
  const requestSnap = await getDoc(requestRef);
  
  if (!requestSnap.exists()) {
    throw new Error('Request not found');
  }
  
  await updateDoc(requestRef, { status: 'rejected' });
};

/**
 * Get all connections for current user
 */
export const getConnections = async (): Promise<Connection[]> => {
  if (!auth.currentUser) return [];
  
  const connectionsRef = collection(db, 'connections');
  const q = query(connectionsRef, where('userId', '==', auth.currentUser.uid));
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => doc.data() as Connection);
};

/**
 * Check if current user is connected to another user
 */
export const checkConnection = async (userId: string): Promise<boolean> => {
  if (!auth.currentUser) return false;
  return (await getDoc(doc(db, 'connections', `${auth.currentUser.uid}_${userId}`))).exists();
};

/**
 * Remove a connection (unfriend): deletes both directions and the old requests,
 * so that neither side can recreate the link without asking again.
 */
export const removeConnection = async (connectedUserId: string): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in');
  }

  const me = auth.currentUser.uid;
  for (const id of [`${me}_${connectedUserId}`, `${connectedUserId}_${me}`]) {
    await deleteDoc(doc(db, 'connections', id));
    const requestRef = doc(db, 'connectionRequests', id);
    if ((await getDoc(requestRef)).exists()) await deleteDoc(requestRef);
  }
};

// ============================================================================
// MULTI-CATEGORY FUNCTIONS (NEW - Backward Compatible)
// ============================================================================

/**
 * Get all items for a specific category
 */
export const getCategoryItems = async (category: CategoryType): Promise<SwipeItem[]> => {
  const snapshot = await getDocs(collection(db, getCategoryCollection(category)));
  return snapshot.docs.map(d => toSwipeItem(category, d.id, d.data()));
};

/**
 * Get unswiped items for a specific category
 */
export const getUnswipedCategoryItems = async (
  userId: string,
  category: CategoryType
): Promise<SwipeItem[]> => {
  const allItems = await getCategoryItems(category);
  const swipedItemIds = await getUserCategorySwipes(userId, category);
  
  // Get user's connections
  const connections = await getConnections();
  const connectedUserIds = connections.map(conn => conn.connectedUserId);
  
  // Filter items based on:
  // 1. Not already swiped
  // 2. If item has createdBy (user contribution):
  //    - Show if created by current user OR
  //    - Show if created by a connected user
  // 3. If no createdBy (seed data), always show
  return allItems.filter(item => {
    // Skip if already swiped
    if (swipedItemIds.includes(item.id)) {
      return false;
    }
    
    // If no createdBy, it's seed data - always show
    if (!item.createdBy) {
      return true;
    }
    
    // Show user's own contributions
    if (item.createdBy === userId) {
      return true;
    }
    
    // Show contributions from connected users
    if (connectedUserIds.includes(item.createdBy)) {
      return true;
    }
    
    // Hide contributions from non-connected users
    return false;
  });
};

/**
 * Get user's swipes for a specific category
 */
export const getUserCategorySwipes = async (
  userId: string,
  category: CategoryType
): Promise<string[]> => {
  const swipesRef = collection(db, 'userSwipes', userId, 'swipes');
  // Old trail swipes have no category field, so hikes reads every swipe
  const snapshot = await getDocs(
    category === 'hikes' ? swipesRef : query(swipesRef, where('category', '==', category))
  );
  return snapshot.docs.map(doc => doc.id);
};

/**
 * Record a user's swipe on an item (category-aware)
 */
export const recordCategorySwipe = async (
  userId: string,
  itemId: string,
  category: CategoryType,
  liked: boolean
): Promise<void> => {
  const swipeRef = doc(db, 'userSwipes', userId, 'swipes', itemId);
  
  await setDoc(swipeRef, {
    userId,
    itemId,
    trailId: itemId, // Keep for backward compatibility
    category,
    liked,
    swipedAt: Timestamp.now(),
  });

  if (liked) {
    const connections = await getConnections();
    for (const { connectedUserId } of connections) {
      await createMatchIfMutual(userId, connectedUserId, itemId, category);
    }
  }
};

/**
 * Create a new user-contributed item
 */
export const createUserContribution = async (
  category: CategoryType,
  name: string,
  image: string,
  description: string,
  categoryData: HikeData | MovieData | TVData | RestaurantData
): Promise<string> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in to contribute');
  }

  const userId = auth.currentUser.uid;
  const userProfile = await getUserProfile(userId);

  // Validate and normalize categoryData based on category
  let validatedCategoryData: any = { ...categoryData };

  if (category === 'restaurants') {
    // Ensure required fields for restaurants
    validatedCategoryData = {
      restaurantName: validatedCategoryData.restaurantName || name,
      cuisine: validatedCategoryData.cuisine || ['International'],
      priceRange: validatedCategoryData.priceRange || '€€',
      location: validatedCategoryData.location || 'Munich',
      address: validatedCategoryData.address || 'Address not provided',
      rating: validatedCategoryData.rating || 0,
      reviewCount: validatedCategoryData.reviewCount || 0,
      phone: validatedCategoryData.phone || '',
      website: validatedCategoryData.website || '',
      hours: validatedCategoryData.hours || 'Hours not provided',
      specialties: validatedCategoryData.specialties || [],
      dietaryOptions: validatedCategoryData.dietaryOptions || [],
      ambiance: validatedCategoryData.ambiance || ['Casual'],
      ...validatedCategoryData // Preserve any additional fields
    };
  } else if (category === 'movies') {
    // Ensure required fields for movies
    validatedCategoryData = {
      title: validatedCategoryData.title || name,
      year: validatedCategoryData.year || new Date().getFullYear(),
      runtime: validatedCategoryData.runtime || 120,
      genres: validatedCategoryData.genres || ['Drama'],
      director: validatedCategoryData.director || 'Unknown',
      cast: validatedCategoryData.cast || [],
      rating: validatedCategoryData.rating || 0,
      voteCount: validatedCategoryData.voteCount || 0,
      plot: validatedCategoryData.plot || description,
      language: validatedCategoryData.language || 'English',
      country: validatedCategoryData.country || 'USA',
      tmdbId: validatedCategoryData.tmdbId || 0,
      ...validatedCategoryData
    };
  } else if (category === 'tv') {
    // Ensure required fields for TV shows
    validatedCategoryData = {
      title: validatedCategoryData.title || name,
      startYear: validatedCategoryData.startYear || new Date().getFullYear(),
      status: validatedCategoryData.status || 'ongoing',
      seasons: validatedCategoryData.seasons || 1,
      episodes: validatedCategoryData.episodes || 10,
      genres: validatedCategoryData.genres || ['Drama'],
      creator: validatedCategoryData.creator || 'Unknown',
      cast: validatedCategoryData.cast || [],
      rating: validatedCategoryData.rating || 0,
      voteCount: validatedCategoryData.voteCount || 0,
      plot: validatedCategoryData.plot || description,
      network: validatedCategoryData.network || 'Unknown',
      tmdbId: validatedCategoryData.tmdbId || 0,
      ...validatedCategoryData
    };
  } else if (category === 'hikes') {
    // Ensure required fields for hikes
    validatedCategoryData = {
      lengthKm: validatedCategoryData.lengthKm || 5,
      durationHours: validatedCategoryData.durationHours || 2,
      difficulty: validatedCategoryData.difficulty || 'moderate',
      elevationGainM: validatedCategoryData.elevationGainM || 100,
      location: validatedCategoryData.location || 'Munich Area',
      distanceFromMunichKm: validatedCategoryData.distanceFromMunichKm || 30,
      publicTransportTime: validatedCategoryData.publicTransportTime || 60,
      scenery: validatedCategoryData.scenery || 'Nature',
      pathType: validatedCategoryData.pathType || 'Trail',
      ...validatedCategoryData
    };
  }

  // Determine collection name based on category
  const collectionName = category === 'hikes' ? 'trails' : category === 'tv' ? 'tvShows' : category;
  
  // Create the item
  const itemRef = doc(collection(db, collectionName));
  const itemId = itemRef.id;

  const newItem: SwipeItem = {
    id: itemId,
    category,
    name: name.trim(),
    image: image.trim(),
    description: description.trim(),
    categoryData: validatedCategoryData,
    createdBy: userId,  // Track who created this item
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  };

  console.log('✅ Creating item with validated data:', {
    category,
    name,
    hasRequiredFields: category === 'restaurants' 
      ? 'cuisine' in validatedCategoryData && 'priceRange' in validatedCategoryData 
      : true
  });

  await setDoc(itemRef, newItem);

  // Track contribution
  const contributionRef = doc(collection(db, 'userContributions'));
  await setDoc(contributionRef, {
    id: contributionRef.id,
    userId,
    username: userProfile?.username || 'anonymous',
    displayName: userProfile?.displayName || 'Anonymous User',
    category,
    itemId,
    itemName: name,
    status: 'active',
    contributedAt: Timestamp.now(),
    upvotes: 0,
    downvotes: 0,
  });

  console.log('✨ User contribution created!', { itemId, category, userId });
  return itemId;
};

/**
 * Get all contributions by a specific user with full item data
 */
export const getUserContributions = async (userId: string): Promise<SwipeItem[]> => {
  try {
    // Query userContributions collection for this user
    // Simple query with only where clause - no orderBy to avoid composite index
    const contributionsRef = collection(db, 'userContributions');
    const q = query(
      contributionsRef,
      where('userId', '==', userId)
    );
    
    const contributionsSnapshot = await getDocs(q);
    
    // Collect all contributions with their timestamps for sorting
    const contributionsWithTime: Array<{ item: SwipeItem; contributedAt: any }> = [];
    
    // Fetch each actual item (only active contributions)
    for (const contributionDoc of contributionsSnapshot.docs) {
      const contribution = contributionDoc.data();
      
      // Filter by status in memory
      if (contribution.status !== 'active') {
        continue;
      }
      
      const { category, itemId, contributedAt } = contribution;
      
      // Determine collection name
      const collectionName = category === 'hikes' ? 'trails' : category === 'tv' ? 'tvShows' : category;
      
      console.log(`Fetching contribution: category=${category}, collection=${collectionName}, itemId=${itemId}`);
      
      // Fetch the actual item
      const itemRef = doc(db, collectionName, itemId);
      const itemDoc = await getDoc(itemRef);
      
      if (itemDoc.exists()) {
        const itemData = toSwipeItem(category, itemDoc.id, itemDoc.data());
        // Ensure the item has required fields
        if (itemData.name) {
          contributionsWithTime.push({
            item: {
              ...itemData,
              id: itemDoc.id, // Ensure ID is set
            },
            contributedAt
          });
        } else {
          console.warn(`Item ${itemId} in ${collectionName} has missing required fields:`, itemData);
        }
      } else {
        console.warn(`Item ${itemId} not found in collection ${collectionName}`);
      }
    }
    
    // Sort by contributedAt in memory (newest first)
    contributionsWithTime.sort((a, b) => {
      const timeA = a.contributedAt?.toMillis?.() || 0;
      const timeB = b.contributedAt?.toMillis?.() || 0;
      return timeB - timeA;
    });
    
    // Extract just the items
    return contributionsWithTime.map(c => c.item);
  } catch (error) {
    console.error('Error fetching user contributions:', error);
    throw error;
  }
};

/**
 * Update a user contribution
 */
export const updateUserContribution = async (
  itemId: string,
  category: CategoryType,
  updates: Partial<SwipeItem>
): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in to update items');
  }

  const userId = auth.currentUser.uid;
  
  // Verify ownership by checking userContributions collection
  const contributionsRef = collection(db, 'userContributions');
  const q = query(
    contributionsRef,
    where('userId', '==', userId),
    where('itemId', '==', itemId)
  );
  
  const contributionsSnapshot = await getDocs(q);
  
  if (contributionsSnapshot.empty) {
    throw new Error('You can only edit your own contributions');
  }
  
  // Determine collection name
  const collectionName = category === 'hikes' ? 'trails' : category === 'tv' ? 'tvShows' : category;
  const itemRef = doc(db, collectionName, itemId);
  
  // Check if item exists
  const itemDoc = await getDoc(itemRef);
  if (!itemDoc.exists()) {
    throw new Error('Item not found');
  }
  
  // For items with createdBy field, verify it matches (extra security for new items)
  const itemData = itemDoc.data() as SwipeItem;
  if (itemData.createdBy && itemData.createdBy !== userId) {
    throw new Error('You can only edit your own contributions');
  }
  
  // Update the item
  await updateDoc(itemRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
  
  console.log('✅ Contribution updated!', { itemId, category });
};

/**
 * Delete a user contribution (soft delete)
 */
export const deleteUserContribution = async (
  itemId: string,
  category: CategoryType
): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in to delete items');
  }

  const userId = auth.currentUser.uid;
  
  // Verify ownership by checking userContributions collection
  const contributionsRef = collection(db, 'userContributions');
  const q = query(
    contributionsRef,
    where('userId', '==', userId),
    where('itemId', '==', itemId)
  );
  
  const contributionsSnapshot = await getDocs(q);
  
  if (contributionsSnapshot.empty) {
    throw new Error('You can only delete your own contributions');
  }
  
  // Determine collection name
  const collectionName = category === 'hikes' ? 'trails' : category === 'tv' ? 'tvShows' : category;
  const itemRef = doc(db, collectionName, itemId);
  
  // Check if item exists
  const itemDoc = await getDoc(itemRef);
  if (!itemDoc.exists()) {
    throw new Error('Item not found');
  }
  
  // For items with createdBy field, verify it matches (extra security for new items)
  const itemData = itemDoc.data() as SwipeItem;
  if (itemData.createdBy && itemData.createdBy !== userId) {
    throw new Error('You can only delete your own contributions');
  }
  
  // Delete the item from the collection
  await deleteDoc(itemRef);
  
  // Update userContributions status to deleted
  for (const contributionDoc of contributionsSnapshot.docs) {
    await updateDoc(doc(db, 'userContributions', contributionDoc.id), {
      status: 'deleted',
      deletedAt: Timestamp.now(),
    });
  }
  
  console.log('🗑️ Contribution deleted!', { itemId, category });
};

// ============================================================================
// RESET MATCHES FUNCTIONS
// ============================================================================

/**
 * Send a reset request to a connected friend for a specific category
 */
export const sendResetRequest = async (
  toUserId: string,
  category: CategoryType
): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in');
  }

  const fromUserId = auth.currentUser.uid;

  // Check if users are connected
  const isConnected = await checkConnection(toUserId);
  if (!isConnected) {
    throw new Error('You must be connected with this user first');
  }

  // Get both user profiles
  const [fromProfile, toProfile] = await Promise.all([
    getUserProfile(fromUserId),
    getUserProfile(toUserId)
  ]);

  if (!fromProfile || !toProfile) {
    throw new Error('User profile not found');
  }

  // Only one pending request per pair and category, in either direction
  for (const id of [`${fromUserId}_${toUserId}_${category}`, `${toUserId}_${fromUserId}_${category}`]) {
    const existing = await getDoc(doc(db, 'resetRequests', id));
    if (existing.exists() && existing.data().status === 'pending') {
      throw new Error('There is already a pending reset request for this category');
    }
  }

  // Create the reset request
  const resetRequestRef = doc(db, 'resetRequests', `${fromUserId}_${toUserId}_${category}`);
  await setDoc(resetRequestRef, {
    fromUserId,
    fromUsername: fromProfile.username,
    fromDisplayName: fromProfile.displayName,
    toUserId,
    toUsername: toProfile.username,
    toDisplayName: toProfile.displayName,
    category,
    status: 'pending',
    createdAt: Timestamp.now(),
  });

  console.log('✅ Reset request sent!', { fromUserId, toUserId, category });
};

/**
 * Get reset requests sent by current user
 */
export const getSentResetRequests = async (): Promise<ResetRequest[]> => {
  if (!auth.currentUser) return [];

  const resetRequestsRef = collection(db, 'resetRequests');
  const q = query(
    resetRequestsRef,
    where('fromUserId', '==', auth.currentUser.uid),
    where('status', '==', 'pending')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as ResetRequest));
};

/**
 * Get reset requests received by current user
 */
export const getReceivedResetRequests = async (): Promise<ResetRequest[]> => {
  if (!auth.currentUser) return [];

  const resetRequestsRef = collection(db, 'resetRequests');
  const q = query(
    resetRequestsRef,
    where('toUserId', '==', auth.currentUser.uid),
    where('status', '==', 'pending')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  } as ResetRequest));
};

/**
 * Accept a reset request and clear mutual matches for that category
 */
export const acceptResetRequest = async (requestId: string): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in');
  }

  const requestRef = doc(db, 'resetRequests', requestId);
  const requestSnap = await getDoc(requestRef);
  
  if (!requestSnap.exists()) {
    throw new Error('Reset request not found');
  }

  const request = requestSnap.data() as Omit<ResetRequest, 'id'>;
  
  if (request.toUserId !== auth.currentUser.uid) {
    throw new Error('You can only accept requests sent to you');
  }

  if (request.status !== 'pending') {
    throw new Error('This request has already been processed');
  }

  // Update request status
  await updateDoc(requestRef, {
    status: 'accepted',
    acceptedAt: Timestamp.now(),
  });

  const me = request.toUserId;
  const friend = request.fromUserId;
  const likedBy = async (uid: string) => {
    const snap = await getDocs(query(
      collection(db, 'userSwipes', uid, 'swipes'),
      where('category', '==', request.category),
      where('liked', '==', true)
    ));
    return snap.docs.map(d => d.id);
  };

  const [mine, theirs] = await Promise.all([likedBy(me), likedBy(friend)]);
  const mutual = mine.filter(id => theirs.includes(id));

  // Remove the matches and both likes so these items come back for swiping
  const matches = await getDocs(query(collection(db, 'matches'), where('userIds', 'array-contains', me)));
  for (const match of matches.docs) {
    const data = match.data();
    if ((data.category || 'hikes') === request.category && data.userIds.includes(friend)) {
      await deleteDoc(match.ref);
    }
  }
  for (const itemId of mutual) {
    await deleteDoc(doc(db, 'userSwipes', friend, 'swipes', itemId));
    await deleteDoc(doc(db, 'userSwipes', me, 'swipes', itemId));
  }

  // Done: removing the request also withdraws the permission it granted
  await deleteDoc(requestRef);
};

/**
 * Reject a reset request
 */
export const rejectResetRequest = async (requestId: string): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in');
  }

  const requestRef = doc(db, 'resetRequests', requestId);
  const requestSnap = await getDoc(requestRef);
  
  if (!requestSnap.exists()) {
    throw new Error('Reset request not found');
  }

  const request = requestSnap.data() as Omit<ResetRequest, 'id'>;
  
  if (request.toUserId !== auth.currentUser.uid) {
    throw new Error('You can only reject requests sent to you');
  }

  // Update request status
  await updateDoc(requestRef, {
    status: 'rejected',
    rejectedAt: Timestamp.now(),
  });

  console.log('❌ Reset request rejected', { requestId });
};

/**
 * Cancel a sent reset request
 */
export const cancelResetRequest = async (requestId: string): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error('You must be logged in');
  }

  const requestRef = doc(db, 'resetRequests', requestId);
  const requestSnap = await getDoc(requestRef);
  
  if (!requestSnap.exists()) {
    throw new Error('Reset request not found');
  }

  const request = requestSnap.data() as Omit<ResetRequest, 'id'>;
  
  if (request.fromUserId !== auth.currentUser.uid) {
    throw new Error('You can only cancel your own requests');
  }

  // Delete the request
  await deleteDoc(requestRef);

  console.log('🚫 Reset request cancelled', { requestId });
};

