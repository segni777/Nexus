# Local verification

Verified December 20, 2026, using Node.js 22.22.3 and PostgreSQL 16.

| Check                                                         | Result    |
| ------------------------------------------------------------- | --------- |
| Backend unit tests                                            | 64 passed |
| Frontend tests                                                | 18 passed |
| PostgreSQL integration tests                                  | 16 passed |
| Service statement / branch / function / line coverage         | 100%      |
| ESLint                                                        | Passed    |
| Strict API, frontend, shared-type and Angular template checks | Passed    |
| API and optimized Angular builds                              | Passed    |
| Clean lockfile install with automatic Prisma generation       | Passed    |
| Migrations, seed, and all seed-invariant checks               | Passed    |

Integration tests execute the actual frontend GraphQL documents. They cover
summed and zero campaign spend, campaign detail, creator reads, insight filters,
invalid metric timestamps, backdated/duplicate snapshots, and concurrent writes.

Headless Chromium checks passed for roster sorting, combined filters,
pagination and offset reset, creator detail loading, Escape/focus restoration,
campaign cards and spend, finite chart geometry, insight filtering and empty
states, and navigation/drawer behavior at a 390-pixel viewport. No uncaught
browser exceptions or GraphQL errors occurred. The desktop screenshots were
also visually inspected.

The seed produced 80 creators, 14 brands, 22 campaigns, 89 assignments, 184
deliverables, 1,916 snapshots, and 3 mock insights. Setup commands were tested
using only the root environment file, with inherited database settings unset.
All database testing used a separate disposable test database.

These are local verification results. The included GitHub Actions workflow
was not published or run remotely, and this is not a cloud deployment.
