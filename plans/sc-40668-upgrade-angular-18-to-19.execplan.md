# SC-40668: Upgrade clark-client from Angular 18 to Angular 19

This ExecPlan is a living document and must be maintained in accordance with `PLANS.md`.

## Purpose / Big Picture

Upgrade the CLARK Angular SPA from Angular 18 to Angular 19 as one independently reviewable step toward Angular 22. The application must retain its NgModule-based routing and existing build configurations while its framework, CLI, Material/CDK, TypeScript, Zone.js, custom-webpack integration, Sentry integration, and compatible third-party dependencies are aligned with Angular 19.

Success is observable when the development, staging, and production builds complete under an Angular 19-supported Node/TypeScript environment, applicable unit and Playwright regression checks pass or have documented exceptions, and core navigation, authentication, learning-object, and Material flows have a recorded manual verification path.

## Progress

- [x] (2026-11-30) Inspected the SC-40668 story, `AGENTS.md`, `PLANS.md`, `package.json`, and `angular.json`.
- [x] (2026-11-30) Identified Angular 18.2, custom-webpack, Material/CDK, Sentry, Jest, RxJS 6, and Zone.js as upgrade compatibility surfaces.
- [x] (2026-11-30) Verified Angular 19.2 compatibility: Node 18.19+/20.11+/22+, TypeScript 5.5–5.8, and RxJS 6.5.3+ or 7.4+.
- [x] (2026-11-30) Created `chore/sc-40668/upgrade-angular-18-to-19` from current `main` (`fce34a21c`) without overwriting existing user work.
- [ ] Run the official Angular update migrations and resolve resulting build/configuration failures without unrelated architectural rewrites.
- [ ] Run development, staging, and production builds; lint; relevant Jest tests; and the available Playwright regression suite.
- [ ] Record validation results, intentional exceptions, and remaining Angular 20 upgrade risks.

## Surprises & Discoveries

- The application remains primarily NgModule-based. This story does not migrate it to standalone components or control-flow syntax.
- `angular.json` uses `@angular-builders/custom-webpack` for build, serve, and extract-i18n. Its Angular 19-compatible version must be upgraded with the CLI.
- The declared RxJS dependency is `^6.5.4`, which Angular 19 supports. Keep it unchanged unless a concrete migration failure requires a separate compatibility change.
- The repository has Jest configuration and a `test:unit` script, while `angular.json` still contains Karma-style test configuration. Validation must use the runner that is actually invoked by the scripts.
- The story refers to a Playwright baseline, but no first-party Playwright configuration was found during the initial file search. Its location or availability must be confirmed before claiming Playwright validation.

## Decision Log

- Decision: Preserve the existing NgModule and custom-webpack architecture during this major-version step.
  Rationale: SC-40668 is a compatibility upgrade; standalone migration, control-flow migration, and architectural cleanup would broaden risk and reduce reviewability.
  Date/Author: 2026-11-30 / Codex
- Decision: Treat dependency compatibility as an explicit validation surface rather than forcing peer-dependency overrides.
  Rationale: An override can produce a lockfile that installs but fails at build or runtime, defeating the goal of an independently reviewable upgrade.
  Date/Author: 2026-11-30 / Codex
- Decision: Retain RxJS 6 for this Angular 19 step.
  Rationale: Angular 19.2 supports RxJS `^6.5.3`; upgrading it would broaden the scope without being required for framework compatibility.
  Date/Author: 2026-11-30 / Codex

## Outcomes & Retrospective

Implementation has not started. Update this section with the final versions, checks run, known exceptions, and the next Angular-version upgrade constraints.

## Context and Orientation

`package.json` currently declares Angular 18.2 framework packages, Angular CLI/devkit 18.2, Angular Material/CDK 18.2, `@angular-builders/custom-webpack` 18, TypeScript 5.2, RxJS 6.5, and Zone.js 0.14. The `build`, `build:staging`, and `build:prod` scripts generate `src/commit-hash.ts` and invoke the custom-webpack builder configured in `angular.json`.

The app is a lazy-loaded NgModule SPA. This story affects framework/build dependencies and their migrations; it should not change routes, guards, service ownership, or feature UX unless an Angular 19 migration requires a focused compatibility correction. `.circleci/config.yml`, environment file replacements, source-map behavior, and Sentry build integration are build/deploy surfaces that must be checked before completion.

## Plan of Work

1. Establish the upgrade matrix from official Angular 19 documentation and installed package peer dependencies. Angular 19.2 supports Node 22, TypeScript 5.5–5.8, and RxJS 6.5.3+ or 7.4+; use Node 22 rather than the local Node 24 runtime for validation.
2. Start from current `origin/main` on a dedicated SC-40668 client branch. Preserve unrelated working-tree changes by stopping if the client worktree is not clean.
3. Run Angular's official update commands for core/CLI and Material/CDK. Review every migration change, retaining only compatibility changes in scope.
4. Upgrade custom-webpack, Sentry, Jest-related tooling, and third-party libraries only when their peer dependencies block Angular 19. Resolve compilation failures in the smallest affected area.
5. Validate all supported build configurations, linting, focused/high-value Jest suites, and Playwright if the baseline is available. Perform or document manual checks for navigation, authentication, learning-object flows, and Material interactions.
6. Update this plan with commands, versions, failures, decisions, and remaining risks before creating the PR.

## Concrete Steps

All commands run from `clark-client/` unless stated otherwise.

1. Inspect `package-lock.json`, `.circleci/config.yml`, Jest configuration, and installed dependency peer ranges.
2. Use the official Angular update schematic to move `@angular/core` and `@angular/cli` to the Angular 19 release line, then update Material/CDK and custom-webpack to their compatible lines.
3. Run `npm run build`, `npm run build:staging`, `npm run build:prod`, `npm run lint`, and relevant `npm run test:unit` invocations.
4. Locate and run the Playwright baseline. If it is unavailable, document that fact and the manual regression checklist.

## Validation and Acceptance

- `npm ls` shows an internally compatible Angular 19 dependency graph without invalid peers.
- Development, staging, and production builds complete using a supported Node runtime.
- Lint and relevant Jest tests pass, or failures are separately demonstrated to predate this branch and are documented.
- Playwright baseline is run if present; otherwise its unavailable location/tooling is documented.
- Manual validation covers initial navigation, login/logout, learning-object browse/detail/builder flow, and representative Angular Material overlays/forms.
- The package lockfile and migration output are committed with the manifest changes.

## Idempotence and Recovery

Run updates only from a clean branch and commit coherent upgrade stages before attempting optional compatibility fixes. If a migration creates broad unrelated edits, restore only the identified generated/unrelated files and rerun the focused command. Do not use `--force` peer-dependency installation as a final solution; revert the attempted dependency update or adjust to a documented compatible release instead.

## Artifacts and Notes

- Story: SC-40668, “CLARK Client: Upgrade Angular 18 to 19.”
- Primary artifacts: `package.json`, `package-lock.json`, `angular.json`, TypeScript configs, `.circleci/config.yml`, and any source files changed by official migrations.
- Build fragility to preserve: `prebuild` writes `src/commit-hash.ts`; the current configuration references `src/env.js`.

## Interfaces and Dependencies

- Angular framework packages, CLI/devkit, Material/CDK, custom-webpack, and language service must remain on matching Angular 19-compatible major versions.
- TypeScript, RxJS, Zone.js, Node.js, Sentry, Jest, and third-party Angular libraries must satisfy their peer ranges.
- No backend API contract changes are intended.
- The Playwright baseline and the prior Angular-version upgrade are external prerequisites named by the story; their status must be checked before closing this work.
