# CLARK client Library deprecation inventory

Readable companion to [library-deprecation-inventory.json](library-deprecation-inventory.json).

This document preserves the inventory recorded on 2026-12-07. It explains the recorded implementation and remaining work; it does not report a new code audit or a new test run. The JSON remains the source of this snapshot.

## Overview

| Field | Recorded value |
| --- | --- |
| Ticket | SC-40720 |
| Repository | clark-client |
| Branch | `chore/sc-40720/deprecate-library-across-the-clark-ecosystem-client` |
| Scope | Client saved-item Library deprecation; preserve Download History and shared dependencies |
| Scan date | 2026-12-07 |
| Locations searched | `src`, `plans`, `README.md`, `.circleci` |
| Search terms | `library`, `NotificationCardComponent`, `clark-notification-card`, `download-history` |

References and line numbers are the pre-edit snapshot. Historical plans are context, not current endpoint contracts. No Library-specific analytics or monitoring event found in inspected source/config.

## What changed

The old saved-item Library feature was retired from the remaining client entry points. The recorded changes removed the old `/library` redirect, unnecessary Library module registrations in the main client and collections modules, an unused notification-card registration, and FAQ text promising a personal Library.

These are changes to routing, registrations, and text. The inventory records no source-file deletions. The notification-card source and its test were kept after its registration was removed.

The file-by-file records below preserve the JSON's **planned change** wording. That field describes the intended action; it is not a separate completion flag. The recorded route check confirms that `/library` and the eager module imports are absent. Other recorded changes are described here without implying fresh verification.

## What was kept and why

| Kept functionality | Why it remains |
| --- | --- |
| Download History page and module | The Library-named files now support the authenticated `/download-history` page. Its login guard and loading behavior remain. |
| Download service and API helper | `LibraryService.getDownloadHistory` and `LibraryService.downloadBundle` support history and file-bundle downloads. A Library name does not make this code obsolete. |
| Shared pagination | Browse guideline filters, Cyberskills collection pages, and Download History use the page-navigation component. |
| Details download actions | Learning-object details still need the bundle download service. |
| Playlists | “Library” terminology in these files describes playlist ownership and navigation; those workflows remain supported. |
| Desktop and mobile navigation | Both already link to Download History. No old Library navigation was found in the recorded review. |
| Branding, third-party code references, comments, and historical plans | Generic “digital library” wording and references to software libraries are outside the retired saved-item feature. |

## Classification guide

| Classification | Meaning |
| --- | --- |
| remove | Remove the specific obsolete reference or registration; this does not necessarily mean deleting its file. |
| replace | Change the obsolete part while preserving supported behavior. |
| retain | Keep the file or functionality for its recorded consumers or as an intentional exclusion. |
| approval-required | Separate work or a data decision that this client implementation does not carry out. |

## API findings

The inventory found **0 active client calls** to these retired Library APIs:

- `GET /users/:username/library`
- `POST /users/:username/library`
- `DELETE /users/:username/library/:id`

This finding is about client calls. It does not claim that gateway or backend endpoints were removed.

Retained API or service behavior:

- `GET /users/download-history`
- `LibraryService.downloadBundle(url)`
- `FileService download methods`

## Validation recorded in the JSON

These results belong to the inventory snapshot. They do not establish that every browser workflow works.

| Check | Recorded result |
| --- | --- |
| TypeScript | PASS: ./node_modules/.bin/tsc --noEmit -p src/tsconfig.app.json |
| Route structure | PASS: TypeScript AST confirms no library route, guarded lazy download-history, NotFound wildcard; eager imports absent. |
| JSON validity | PASS: JSON.parse |
| Full build | BLOCKED: npm run build reports NG6008 ContentUploadComponent standalone declaration and cascading NG6002. Component metadata is unchanged from HEAD. |
| Focused tests | Default config fails before tests: configSet.processWithEsbuild is not a function. Command-line Angular transformer and app alias override: 4 suites passed (service, action-panel, pagination, playlists), 2 failed (Download History and Browse); 25 tests passed, 16 failed. Tested source/spec files are unchanged. |
| Manual browser checks | Not performed: authenticated browse, details, download/re-download, playlists, collections and builder require a running app/backend. |

Recorded test failure details:

- Download History fixture renders loading state during async expectations.
- Browse fixture lacks HttpClient provider.

Recorded log locations (availability has not been rechecked):

- `/tmp/sc-40720-client-build.log`
- `/tmp/sc-40720-client-tests.log`

## Remaining work and separate approvals

The build and test problems above still limit the recorded verification. Authenticated browse, details, downloads and re-downloads, playlists, collections, and builder checks remain unperformed in this snapshot.

- Classification: `approval-required`
- Target: Gateway and service Library routes, models, collections, indexes and saved records.
- Planned action: Separate tickets; inventory data and approve retention and rollback before destructive work.
- Dependency status: Not modified or validated by this client implementation.

## Data and deletion status

These are the recorded client-scope statements, not a live database inspection.

| Item | Recorded value |
| --- | --- |
| Database changes made | No (`false`) |
| Destructive changes made | No (`false`) |
| Source files deleted | No (`false`) |
| User data included in the inventory | No (`false`) |
| Executable deletion commands included | No (`false`) |
| Retention decision | Pending separate approved data plan |

## File-by-file inventory

All 46 file records and all 287 captured references are included below. Consumers are the consumers recorded in the JSON, not newly inferred relationships. Expand each reference section to see the original line numbers and text. Those are **before-change** references and may contain obsolete statements, initial plans, or pending checkboxes; they do not override the validation results above.

### `plans/sc-38529-add-organization-step-to-registration.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 133:

~~~~text
- Match the surrounding auth/register styling patterns instead of introducing a new component library pattern.
~~~~

</details>

### `src/index.html`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (4)</summary>

Line 60:

~~~~text
<title>CLARK | Cybersecurity Library</title>
~~~~

Line 63:

~~~~text
content="CLARK is a digital library that hosts diverse cybersecurity
~~~~

Line 69:

~~~~text
content="cybersecurity, cyber, security, cyber security, digital library, repository, quality curriculum, curriculum, curriculum management, education, cube" />
~~~~

Line 80:

~~~~text
<!-- Font Awesome 5 Config *** MAKE SURE THIS LOADS BEFORE THE FONT AWESOME LIBRARY LOADS *** -->
~~~~

</details>

### `plans/sc-39969-add-learning-object-to-playlist.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (3)</summary>

Line 7:

