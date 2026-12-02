import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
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
  optimizeDeps: {
    // Exclude Firebase from pre-bundling to avoid import errors during static analysis
    // Firebase will be loaded at runtime when needed
    exclude: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    strictPort: true,
    allowedHosts: true,
    hmr: false,
  },
})
