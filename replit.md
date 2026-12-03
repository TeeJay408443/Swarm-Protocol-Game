# Running on Replit

- Keep the existing React, TypeScript, Vite, Tailwind CSS, and Supabase stack.
- Runtime: Node.js 22 (required by the installed Supabase packages).
- Use the **Start application** workflow, which runs `npm run dev`.
- Vite listens on `0.0.0.0:5000` and accepts Replit's proxied preview hosts.
- Install dependencies with npm using the existing `package-lock.json`.
- Check the production build with `npm run build`; run lint with `npm run lint`.

## Application and data setup

The imported project is the playable Swarm Protocol: Survivor game, with HQ, play, Codex, Armory, shop, leaderboards, profile, and login views. It is a client-side React/Vite application and publishes as a static site.

## Google sign-in and global leaderboard

Google sign-in, guest-progress migration, cross-device cloud saves, public operative profiles, and the live Firestore leaderboard are implemented. Google is enabled as a Firebase Authentication provider.

Before using these features:

- In Firebase Authentication settings, add the exact Replit development hostname to Authorized domains. After publishing, add the exact published hostname as well.
- Deploy `firestore.rules` to the named Firestore database configured in `firebase-applet-config.json`. The rules file in this repository does not automatically update Firebase.
- The development preview hostname can change; use the current Replit hostname rather than a wildcard.

Firebase Console settings are managed outside this workspace. If Google sign-in reports `unauthorized-domain` or cloud reads/writes report permission errors, check the domain list and deployed rules first.

## Supabase

The game can run without Supabase and uses local/guest storage in that mode. Shared database-backed features need the user's Supabase project configured with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` through Replit's environment/secrets tooling. Do not invent credentials or substitute a different database. Vite exposes `VITE_` values to the browser: never use a Supabase service-role key there.

No Supabase database has been provisioned, migrated, or seeded during Replit setup. Review `src/db/schema.sql` and the seed script before applying them to a user-provided database. `db:reset` is listed in package.json but its target script is absent in the import; do not run it.

## Authentication & Cloud Sync

- Player cloud sign-in uses **Google Sign-In** via Firebase Authentication (`signInWithPopup`) and Cloud Firestore for cross-device saves and leaderboards.
- To enable Google Sign-In on your published Replit URL (`.replit.app`) and preview domain (`.replit.dev`), add those domains under **Firebase Console -> Authentication -> Settings -> Authorized domains** and ensure **Google** is enabled under **Sign-in method**.
- Guest and browser-local accounts remain available offline without any extra setup.

## Run and publish

- Start the development preview with `npm run dev` on port 5000.
- Build the static production site with `npm run build`; output is in `dist/`.
- The Replit static deployment serves `dist/` and rewrites app routes to `index.html`.