~~~~text
Authenticated users can add a learning object from its details page to an existing playlist or create a public/private playlist and add it in the same modal. Browse remains public-only; private playlists remain in the author's library.
~~~~

Line 38:

~~~~text
- Decision: Carry optional owner-library return context in the details URL.
~~~~

Line 48:

~~~~text
`ActionPanelComponent` opens `AddToPlaylistModalComponent`. The modal owns transient form/selection state and calls `PlaylistService`. `PlaylistsComponent` loads public Browse or a `userId` owner library and owns Browse ordering. `PlaylistCardComponent` carries optional return context into playlist details. No route-table, guard, interceptor, environment, or build configuration changes are required.
~~~~

</details>

### `plans/rating-comments-rich-text-editor.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (7)</summary>

Line 31:

~~~~text
Visual follow-up (2026-09-25): The library's encapsulated .st-toolbar selector outranked the global hide rule, leaving an empty padded toolbar strip. Increased specificity using the editor container (no deep selector), and similarly scoped toolbar spacing and editable-area rules. Chrome now explicitly checks that the native toolbar is hidden, the custom toolbar and editable area have no gap, and resizing is disabled. Build and browser checks passed. Earlier browser assertions did not check the empty toolbar's visibility.
~~~~

Line 33:

~~~~text
Use a feature-local RatingEditorComponent for reviews. Its Angular template owns the heading select and the library's exported toolbar controls, eliminating DOM reparenting. Keep the existing library to satisfy builder reuse; its native editing commands are contained in this adapter rather than replacing the editor engine in this ticket. Keep component inputs/outputs typed, synchronize selection and formatting through the adapter, and use Angular lifecycle cleanup for document listeners. Preserve current visual sizing, inline heading behavior, keyboard shortcuts and sanitization.
~~~~

Line 35:

~~~~text
- [x] (2026-09-25) Extracted RatingEditorComponent with Angular-owned heading select and exported library toolbar controls, accessible textbox attributes and typed inputs/outputs. Removed toolbar DOM reparenting. HostListener lifecycle handles listener cleanup.
~~~~

Line 41:

~~~~text
Discovery: the library's mutation observer reports external writes as changes. RatingEditorComponent filters unchanged input echoes and keeps its own ngModel value, avoiding DOM replacement that destroys native undo history. Regression tests cover external reset silence and identity preservation when a parent echoes user input. No backend updates or editor-engine migration were performed.
~~~~

Line 134:

~~~~text
- [x] Passed an empty string to the library for an absent comment; its direct innerHTML assignment otherwise renders literal undefined.
~~~~

Line 135:

~~~~text
- [x] Replaced the library's format selector with one accessible native select above the toolbar. Track the heading at the caret; map plain text/div/p to one Paragraph option, and restore the selection when applying formatting.
~~~~

Line 179:

~~~~text
- [x] 2026-09-21: Moved the existing stateful heading select inside the library toolbar using Renderer2 after view initialization (the library exposes no projection slot). Preserved the Angular-owned control and bindings. Chrome checks confirm toolbar placement, all four formats after typing, and desktop/mobile wrapping; Angular build passed.
~~~~

</details>

### `plans/two-tab-profile.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 103:

~~~~text
Compared index stages 2 and 3 for all seven unmerged files before resolving. Playlist files differ only in the existing feature's userId query support/public-only service method and regression test; keep those. The incoming profile-learning-objects code restores collection grouping, superseded by the requested flat presentation; keep the flat component/template and state inputs. Both metrics versions use learningObjectcuid; keep encoding from this branch. Preserve all unrelated incoming staged work (including rating, library and builder changes). Resolve and stage only the seven conflict paths plus this plan, then run profile/playlist/metrics tests and the Angular build. Do not commit or finish the merge automatically.
~~~~

</details>

### `src/app/components/primary-navbar/primary-navbar.component.html`

- Classification: `retain`
- Reason: Both desktop and mobile navigation already link to /download-history; no Library navigation remains.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Desktop and mobile navigation`

<details>
<summary>Before-change references (2)</summary>

Line 68:

~~~~text
[routerLink]="['/download-history']"
~~~~

Line 224:

~~~~text
<li [routerLink]="['/download-history']">
~~~~

</details>

### `plans/sc-39968-owner-playlist-management.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (3)</summary>

Line 44:

~~~~text
- Observation: The backend requires a `userId` query parameter to return the current owner's complete playlist library, including private playlists.
~~~~

Line 77:

~~~~text
On the current user's filtered playlist library, add a right-aligned Add playlist action and a local title-and-description creation dialog. Reuse PlaylistService.createPlaylist; require a nonblank title and description and default visibility to private. Optional descriptions are deferred to another ticket; this client change uses the existing backend contract. Navigate to the returned playlist's details on success; preserve the form with a recoverable error on failure and prevent duplicate submits. This extends the existing page without changing routing definitions, guards, types, service contracts, environment configuration, or shared UI contracts.
~~~~

Line 122:

~~~~text
- Playlist library navigation: “My Playlist” passes the signed-in `userId` as a query parameter; the library uses it to load only playlists belonging to that user.
~~~~

</details>

### `plans/sc-40720-deprecate-library-client.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (11)</summary>

Line 1:

~~~~text
# SC-40720: Deprecate Library client exposure
~~~~

Line 7:

~~~~text
Retire the remaining saved-item Library exposure while preserving Download History, downloads, shared pagination, playlists, browse, collections, and builder behavior.
~~~~

Line 17:

~~~~text
The Library-named page/module and service now implement Download History. The only library URL is an alias to download-history. No saved-item Library API helper remains. Pagination is standalone and directly imported by browse and Cyberskills. Eager LibraryModule imports also register its empty child route in unrelated feature modules.
~~~~

Line 24:

~~~~text
- Decision: Remove /library alias; preserve authenticated /download-history and its lazy module. Remove eager module imports from cube and collection, which already import standalone consumers.
~~~~

Line 25:

~~~~text
Rationale: Old Library URLs should reach the existing not-found route, while Download History retains its AuthGuard and API.
~~~~

Line 34:

~~~~text
src/app/cube/cube.routing.ts maps authenticated download-history to src/app/cube/library/library.module.ts and LibraryComponent. The component calls LibraryService.getDownloadHistory at /users/download-history. Details ActionPanel calls LibraryService.downloadBundle. Primary navbar already links to Download History. GuidelineFilterComponent and CyberskillsDashboardComponent directly import standalone PaginationComponent. LibraryModule is additionally imported eagerly by CubeModule and collection/CollectionModule. FAQ copy still advertises saving to Library.
~~~~

