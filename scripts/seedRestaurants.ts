import { db, Timestamp } from './admin';
import { restaurants as restaurantData } from '../src/data/restaurants';

async function seedRestaurants() {
  console.log('🍽️ Starting to seed restaurants...');
  
  try {
    for (const restaurant of restaurantData) {
      const restaurantId = restaurant.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const now = Timestamp.now();
      await db.collection('restaurants').doc(restaurantId).set({
        ...restaurant,
        id: restaurantId,
        createdAt: now,
        updatedAt: now
      });
      console.log(`✅ Added: ${restaurant.name}`);
    }
    
    console.log(`\n🎉 Successfully seeded ${restaurantData.length} restaurants!`);
  } catch (error) {
    console.error('❌ Error seeding restaurants:', error);
    throw error;
  }
}

export const done = seedRestaurants();
