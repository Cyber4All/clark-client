# SC-40721: Start parsing from Build with AI

This ExecPlan follows PLANS.md.

## Purpose / Big Picture

Start material parsing when an editor opens Build with AI. Show each supported file and its status in the popup, and remove the Parsing column from Materials. Enable suggestion generation after parsing settles for all listed files and at least one has usable text.

## Progress

- [x] (2026-11-30 17:46Z) Traced metadata uploads, both background pollers, the gateway proxy, and the suggestion API.
- [x] (2026-12-01 00:59Z) Implemented the start endpoint, guarded queue attempts, and registered the gateway proxy.
- [x] (2026-12-01 00:59Z) Implemented popup-scoped status and removed the Materials column.
- [x] (2026-12-01 00:59Z) Passed the focused tests, client build, and service and gateway TypeScript checks.
- [x] (2026-12-01 01:13Z) Restored the full-height right sidebar from entry through review. Angular build and 23 focused navbar and panel tests passed.
- [x] (2026-12-01 01:13Z) Reused the file explorer’s parsing icons in the sidebar with hover and screen-reader labels. Angular build and five focused panel tests passed.
- [x] (2026-12-01 01:25Z) Matched the sidebar dimensions to the review drawer from aaf9cc2ee and kept file status out of ready suggestion review. Used the explorer checkmark, a bundled spinning circle, and the existing rejection X. Angular build and five focused panel tests passed.
- [ ] Verify the deployed flow through the gateway in staging.

## Surprises & Discoveries

- The current service queues during metadata insertion. One development branch also queues during the status GET. Keep the status GET read-only.
- Two independent client pollers check the same files before the AI popup opens.
- The full AI panel suite reports the same nine failures on both the feature worktree and an isolated export of the original client commit. Its expectations for suggestion generation and review predate the current UI.

## Decision Log

- Decision: Start with a write-authorized POST per supported file and reuse the current revision status response.
  Rationale: This keeps upload and status reads free of parsing side effects and lets individual failures appear in the popup.
  Date/Author: 2026-11-30 / Codex
- Decision: Wait for all listed files to settle, reuse usable results, and retry failed or cancelled files on reopen.
  Rationale: The user selected these behaviors for the popup.
  Date/Author: 2026-11-30 / Codex
- Decision: Use the existing review drawer dimensions for the entire Build with AI workflow.
  Rationale: Keep parsing progress and suggestion review in one full-height right sidebar.
  Date/Author: 2026-12-01 / Codex

## Outcomes & Retrospective

The same feature branch now exists in all three repositories. A saved learning object with supported files can open Build with AI immediately. The popup traces each file to a result and gates generation on all statuses settling and one file providing usable content. The Materials editor no longer displays processing status.

## Context and Orientation

The navbar in src/app/onion/learning-object-builder opens the agentic builder panel. FileService handles typed API requests and the panel owns visibility-scoped status state. The shared filesystem list renders the current Parsing column. Sibling clark-service owns file metadata, per-revision processing state, and the worker. CLARK-Gateway registers authenticated proxy routes. Existing Angular navigation, guards, environments, and suggestion API shape stay in place.

## Plan of Work

Implement the explicit start route with revision-aware status and conditional reservation and completion. Remove eager parsing from metadata creation. Enable the navbar entry for saved objects with supported files and use a single popup-scoped flow to start and check supported files. Require confirmed, settled statuses and at least one usable file for generation and regeneration. Remove the editor column, including its folder summary and grid rules.

## Concrete Steps

From clark-client, run:

    npm run build
    node_modules/.bin/jest --config jest.ratings.config.js --testMatch '**/*.spec.ts' --runInBand --testPathPattern 'file.service.spec|builder-navbar.component.spec'
    node_modules/.bin/jest --config jest.ratings.config.js --testMatch '**/*.spec.ts' --runInBand --testPathPattern 'agentic-builder-panel.component.spec' --testNamePattern 'per-file progress|only file reports|revision changes'

From clark-service and CLARK-Gateway, run `node node_modules/typescript/bin/tsc --noEmit`. The companion service ExecPlan records the focused Jest commands.

## Validation and Acceptance

Uploads, metadata edits, and builder loads leave parsing idle. Opening the popup starts eligible files, shows every supported file and its progress, and handles mixed or unusable results. Closing stops browser polling. Reopening retries failed or cancelled files. Reject unauthorized, out-of-scope, and unsupported starts, and verify concurrent requests and stale workers do not overwrite active work. Verify the popup and editor together through the gateway in staging when available.

## Idempotence and Recovery

Reuse queued, processing, ready, and partial results for the current revision. Persist a retryable failure when dispatch fails. Ignore late results from a superseded worker attempt or popup. Coordinate rollout of client, gateway and service. Existing parsed results require no migration.

## Artifacts and Notes

The Angular build and 34 focused client tests passed. The service and gateway TypeScript checks passed, along with 33 service unit tests and 64 file-metadata integration tests. Integration covers concurrent starts, retry, access and membership, and the queue consumer round trip with mocked SQS and Docling. The full client AI panel suite has nine baseline failures reproduced on the original commit. Staging verification is pending.

## Interfaces and Dependencies

Add POST materials/files/:fileId/processing-status/start under the learning object in clark-service and CLARK-Gateway. Reuse FileProcessingStatusResponse and the existing status GET, SQS queue, Docling integration, and suggestion endpoint.
