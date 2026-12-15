import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so the build works from a subfolder like
  // madeleine-jane.github.io/welcome-to-the-cabin/ as well as locally.
  base: './',
  // The source-material folders are large and never imported, so don't watch them.
  server: {
    watch: { ignored: ['**/cabin photos/**', '**/cabin_photos/**', '**/location_photos/**', '**/cabin_videos/**', '**/assets/**'] },
  },
});