Line 38:

~~~~text
Remove the old alias and stale FAQ claim, remove eager LibraryModule registrations, and disconnect the unused notification card from the download-history module. Retain its source if needed as documented legacy code; no user data operations are involved. Create an inventory of source references, consumers, historical documentation, and intentional exclusions. No guards, interceptors, shared UI contracts, state, types, service/API contracts, environment, or build configuration changes.
~~~~

Line 42:

~~~~text
From clark-client run rg -n -i library src, inspect consumers, then apply scoped patches. Run npm run build and focused Jest tests for library service/page, pagination, action panel, browse, and playlists. Validate the inventory with JSON.parse and git diff --check.
~~~~

Line 46:

~~~~text
Expect /library to fall through to NotFoundComponent; /download-history retains AuthGuard. Existing service tests prove download-history request behavior; page tests cover history and re-download behavior. Compile the complete app to check browse, collection, details, and builder dependency graphs. Manual authenticated checks remain necessary for real backend downloads, playlist editing, browse filters, collection pagination, and builder editing. Do not claim these were executed without evidence.
~~~~

Line 54:

~~~~text
library-deprecation-inventory.json records classifications, consumers, retained dependencies, and verification outcomes. Historical plans and generic digital-library branding are retained.
~~~~

Line 58:

~~~~text
LibraryService.getDownloadHistory, downloadBundle, DownloadHistoryItem, DOWNLOAD_HISTORY_ROUTE, PaginationComponent inputs/outputs, AuthGuard, and all external APIs retain their contracts. Gateway/service deprecation and database retention approval belong to separate tickets.
~~~~

</details>

### `src/app/cube/cube.routing.ts`

- Classification: `remove`
- Reason: Legacy /library alias is the remaining route exposure.
- Planned change (original wording): Remove only /library redirect; existing wildcard renders NotFoundComponent. Preserve /download-history lazy loading and AuthGuard.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Old /library bookmarks`

<details>
<summary>Before-change references (5)</summary>

Line 127:

~~~~text
path: "library",
~~~~

Line 128:

~~~~text
redirectTo: "download-history",
~~~~

Line 132:

~~~~text
path: "download-history",
~~~~

Line 134:

~~~~text
import("../cube/library/library.module").then(
~~~~

Line 135:

~~~~text
(l) => l.LibraryModule,
~~~~

</details>

### `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`

- Classification: `retain`
- Reason: Shared pagination used by supported browse filters, Cyberskills collections, and Download History.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`
- `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`
- `src/app/cube/library/library.component.ts`

<details>
<summary>Before-change references (1)</summary>

Line 20:

~~~~text
import { PaginationComponent } from "../../../library/components/pagination/pagination.component";
~~~~

</details>

### `src/app/cube/library/library.module.ts`

- Classification: `replace`
- Reason: Module serves supported Download History; notification card is unused by its template.
- Planned change (original wording): Retain module and routing, remove unused NotificationCardComponent import/registration.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `/download-history`

<details>
<summary>Before-change references (6)</summary>

Line 3:

~~~~text
import { LibraryComponent } from "./library.component";
~~~~

Line 4:

~~~~text
import { NotificationCardComponent } from "./components/notification-card/notification-card.component";
~~~~

Line 12:

~~~~text
component: LibraryComponent,
~~~~

Line 23:

~~~~text
LibraryComponent,
~~~~

Line 24:

~~~~text
NotificationCardComponent,
~~~~

Line 29:

~~~~text
export class LibraryModule {}
~~~~

</details>

### `plans/sc-39979-add-user-download-history-client.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (34)</summary>

Line 5:

~~~~text
Replace the authenticated user's legacy Library page with a Download History page backed by the new CLARK API endpoint. Users should be able to audit what they downloaded and when, without treating history as current authorization.
~~~~

Line 19:

~~~~text
- [x] (2026-09-16 18:11Z) Re-audited the client after the Library endpoint retirement: startup, service, action panel, routing, navbar, usage metrics, and legacy Library item dependencies.
~~~~

Line 20:

~~~~text
- [x] (2026-09-16 18:15Z) Removed retired Library/cart HTTP helpers, saved-item state, startup fetch, Library metrics request, and unused delete UI.
~~~~

Line 25:

~~~~text
- [x] (2026-09-09 00:00Z) Inspected existing `/library` route, Library component, Library service, navbar links, download flow, and delete modal behavior.
~~~~

Line 26:

~~~~text
- [x] (2026-09-09 00:00Z) Implemented `/download-history` route, `/library` redirect, and account/profile nav label updates.
~~~~

Line 27:

~~~~text
- [x] (2026-09-09 00:00Z) Added typed download-history API client method.
~~~~

Line 28:

~~~~text
- [x] (2026-09-09 00:00Z) Replaced Library page content with Download History list states and safe details navigation.
~~~~

Line 34:

~~~~text
- The initial Download History implementation left the old Library service methods and their `/users/:username/library` route helpers in place. They must now be deleted rather than merely unused because the backend intentionally returns 404 for them.
~~~~

Line 35:

~~~~text
- `UsageStatsService` still combines `STATS_ROUTES.LIBRARY_METRICS` with learning-object metrics. This retired metric request must be removed while preserving the learning-object statistics returned to callers.
~~~~

Line 36:

~~~~text
- The details action panel currently records a Library save before downloading. Download must directly invoke the existing bundle endpoint and must retain its current access checks. An uncommitted one-line removal of the primary button's obsolete save handler was present before this implementation pass; it is consistent with this story and will be retained.
~~~~

Line 37:

~~~~text
- The old `LibraryItemComponent` is no longer rendered by the Download History page and is not consumed elsewhere. It retains the retired delete/save UI and should be removed from the feature module.
~~~~

Line 39:

~~~~text
- The old Library delete icon calls `libraryService.removeFromLibrary`, which removes saved Library items. It must not be reused for Download History because there is no delete-history endpoint.
~~~~

Line 40:

~~~~text
- The existing details route requires an author username, but the download-history DTO only provides `cuid`, `version`, and `learningObjectId`. Downloads can safely reuse the bundle flow with `learningObjectId`; title links should not invent a details URL without author data.
~~~~

Line 52:

~~~~text
- Decision: Stabilize in place by retaining the existing `LibraryService` file and injection token for Download History and bundle-download support, but remove all Library/cart state and endpoint methods.
~~~~

Line 56:

