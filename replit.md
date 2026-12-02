# Running on Replit

- Keep the existing React, TypeScript, Vite, Tailwind CSS, and Supabase stack.
- Runtime: Node.js 22 (required by the installed Supabase packages).
- Use the **Start application** workflow, which runs `npm run dev`.
- Vite listens on `0.0.0.0:5000` and accepts Replit's proxied preview hosts.
- Install dependencies with npm using the existing `package-lock.json`.
- Check the production build with `npm run build`; run lint with `npm run lint`.

## Application and data setup

The imported project is the playable Swarm Protocol: Survivor game, with HQ, play, Codex, Armory, shop, leaderboards, profile, and login views. It is a client-side React/Vite application and publishes as a static site.

## Supabase

The game can run without Supabase and uses local/guest storage in that mode. Shared database-backed features need the user's Supabase project configured with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` through Replit's environment/secrets tooling. Do not invent credentials or substitute a different database. Vite exposes `VITE_` values to the browser: never use a Supabase service-role key there.

No Supabase database has been provisioned, migrated, or seeded during Replit setup. Review `src/db/schema.sql` and the seed script before applying them to a user-provided database. `db:reset` is listed in package.json but its target script is absent in the import; do not run it.

## Run and publish

- Start the development preview with `npm run dev` on port 5000.
- Build the static production site with `npm run build`; output is in `dist/`.
- The Replit static deployment serves `dist/` and rewrites app routes to `index.html`.
