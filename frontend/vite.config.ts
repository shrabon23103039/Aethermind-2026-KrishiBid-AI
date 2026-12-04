import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'assets/brand/03_App_Icons_And_Favicons/favicon.ico',
        'assets/brand/01_Source_Vectors_SVG/krishibid-ai_symbol-only.svg',
      ],
      manifest: {
        name: 'KrishiBid AI — কৃষিবিড এআই (Round 1 Demo)',
        short_name: 'KrishiBid AI',
        description:
          'Interactive Round 1 frontend demonstration of KrishiBid AI: transparent agricultural markets, direct farmer-to-buyer bidding, and AI crop intelligence',
        lang: 'bn',
        theme_color: '#14532D',
        background_color: '#FFFFFF',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/assets/brand/03_App_Icons_And_Favicons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/assets/brand/03_App_Icons_And_Favicons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/assets/brand/03_App_Icons_And_Favicons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /\/(?:img|assets\/agriculture)\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'kb-site-images',
              expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(here, 'src'),
      '@krishibid/shared/roles': path.resolve(here, 'src/types/roles.ts'),
      '@krishibid/shared': path.resolve(here, 'src/types/krishibid.ts'),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    manifest: true,
    chunkSizeWarningLimit: 250,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query'],
          i18n: ['i18next', 'react-i18next'],
        },
      },
    },
  },
});
