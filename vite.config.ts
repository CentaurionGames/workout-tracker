import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Must match the repository name, as GitHub Pages serves the app from /workout-tracker/.
const base = '/workout-tracker/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // Never reload by itself, as that could happen mid-workout.
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'], cleanupOutdatedCaches: true },
      manifest: {
        id: base,
        name: 'Workout tracker',
        short_name: 'Workouts',
        description: 'Log home dumbbell workouts and see what to lift next.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0B0C0E',
        theme_color: '#0B0C0E',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
