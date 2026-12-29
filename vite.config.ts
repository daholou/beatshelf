import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // A new version waits until the app is closed. Reloading by itself would cut the sound.
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{html,js,css,svg,png,woff2}'] },
      manifest: {
        id: '/',
        name: 'BeatShelf',
        short_name: 'BeatShelf',
        description: 'Ambient soundscape mixer that generates every sound on your device.',
        display: 'standalone',
        theme_color: '#18213a',
        background_color: '#0a0f1c',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
