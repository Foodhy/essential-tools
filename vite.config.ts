import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: true,
    // Allow tunneled hosts (tunnelmole, ngrok, etc.) to reach the dev server.
    allowedHosts: true,
  },
  preview: {
    host: true,
    allowedHosts: true,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      workbox: {
        // Precache the light app shell only. Heavy model/engine assets under
        // /ffmpeg, /tesseract, /imgly are runtime-cached (CacheFirst) so they
        // download on first use and then work offline — keeping install small.
        globPatterns: ['**/*.{js,css,html,svg,ico,woff2,png}'],
        globIgnores: ['**/ffmpeg/**', '**/tesseract/**', '**/imgly/**'],
        navigateFallbackDenylist: [/^\/(ffmpeg|tesseract|imgly)\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/(ffmpeg|tesseract|imgly)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'ml-assets',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 },
              rangeRequests: true,
            },
          },
        ],
      },
      manifest: {
        name: 'Offline Toolbox',
        short_name: 'Toolbox',
        description: 'Offline PDF, image, audio & data tools. Files never leave your device.',
        theme_color: '#0a0a0f',
        background_color: '#0a0a0f',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  worker: {
    format: 'es',
  },
})
