# SC-40720: Deprecate Library client exposure

This living plan follows PLANS.md.

## Purpose / Big Picture

Retire the remaining saved-item Library exposure while preserving Download History, downloads, shared pagination, playlists, browse, collections, and builder behavior.

## Progress

- [x] (2026-12-07) Inspected routes, page, service, navigation, consumers, and repository instructions before editing.
- [x] (2026-12-07) Removed legacy exposure and redundant module registrations; wrote inventory.
- [x] (2026-12-07) Ran build, TypeScript, route audit and focused regression tests; recorded limitations.

## Surprises & Discoveries

The Library-named page/module and service now implement Download History. The only library URL is an alias to download-history. No saved-item Library API helper remains. Pagination is standalone and directly imported by browse and Cyberskills. Eager LibraryModule imports also register its empty child route in unrelated feature modules.

## Decision Log

- Decision: Stabilize in place and retain Download History files and service names.
  Rationale: These are supported download dependencies; deleting them or renaming every consumer would expand risk beyond feature retirement.
  Date/Author: 2026-12-07 / Codex
- Decision: Remove /library alias; preserve authenticated /download-history and its lazy module. Remove eager module imports from cube and collection, which already import standalone consumers.
  Rationale: Old Library URLs should reach the existing not-found route, while Download History retains its AuthGuard and API.
  Date/Author: 2026-12-07 / Codex

## Outcomes & Retrospective

Removed /library alias, eager LibraryModule imports in cube/collection, unused notification-card registration, and obsolete FAQ save claim. Download History and shared dependencies remain intact. No source files or user data were deleted. TypeScript and structural route checks pass. Full build is blocked by existing ContentUploadComponent NG6008 (unchanged HEAD metadata). Default Jest configuration fails at initialization. With a command-line Angular transformer/app alias override, service, action-panel, pagination and playlists suites pass; Download History async fixture expectations and Browse missing HttpClient provider fail (25 passed, 16 failed across six suites). No tested source/spec files changed. Authenticated browser regression checks remain unperformed; no broad runtime success is claimed.

## Context and Orientation

src/app/cube/cube.routing.ts maps authenticated download-history to src/app/cube/library/library.module.ts and LibraryComponent. The component calls LibraryService.getDownloadHistory at /users/download-history. Details ActionPanel calls LibraryService.downloadBundle. Primary navbar already links to Download History. GuidelineFilterComponent and CyberskillsDashboardComponent directly import standalone PaginationComponent. LibraryModule is additionally imported eagerly by CubeModule and collection/CollectionModule. FAQ copy still advertises saving to Library.

## Plan of Work

Remove the old alias and stale FAQ claim, remove eager LibraryModule registrations, and disconnect the unused notification card from the download-history module. Retain its source if needed as documented legacy code; no user data operations are involved. Create an inventory of source references, consumers, historical documentation, and intentional exclusions. No guards, interceptors, shared UI contracts, state, types, service/API contracts, environment, or build configuration changes.

## Concrete Steps

From clark-client run rg -n -i library src, inspect consumers, then apply scoped patches. Run npm run build and focused Jest tests for library service/page, pagination, action panel, browse, and playlists. Validate the inventory with JSON.parse and git diff --check.

## Validation and Acceptance

Expect /library to fall through to NotFoundComponent; /download-history retains AuthGuard. Existing service tests prove download-history request behavior; page tests cover history and re-download behavior. Compile the complete app to check browse, collection, details, and builder dependency graphs. Manual authenticated checks remain necessary for real backend downloads, playlist editing, browse filters, collection pagination, and builder editing. Do not claim these were executed without evidence.

## Idempotence and Recovery

Searches, builds, and tests can be repeated. Code changes are recoverable through version control; no database commands, gateway/service changes, user-data modifications, or destructive filesystem operations are involved.

## Artifacts and Notes

library-deprecation-inventory.json records classifications, consumers, retained dependencies, and verification outcomes. Historical plans and generic digital-library branding are retained. Logs: /tmp/sc-40720-client-build.log and /tmp/sc-40720-client-tests.log. Jest workaround uses --transform with jest-preset-angular, src/tsconfig.spec.json, stringifyContentPathRegex for HTML/SVG, and --moduleNameMapper for app, @env and @entity; no repository test configuration was modified. Existing regression tests were retained because their supported behavior is unchanged. No Library-specific analytics/monitoring event was identified.

## Interfaces and Dependencies

LibraryService.getDownloadHistory, downloadBundle, DownloadHistoryItem, DOWNLOAD_HISTORY_ROUTE, PaginationComponent inputs/outputs, AuthGuard, and all external APIs retain their contracts. Gateway/service deprecation and database retention approval belong to separate tickets.
