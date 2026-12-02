# Authentication Setup

## ⚠️ IMPORTANT: Use Supabase, NOT Firebase

This project uses **Supabase** for authentication and database services. **Do NOT use Firebase**.

If you see errors about `firebase/auth`, it means you have a file that incorrectly imports Firebase. Replace all Firebase imports with Supabase.

---

## Quick Fix

If you have a file importing Firebase:

```typescript
// ❌ WRONG - Firebase import
import { getAuth } from 'firebase/auth';
```

Replace it with:

```typescript
// ✅ CORRECT - Supabase import
import { supabase } from './services/supabase';
// or
import { signIn, signOut, getSession } from './services/auth';
```

---

## Available Authentication Methods

All authentication functionality is available through the `./services/auth` module:

### Session Management
- `getSession()` - Get current auth session
- `getCurrentUser()` - Get current authenticated user
- `isAuthenticated()` - Check if user is logged in
- `onAuthStateChange(callback)` - Subscribe to auth state changes

### Authentication
- `signUp(params)` - Sign up new user with email/password
- `signIn(params)` - Sign in with email/password
- `signInWithOAuth(provider)` - Sign in with OAuth (GitHub, Google, etc.)
- `signOut()` - Sign out current user

### Password Management
- `resetPasswordForEmail(email)` - Send password reset email
- `updatePassword(newPassword)` - Update user password

### User Profile
- `updateUserProfile(updates)` - Update user metadata (username, avatar)

### Token Management
- `refreshSession()` - Refresh current session
- `getAccessToken()` - Get access token for API requests

---

## Installation

Supabase is already installed in the project:

```json
"dependencies": {
  "@supabase/supabase-js": "^2.119.0"
}
```

No additional installation is needed.

---

## Environment Variables

Required environment variables (in `.env` or `.env.local`):

```env
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

---

## Usage Examples

### Sign In

```typescript
import { signIn } from './services/auth';

const { data, error } = await signIn({
  email: 'user@example.com',
  password: 'password123'
});

if (error) {
  console.error('Sign in failed:', error);
} else {
  console.log('Signed in successfully');
}
```

### Sign Out

```typescript
import { signOut } from './services/auth';

await signOut();
```

### Check Authentication

```typescript
import { isAuthenticated, getCurrentUser } from './services/auth';

if (await isAuthenticated()) {
  const user = await getCurrentUser();
  console.log('User:', user?.email);
}
```

### OAuth Sign In

```typescript
import { signInWithOAuth } from './services/auth';

// Sign in with GitHub
await signInWithOAuth('github');

// Sign in with Google
await signInWithOAuth('google');
```

---

## Common Errors

### Error: Failed to resolve import "firebase/auth"

**Solution:** Replace Firebase imports with Supabase. See the [Quick Fix](#quick-fix) section above.

### Error: Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY

**Solution:** Add these environment variables to your `.env` file. Get them from your Supabase project settings.

### Error: Auth API not enabled

**Solution:** Enable the Auth service in your Supabase project dashboard under Authentication > Settings.

---

## Supabase Project Setup

1. Go to [https://supabase.com](https://supabase.com) and create a new project
2. Navigate to Project Settings > API
3. Copy the `Project URL` and `anon public` key
4. Add them to your `.env` file:
   ```env
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Enable Auth in your Supabase project (Authentication > Settings)

---

## Migration from Firebase

If you have existing Firebase code, replace:

| Firebase | Supabase Equivalent |
|----------|---------------------|
| `import { getAuth } from 'firebase/auth'` | `import { supabase } from './services/supabase'` |
| `const auth = getAuth()` | `const auth = supabase.auth` |
| `signInWithEmailAndPassword(auth, email, password)` | `await supabase.auth.signInWithPassword({ email, password })` |
| `signOut(auth)` | `await supabase.auth.signOut()` |
| `onAuthStateChanged(auth, callback)` | `supabase.auth.onAuthStateChange(callback)` |
| `createUserWithEmailAndPassword(auth, email, password)` | `await supabase.auth.signUp({ email, password })` |

For more details, see the [Supabase Auth Documentation](https://supabase.com/docs/guides/auth).
