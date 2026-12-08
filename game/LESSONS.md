# CAP DASH — lessons learned

- Keep browser simulation rules independent of Phaser. This lets gameplay remain testable without a canvas or art files.
- Phaser 4 is ESM; import its namespace with `import * as Phaser from "phaser"`.
- With TypeScript 7, include Vite's client declarations for CSS side-effect imports; when an event emitter returns a boolean, use a block-bodied `void` callback to discard that return value.
- Phaser `JustDown` polling did not react to arrow keys after a touch control retained focus in production Chrome; bind controls to the scene keyboard plugin's `keydown-*` events and ignore `KeyboardEvent.repeat`.
- Vite 8 permits one preview process per project by default; pass `--bypass-lock` to the isolated browser-smoke preview so it can run while a developer preview is already open.
- The first production browser run surfaced an implicit missing favicon request (404); ship a local SVG favicon and assert zero console errors in the browser smoke.
- Browser smoke scripts are `.mjs`; keep the code inside `page.evaluate` valid JavaScript and do not carry TypeScript-only parameter or generic annotations across the browser boundary.
- Do not place account credentials inside a WebView. Future progress sync goes through a versioned host message and a host-owned authenticated request.
- Node's built-in TypeScript stripping does not resolve extensionless local imports as Vite does. Keep direct Node test entrypoints on `.ts` imports and set `allowImportingTsExtensions` when the project uses noEmit.
- Browser runner controls have to account for their short travel time to the next spawn. Run rapid input assertions immediately after start, then let the browser pilot react to hazards before waiting for a stage transition.

- When measuring browser animation, schedule and aggregate requestAnimationFrame inside page.evaluate; invoking it from the Node harness has no global RAF. Compare warmed-up, fixed-duration samples in the same production browser and report frame percentiles alongside averages.