~~~~text
- Decision: Return learning-object statistics directly instead of merging retired Library metrics.
~~~~

Line 57:

~~~~text
Rationale: The Library metrics endpoint is no longer supported; its values are not required by the `LearningObjectStats` contract used by current consumers.
~~~~

Line 60:

~~~~text
- Decision: Add `/download-history` and redirect `/library` to it.
~~~~

Line 61:

~~~~text
Rationale: Product wants the old Library experience sunset while using a URL-safe route for the new page.
~~~~

Line 65:

~~~~text
Rationale: The existing delete action is for saved Library items, not audit records.
~~~~

Line 72:

~~~~text
The client no longer requests any retired `/users/:username/library` endpoint. `LibraryService` now contains only Download History retrieval and the existing bundle-download implementation. `ClarkComponent` no longer initializes a saved Library, the details action panel downloads directly through the supported bundle flow without saving/removing/checking Library state, and the obsolete Library item/delete component has been removed. `UsageStatsService` no longer calls retired Library metrics.
~~~~

Line 74:

~~~~text
The existing Download History page remains at `/download-history`, with `/library` redirecting to it and both navbar variants labeled Download History. Unavailable records remain filtered from the history page as required by the preceding UI decision; focused tests cover that behavior alongside rendering, loading, empty, error/retry, pagination, and details navigation.
~~~~

Line 78:

~~~~text
Implemented the client Download History page by reusing the old Library feature shell. `/download-history` now lazy-loads the page, `/library` redirects to it, and authenticated navbar entries point to Download History. The page calls `GET /users/download-history`, renders history rows with type, course/resource name, downloaded timestamp, unavailable state, loading, empty, error/retry, and load-more pagination. Available course/resource names fetch the current learning object and navigate to the details page; they do not download. The old Library rating column, download button, delete modal, and `removeFromLibrary` flow are not used.
~~~~

Line 84:

~~~~text
The client is an Angular 18 SPA with lazy-loaded NgModule routes. The current Library feature lives under `src/app/cube/library`, with route registration in `src/app/cube/cube.routing.ts` and account dropdown links in `src/app/components/primary-navbar/primary-navbar.component.html`.
~~~~

Line 86:

~~~~text
API access for the old Library page is in `src/app/core/library-module/library.service.ts` and `src/app/core/library-module/library.routes.ts`. The existing supported bundle download flow is `LibraryService.downloadBundle(BUNDLING_ROUTES.DOWNLOAD_BUNDLE(learningObjectId))`.
~~~~

Line 92:

~~~~text
Reuse the existing Library module as the Download History page shell to minimize churn. Add a typed client request method for `GET /users/download-history`, then simplify `LibraryComponent` to load and render download-history rows with loading, empty, error, unavailable, and load-more states. Update navigation labels and route metadata.
~~~~

Line 97:

~~~~text
2. Add `DownloadHistoryItem` and `DownloadHistoryResponse` types near the existing Library service.
~~~~

Line 98:

~~~~text
3. Add `LibraryService.getDownloadHistory({ limit, cursor })`.
~~~~

Line 99:

~~~~text
4. Replace old Library page template logic with Download History content.
~~~~

Line 101:

~~~~text
6. Update `/library` routing to redirect to `/download-history`.
~~~~

Line 110:

~~~~text
- Focused Jest tests for Library service/component.
~~~~

Line 111:

~~~~text
- Manual validation: authenticated user can open `/download-history`, see rows newest first, load more when `nextCursor` exists, retry errors, and cannot delete history rows.
~~~~

Line 115:

~~~~text
All changes are additive or scoped replacements in the Library feature. If the route replacement causes navigation issues, revert the route redirect and keep `/library` loading the same module while preserving Download History text and data.
~~~~

Line 122:

~~~~text
npx jest src/app/cube/library/library.component.spec.ts --runInBand --no-cache --modulePaths '<rootDir>/src' --transform '{"^.+\\.(ts|js|mjs|html)$":["jest-preset-angular",{"tsconfig":{"target":"ES2016","experimentalDecorators":true,"emitDecoratorMetadata":true,"esModuleInterop":true},"stringifyContentPathRegex":"\\.html$","diagnostics":false}]}'
~~~~

Line 127:

~~~~text
Backend endpoint: `GET /users/download-history?limit=20&cursor=<optional>`.
~~~~

</details>

### `plans/agentic-builder-suggestion-review.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 19:

~~~~text
- [x] (2026-10-12) Evaluated the library-backed diff iteration and removed it per the updated content-first UX direction, including its direct dependencies and reusable component.
~~~~

</details>

### `plans/library-download-history-pagination.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (22)</summary>

Line 5:

~~~~text
Update the Cube library download-history view to consume the page-based API response and show one page of up to 20 download-history records at a time. Users should be able to select numbered pages and navigate through all pages reported by the API without accumulating every page in the browser.
~~~~

Line 9:

~~~~text
- [x] (2026-09-30) Read repository planning guidance and inspected the library component, service, route helper, pagination component, and nearby tests.
~~~~

Line 11:

~~~~text
- [x] (2026-09-30) Updated the service request/response types for page-based pagination and fixed the default page size at 20 from the library view.
~~~~

Line 12:

~~~~text
- [x] (2026-09-30) Updated the library component/template to load and display one page at a time using the existing numbered paginator.
~~~~

Line 17:

~~~~text
- [x] (2026-10-02) Switched the library request to `availableOnly=true`, so the backend filters before pagination and the view receives only usable records.
~~~~

Line 18:

~~~~text
- [x] (2026-10-02) Expanded library component coverage for initial/page-2 request flags, page replacement, backend-provided `totalPages`, available-only rows, and the empty state.
~~~~

Line 21:

~~~~text
- [x] (2026-10-19) Restored complete-history rendering: removed `availableOnly` from the library request, added unavailable-item tooltips, and gated file links with `fileExists`.
~~~~

Line 25:

~~~~text
- The library feature already has a standalone numbered `PaginationComponent`, but the library page currently renders a separate cursor-based “Load More” button instead of using it.
~~~~

Line 34:

~~~~text
- Decision: Reuse the existing Cube library `PaginationComponent` without changing its public API.
~~~~

Line 37:

~~~~text
- Decision: Render every record returned by the download-history endpoint.
~~~~

Line 43:

~~~~text
Implemented page-based download-history pagination with complete-history rendering. The library requests every record page with `limit: 20`, preserves unavailable items, displays their names with file/bundle-specific tooltips, and prevents file links when `fileExists` is false. Jest execution remains blocked before test discovery by the repository’s `jest-preset-angular`/TypeScript tooling mismatch; formatting and diff checks pass, and Angular bundle compilation completes before the environment-dependent Google Fonts fetch fails.
~~~~

