/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5273,
    strictPort: true,
    // API_TARGET lets the end to end tests talk to their own backend
    proxy: {
      '/api': process.env.API_TARGET ?? 'http://localhost:8100',
      '/uploads': process.env.API_TARGET ?? 'http://localhost:8100',
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.spec.ts'],
  },
})
