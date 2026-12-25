// Seeds the curated catalogue (real Munich-area trails and restaurants, well-known films and series).
async function seedAll() {
  for (const script of ['./seedTrails', './seedMovies', './seedTVShows', './seedRestaurants']) {
    await (await import(script)).done;
  }
}

seedAll().then(
  () => process.exit(0),
  (error) => {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
);
