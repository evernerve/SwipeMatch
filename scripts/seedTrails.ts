import { db } from './admin';
import { hikes as munichTrails } from '../src/data/hikes';

async function seedTrails() {
  console.log('Starting to seed trails...\n');

  try {
    for (const trail of munichTrails) {
      await db.collection('trails').doc(trail.id).set(trail);
      console.log(`✅ Added/Updated: ${trail.name}`);
    }

    console.log('\n🎉 Successfully seeded the trails!');
    console.log(`Total trails: ${munichTrails.length}`);
    
  } catch (error) {
    console.error('❌ Error seeding trails:', error);
  }

}

export const done = seedTrails();
