# SC-40774 Prompt user that changing length of LO will modify the hierarchy

## Purpose / Big Picture
Keep child links intact by disabling parent lengths that are too short. Explain the restriction next to Length in Builder → Info.

## Progress
- [x] 2026-12-28 20:35 UTC — Expanded nested branches by default and tested toggling and linking.
- [x] 2026-12-28 20:32 UTC — Added and verified per-length tooltips.
- [x] 2026-12-28 20:14 UTC — Inspected the store, dropdown and hierarchy rules.
- [x] 2026-12-28 20:17 UTC — Implemented constraints and verified Info and Hierarchy tests.

## Surprises & Discoveries
The store emits metadata edits through the same BehaviorSubject as object changes. The default unit script filters out Info tests.

## Decision Log
- Decision: Initialize expansion when descendants arrive in the loader or after linking.
  Rationale: Existing toggles remain authoritative after initialization.
  Date/Author: 2026-12-28 / Codex

- Decision: Add an optional disabledTooltip to shared dropdown options and use TipDirective on a focusable wrapper only when supplied.
  Rationale: Disabled buttons cannot take focus. Browse and Admin keep their existing buttons.
  Date/Author: 2026-12-28 / Codex

- Decision: Keep child checks local to Info and switch requests by object ID.
  Rationale: Hierarchy writes independently, so remounting must refresh even when the ID is unchanged.
  Date/Author: 2026-12-28 / Codex

## Outcomes & Retrospective
436 tests passed across 15 suites. Angular compilation, Prettier and git diff --check passed. Reload was simulated with a mock store. Live persistence remains unverified.

## Context and Orientation
Work in src/app/onion/learning-object-builder/pages/info-page. Preserve the existing pending selection and autosave protocol. No changes to routing, guards, interceptors, entities, store ownership, API, environment or build.

## Plan of Work
Update hierarchy-loader.service.ts and hierarchy-view.service.ts in Builder components/hierarchy-tree to open populated branches.
Extend src/app/shared/components/dropdown-filter for optional tooltips. Compute all blockers per length in Info.
In info-page.component.ts derive disabled options from direct children and guard mutations. Render status, retry and guidance in the template with info-page.copy.ts. Extend info-page.component.spec.ts using the real dropdown.

## Concrete Steps
From the clark-client-40774 worktree run node_modules/.bin/jest --runInBand info-page.component.spec.ts hierarchy-tree/ and node_modules/.bin/ngc -p src/tsconfig.app.json --noEmit, then git diff --check.

## Validation and Acceptance
Check multilevel expansion, manual collapse and newly linked descendants. Verify hover and focus expose only blocking children. Check mixed and tied children, new and empty objects, invalid saved lengths, loading, retry, switching and re-entry. Manually unlink the Module from a Unit with a Module and Nanomodule, choose Micromodule, wait for autosave and reload to confirm the remaining link.

## Idempotence and Recovery
Checks only read links. Retry a failed load or reopen Info. Revert the local Info changes to restore previous behavior.

## Artifacts and Notes
Shortcut https://app.shortcut.com/clarkcan/story/40774. The badge now checks parents. API enforcement remains separate.

## Interfaces and Dependencies
Reuse BuilderStore.getChildren(), isValidChildLength and DropdownFilterOption.disabled. No new dependencies.

## Follow-up — edit an author's child from its badge
- [x] 2026-12-28 20:45 UTC — Added an author-only child menu and verified the save flow with mocked APIs.

Decision: Use the existing HierarchyEditService save lock and LearningObjectService parent, child and save methods.
Rationale: A child may have parents outside this tree. Check relationships on open and again before saving, then update all appearances without reloading or losing branch state.
Date/Author: 2026-12-28 / Codex

Extend the plan of work under components/hierarchy-tree. Keep the recursive node presentational, delegate the menu to a standalone child component and update lengths through HierarchyViewService. Preserve static badges for other authors, the root and read-only nodes. No backend or routing changes. Run the same Angular and Jest checks above. Verify shared parents, child constraints, permissions, failed requests and successful saves. Failed saves leave the displayed length intact. A successful edit can be reversed by choosing the prior length if still valid.

## Follow-up — Micromodule parents
- [x] 2026-12-28 20:47 UTC — Hide the length control across all visible occurrences of a Micromodule's child. Reject changes when another parent returned by the API is a Micromodule.

Decision: Index direct children of Micromodules once per tree snapshot in HierarchyViewService. Keep checks for outside parents in HierarchyEditService on menu open and save.
Rationale: A shared child may also appear under a larger parent. Preserve lazy loading without an extra request per row.
Date/Author: 2026-12-28 / Codex

