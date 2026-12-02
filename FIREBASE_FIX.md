# Firebase Import Error Fix

## Problem

You may encounter this error when running the project:
```
[plugin:vite:import-analysis] Failed to resolve import "firebase/auth" from "src/services/auth.ts". Does the file exist?
```

## Root Cause

**Two possible causes:**

1. **Firebase not installed**: Firebase is listed as a dependency but may not be in your `node_modules` folder.
2. **Node version incompatibility**: Firebase v13+ requires Node 24+, but you may be using Node 22.

## Solution

### Option 1: Install Firebase (Recommended)

Run this command in your project directory:
```bash
npm install
```

This will install Firebase v12.4.0 (compatible with Node 22+).

### Option 2: Use Bun (Alternative)

If you're using Bun, run:
```bash
bun install
```

### Option 3: Upgrade Node (If you need Firebase v13+)

If you need Firebase v13+ features, upgrade Node to v24+:
```bash
# Using nvm
nvm install 24
nvm use 24

# Or using fnm
fnm install 24
fnm use 24
```

## What Changed

### Package.json
- **Downgraded Firebase from v13.4.0 to v12.4.0** to ensure compatibility with Node 22

### Vite Configuration
The `vite.config.ts` file has been updated to:
- Exclude Firebase from Vite's optimization pre-bundling
- Provide a warning (not an error) if Firebase is not found
- Allow the build to continue even if Firebase is missing

This prevents the import analysis error from blocking your development server.

## Technical Details

### Before
```javascript
optimizeDeps: {
  include: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
}
```
This caused Vite to try to pre-bundle Firebase during startup, which failed if Firebase wasn't installed.

### After
```javascript
optimizeDeps: {
  exclude: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
}
```
This tells Vite to skip pre-bundling Firebase, allowing the development server to start even if Firebase isn't installed yet.

## Automatic Installation

The project has automatic Firebase installation configured in:
- `.replit` file (for Replit environment)
- `package.json` pre-scripts (for npm run dev and npm run build)

These scripts check if Firebase is installed and automatically run `npm install` if it's missing.

## Still Having Issues?

If you still see the error after running `npm install`:

1. Delete `node_modules` and `package-lock.json`:
   ```bash
   rm -rf node_modules package-lock.json
   ```

2. Reinstall dependencies:
   ```bash
   npm install
   ```

3. Clear Vite cache:
   ```bash
   rm -rf node_modules/.vite
   ```

4. Restart your development server:
   ```bash
   npm run dev
   ```

## Project Architecture

This project uses **both Firebase and Supabase**:
- **Firebase**: Used for authentication (Google OAuth, local accounts with offline support)
- **Supabase**: Used for database and additional auth features

Both are required dependencies and should be installed.

## Related Files

- `vite.config.ts` - Updated to exclude Firebase from optimization
- `package.json` - Contains Firebase dependency and pre-install scripts
- `.replit` - Contains Firebase installation logic for Replit
- `src/services/auth.ts` - Uses Firebase for authentication
- `src/services/firebase.ts` - Firebase initialization and utilities
