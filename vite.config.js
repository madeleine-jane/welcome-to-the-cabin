import { defineConfig } from 'vite';

// The source-material folders are large and never imported, so don't watch them.
export default defineConfig({
  server: {
    watch: { ignored: ['**/cabin photos/**', '**/cabin_photos/**', '**/location_photos/**', '**/cabin_videos/**', '**/assets/**'] },
  },
});
