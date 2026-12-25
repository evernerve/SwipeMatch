// Seed scripts write with the Admin SDK, which is not subject to the security rules.
// Against the emulators no credentials are needed; for a real project set
// GOOGLE_APPLICATION_CREDENTIALS to a service-account key file (never commit it).
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { config } from 'dotenv';

config();

const app = initializeApp({
  projectId: process.env.GCLOUD_PROJECT || process.env.VITE_FIREBASE_PROJECT_ID,
});

export const db = getFirestore(app);
export const auth = getAuth(app);
export { Timestamp };
