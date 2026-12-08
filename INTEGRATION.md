# CAPVERSE Platform — consolidated branch

This branch joins the approved Web, Mobile and Game components on top of Web. It does not
replace any component with an older revision.

## Approved versions

| Component | Source commit | How it is included |
| --- | --- | --- |
| Web | `origin/feat/ultimate-web-experience` @ `741716c` | Branch base, preserved as-is except for the adapted purchase-action placement. |
| Mobile | `origin/feat/mobile-foundation` @ `51634ba` | `mobile/` and `openspec/` imported verbatim. |
| Game | `origin/feat/cap-dash` @ `27e3464` | `game/` imported verbatim. |

Trees are byte-identical to the approved commits; verify with
`git diff <approved-commit> -- <component-path>` being empty.

## Web adaptation

Commit `51634ba` moved the product purchase/favorite block out of the "Diseño" section so it
sits directly below the product viewer. That commit was written against the pre-polish Web
file (`c71aff4`), so the move is applied to the polished product page and accompanied by an
explicit desktop grid placement in `web/app/polish.css`:

- row 1: product heading (right column) and visual (left column)
- row 2: purchase actions (right column)
- row 3: product description (right column)

Without the placement rules the moved block falls below the description in the desktop grid.
The mobile layout keeps the natural order: heading, visual, actions, description.

## Vercel guard

`web/vercel.json` only authorizes `VERCEL_ENV=preview` together with
`VERCEL_GIT_COMMIT_REF=feat/ultimate-web-experience`. Local builds are unaffected because the
Next.js build does not read this file, but any Vercel build of `integration/capverse-platform`
is rejected before compiling. Automatic deployments stay disabled for this branch until the
guard is updated intentionally.

## Validation

- Web: `next build` (21 routes), `tsc --noEmit` and ESLint pass; targeted Chrome checks passed
  at 1440 px and 390 px with no console errors or horizontal overflow.
- Mobile: `tsc --noEmit`, `expo lint` and 28 tests pass.
- Game: `tsc --noEmit`, `vite build` and 28 tests pass.
- Shared: `git diff --check` is clean for the integration-specific changes (Web, `openspec/`,
  docs). It reports whitespace already present in the approved snapshots: CRLF line endings in
  some `mobile/` files and Markdown hard-break trailing spaces in `game/` specs. Those files are
  preserved verbatim instead of being reformatted.

No Supabase project, remote data model, `.env` file or `main` branch was modified.
