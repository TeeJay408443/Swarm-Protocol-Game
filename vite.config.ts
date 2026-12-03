import { createRequire } from 'node:module'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function ensureFirebaseDependencies(): void {
  const req = createRequire(import.meta.url)
  try {
    req.resolve('firebase/app')
    req.resolve('firebase/auth')
    req.resolve('firebase/firestore')
    return
  } catch {
    // Missing in node_modules (for example right after pulling updates on Replit)
    // Instead of blocking the build, we'll let the dynamic imports handle it
    console.warn('[vite] Firebase not found in node_modules. It will be loaded dynamically when needed.')
    console.warn('[vite] To install Firebase, run: npm install')
  }
}

ensureFirebaseDependencies()

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  optimizeDeps: {
    // Exclude Firebase from pre-bundling to avoid import errors during static analysis
    // Firebase will be loaded at runtime when needed
    exclude: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase-vendor'
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) return 'react-vendor'
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 5000,
    strictPort: true,
    allowedHosts: true,
    hmr: false,
  },
})
