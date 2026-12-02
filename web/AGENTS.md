# Agent Rules (Token-Optimized)
- Read LESSONS.md first. Apply self-healing-memory & fullstack-architecture-guard.
- Read ONLY target files (never dump whole folders or lockfiles).
- Read PROJECT_STATUS.md for recovery, architecture, and the authorized phase.
- Run `npx tsc --noEmit` after edits; fix errors before finishing. Log tricky fixes in LESSONS.md.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
