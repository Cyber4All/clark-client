# Add keyboard navigation to navbar search suggestions

This ExecPlan is a living document maintained in accordance with `PLANS.md`. It records the implementation already in commit `d07cda83a` and the remaining validation.

## Purpose / Big Picture

Users can browse learning object suggestions with Up and Down while focus stays in the navbar search input. Enter searches Browse for the highlighted suggestion’s name. When there is no highlighted suggestion, Enter submits the text in the input.

## Progress

- [x] (2026-12-09 19:00Z) Reviewed the committed keyboard bindings, scroller behavior, and Browse submission flow.
- [x] (2026-12-09 19:00Z) Recorded the shipped code and defined the acceptance checks.
- [ ] (2026-12-09 19:00Z) Verify the committed interaction in a browser, including across viewport boundaries.

## Surprises & Discoveries

- The scroller renders a slice of the results, so each row’s full-list index uses the viewport’s buffered starting index. The active descendant is exposed only when its row is in that slice.
- The navbar has desktop and mobile search entry points. Each search instance generates its own result-list and option IDs.
- The search spec covers component creation. The root Jest setup previously failed before running the suite, and the `test:unit` script targets other suites.

## Decision Log

- **Decision** Keep the active index in `SearchComponent` and leave focus in the input during arrow navigation.
  **Rationale** The virtual scroller recycles rendered rows as users move through results. Keeping focus on the input also lets users resume typing immediately.
  **Date/Author** 2026-12-09 / Codex
- **Decision** Use the selected suggestion’s name as the query and submit it through `performSearch()`.
  **Rationale** Selection follows the same Browse flow as a typed search, including existing filters and a reset to page one.
  **Date/Author** 2026-12-09 / Codex

## Outcomes & Retrospective

The current commit contains the keyboard interaction, visual highlight, and overlay click dismissal. Browser validation of this revision is pending and belongs to the user. An earlier prototype intermittently lost the highlighted row at a viewport boundary in Chrome. Confirm that behavior on the committed revision before treating scrolling as verified.

## Context and Orientation

`src/app/components/primary-navbar/primary-navbar.component.html` hosts the desktop and mobile instances of the standalone search component. `src/app/components/search/search.component.ts` debounces input and calls `src/app/core/learning-object-module/search/search.service.ts` for released learning objects. `src/app/components/search/search.component.html` renders the suggestion list through ngx-virtual-scroller. `src/app/components/search/search.component.scss` styles the active row through `aria-selected`.

The change is local to the navbar search UI. It uses the existing `/browse` route and search API. Route configuration, guards, interceptors, service contracts, models, shared state, and build and environment configuration are outside the scope. Existing search subscriptions and debounce behavior are carried forward.

## Plan of Work

Stabilize the interaction in the existing component. The input handles Up, Down, and Enter. `moveResult()` clamps the active index at the first and last result and calls `scrollToIndex()` when the row falls outside the visible viewport. `selectActiveResult()` uses the rendered option’s name, updates the input, and calls `performSearch()`. The form handles Enter when there is no rendered active option. Result replacement, submission, and overlay dismissal clear the highlight.

## Concrete Steps

1. From the repository root, use `npm start` to serve the client locally.
2. Open a page with the primary navbar and use a query that produces enough suggestions to require scrolling.
3. Repeat the acceptance checks on the desktop navbar and the mobile search panel.

## Validation and Acceptance

- Press Down to highlight the first result. From a fresh list, press Up to highlight the last result. Move in both directions across several viewports. Each active row should scroll into view, and navigation should stop at the list boundaries. Focus should stay in the search input during arrow navigation.
- Inspect `aria-activedescendant` while moving. When set, it should resolve to the corresponding rendered option, which should have `aria-selected="true"`. Confirm the search field and its active suggestion are announced with the intended combobox semantics.
- Press Enter with a suggestion highlighted. The dropdown should close, Browse should show the suggestion’s full name as the query, and the URL should contain that name as the `text` query parameter. Repeat without a highlight and verify that Browse uses the typed text.
- Change or clear the query, click the overlay, and check the loading and empty states. An old highlight should never become the query for a new search.

## Idempotence and Recovery

These checks can be repeated with different terms and viewport sizes using the same development build. If a viewport boundary fails, record the key sequence, active index, and scroller range before adjusting the search component.

## Artifacts and Notes

The implementation is in commit `d07cda83a`. The existing smoke spec is `src/app/components/search/search.component.spec.ts`. This plan records acceptance checks for the current revision.

## Interfaces and Dependencies

The interaction uses Angular 18 template key bindings, `VirtualScrollerComponent` from `@iharbeck/ngx-virtual-scroller`, and `LearningObject.name`. It submits through the existing `/browse` query parameters `text`, `currPage`, and `orderBy`.
