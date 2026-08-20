# HANDOFF — where to pick up

Local-only working note (git-ignored). Snapshot of the session so you can
resume cold. Full per-commit prose lives in `COMMITS.md`; the ordered plan is
`TASKS.md`.

_Last updated: 2026-08-14._

## Git state

- Branch `main`, working tree clean apart from an uncommitted `.gitignore`
  tweak (adds `/HANDOFF.md`, `/SESSION-LOG.md` — harmless, never committed).
- **`main` is 2 commits ahead of `origin/main`, not yet pushed:**

  ```
  4022859 perf(fleet): defer the assistant panel until it is asked for
  08b8ed8 feat(assistant): retrieval-grounded maintenance assistant with eval gate
  ```

  `08b8ed8` had been built on a side branch (`implement-ai` /
  `implemet-assistant`, identical duplicates) in an earlier session and never
  merged — recovered this session via `git merge --ff-only implement-ai`. The
  side branches still exist locally and on `origin` if you want to delete
  them once this is pushed.

- To push when ready: `git push origin main`.

## What works now (Phase 1)

Auth (JWT + roles) · fault acknowledge (supervisor-gated) · live SSE fleet
stream · machine-detail route · 8-hour trend chart (brush-to-zoom) · filterable
events feed · virtualised 12k-row event log (sort + filter in URL, CSV
export) · staleness indicator (stream-drop banner) · maintenance assistant
server (retrieval + refusal gate + tools + offline provider + eval suite) ·
**assistant panel UI, `@defer (on interaction)`-loaded on the fleet page**.

## Verify the build (all currently green)

```bash
npm run lint            # client
npm run test:cov        # Vitest, 38 tests, ~82% (gate 70%)
npm run build           # prod bundle — assistant-panel chunk 6.62 kB raw / 2.12 kB transfer, lazy
npm run build:de        # German locale bundle
npm run e2e             # Playwright, 12 tests incl. axe WCAG 2.2 AA
npm --prefix server run build

# Assistant eval gate (server must be running):
node server/dist/main.js &        # or: npm run dev
npm run evals                     # 10/10, hard floor 90%
```

Environment note: this machine had no node/npm at all at the start of this
session — installed via nvm (`~/.nvm`, Node 22.23.2). The sandboxed shell does
not auto-source `~/.zshenv`/`~/.zshrc` between tool calls, so every command
needing node prefixes `source ~/.zshenv;`. Playwright's Chromium was also not
installed (`npx playwright install chromium`, ~270 MB).

## NEXT TASK — pick from Phase 1 remaining

Both are independent; either is a reasonable next session:

1. **Offline / PWA support (Task 8)** — `@angular/service-worker`, app shell
   caches, staleness indicator already exists (`FleetStore.stale` from the
   `6f0d2e4` commit) so this task is mostly the service worker + update-prompt
   UI, not new staleness logic. Trap called out in `TASKS.md`: a cached page
   that *looks* live is worse than an error page — the staleness marker must
   keep working offline, not just online.
2. **Work-order persistence to Postgres (Task 7)** — `docker-compose.yml`
   already declares the DB, unused. Repository interface + Postgres impl +
   existing in-memory one, chosen by config the same way `LlmProvider` is.
   With no `DATABASE_URL` the app must still run fully in-memory.

`TASKS.md` numbers these 7 and 8, ahead of Cypress (9) and the README refresh
(10) — the plan says do not skip ahead, so pick 7 or 8 next, not 9/10.

## House rules (from CLAUDE.md — don't drift)

- Zoneless, signals for state / RxJS for edges, OnPush everywhere, standalone
  only, lazy+guarded routes, `$localize` on every user string.
- One task per commit; subject-only message; full prose in `COMMITS.md`.
- Run `npm run lint && npm run test:cov` before every commit.
- Don't weaken the eval safety gate; don't add UI/CSS libraries; don't index
  live telemetry into retrieval.
