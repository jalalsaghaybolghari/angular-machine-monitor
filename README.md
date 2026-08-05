# angular-machine-monitor

Real-time monitoring dashboard for an industrial machine fleet, with a
retrieval-grounded maintenance assistant. Angular 21 (zoneless, signals,
standalone) on the front, a modest NestJS API on the back.

> **Status: foundation.** The runnable baseline is in place — fleet dashboard,
> telemetry API, and the full toolchain. Features are built one at a time from
> here. Nothing is claimed here that the code does not do.

## Quick start

```bash
npm ci && npm ci --prefix server   # install both halves
npm run dev                        # web :4200 + API :3000
```

Open http://localhost:4200 — the fleet table populates from the simulated
telemetry API.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Web dev server + API together |
| `npm run build` | Production bundle |
| `npm run build:de` | Localized (German) bundle |
| `npm run test:cov` | Vitest with coverage thresholds |
| `npm run e2e` | Playwright, including the axe WCAG 2.2 AA sweep |
| `npm run lint` | ESLint (angular-eslint) |
| `npm run extract-i18n` | Regenerate `messages.xlf` |

Node 22.12+.

## Layout

```
src/app/
  core/       state (FleetStore), models, telemetry service
  shared/     presentational components, pipes
  features/   fleet (more to come)
server/src/
  telemetry/  simulator + REST
evals/        golden cases + runner (assistant lands later)
```

Path aliases `@core/*`, `@shared/*`, `@features/*` are configured — use them.

## Conventions

The non-negotiables, in short:

- **Zoneless** change detection; **standalone** components with **OnPush**.
- **Signals** own synchronous state; **RxJS** is only for edges (HTTP, streams).
- **Reactive forms** — no `ngModel`.
- Every user-facing string goes through `$localize`.
- Colour comes from SCSS tokens, never hard-coded; status is never colour alone.
- Accessibility (WCAG 2.2 AA) is a CI gate, enforced by the axe e2e sweep.
