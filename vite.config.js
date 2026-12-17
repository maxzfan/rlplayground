import { defineConfig } from 'vite'
import { api } from './api.js'
export default defineConfig({
  optimizeDeps: { include: ['@dimforge/rapier3d-compat'] },
  server: {
    fs: {
      deny: [
        '.data/**',
        '**/*.sqlite*',
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
      ],
    },
  },
  plugins: [
    {
      name: 'daily',
      configureServer(s) {
        s.middlewares.use(api)
      },
      configurePreviewServer(s) {
        s.middlewares.use(api)
      },
    },
  ],
})
