# Sync mobile navigation with desktop

This ExecPlan follows `PLANS.md`.

## Purpose / Big Picture

The mobile hamburger shows the same account and browsing destinations as the desktop header. Collections continues to open `/c` on mobile. The signed-out drawer links home from the CLARK brand, and the mobile search panel slides closed in one motion.

## Progress

- [x] (2026-12-03 14:43Z) Compared the two desktop navbars with the mobile drawer and traced their dropdown and resize handling.
- [x] (2026-12-03 14:46Z) Shared account actions, home branding, Browse destinations, and the navbar breakpoint. Added the mobile search transition.
- [x] (2026-12-03 14:48Z) Passed the Angular build, three targeted navbar tests, Prettier, and `git diff --check`.
- [ ] (2026-12-03 14:48Z) Browser animation playback and visual fit remain unverified because the browser access host is unavailable.

## Surprises & Discoveries

The desktop header is rendered by two components with separate dropdown service instances. Both used their own 825 CSS pixel switch, while `src/_vars.scss` provides a separate set of six named stylesheet breakpoints. The mobile search was removed immediately by its visibility condition.

## Decision Log

- Share the account menu template and the Browse destinations. The desktop menu uses a context-menu overlay, and mobile renders the content in its existing drawer.
  Rationale — Both layouts can keep their current interaction patterns while using the same account actions and destinations.
  Date/Author — 2026-12-03 / Codex
- Keep mobile search mounted while the header is visible.
  Rationale — The browser can animate dismissal and reverse a transition if the user reopens search. A dismissed panel is inert, and reopening it preserves the current input.
  Date/Author — 2026-12-03 / Codex

## Outcomes & Retrospective

The mobile drawer now renders the shared account actions and the site's desktop browsing destinations, with its direct Collections link. The guest drawer uses the same home brand as the header. Mobile search and its backdrop transition together, with reduced-motion support. The build and focused DOM tests passed. Browser access failed before the local app could be opened.

## Context and Orientation

`src/app/clark.component.html` mounts the primary and secondary navbars in the app shell. Their components live in `src/app/components/primary-navbar` and `src/app/components/secondary-navbar`. `src/app/core/client-module/navBarDropdown.service.ts` tracks disclosure state, loads topics, and closes menus when the router completes navigation. The work touches the shared header UI and reuses existing route destinations and access checks. The router configuration, guards, interceptors, service API calls, state ownership, domain models, and environment and build configuration are outside the change.

## Plan of Work

Render one account menu in both layouts and share the home branding. Match the desktop Browse, Topics, and Other Resources sections and retain the mobile Collections route. Give both navbar components one breakpoint value. Use a CSS transition on the mobile search panel with hidden controls excluded from keyboard interaction.

## Concrete Steps

From the repository root, run `npm run build`, followed by the targeted primary navbar Jest spec and `git diff --check`. Use a local browser to check mobile menus, search dismissal, and the switch from 824 to 825 CSS pixels.

## Validation and Acceptance

Verify guest and signed-in destinations, role-gated dashboard visibility, the logo link, and the Collections route. Check search dismissal via the chevron, search toggle, and backdrop, including reduced motion. Check the existing desktop menu at and above the breakpoint.

## Idempotence and Recovery

Builds and tests can be repeated from the repository root. The navbar changes are local to the shell and require no persisted data migration.

## Artifacts and Notes

Angular CLI references a local `src/env.js` asset that is absent from the checkout, and the build still passed with an existing `querystring` CommonJS warning. The checked-in Jest transformer setup fails during initialization with `configSet.processWithEsbuild is not a function`. The three focused tests passed using `node_modules/.bin/jest --config /tmp/clark-navbar-jest.config.cjs --runInBand src/app/components/primary-navbar/primary-navbar.component.spec.ts`. The temporary configuration uses the installed Angular Jest CJS preset, `src/tsconfig.spec.json`, and the application's import aliases.

## Interfaces and Dependencies

Primary and secondary navbar components, NavbarDropdownService, existing account and browse routes, UtilityService for Browse Resources, and the existing search and context-menu components.
