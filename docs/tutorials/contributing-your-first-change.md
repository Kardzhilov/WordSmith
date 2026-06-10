---
title: Contributing your first change
summary: A first-time-contributor walkthrough — pick an issue, branch, edit, lint, build, test, open a PR.
mode: tutorial
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Contributing your first change

This tutorial walks a first-time contributor through landing a small change. By the end you will have a green pull request open.

## Before you start

- Finish [Getting started](getting-started.md). You should have a working dev environment, a Mailpit inbox, and a verified test user.
- Read [AGENTS.md](../../AGENTS.md) (or the equivalent [.github/copilot-instructions.md](../../.github/copilot-instructions.md)) for the repo-specific conventions.
- Skim [.github/instructions/typescript.instructions.md](../../.github/instructions/typescript.instructions.md) and [.github/instructions/react.instructions.md](../../.github/instructions/react.instructions.md) — they hold the path-scoped rules every PR must follow.

## Step 1 — Pick a tiny first change

For your very first PR, pick something that touches **one file** in **one workspace**. The [todo](../../todo) file at the repo root tracks well-scoped polish items. Good first changes:

- Fix a typo in a UI string.
- Add a missing `aria-label` to a button.
- Add a glossary entry to [docs/reference/glossary.md](../reference/glossary.md).
- Refine a tooltip.

> [!TIP]
> Resist the urge to refactor adjacent code on your first PR. Reviewers gauge intent better when the diff is one-thing-at-a-time.

## Step 2 — Branch from main

```bash
git checkout main
git pull
git checkout -b your-name/short-description
```

## Step 3 — Make the change

Edit the file in your editor. Use the workspace-aware ESLint and TypeScript helpers; do not silence warnings with `// eslint-disable-next-line` unless you can justify it.

For frontend changes, run the dev server (`npm run dev`) and visually confirm in the browser.

## Step 4 — Lint

```bash
npm run lint
```

Expected output: zero errors across `@wordsmith/frontend` and `@wordsmith/backend`. Warnings are inspected — fix what's yours, leave what isn't.

## Step 5 — Build

```bash
npm run build
```

Expected: builds for `@wordsmith/shared` → `@wordsmith/backend` → `@wordsmith/frontend` complete without TypeScript errors.

## Step 6 — Tests

For a UI-only change, the relevant suite is Playwright:

```bash
npm -w @wordsmith/frontend run test
```

For a backend or wire-contract change, run Vitest:

```bash
npm -w @wordsmith/backend run test
```

For a docs-only change, both suites are typically untouched but no harm in running them.

## Step 7 — Visual inspection

Run `npm run dev`. Sign in as your test user. Exercise the changed path in the browser. Confirm the change does what you expect *and* that the surrounding flow still works (no regressions in adjacent buttons / forms).

## Step 8 — Commit and push

```bash
git add -p   # stage hunks deliberately, not the whole tree
git commit -m "short imperative summary"
git push -u origin your-name/short-description
```

Open the PR on GitHub. In the description, link the issue (if any), describe the change in one paragraph, and call out anything reviewers should pay attention to.

## Step 9 — Respond to review

- Push fixups (`git commit --fixup=<sha>`) for review comments; squash before merge.
- Re-run lint + build + tests after each change.
- Don't force-push to rewrite history reviewers have already commented on without warning them.

## Definition of done (from AGENTS.md)

A PR is "ready" when:

1. `npm run lint` passes.
2. `npm run build` passes.
3. Affected tests pass.
4. UI changes have been visually inspected in the browser.
5. No new `any` types and no leftover `console.log`.

## See also

- [AGENTS.md](../../AGENTS.md) and [.github/copilot-instructions.md](../../.github/copilot-instructions.md).
- [.github/instructions/](../../.github/instructions/) — path-scoped rule files.
- [How-to: write an e2e test](../how-to/write-an-e2e-test.md).
- [How-to: write a backend integration test](../how-to/write-a-backend-integration-test.md).
