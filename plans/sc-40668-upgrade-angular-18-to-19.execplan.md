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
- [x] (2026-11-30) Ran the Angular core/CLI migration, aligned Angular 19-compatible libraries, and ran the Material/CDK v19 migration.
- [x] (2026-11-30) Ran development, staging, and production builds under Node 22.23.5; all passed.
- [x] (2026-11-30) Updated the lint and Jest toolchains/configuration for TypeScript 5.8 and Angular's supported Jest transformer.
- [x] (2026-11-30) Recorded validation results, intentional exceptions, and remaining Angular 20 upgrade risks.

## Surprises & Discoveries

- The application remains primarily NgModule-based. This story does not migrate it to standalone components or control-flow syntax.
- `angular.json` uses `@angular-builders/custom-webpack` for build, serve, and extract-i18n. Its Angular 19-compatible version must be upgraded with the CLI.
- The declared RxJS dependency is `^6.5.4`, which Angular 19 supports. Keep it unchanged unless a concrete migration failure requires a separate compatibility change.
- The repository has Jest configuration and a `test:unit` script, while `angular.json` still contains Karma-style test configuration. Validation must use the runner that is actually invoked by the scripts.
- The story refers to a Playwright baseline, but no first-party Playwright configuration was found during the initial file search. Its location or availability must be confirmed before claiming Playwright validation.
- The Angular migration added `standalone: false` to the legacy NgModule declarations. Angular ESLint 19 enables a conflicting standalone-preference rule; that rule is disabled while the application intentionally remains NgModule-based.
- The prior root Jest configuration replaced `jest-preset-angular` with plain `ts-jest`, which prevented every suite from starting. Its replacement now uses the supported Angular transformer and mirrors TypeScript path aliases.
- The complete Jest run executes 234 suites: 93 suites / 296 tests pass, while 141 suites fail on existing test fixture and typing issues (such as missing test providers, `lodash-es` transformation, obsolete `fail()` use, and stale model fixtures).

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
- Decision: Keep the application's NgModule declarations and disable `@angular-eslint/prefer-standalone`.
  Rationale: Removing migration-added `standalone: false` would invalidate NgModule declarations. A standalone conversion is a separate architecture migration.
  Date/Author: 2026-11-30 / Codex
- Decision: Use the supported `jest-preset-angular` CJS transformer in the root Jest configuration.
  Rationale: Plain `ts-jest` cannot supply Angular's `NgJestConfig`, causing every suite to fail before test execution.
  Date/Author: 2026-11-30 / Codex

## Outcomes & Retrospective

Angular 19.2 is installed with CLI/devkit 19.2.27, Material/CDK 19.2.19, TypeScript 5.8.3, Zone.js 0.15.1, custom-webpack 19.0.1, Angular ESLint 19.8.1, `ngx-markdown` 19.1.1, and `ngx-cookie-service` 19.1.2. TypeScript-ESLint 8.74.0 and ts-jest 29.4.15 complete the compatible lint/test toolchain.

`npm run build`, `npm run build:staging`, and `npm run build:prod` pass with Node 22.23.5 (with existing Sass deprecation and unused standalone-import warnings). `npm run lint` passes with 0 errors and 290 pre-existing warnings. The package's filtered `test:unit` command finds no matching tests; the unfiltered Jest run now initializes and executes tests, but has the documented 141 legacy failing suites. No Playwright configuration was found, so no browser automation was run. Manual browser validation is still required for navigation, authentication, learning-object builder, and Material overlays/forms.

For Angular 20, reassess the remaining NgModule architecture, migrate deprecated Sass imports/functions, resolve test fixture debt, and upgrade RxJS only when required by that target version.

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