Check static badges, shared children, changing a parent's size and stale selections in hierarchy-tree.component.spec.ts.

## Follow-up — open the badge menu only with usable options
- [x] 2026-12-28 20:49 UTC — Check choices before opening the overlay. Test pending, empty, failed and successful responses.

Decision: Use the existing notification service when no options are available or the request fails.
Rationale: Keep the menu closed until it contains selectable lengths and let the author retry by clicking the badge.
Date/Author: 2026-12-28 / Codex

## Follow-up — matching menu badges
- [x] 2026-12-28 20:51 UTC — Render the existing hierarchy badge template for each menu option and verify its icon, length class and trigger-only chevron.

Decision: Pass the row's badge template to ChildLengthComponent.
Rationale: The same markup and scoped styles apply to the trigger, static rows and Material overlay.
Date/Author: 2026-12-28 / Codex

## Follow-up — distinguish all five lengths
- [x] 2026-12-28 20:54 UTC — Verified five icon classes with Jest and five distinct CSS backgrounds by compiling the theme and row with Sass.

Decision: Expose the existing CLARK length palette from src/_vars.scss in src/styles/theme/_tokens.scss and consume it in hierarchy-node.component.scss. Use a file, cube, cubes, layers and book respectively.
Rationale: The old row template grouped three lengths under the same color and icon. Test the visual mapping as well as its markup.
Date/Author: 2026-12-28 / Codex

## Follow-up — match the home-page hierarchy palette
- [x] 2026-12-28 20:57 UTC — Verified Builder badge foreground and background tokens against the compiled home-page hierarchy for all five lengths.

Decision: Supersede the five-color palette with the three home-page badge styles. Retain distinct icons and map Unit and Module to the Micromodule style per the original Builder grouping.
Rationale: The author explicitly requested the colors in cube/home/learning-object-info/hierarchies. Remove the unused length tokens.
Date/Author: 2026-12-28 / Codex

## Follow-up — dismiss all toast notifications
- [x] 2026-12-28 21:03 UTC — Added dismissal to all six toast types. Eight notification tests passed, including timer and stack checks.

Decision: Update src/app/shared/modules/toaster/notification/notification.component.ts and its SCSS at the common renderer used by Builder and other pages. Keep the existing service, positions, animation and duration defaults.
Rationale: Persistent errors already offer a close control. Timer cancellation and a guard against repeated dismissal protect stacked notifications.
Date/Author: 2026-12-28 / Codex

Run node_modules/.bin/jest --runInBand notification.component.spec.ts hierarchy-tree/ info-page.component.spec.ts from clark-client-40774. Test the six toast types, keyboard-accessible button, timed and persistent behavior, and closing a toast while another remains. Dialogs are unchanged.

## Follow-up — indicate editable badges on hover
- [x] 2026-12-28 21:17 UTC — Removed the chevron and verified the remaining badge icons and menu behavior. Angular compilation and 430 tests passed.

Decision: Style only the enabled length button on hover and keyboard focus using the theme outline and shadow.
Rationale: Preserve badge colors and dimensions while leaving static badges and menu items alone.
Date/Author: 2026-12-28 / Codex

## Follow-up — separate ChildLengthComponent files
- [x] 2026-12-28 21:22 UTC — Moved the component, extracted HTML and SCSS, and added three focused tests.

Decision: Retain the standalone component, selector, inputs and outputs. Update the parent import and relative service imports.
Rationale: Match neighboring component layouts without changing menu behavior. Verify the new tests and existing integration suites with the commands above.
Date/Author: 2026-12-28 / Codex

## Follow-up — enforce parent limits in a separate Builder tab
- [x] 2026-12-29 04:02 UTC — Checked both directions in Info and verified blocked autosaves, focus refresh and parent lookup retry.

Decision: Use LearningObjectService.getLearningObjectParents alongside BuilderStore.getChildren on object entry, retry and window focus. Keep pending selections across same-object refreshes.
Rationale: A separate Builder cannot rely on the original hierarchy tree. The shortest direct parent and longest direct child bound all valid choices. The server remains responsible for concurrent writes and API enforcement.

Date/Author: 2026-12-29 / Codex

Update info-page.component.ts, its template, copy and spec. Run the existing suites and Angular checks. Exercise multiple parents, combined limits, a failed parent lookup, switching objects, and a parent changing in another tab.

- [x] 2026-12-29 13:40 UTC — Switched the Info lookup to the array overload of forkJoin and mapped results back to named fields. All 11 Info tests, ng build clark, Prettier and git diff --check passed.
