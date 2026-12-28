import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const sha = () => { try { return process.env.VERCEL_GIT_COMMIT_SHA ?? execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return 'dev' } }
export default defineConfig({
  define: { __BUILD__: JSON.stringify(sha().slice(0, 7)) },
  build: { chunkSizeWarningLimit: 1500 },
  plugins: [react(), VitePWA({
    // A new version waits for the reader to accept it, so an update never interrupts practice.
    registerType: 'prompt',
    includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
    manifest: {
      name: 'Strings', short_name: 'Strings', description: 'Your personal electric guitar studio', start_url: '/', display: 'standalone', background_color: '#121212', theme_color: '#121212',
      icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], maximumFileSizeToCacheInBytes: 4_000_000, navigateFallback: '/index.html' },
  })],
})
