# SC-40785 Allow admins to review a parent learning object when descendants are unreleased

Maintain this plan under PLANS.md. The service and client use the same story branch.

## Purpose / Big Picture

A non-author administrator can review a submitted parent while its authors continue working on drafts. Show draft names, lengths and Draft labels in the tree without granting edit or general read access. Keep siblings visible when a nested request fails.

## Progress

- [x] (2026-12-28 20:15Z) Read the story, inspected both repositories and created branches.
- [x] (2026-12-28 20:50Z) Implemented the service and prepared the client patch with regression tests. All 184 service unit and 204 integration tests passed.
- [x] (2026-12-28 20:54Z) Applied the client changes and verified the tree, metadata mapping and branch errors.
- [x] (2026-12-28 21:32Z) Verified the Builder POST flow, direct read and status restrictions, and expanded regression suites in both repositories.

## Surprises & Discoveries

The authenticated children route returns full children after checking the requested parent. The next recursive request can fail on a draft. A nested error currently clears the whole tree. Linked roots can be moved even when marked read-only. The legacy EDITOR_TOKEN belongs to the admin user, so the API test signs an editor token from EDITOR_USER.

## Decision Log

- Decision: Add an optional hierarchyRootId query parameter to the existing GET for admin reviews, verify root access, status and ancestry, and limit newly visible data to id, name, length and status.
  Rationale: Keep ordinary calls, shared authorization and submission and release policy unchanged. The existing cycle-safe getAncestorIds helper can check membership without fetching unrelated branches.
  Date/Author: 2026-12-28 / Codex
- Decision: Handle errors at the child branch and keep root retry behavior.
  Rationale: Preserve accessible siblings and prevent edits to incomplete branches.
  Date/Author: 2026-12-28 / Codex

## Outcomes & Retrospective

The service returns draft metadata for a verified hierarchy. Only non-drafts include navigation fields (cuid, version and author username). An admin can start parent review through POST while the draft remains unchanged. The Builder shows draft rows without menus or drag, and warns when children are unavailable. No live browser or deployed gateway run was performed.

## Context and Orientation

In clark-service under src/modules/learning-object-module the learning-object/learning-object.routehandler.ts GET /learning-objects/:learningObjectId/children passes an optional bearer identity and dtos/get-learning-object-children.dto.ts to learning-object/learning-object.component.ts. The Angular Builder hierarchy tab calls this recursively through src/app/core/learning-object-module/learning-object/learning-object.service.ts. Under src/app/onion/learning-object-builder/components/hierarchy-tree the page-scoped hierarchy-loader.service.ts uses forkJoin and publishes to HierarchyViewService.

## Plan of Work

Validate the optional Mongo ID in the DTO, type the response in interfaces/ilearning-object.component.ts and implement admin checks and projection in LearningObjectComponent. Reuse src/shared/functions/hierarchy-rules.ts and the existing learning object datastore. Keep the route thin and build wiring unchanged.

Pass the root through LearningObjectService for admin reviews. In hierarchy-node.mapper.ts and hierarchy-tree.types.ts distinguish read-only drafts from movable linked nodes. Use hierarchy-node/hierarchy-node.component.ts and its HTML to label drafts and failed branches. Keep RxJS state ownership, legacy Promise HTTP wrapper and lazy routes intact. No shared UI, guard, interceptor, entity, environment, build or schema changes.

## Concrete Steps

In clark-service run:

    npm run test:unit -- learning-object.unit.spec.ts hierarchy.unit.spec.ts submissions.unit.spec.ts --coverage=false
    MONGOMS_SYSTEM_BINARY="$HOME/.cache/mongodb-binaries/mongod-arm64-darwin-6.0.14" npm run test:e2e -- hierarchy.e2e.spec.ts learning-object.e2e.spec.ts submissions.e2e.spec.ts --coverage=false
    node_modules/.bin/tsc --noEmit

In clark-client run the configured Angular transformer without duplicate Jest preset transforms (angular.json also references Karma):

    node_modules/.bin/jest --config "$(node -e 'const {preset,...config}=require("./jest.config.js");console.log(JSON.stringify({...require("jest-preset-angular/jest-preset"),...config}))')" --runInBand hierarchy-tree hierarchy-page src/app/core/learning-object-module/learning-object/learning-object.service.spec.ts change-status-modal.component.spec.ts
    node_modules/.bin/ngc -p src/tsconfig.app.json --noEmit

## Validation and Acceptance

Mock authorization and datastore behavior in src/tests/unit/learning-object-module/learning-object.unit.spec.ts. In src/tests/integration/learning-object-module/hierarchy.e2e.spec.ts use in-memory MongoDB to verify nested 200 metadata, malformed root 400, unrelated or unauthorized 403, denied writes and unchanged drafts after parent review. Run existing learning-object.e2e.spec.ts and hierarchy.unit.spec.ts for regressions.

In hierarchy-loader.service.spec.ts, hierarchy-node.mapper.spec.ts and hierarchy-node/hierarchy-node.component.spec.ts check request scope, read-only actions and partial loads. Manually open a waiting parent's Hierarchy tab as a non-author admin, expand a draft with a grandchild and check that its released sibling and parent remain usable. A failed nested read should show a warning in place with no redirect.

## Idempotence and Recovery

Tests reset their fixtures. Deploy service first and roll back client first. No migration or data repair is needed.

## Artifacts and Notes

Shortcut story https://app.shortcut.com/clarkcan/story/40785. Final focused checks passed on both branches. Service unit 211/211, MongoDB-backed API 230/230, Angular Jest 415/415. TypeScript and Angular compilation, ESLint on changed TypeScript, Prettier and git diff --check passed.

The sandbox blocked the MongoDB listening port, so the API suites ran outside it. The Jest command merges the preset's jsdom and Angular module settings with the project transformer. A run without those settings failed before tests could start. No project test configuration changed.

## Interfaces and Dependencies

GetLearningObjectChildrenDto, ILearningObjectComponent, existing AuthorizationManager and ILearningObjectDatastore, Angular LearningObjectService and local HierarchyNode types. No new dependencies.

Revision note, 2026-12-28. The first check exercised the hierarchy PATCH path. Final coverage uses the Builder's actual single-object POST for starting review and the hierarchy PATCH for the blocked release. Added submissions and status modal tests for regression coverage.
