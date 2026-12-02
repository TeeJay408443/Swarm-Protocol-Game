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
  }

  console.log('[vite] Missing firebase dependencies detected; installing packages...')
  try {
    execSync('npm install --legacy-peer-deps --no-audit --no-fund', {
      stdio: 'inherit',
      cwd: process.cwd(),
    })
  } catch {
    execSync('bun install', {
      stdio: 'inherit',
      cwd: process.cwd(),
    })
  }

  try {
    rmSync(path.resolve(process.cwd(), 'node_modules/.vite'), {
      recursive: true,
      force: true,
    })
  } catch {
    // Ignore cache cleanup errors
  }
}

ensureFirebaseDependencies()

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    strictPort: true,
    allowedHosts: true,
    hmr: false,
  },
})
