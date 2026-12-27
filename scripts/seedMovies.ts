import { db, Timestamp } from './admin';
import { movies as movieData } from '../src/data/movies';

async function seedMovies() {
  console.log('🎬 Starting to seed movies...');
  
  try {
    for (const movie of movieData) {
      const movieId = movie.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const now = Timestamp.now();
      await db.collection('movies').doc(movieId).set({
        ...movie,
        id: movieId,
        createdAt: now,
        updatedAt: now
      });
      console.log(`✅ Added: ${movie.name}`);
    }
    
    console.log(`\n🎉 Successfully seeded ${movieData.length} movies!`);
  } catch (error) {
    console.error('❌ Error seeding movies:', error);
    throw error;
  }
}

export const done = seedMovies();
