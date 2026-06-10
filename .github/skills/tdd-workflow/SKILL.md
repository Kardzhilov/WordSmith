---
name: tdd-workflow
description: "Use when adding or changing code behavior. Enforces WordSmith Red-Green-Refactor with failing-test evidence before implementation."
argument-hint: "Describe the behavior change or bug fix"
---
# TDD Workflow

WordSmith requires TDD for code changes. Use this skill before implementation and during review.

## Red-Green-Refactor

1. Red: create or update a test that describes the behavior.
2. Run the smallest relevant test command.
3. Verify failure for the expected reason.
4. Record the command and failure evidence in `AI_Notes/implementation/` or `AI_Notes/testing/`.
5. Green: implement the smallest change that makes the test pass.
6. Run the same test and record passing evidence.
7. Refactor while keeping tests green.
8. Run affected package tests, then `npm run lint` and `npm run build` before done.

## Commands

- Backend: `npm -w @wordsmith/backend run test`
- Frontend e2e: `npm -w @wordsmith/frontend run test`
- Full lint: `npm run lint`
- Full build: `npm run build`

## Failure Evidence

Record:

- Test file and test name.
- Command run.
- Why the failure is expected.
- Short failure output summary.
- Passing command after implementation.

## Exceptions

Documentation-only, prompt-only, agent-only, and non-behavioral workflow changes do not need a red test. Still validate structure, links, YAML, and any affected automation.

## Anti-Patterns

- Writing production code before a failing test.
- Testing mock existence instead of behavior.
- Adding production hooks only for tests.
- Treating skipped tests as success.
- Marking implementation complete without recorded verification.