Line 47:

~~~~text
The route is defined in `src/app/cube/cube.routing.ts` and lazy-loads `src/app/cube/library`. `LibraryComponent` calls `LibraryService.getDownloadHistory`, enriches available records with learning-object details, and renders the table. `LibraryService` builds the authenticated request to `src/app/core/library-module/library.routes.ts`. `src/app/cube/library/components/pagination/pagination.component.ts` is a reusable numbered paginator that emits the selected page number.
~~~~

Line 49:

~~~~text
This is a local feature change across the library component, its domain service/type, template, and tests. It does not change routing, guards, interceptors, shared API boundaries beyond the library service method, state ownership, entities, environment configuration, or build behavior.
~~~~

Line 53:

~~~~text
1. Change the download-history response model and service options to send `page` plus a fixed page size of 20, while retaining the authenticated request behavior.
~~~~

Line 54:

~~~~text
2. Track the current page and total page count in `LibraryComponent`; replace cursor accumulation with replacement of the current page’s items.
~~~~

Line 61:

~~~~text
- Edit `src/app/core/library-module/library.service.ts` and its spec to type and send `page`/`limit`.
~~~~

Line 62:

~~~~text
- Edit `src/app/cube/library/library.component.ts`, `.html`, and tests to use page navigation.
~~~~

Line 73:

~~~~text
- Run the library component and service Jest specs; run lint or a focused Angular build if practical.
~~~~

Line 77:

~~~~text
The changes are additive and limited to the library feature. Re-running tests is safe. If the API still supports only cursor pagination in an environment, revert the service/component page-contract edits together and restore the existing cursor flow; do not leave mixed page and cursor parameters in the request path.
~~~~

Line 85:

~~~~text
- API: `GET /users/download-history?page=<page>&limit=20` with the supplied page metadata.
~~~~

Line 86:

~~~~text
- Service: `LibraryService.getDownloadHistory({ page, limit, availableOnly })` returns `DownloadHistoryResponse`.
~~~~

Line 88:

~~~~text
- Tests: Jest specs under `src/app/cube/library` and `src/app/core/library-module`.
~~~~

</details>

### `src/app/cube/library/library.component.spec.ts`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (41)</summary>

Line 5:

~~~~text
LibraryService,
~~~~

Line 6:

~~~~text
} from "app/core/library-module/library.service";
~~~~

Line 9:

~~~~text
import { LibraryComponent } from "./library.component";
~~~~

Line 15:

