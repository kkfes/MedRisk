/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The FastAPI backend (DIP-18) is not deployed yet. When it runs locally on
    // port 8000, the dev server forwards /api to it, so the same frontend code
    // works in mock mode and in live mode.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // The longest page tests take 2 s here and passed the default 5 s on a busy CI machine.
    testTimeout: 20_000,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
