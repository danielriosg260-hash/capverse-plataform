# CAP DASH — project instructions

- This directory is a standalone Phaser + TypeScript + Vite game. Keep game source, tests, and local assets here.
- Do not add Phaser to `web/` or `mobile/`. Do not modify those applications for game work unless a later integration phase explicitly requests it.
- Keep deterministic rules in `src/core/`, Phaser presentation in `src/scenes/`, and adapters for worlds and hosts at their own boundary.
- Do not use CAPVERSE shop photography as the hero. The user will provide DASH's original art; until then, label any in-game art treatment as a playtest placeholder.
- Runtime assets must be local and work offline. Do not add paid APIs, CDN runtime dependencies, analytics, auth, commerce, or Supabase calls to the game.
- The host bridge must never receive or store Supabase access tokens. A future host validates its own account and writes approved progress server-side.
- Run `npm run test`, `npm run typecheck`, and `npm run build` after changes. Test the production output in a real browser when rendering or input changes.
- Do not commit or push.
