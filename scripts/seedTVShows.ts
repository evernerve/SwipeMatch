import { db, Timestamp } from './admin';
import { tvShows as tvData } from '../src/data/tv';

async function seedTVShows() {
  console.log('📺 Starting to seed TV shows...');
  
  try {
    for (const show of tvData) {
      const showId = show.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const now = Timestamp.now();
      await db.collection('tvShows').doc(showId).set({
        ...show,
        id: showId,
        createdAt: now,
        updatedAt: now
      });
      console.log(`✅ Added: ${show.name}`);
    }
    
    console.log(`\n🎉 Successfully seeded ${tvData.length} TV shows!`);
  } catch (error) {
    console.error('❌ Error seeding TV shows:', error);
    throw error;
  }
}

export const done = seedTVShows();