~~~~text
describe("LibraryComponent", () => {
~~~~

Line 16:

~~~~text
let component: LibraryComponent;
~~~~

Line 17:

~~~~text
let fixture: ComponentFixture<LibraryComponent>;
~~~~

Line 18:

~~~~text
let libraryService: {
~~~~

Line 55:

~~~~text
fixture = TestBed.createComponent(LibraryComponent);
~~~~

Line 63:

~~~~text
libraryService = {
~~~~

Line 99:

~~~~text
imports: [LibraryComponent],
~~~~

Line 102:

~~~~text
provide: LibraryService,
~~~~

Line 103:

~~~~text
useValue: libraryService,
~~~~

Line 143:

~~~~text
expect(libraryService.getDownloadHistory).toHaveBeenCalledWith({
~~~~

Line 155:

~~~~text
libraryService.getDownloadHistory.mockResolvedValueOnce({ items: [] });
~~~~

Line 159:

~~~~text
expect(libraryService.getDownloadHistory).toHaveBeenCalledWith({
~~~~

Line 178:

~~~~text
libraryService.getDownloadHistory.mockResolvedValueOnce({
~~~~

Line 192:

~~~~text
By.css(".download-history-table__row"),
~~~~

Line 199:

~~~~text
By.css(".download-history-unavailable-indicator"),
~~~~

Line 207:

~~~~text
By.css(".download-history-unavailable-title"),
~~~~

Line 214:

~~~~text
libraryService.getDownloadHistory.mockReturnValueOnce(
~~~~

Line 220:

~~~~text
fixture = TestBed.createComponent(LibraryComponent);
~~~~

Line 238:

~~~~text
libraryService.getDownloadHistory
~~~~

Line 255:

~~~~text
expect(libraryService.getDownloadHistory).toHaveBeenCalledTimes(2);
~~~~

Line 268:

~~~~text
libraryService.getDownloadHistory
~~~~

Line 293:

~~~~text
expect(libraryService.getDownloadHistory).toHaveBeenLastCalledWith({
~~~~

Line 328:

~~~~text
.queryAll(By.css(".download-history-table__header div"))
~~~~

Line 341:

~~~~text
By.css(".library-item__download-button"),
~~~~

Line 348:

~~~~text
libraryService.getDownloadHistory.mockResolvedValueOnce({
~~~~

Line 369:

~~~~text
By.css(".download-history-table__row [role=cell]"),
~~~~

Line 374:

~~~~text
fixture.debugElement.query(By.css(".download-history-file-name")),
~~~~

Line 382:

~~~~text
By.css(".download-history-file-name"),
~~~~

Line 385:

~~~~text
"library-item__title-button",
~~~~

Line 400:

~~~~text
libraryService.getDownloadHistory.mockResolvedValueOnce({
~~~~

Line 407:

~~~~text
By.css(".download-history-file-name"),
~~~~

Line 417:

~~~~text
libraryService.getDownloadHistory.mockResolvedValueOnce({
~~~~

Line 424:

~~~~text
By.css(".download-history-table__row [role=cell]"),
~~~~

Line 428:

~~~~text
fixture.debugElement.query(By.css(".download-history-file-name")),
~~~~

Line 452:

~~~~text
By.css(".download-history-file-name"),
~~~~

Line 477:

~~~~text
fixture.debugElement.query(By.css(".download-history-file-name")),
~~~~

Line 499:

~~~~text
fixture.debugElement.query(By.css(".download-history-file-name")),
~~~~

Line 515:

~~~~text
.query(By.css(".download-history-file-name"))
~~~~

</details>

### `src/app/cube/library/library.component.html`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (26)</summary>

Line 1:

~~~~text
<section class="library">
~~~~

Line 2:

~~~~text
<div class="library__splash">
~~~~

Line 3:

~~~~text
<div class="library__splash-container">
~~~~

Line 4:

~~~~text
<h1 class="library__splash-container__title">Download History</h1>
~~~~

Line 8:

~~~~text
<div class="library__content-container">
~~~~

Line 9:

~~~~text
<div class="library__content-container__saved-items">
~~~~

Line 10:

~~~~text
<h2 class="library-items__title">Downloaded Items</h2>
~~~~

Line 14:

~~~~text
class="download-history-state"
~~~~

Line 22:

~~~~text
class="download-history-state"
~~~~

Line 49:

~~~~text
class="library-items__list-items">
~~~~

Line 50:

~~~~text
<div class="download-history-table" role="table">
~~~~

Line 51:

~~~~text
<div class="download-history-table__header" role="row">
~~~~

Line 65:

~~~~text
class="download-history-table__row"
~~~~

Line 70:

~~~~text
'library-item__length ' + item.displayType
~~~~

Line 76:

~~~~text
<div class="download-history-table__type" role="cell">
~~~~

Line 80:

~~~~text
? 'fas fa-layer-group download-history-table__type-icon'
~~~~

Line 81:

~~~~text
: 'far fa-file download-history-table__type-icon'
~~~~

Line 88:

~~~~text
class="download-history-table__resource"
~~~~

Line 92:

~~~~text
class="library-item__title library-item__title-button"
~~~~

Line 98:

~~~~text
class="library-item__title download-history-unavailable-title">
~~~~

Line 103:

~~~~text
class="download-history-unavailable-indicator"
~~~~

Line 122:

~~~~text
class="library-item__title library-item__title-button download-history-file-name"
~~~~

Line 126:

~~~~text
[class.download-history-file-name--has-path]="
~~~~

Line 134:

~~~~text
class="download-history-file-name__short"
~~~~

Line 139:

~~~~text
class="download-history-file-name__path"
~~~~

Line 162:

~~~~text
class="download-history-state"
~~~~

</details>

### `src/app/cube/library/library.component.ts`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (8)</summary>

Line 4:

~~~~text
LibraryService,
~~~~

Line 5:

~~~~text
} from "app/core/library-module/library.service";
~~~~

Line 25:

~~~~text
selector: "clark-library",
~~~~

Line 26:

~~~~text
templateUrl: "./library.component.html",
~~~~

Line 27:

~~~~text
styleUrls: ["./library.component.scss"],
~~~~

Line 39:

~~~~text
export class LibraryComponent implements OnInit {
~~~~

Line 48:

~~~~text
public libraryService: LibraryService,
~~~~

Line 66:

~~~~text
const response = await this.libraryService.getDownloadHistory({
~~~~

</details>

### `plans/modernize-playlists-page.execplan.md`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 113:

~~~~text
- Existing Sass variables in `_vars.scss` should be reused for CLARK blue, neutral colors, borders, and typography. No new icon library, image asset, or external dependency is needed.
~~~~

</details>

### `src/app/cube/library/library.component.scss`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (42)</summary>

Line 3:

~~~~text
.library {
~~~~

Line 10:

~~~~text
.library__splash {
~~~~

Line 20:

~~~~text
.library__splash-container {
~~~~

Line 55:

~~~~text
.library__splash-container__title {
~~~~

Line 61:

~~~~text
.library__content-container {
~~~~

Line 68:

~~~~text
.library__content-container__saved-items {
~~~~

Line 74:

~~~~text
.library-items__title {
~~~~

Line 79:

~~~~text
.library-items__list-items {
~~~~

Line 84:

~~~~text
.download-history-table {
~~~~

Line 88:

~~~~text
.download-history-table__header,
~~~~

Line 89:

~~~~text
.download-history-table__row {
~~~~

Line 99:

~~~~text
.download-history-table__header {
~~~~

Line 107:

~~~~text
.download-history-table__row {
~~~~

Line 113:

~~~~text
.download-history-table__resource {
~~~~

Line 119:

~~~~text
.download-history-unavailable-title {
~~~~

Line 123:

~~~~text
.download-history-unavailable-indicator {
~~~~

Line 129:

~~~~text
.download-history-unavailable-indicator:focus-visible {
~~~~

Line 134:

~~~~text
.download-history-table__type {
~~~~

Line 140:

~~~~text
.download-history-table__type-icon {
~~~~

Line 144:

~~~~text
.download-history-file-name {
~~~~

Line 161:

~~~~text
.download-history-file-name__short,
~~~~

Line 162:

~~~~text
.download-history-file-name__path {
~~~~

Line 169:

~~~~text
.download-history-file-name__path {
~~~~

Line 173:

~~~~text
.download-history-file-name--has-path:hover .download-history-file-name__short,
~~~~

Line 174:

~~~~text
.download-history-file-name--has-path:focus .download-history-file-name__short {
~~~~

Line 178:

~~~~text
.download-history-file-name--has-path:hover .download-history-file-name__path,
~~~~

Line 179:

~~~~text
.download-history-file-name--has-path:focus .download-history-file-name__path {
~~~~

Line 187:

~~~~text
.download-history-file-name:focus-visible {
~~~~

Line 192:

~~~~text
.download-history-state {
~~~~

Line 197:

~~~~text
.library-item__length {
~~~~

Line 235:

~~~~text
.library-item__title {
~~~~

Line 245:

~~~~text
.library-item__title-button {
~~~~

Line 252:

~~~~text
.library-item__title-button:hover,
~~~~

Line 253:

~~~~text
.library-item__title-button:focus {
~~~~

Line 282:

~~~~text
.library-items__title {
~~~~

Line 286:

~~~~text
.download-history-table__header {
~~~~

Line 290:

~~~~text
.download-history-table__row {
~~~~

Line 297:

~~~~text
.download-history-table__row > div:nth-child(1),
~~~~

Line 298:

~~~~text
.download-history-table__row > div:nth-child(2),
~~~~

Line 299:

~~~~text
.download-history-table__row > div:nth-child(3),
~~~~

Line 300:

~~~~text
.download-history-table__row > div:nth-child(4),
~~~~

Line 301:

~~~~text
.download-history-table__row > div:nth-child(5) {
~~~~

</details>

### `src/app/cube/library/components/notification-card/notification-card.component.ts`

- Classification: `retain`
- Reason: Disconnected legacy notification UI, no template consumers found; source retained to minimize deletions.
- Planned change (original wording): Disable by removing module registration; retain source and test.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Own unit test only after module registration removal`

<details>
<summary>Before-change references (2)</summary>

Line 7:

~~~~text
selector: "clark-notification-card",
~~~~

Line 13:

~~~~text
export class NotificationCardComponent implements OnInit {
~~~~

</details>

### `src/app/cube/library/components/notification-card/notification-card.component.spec.ts`

- Classification: `retain`
- Reason: Disconnected legacy notification UI, no template consumers found; source retained to minimize deletions.
- Planned change (original wording): Disable by removing module registration; retain source and test.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Own unit test only after module registration removal`

<details>
<summary>Before-change references (6)</summary>

Line 3:

~~~~text
import { NotificationCardComponent } from "./notification-card.component";
~~~~

Line 5:

~~~~text
describe("NotificationCardComponent", () => {
~~~~

Line 6:

~~~~text
let component: NotificationCardComponent;
~~~~

Line 7:

~~~~text
let fixture: ComponentFixture<NotificationCardComponent>;
~~~~

Line 11:

~~~~text
imports: [NotificationCardComponent],
~~~~

Line 17:

~~~~text
fixture = TestBed.createComponent(NotificationCardComponent);
~~~~

</details>

### `src/app/cube/library/components/pagination/pagination.component.html`

- Classification: `retain`
- Reason: Shared pagination used by supported browse filters, Cyberskills collections, and Download History.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`
- `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`
- `src/app/cube/library/library.component.ts`

<details>
<summary>Before-change references (4)</summary>

Line 1:

~~~~text
<div class="library-items__pagination-container">
~~~~

Line 3:

~~~~text
class="library-items__pagination-container__arrow-button"
~~~~

Line 11:

~~~~text
class="library-items__pagination-container__page-label"
~~~~

Line 17:

~~~~text
class="library-items__pagination-container__arrow-button"
~~~~

</details>

### `src/app/cube/library/components/pagination/pagination.component.scss`

- Classification: `retain`
- Reason: Shared pagination used by supported browse filters, Cyberskills collections, and Download History.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`
- `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`
- `src/app/cube/library/library.component.ts`

<details>
<summary>Before-change references (4)</summary>

Line 3:

~~~~text
.library-items__pagination-container {
~~~~

Line 8:

~~~~text
.library-items__pagination-container__page-label {
~~~~

Line 14:

~~~~text
.library-items__pagination-container__arrow-button {
~~~~

Line 23:

~~~~text
.library-items__pagination-container__arrow-button:disabled {
~~~~

</details>

### `src/app/cube/usage-stats/usage-stats.component.ts`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 425:

~~~~text
* Library Service
~~~~

</details>

### `src/app/cube/playlists/playlists.component.ts`

- Classification: `retain`
- Reason: Library terminology refers to playlist ownership and navigation, not saved-item Library APIs.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Playlist creation, owner context, detail navigation and tests`

<details>
<summary>Before-change references (3)</summary>

Line 104:

~~~~text
get isOwnLibrary(): boolean {
~~~~

Line 112:

~~~~text
if (!this.isOwnLibrary || this.creating) {
~~~~

Line 131:

~~~~text
if (!this.isOwnLibrary || this.creating || this.createForm.invalid) {
~~~~

</details>

### `src/app/cube/playlists/playlists.component.spec.ts`

- Classification: `retain`
- Reason: Library terminology refers to playlist ownership and navigation, not saved-item Library APIs.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Playlist creation, owner context, detail navigation and tests`

<details>
<summary>Before-change references (5)</summary>

Line 52:

~~~~text
expect(component.isOwnLibrary).toBe(false);
~~~~

Line 88:

~~~~text
it("offers creation only on the signed-in user's library", () => {
~~~~

Line 94:

~~~~text
expect(component.isOwnLibrary).toBe(true);
~~~~

Line 100:

~~~~text
it("does not open or create a playlist from someone else's library", () => {
~~~~

Line 109:

~~~~text
expect(component.isOwnLibrary).toBe(false);
~~~~

</details>

### `src/app/cube/playlists/playlists.component.html`

- Classification: `retain`
- Reason: Library terminology refers to playlist ownership and navigation, not saved-item Library APIs.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Playlist creation, owner context, detail navigation and tests`

<details>
<summary>Before-change references (1)</summary>

Line 20:

~~~~text
*ngIf="isOwnLibrary"
~~~~

</details>

### `src/app/cube/about-us/components/about-clark/about-clark.component.html`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 31:

~~~~text
curriculum, the digital library system to
~~~~

</details>

### `src/app/cube/playlists/components/playlist-card/playlist-card.component.spec.ts`

- Classification: `retain`
- Reason: Library terminology refers to playlist ownership and navigation, not saved-item Library APIs.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Playlist creation, owner context, detail navigation and tests`

<details>
<summary>Before-change references (1)</summary>

Line 35:

~~~~text
it("preserves owner-library URL context", () => {
~~~~

</details>

### `src/app/cube/playlists/playlist-details/playlist-details.component.spec.ts`

- Classification: `retain`
- Reason: Library terminology refers to playlist ownership and navigation, not saved-item Library APIs.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Playlist creation, owner context, detail navigation and tests`

<details>
<summary>Before-change references (1)</summary>

Line 29:

~~~~text
it("uses URL state to return to the source owner library", () => {
~~~~

</details>

### `src/app/cube/details/components/action-panel/action-panel.component.spec.ts`

- Classification: `retain`
- Reason: Details downloads use LibraryService.downloadBundle; preserve behavior and regression coverage.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Details ActionPanel download and playlist dialog`

<details>
<summary>Before-change references (7)</summary>

Line 8:

~~~~text
const libraryService = {
~~~~

Line 21:

~~~~text
libraryService as any,
~~~~

Line 38:

~~~~text
return { component, libraryService, dialog, dialogRef, closed };
~~~~

Line 42:

~~~~text
const { component, libraryService } = createComponent();
~~~~

Line 46:

~~~~text
expect(libraryService.downloadBundle).toHaveBeenCalledWith(
~~~~

Line 52:

~~~~text
const { component, libraryService } = createComponent();
~~~~

Line 57:

~~~~text
expect(libraryService.downloadBundle).not.toHaveBeenCalled();
~~~~

</details>

### `src/_rating-rich-text.scss`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (2)</summary>

Line 15:

~~~~text
// Outrank the library's emulated-encapsulation selector so its empty
~~~~

Line 20:

~~~~text
// Compact library buttons keep the heading selector and all allowed controls
~~~~

</details>

### `src/app/cube/content-pages/about-us/copy.ts`

- Classification: `replace`
- Reason: FAQ advertises the retired personal save-to-Library capability.
- Planned change (original wording): Remove that claim only; preserve general digital-library branding.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `About/FAQ page`

<details>
<summary>Before-change references (2)</summary>

Line 12:

~~~~text
"cybersecurity curricula. It includes a model for building curriculum, the digital library system, and " +
~~~~

Line 68:

~~~~text
"objects to their personalized CLARK library.",
~~~~

</details>

### `src/app/cube/details/details.component.html`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 9:

~~~~text
To learn more about our process for this review please read our <a href="https://blogs.clark.center/the-relevant-solution-how-the-clark-library-handles-curriculum-relevancy-2faadbd35aa7" target="_blank">blog post</a>.
~~~~

</details>

### `src/app/cube/details/components/action-panel/action-panel.component.ts`

- Classification: `retain`
- Reason: Details downloads use LibraryService.downloadBundle; preserve behavior and regression coverage.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Details ActionPanel download and playlist dialog`

<details>
<summary>Before-change references (3)</summary>

Line 25:

~~~~text
import { LibraryService } from "app/core/library-module/library.service";
~~~~

Line 105:

~~~~text
private libraryService: LibraryService,
~~~~

Line 178:

~~~~text
await this.libraryService.downloadBundle(
~~~~

</details>

### `src/app/cube/details/components/rating-editor/rating-editor.component.ts`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (5)</summary>

Line 55:

~~~~text
// An empty library toolbar leaves the editable surface intact; this component
~~~~

Line 59:

~~~~text
// Inline sizes preserve mixed styles on one line; the library uses sizes 1–7.
~~~~

Line 87:

~~~~text
// of its toolbar. The library renders a div, so supply textbox semantics.
~~~~

Line 95:

~~~~text
// The library's DOM observer also reports external writes. Do not echo
~~~~

Line 213:

~~~~text
// The library only tracks its hidden toolbar. Mirror formatting state for
~~~~

</details>

### `src/app/cube/home/mission/mission.component.html`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (2)</summary>

Line 7:

~~~~text
includes a model for building curriculum, the digital library
~~~~

Line 66:

~~~~text
href="https://blogs.clark.center/the-relevant-solution-how-the-clark-library-handles-curriculum-relevancy-2faadbd35aa7"
~~~~

</details>

### `src/app/cube/cube.module.ts`

- Classification: `remove`
- Reason: Eager route-bearing LibraryModule import is redundant; supported components directly import standalone pagination.
- Planned change (original wording): Remove only LibraryModule import and registration; keep all other imports.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `CubeModule`
- `CollectionModule`

<details>
<summary>Before-change references (2)</summary>

Line 45:

~~~~text
import { LibraryModule } from "./library/library.module";
~~~~

Line 80:

~~~~text
LibraryModule,
~~~~

</details>

### `src/app/core/library-module/library.routes.ts`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (1)</summary>

Line 11:

~~~~text
return `${environment.apiURL}/users/download-history?${query.toString()}`;
~~~~

</details>

### `src/app/core/library-module/library.service.spec.ts`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (8)</summary>

Line 9:

~~~~text
import { DOWNLOAD_HISTORY_ROUTE } from "./library.routes";
~~~~

Line 10:

~~~~text
import { LibraryService } from "./library.service";
~~~~

Line 12:

~~~~text
describe("LibraryService", () => {
~~~~

Line 13:

~~~~text
let service: LibraryService;
~~~~

Line 20:

~~~~text
LibraryService,
~~~~

Line 38:

~~~~text
service = TestBed.inject(LibraryService);
~~~~

Line 65:

~~~~text
`${environment.apiURL}/users/download-history?page=2&limit=20&availableOnly=true`,
~~~~

Line 74:

~~~~text
it("exposes no retired Library endpoint helpers", () => {
~~~~

</details>

### `src/app/core/library-module/library.service.ts`

- Classification: `retain`
- Reason: Supports authenticated Download History, re-downloads, or bundle downloads.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/library/library.component.ts`
- `src/app/cube/details/components/action-panel/action-panel.component.ts`
- `/download-history`

<details>
<summary>Before-change references (2)</summary>

Line 12:

~~~~text
import { DOWNLOAD_HISTORY_ROUTE } from "./library.routes";
~~~~

Line 49:

~~~~text
export class LibraryService {
~~~~

</details>

### `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`

- Classification: `retain`
- Reason: Shared pagination used by supported browse filters, Cyberskills collections, and Download History.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`
- `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`
- `src/app/cube/library/library.component.ts`

<details>
<summary>Before-change references (1)</summary>

Line 14:

~~~~text
import { PaginationComponent } from "../../../cube/library/components/pagination/pagination.component";
~~~~

</details>

### `src/app/collection/pages/collection-ncyte/components/stats/stats.component.ts`

- Classification: `retain`
- Reason: Generic branding, third-party library terminology, existing comments, or historical documentation; not saved-item Library functionality.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `Existing application or documentation readers`

<details>
<summary>Before-change references (1)</summary>

Line 82:

~~~~text
* Library Service
~~~~

</details>

### `src/app/collection/collection.module.ts`

- Classification: `remove`
- Reason: Eager route-bearing LibraryModule import is redundant; supported components directly import standalone pagination.
- Planned change (original wording): Remove only LibraryModule import and registration; keep all other imports.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `CubeModule`
- `CollectionModule`

<details>
<summary>Before-change references (2)</summary>

Line 45:

~~~~text
import { LibraryModule } from "../cube/library/library.module";
~~~~

Line 73:

~~~~text
LibraryModule,
~~~~

</details>

### `src/app/cube/library/components/pagination/pagination.component.ts`

- Classification: `retain`
- Reason: Shared pagination used by supported browse filters, Cyberskills collections, and Download History.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`
- `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`
- `src/app/cube/library/library.component.ts`

No before-change reference lines were captured for this record.

### `src/app/cube/library/components/pagination/pagination.component.spec.ts`

- Classification: `retain`
- Reason: Shared pagination used by supported browse filters, Cyberskills collections, and Download History.
- Planned change (original wording): Leave unchanged.
- Dependency status: Source references inspected; retained consumer contracts unchanged.
- Verification status: Source dependency audit complete; TypeScript passed. See validation for build/test blockers and browser checks not performed.

Recorded consumers:

- `src/app/cube/browse/components/guideline-filter/guideline-filter.component.ts`
- `src/app/collection/pages/cyberskills-dashboard/cyberskills-dashboard.component.ts`
- `src/app/cube/library/library.component.ts`

No before-change reference lines were captured for this record.
