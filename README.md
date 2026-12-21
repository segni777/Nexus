# Nexus

A creator and campaign analytics workspace built with Angular, TypeScript,
GraphQL, and PostgreSQL. Explore creator profiles, track committed campaign
budgets, review deliverables, and view cumulative performance in one dashboard.

The included data is synthetic and reproducible. Insight cards display mock
records; no social-platform scraping or live AI inference is implemented.

![Nexus campaign board](nexus/docs/images/campaign-board.png)

## What works

- **Creator roster:** platform/status filters, pagination, current-page sorting,
  and an independent detail drawer with Escape, focus trapping, and focus restoration.
- **Campaign board:** campaigns grouped by status, with brand, dates, budget,
  committed spend, and spend bars.
- **Campaign detail:** creator assignments, agreed rates, deliverable statuses,
  safe post links, and a cumulative views chart.
- **Insights:** filter by scope/ID, display validated JSON fields, and handle
  loading, error, and empty results.
- **API:** typed, paginated GraphQL reads and lifecycle mutations; request-scoped
  batching; REST health checks and validated metrics ingestion.

## Stack

| Area              | Technology                                             |
| ----------------- | ------------------------------------------------------ |
| Frontend          | Angular 22, Apollo Angular, RxJS, SCSS, SVG            |
| Backend           | Node.js 22, Express 5, Apollo Server 5, TypeScript     |
| Persistence       | PostgreSQL 16, Prisma 6                                |
| Validation / logs | Zod / Pino                                             |
| Quality           | Jest, Supertest, Vitest, ESLint, strict TypeScript     |
| Tooling           | npm workspaces, GraphQL Code Generator, Docker Compose |

## Quick start

Requirements: Node.js **22.22.3 or newer within Node 22**, npm 10+, and a running
Docker installation. `nexus/.nvmrc` pins the tested Node version. The commands use
a macOS/Linux shell or WSL and start from this README's directory.

```bash
cd nexus
cp .env.example .env
npm ci
docker compose up -d --wait db
npm run db:deploy
npm run db:seed
npm run db:verify
```

`npm ci` generates the Prisma client automatically. `db:deploy` applies the
committed migrations without resetting the database.

**The seed replaces all application rows in the configured database.** Use the
local demo database, not data you want to keep.

From `nexus/`, start the API:

```bash
npm run dev
```

In a second terminal, also from `nexus/`, start Angular:

```bash
npm run dev:web
```

Open [localhost:4200](http://localhost:4200).

| Service                            | Address                       |
| ---------------------------------- | ----------------------------- |
| Dashboard                          | http://localhost:4200         |
| GraphQL                            | http://localhost:3000/graphql |
| Health                             | http://localhost:3000/healthz |
| Development database               | localhost:5433                |
| Isolated integration-test database | localhost:5434                |

The frontend uses `/graphql`; the development proxy forwards it to port 3000.
If you change the API port, update `apps/web/proxy.conf.json` as well.

API, Prisma, seed, and demo commands load `nexus/.env` consistently, including
when npm runs a workspace command from `apps/api`. Exported variables take
precedence; an API-local `.env` is a fallback. Keep credentials out of Git.

Stop the development database while preserving its volume with:

```bash
docker compose stop db
```

## Reproducible demo data

| Records               | Count |
| --------------------- | ----: |
| Creators              |    80 |
| Brands                |    14 |
| Campaigns             |    22 |
| Creator assignments   |    89 |
| Deliverables          |   184 |
| Performance snapshots | 1,916 |
| Mock insights         |     3 |

The seed uses fixed random and date anchors, ending January 15, 2026. Records
do not move with today's date. `db:verify` checks volumes, assignment consistency,
posted-only snapshots, cumulative growth, and the observed date span.

Money is stored as integer cents and displayed in USD. Database timestamps use
`timestamptz`; chart grouping uses UTC days.

## Checks and build

Run from `nexus/`:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

- `lint` runs ESLint on application code, tests, scripts, and shared types.
- `typecheck` regenerates GraphQL types and checks API code/tests/scripts,
  frontend code/tests/templates, and shared types.
- `test` runs service coverage, frontend tests without watch mode, and PostgreSQL
  integration tests. Docker must be running. Integration tests reset only the
  separate `nexus_test` database on port 5434.
- `build` creates the Node API and optimized Angular lazy chunks. It does not
  start a site or publish a URL.

Individual commands:

```bash
npm run test:unit
npm run test:integration
npm run codegen
npm run db:generate
npm run db:migrate --workspace=apps/api -- --name describe_your_change
npm run demo:n-plus-one --workspace=apps/api
npm run test:db:down --workspace=apps/api
```

The batching demo compares **ten creator-to-deliverable child queries with one
batched query**. It excludes the initial creator lookup and does not claim that
an entire dashboard uses a single database call.

The GitHub Actions workflow runs lint, types, migrations, tests, seed
verification, and builds with a PostgreSQL service. Enable branch protection
separately if those checks should block merges; local verification does not
establish that a remote GitHub run has passed.

Build output:

```text
nexus/apps/api/dist/
nexus/apps/web/dist/web/browser/
```

## Data flow and correctness

```text
Angular component -> feature-scoped signal facade -> typed Apollo operation
  -> GraphQL resolver / request-scoped DataLoader
  -> service -> repository -> PostgreSQL

Metrics webhook -> Zod validation -> metrics service -> locked database write
```

Services own business rules; repositories own database queries. Signal-driven
request variables and `switchMap` replace old observable queries when filters,
pages, or retry state changes.

Campaign spend sums agreed assignment rates across the campaign, independently
of pagination. Chart totals select the latest snapshot within each UTC day and
carry forward each deliverable's last available values before summing.

Metrics ingestion requires a posted deliverable, an ISO timestamp, and
nonnegative integer counters. Timestamps must increase and counters must not
decrease. A per-deliverable transaction lock serializes concurrent requests.
Duplicate and backdated timestamps return HTTP 409; unchanged counters at a
newer timestamp are valid.

## Current scope

- The dashboard is a local read interface. Lifecycle changes are available
  through API mutations, not frontend create/edit forms.
- The roster supports pagination; sorting applies to the loaded page.
- API pages cap at 50. Board/insights load up to 50 records; creator detail
  loads up to 10 campaigns; campaign detail loads up to 50 assignments,
  deliverables, and snapshots per deliverable. Truncated collections are labeled.
  Charts are withheld if their source collection is incomplete.
- Spend represents committed assignment rates, not payment transactions.
- Live scraping, model inference, authentication, and cloud deployment are
  future work. Deploying the static frontend requires SPA routing fallback and
  a same-origin `/graphql` reverse proxy to the API.

## Documentation

- [API contracts](nexus/docs/api/graphql.md)
- [Data model](nexus/docs/erd.md)
- [Verification results](nexus/docs/verification.md)
- [Metrics ingestion decision](nexus/docs/adr/metrics-ingestion.md)
- [AI assistance log](nexus/docs/ai-log.md)

[MIT License](LICENSE).
