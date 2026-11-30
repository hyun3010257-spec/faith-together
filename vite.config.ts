import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  build: { rollupOptions: { output: { manualChunks(id) {
    if (id.includes('/node_modules/firebase/') || id.includes('/node_modules/@firebase/')) return 'firebase'
  } } } },
  plugins: [react(), tailwind(), VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{html,js,css,png,woff2}'], navigateFallback: 'index.html' },
    manifest: {
      name: '우리, 믿음으로 잇다', short_name: '믿음으로 잇다', lang: 'ko',
      theme_color: '#f8f6ee', background_color: '#f8f6ee', display: 'standalone', start_url: './',
      icons: [192, 512].map(size => ({ src: `icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
    },
  })],
})
