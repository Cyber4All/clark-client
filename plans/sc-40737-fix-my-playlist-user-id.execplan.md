# SC-40737: Fix My Playlist authentication user ID

This ExecPlan is a living document and must be maintained in accordance with `PLANS.md`.

## Purpose / Big Picture

After this change, a user who has just logged in can open **My Playlist** from either the desktop account menu or the mobile navigation and arrive at `/playlists` with their own `userId` query parameter. The client will expose the same `AuthUser.userId` regardless of whether an authentication endpoint returns the identifier as `id`, `userId`, or `_id`.

## Progress

- [x] (2026-12-14 15:00Z) Confirmed the login/token identifier mismatch and inspected the auth service, user entity, navbar links, and current test configuration.
- [x] (2026-12-14 15:05Z) Created `bug/sc-40737/defect-my-playlist-opens-all-playlists` from `main` without carrying over work from the previous story branch.
- [x] (2026-12-14 15:10Z) Normalized login, registration, refresh, SSO, and token-validation user payloads in `AuthService`.
- [x] (2026-12-14 15:11Z) Extended `User`/`AuthUser` construction to accept `id`, `userId`, and `_id` while preserving auth-specific fields.
- [x] (2026-12-14 15:16Z) Added focused auth-service and navbar desktop/mobile link coverage.
- [x] (2026-12-14 15:19Z) Ran targeted tests, lint, and production-style build validation and recorded results.

## Surprises & Discoveries

- Observation: `angular.json` still declares Karma, while the repository has Jest configuration and existing Jest specs.
  Evidence: `angular.json` uses `@angular-devkit/build-angular:karma`; `jest.config.js` and Jest dependencies are present.
- Observation: The existing navbar spec only verifies component creation and does not configure the component's injected dependencies.
  Evidence: `src/app/components/primary-navbar/primary-navbar.component.spec.ts` imports the standalone component without providers.
- Observation: The Jest transform and module aliases were not configured to compile Angular external templates or resolve the application's `app/` import alias.
  Evidence: The initial targeted run failed before executing tests; switching the transform to `jest-preset-angular` and mapping `app/` allowed the existing and new Angular specs to run.

## Decision Log

- Decision: Normalize authentication payloads at the `AuthService` boundary by constructing `AuthUser` instances before assigning `AuthService.user`.
  Rationale: All consumers can rely on one stable `userId` property without duplicating API-shape checks in components.
  Date/Author: 2026-12-14 / Codex
- Decision: Modernize only the touched payload typing/construction and retain the service's existing Promise/`toPromise()` flow.
  Rationale: Reworking the full legacy auth service's async contract would expand this defect fix and increase regression risk.
  Date/Author: 2026-12-14 / Codex
- Decision: Use `AuthUser` construction directly as the reusable normalization boundary rather than wrapping it in a one-line service helper.
  Rationale: Direct construction preserves the same centralized model behavior with fewer lines and less indirection.
  Date/Author: 2026-12-14 / Codex

## Outcomes & Retrospective

Authentication responses now produce a consistent `AuthUser.userId` for all three supported identifier aliases. The shared navbar's existing desktop and mobile links therefore retain the authenticated-user playlist filter immediately after login as well as after token validation. Focused Jest tests pass, lint reports no errors, and the Angular build succeeds. Broader auth async modernization and the repository's existing test/lint warnings remain intentionally out of scope.

## Context and Orientation

`src/app/core/auth-module/auth.service.ts` owns authenticated client state. Login, registration, refresh, SSO, and token validation currently assign service response objects directly to `AuthService.user`. Login can return `id`, while decoded JWT payloads return `userId`. `src/entity/user/user.ts` maps `userId` and `_id` to its internal identifier but does not recognize `id`. `src/app/components/primary-navbar/primary-navbar.component.html` builds both desktop and mobile **My Playlist** links from `auth.user.userId`; a missing normalized identifier therefore omits the filter and opens the public playlist browse view.

This is a cross-cutting client change across a core service, a domain entity, and shared UI tests. It does not modify routes, guards, interceptors, state ownership, environment/build behavior, or the service API. Broader auth Promise/RxJS modernization and navbar subscription cleanup are intentionally deferred.

## Plan of Work

Add an explicit input shape for user identifiers and allow `User` construction to choose `userId`, then `id`, then `_id`. Give `AuthUser` a constructor that delegates common fields to `User` and preserves `accessGroups`. Add a single normalization helper in `AuthService` and route every authentication payload through it, including SSO and validation paths that do not call `setSession` today.

Create a focused `AuthService` spec with mocked encryption/cookie/organization dependencies and HTTP testing to prove login's `id` response and token validation's `userId` response both produce `AuthUser.userId`. Expand the primary-navbar spec with stable provider stubs, render desktop and mobile logged-in states, and assert both **My Playlist** router links serialize the authenticated `userId` query parameter.

## Concrete Steps

From the repository root, edit the entity, service, and specs, then run:

    npx jest src/app/core/auth-module/auth.service.spec.ts src/app/components/primary-navbar/primary-navbar.component.spec.ts --runInBand

Expect both targeted suites to pass and to cover the two response identifier shapes and both responsive navbar links.

Result: 2 suites and 5 tests passed. Jest emitted the existing deprecated `setup-jest.js` warning.

Then run:

    npx ng lint clark
    npm run build

Expect no new lint/type/template errors. If unrelated repository drift blocks a command, record the exact failure here and in the final handoff.

Result: lint completed with 0 errors and 269 existing warnings in unrelated files. The Angular build completed successfully with the existing CommonJS optimization warning for `querystring`.

## Validation and Acceptance

Acceptance requires automated proof that an `id` login response becomes `auth.user.userId`, a `userId` decoded-token response remains available through the same property, and desktop/mobile **My Playlist** links point to `/playlists?userId=<authenticated-id>`. The existing playlist route behavior remains unchanged: the query parameter causes the component to request/filter the authenticated user's playlists.

Manual smoke validation, if a local API session is available: log in, open **My Playlist** from desktop and mobile navigation, confirm the URL includes `userId`, and confirm the heading/filter represents the signed-in user's playlists rather than all public playlists.

## Idempotence and Recovery

Edits and test commands are safe to repeat. The previous story branch and its unpushed commit remain preserved. If normalization causes a regression, inspect each authentication response path independently; all normalization is centralized and can be adjusted without changing navbar or playlist routing. Do not discard unrelated worktree changes.

## Artifacts and Notes

- Requested branch: `bug/sc-40737/defect-my-playlist-opens-all-playlists`
- Backend contract evidence supplied with the story: login returns `id`; decoded JWT payload returns `userId`.
- Targeted test result: 2 suites passed, 5 tests passed.
- Build result: browser application bundles generated successfully.

## Interfaces and Dependencies

- `src/entity/user/user.ts`: common user identity construction.
- `src/app/core/auth-module/auth.service.ts`: `AuthUser`, session setup, SSO, login, registration, refresh, and validation.
- `src/app/core/auth-module/auth.service.spec.ts`: new API-boundary regression coverage.
- `src/app/components/primary-navbar/primary-navbar.component.html`: existing desktop/mobile link contract (behavior unchanged).
- `src/app/components/primary-navbar/primary-navbar.component.spec.ts`: shared-navbar regression coverage.
- Angular `HttpClientTestingModule`, router testing utilities, RxJS subjects, cookie/encryption/organization service test doubles.
