# CAPVERSE Mobile — agent guide

This is the native CAPVERSE app: Expo SDK 58, React Native 0.88, Expo Router, strict TypeScript, Supabase Auth, Reanimated, Gesture Handler and Zustand. Read this file and `LESSONS.md` before changing code. For product and backend context, read `../web/AGENTS.md`, `../web/LESSONS.md` and `../web/WEB-COMPLETION.md`.

## Scope and boundaries

- Phase 1 only. Do not add checkout, payments, order creation, profile writes, or remote design/favorite sync.
- Do not implement CAP DASH gameplay. It is a concept screen (`src/app/cap-dash.tsx`) and a home teaser.
- Do not modify `web/`, `main`, Vercel configuration, database schema, RLS policies, or SQL migrations unless the user explicitly asks.
- Preserve the black/lime identity, editorial copy, bundled product art and existing data.
- Use only public Supabase values (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Never use `service_role`, secret keys or private credentials.
- Keep secrets out of git. `.env` is ignored; `.env.example` is the documented template.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember may be renamed, moved, or removed. Before writing code that touches an Expo, EAS, or React Native API:

1. Read the `expo` version in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v58.0.0/`.
3. For anything else, fetch `https://docs.expo.dev/llms.txt` and follow links to the specific page. Never answer from memory.
4. Prefer `npx expo install <package>` so versions stay SDK-compatible.

## Commands

```bash
cd mobile
npx expo start              # development server / Expo Go
npx expo start --tunnel     # when LAN discovery fails
npx expo start --web        # browser development
npx tsc --noEmit            # typecheck
npx expo lint               # lint
npx expo-doctor             # dependency and config diagnosis
npm run export:android      # production Android JS bundle check
npm run export:web          # production web export check
```

Run typecheck, lint and doctor before declaring any task done. Export at least one platform after route, asset or config changes.

## Navigation and structure

- Routes live in `src/app/`; every file is a screen and every `_layout.tsx` defines a navigator. Keep reusable code outside `src/app/`.
- Register every new stack route explicitly in `src/app/_layout.tsx` with the correct presentation and animation.
- Tabs live in `src/app/(tabs)/_layout.tsx`. The custom bar is `src/components/layout/TabBar.tsx` and uses `expo-router/js-tabs` plus `navigateToTab`.
- Import `router`, `useLocalSearchParams`, and `Href` from `expo-router`.
- The complementary menu is `src/components/layout/MenuSheet.tsx`; add new destinations there and give each a meaningful accessibility label.
- Bottom padding must account for the floating tab bar and safe area. Full-screen modal routes use the stack, not a tab.

## Data and persistence

- `src/features/catalogue/caps.ts` is the local source of truth: six products and eighteen variants. Keep it aligned with the web catalogue contract.
- `src/features/catalogue/remote.ts` validates the public `capverse_catalogue` RPC. It must fail closed to the bundled catalogue, never crash the app.
- Bundled images under `assets/images/` are intentional. Do not replace them with remote URLs without an offline fallback.
- Remote stock gates purchase (`disponible && stock > 0`). The local phase-1 catalogue remains addable for flow testing.
- Cart, favorites and designs use Zustand + AsyncStorage with sanitized merges. Preserve backward-compatible storage keys (`capverse-commerce-v1`, `capverse-designs-v1`, `capverse-app-v1`).
- Designs are device-local in phase 1. Do not imply account backup or production fulfillment.
- Supabase session storage uses `src/lib/secure-storage.ts` (chunked SecureStore, web localStorage fallback). Do not replace it with plain AsyncStorage.

## Visual system

- Use tokens from `src/theme/index.ts` for colors, spacing, radii, typography, motion and shadows.
- Display type: `ArchivoBlack_400Regular`. Body/UI: Space Grotesk 400–700. Do not add font families casually.
- The palette is near-black (`#050505`), lime (`#DBF88A`), white, silver and muted olive-gray. Keep accent usage intentional.
- Reuse primitives in `src/components/ui/`: `AppText`, `Button`, `PressableScale`, `Glass`, `Badge`, `Field`, `EmptyState`, `SectionHeader`, `Reveal`, `IconButton`, `ToastHost`.
- Motion should be purposeful: spring on press, parallax on scroll, drag/pinch where the content invites it. Respect `useReducedMotion` for ambient or looping animation.
- Keep touch targets at least 42–46 px and provide Spanish accessibility labels/states. Do not ship unlabeled icon-only controls.
- Avoid fixed heights that break on small phones; use `useWindowDimensions`, safe-area insets and flexible layouts.

## Auth

- `src/features/auth/auth-store.ts` owns login, registration, recovery and sign-out. `AuthProvider` subscribes to session changes.
- Classify Supabase errors through `auth-errors.ts`; never show raw provider messages.
- Phase 1 does not upsert profiles or write user data to the database.
- Password recovery redirects to `capverse://cuenta`. Document that a development build is required to validate the return link.
- Without public env values, the app must remain fully usable in local mode and the account screen must explain that state.

## CAP DASH

- Do not add a playable loop, scoring, economy, rewards, or assets that imply a finished game.
- Keep the screen clearly labeled as a phase-2 concept and keep navigation back to the collection.

## Validation

- `npx tsc --noEmit` and `npx expo lint` must be clean.
- `npx expo-doctor` must pass all checks.
- Test the production web export in a 390 × 844 mobile viewport for layout and console errors when touching shared UI.
- Verify key local flows after changes: favorite, variant selection, add to cart, quantity, design save/edit, menu, filters, and deep links.
- Confirm `git status` shows no changes under `web/` and no `.env`, `dist-*`, credentials or generated native folders before committing.
- Report real results. Do not claim device, Supabase or store testing that was not executed.

## Building

- If `ios/` and `android/` do not exist, they are generated by Continuous Native Generation. Never create or edit them by hand; configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. If a new library needs custom native code, use a development build: `npx expo run:ios|android` or `eas build --profile development`.
- Use EAS for cloud builds, signing and submissions. Run `npx eas-cli@latest <command>` unless a local EAS setup exists.
