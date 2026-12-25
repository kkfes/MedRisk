import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * The page of the test laboratory (FR-31), a site of its own: `npm run dev:lab`.
 * Its server adds the key of the laboratory, so the key never reaches the browser.
 */
export default defineConfig({
  plugins: [react()],
  // The icons, the manifest and the service worker belong to MedRisk.
  publicDir: false,
  server: {
    port: 5174,
    open: '/test-lab.html',
    proxy: {
      '/fhir': {
        target: 'http://127.0.0.1:8000',
        rewrite: (path) => `/api/v1${path}`,
        headers: { Authorization: `Bearer ${process.env.LAB_API_KEY ?? ''}` },
      },
    },
  },
  build: {
    outDir: 'dist-lab',
    rollupOptions: { input: 'test-lab.html' },
  },
})
