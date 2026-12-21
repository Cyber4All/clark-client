# SC-40721 Stop redundant parsing checks

This living plan follows PLANS.md.

## Purpose / Big Picture
Keep a settled file idle while Build with AI remains open.

## Progress
- [x] 2026-12-21 18:11Z Traced polling and panel lifecycle.
- [x] 2026-12-21 18:12Z Guard duplicate opens and verify request counts.

## Surprises & Discoveries
FileService already returns EMPTY after terminal responses. The open setter starts all watches on every true assignment.

## Decision Log
- 2026-12-21 Codex preserves queued checks so the browser can discover processing, and preserves deliberate reopen retries per the original SC-40721 plan.

## Outcomes & Retrospective
Duplicate open assignments now leave watches untouched. All five new tests passed. The build succeeded with a querystring CommonJS warning.

## Context and Orientation
src/app/onion/learning-object-builder/components/agentic-builder-panel/agentic-builder-panel.component.ts starts one watch per file through src/app/core/learning-object-module/file/file.service.ts. Both have adjacent Jest specs.

## Plan of Work
Ignore unchanged open input and test repeated opens and terminal GET responses. Keep API, routing, access, styles and configuration unchanged.

## Concrete Steps
Run node_modules/.bin/jest --runInBand file.service.spec.ts agentic-builder-panel.component.spec.ts and npm run build from the repository root.

## Validation and Acceptance
Advance fake timers beyond terminal responses and verify completion and no additional GETs. Check repeat open and revision changes. In the browser inspect processing-status requests by file while the panel remains open.

## Idempotence and Recovery
Repeat local checks freely. Revert the setter guard independently if lifecycle tests regress.

## Artifacts and Notes
Jest reported 36 passes and nine suggestion UI failures. An isolated HEAD export reproduced all nine failures by name. Browser traffic was not inspected.

## Interfaces and Dependencies
Angular 18 input setter, RxJS subscriptions and DocumentParserStatus stay compatible.
