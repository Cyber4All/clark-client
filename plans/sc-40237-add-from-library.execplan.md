# SC-40237 Add a learning object from my library as an editable child in the Hierarchy Builder

This living plan follows PLANS.md.

## Purpose / Big Picture
Authors can filter their own unreleased work and add it immediately to an editable parent.

## Progress
- [x] (2026-12-29 17:15Z) Checked the Shortcut requirements, existing drawer and API.
- [x] (2026-12-29 17:17Z) Implemented the menu, drawer, eligibility checks, save and subtree loading.
- [x] (2026-12-29 17:18Z) Verified both modes and reproduced two admin test failures on unchanged HEAD.

## Surprises & Discoveries
SC-40235 already filters candidates by authenticated author, hierarchy, length and status before pagination.

## Decision Log
- Decision: Stabilize in place by sharing the released drawer and optimistic save.
  Rationale: Both actions need the same filters, rollback and focus handling.
  Date/Author: 2026-12-29 Codex

## Outcomes & Retrospective
The drawer supports both actions. Angular compilation and diff checks passed. The hierarchy run passed 421 tests. Two unrelated admin creation tests lack an HttpClient provider on unchanged HEAD as well. No live browser check was performed.

## Context and Orientation
Under src/app/onion/learning-object-builder/components/hierarchy-tree the node menu opens a tree-owned overlay. HierarchyEditService owns saves and HierarchyLoaderService maps descendants.

## Plan of Work
Add a menu action, pass editable mode through the drawer and core HierarchyService, validate selection before saving and load descendants with normal permissions. Leave routing, guards, shared UI, build, environments and state ownership unchanged.

## Concrete Steps
From clark-client run node_modules/.bin/jest --runInBand hierarchy and git diff --check. Compile with node_modules/.bin/ngc -p src/tsconfig.app.json --noEmit.

## Validation and Acceptance
Check request mode, menu, immediate editable insertion, invalid selections, failed save rollback and released links in Jest. In Builder open Hierarchy, filter My Library by name, topic and length, add an object, reload and verify edit access.

## Idempotence and Recovery
Repeat tests locally. Failed writes restore the tree. Reload after a successful write if descendant loading fails.

## Artifacts and Notes
Use Jest directly because the Angular test target references Karma.

## Interfaces and Dependencies
Use the hierarchy-candidates endpoint with mode editable and the existing setChildren API. Retain link as the default for existing callers.
