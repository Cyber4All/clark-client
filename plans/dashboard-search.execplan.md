# Dashboard search follow-up to SC-40237

## Purpose / Big Picture
Authors can search Draft and Released by partial title, combine status and text, and clear search to recover the original list.

## Progress
- [x] (2026-12-29 19:35Z) Traced the dashboard input, list refreshes, user endpoint and aggregation.
- [x] (2026-12-29 19:43Z) Fixed both layers and verified regression cases.

## Surprises & Discoveries
A delayed initial fetch and a seeded debounce issue redundant requests. A Map spread discards statuses and the released endpoint defaults to ten records on subsequent searches. User search lacks draft candidate fragment matching.

## Decision Log
- Decision: Stabilize the current dashboard and reuse the existing partial title search.
  Rationale: Preserve authorization, dashboard date sorting, hierarchy rules and the existing API.
  Date/Author: 2026-12-29 / Codex

## Outcomes & Retrospective
All 418 focused client tests, 31 service unit tests and 100 search integration tests passed. Angular and TypeScript compilation and diff checks passed. No browser or live Atlas run. The dashboard retains its existing 1,000 item limit per tab.

## Context and Orientation
DashboardComponent and its search input call SearchService for the user learning objects endpoint. The service builds the MongoDB query in search-user-learning-objects.builder.ts.

## Plan of Work
Keep text and statuses on the dashboard, prevent stale responses, and apply partial title matching before pagination with author and status filters. No schema, route, guard, environment or build changes.

## Concrete Steps
In clark-client run node_modules/.bin/jest --runInBand dashboard.component.spec.ts dashboard/components/search and node_modules/.bin/ngc -p src/tsconfig.app.json --noEmit.
In clark-service run npm run test:unit -- --coverage=false search.unit.spec.ts and npm run test:e2e -- --coverage=false search.e2e.spec.ts.

## Validation and Acceptance
Search micro on both tabs, filter drafts, clear the query, and check newer results survive slow earlier requests. Test matching across authors and statuses and retain hierarchy regression coverage.

## Idempotence and Recovery
Repeat with isolated fixtures. No persistent database writes or migrations are required.

## Artifacts and Notes
The existing dashboard smoke test cannot resolve a nested component's environments import. Isolate the dashboard orchestration from child component dependencies.

## Interfaces and Dependencies
Preserve the existing authenticated search route, draftsOnly, status, text and limit query parameters and objects and total response.

## Search transitions follow-up

- Decision: Keep the existing debounce intervals. Reuse dashboard rows by object ID, keep the drawer results visible while updating, and fade in new rows only when motion is enabled.
  Rationale: Replacing results with placeholders while typing causes unnecessary layout changes.
  Date/Author: 2026-12-30 / Codex

Validate the pending drawer state, stale responses and reduced-motion styles with focused tests and Angular compilation.

- [x] (2026-12-30 16:11Z) Verified 414 focused tests, Angular compilation and both Sass files. Browser timing was not visually verified.
