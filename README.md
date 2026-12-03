# Slap Gambhir

A playful, browser-based slap-to-blast arcade game built with React, Vite, TypeScript, and an optional Supabase global leaderboard.

## Customization

- **Change Game Name & Settings**: Edit `src/config/gameConfig.ts` (`APP_NAME`, `SUBTITLE`, `GAME_DURATION`, `LEVEL_THRESHOLDS`, `LEVEL_CONFIGS`, `TARGET_IMAGE`, etc.). Updating `APP_NAME` updates the browser tab title, home screen, game HUD, and results screen automatically.
- **Replace Target Photo**: Drop your photo at `public/images/target.png` (or update `TARGET_IMAGE` in `src/config/gameConfig.ts`). It is displayed in a sharp circular frame with `object-fit: cover` and centered framing.

## Local Development

```bash
npm install
npm run dev
```

## Supabase Leaderboard Setup (Optional)

The game works completely offline without Supabase, saving your personal best locally in `localStorage`. To enable the global Top 10 leaderboard:

1. Create a new project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase dashboard and run the full SQL from [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Fill in your **Project URL** and **anon public key** from **Project Settings -> API** (never use the `service_role` key in frontend code):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
5. Restart the dev server (`npm run dev`).
