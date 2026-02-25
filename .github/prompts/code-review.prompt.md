---
mode: agent
model: Claude Sonnet 4
tools: ["codebase", "search", "problems"]
description: "Review code changes in WordSmith for quality, correctness, and standards"
---

# Code Review

Review the provided code or recent changes against WordSmith's standards.

If no specific files are provided, review the files currently open or recently changed.

## Review Criteria

Check for:

1. **Correctness** — Does the logic match the intended behavior? Are game rules from `public/docs/` correctly implemented?
2. **TypeScript** — Is `any` avoided? Are types explicit and centralized in `src/types/`?
3. **React Quality** — Are hooks used correctly? Are dependency arrays complete? Is state minimal?
4. **MUI Usage** — Are components imported individually? Is the `sx` prop used for styling?
5. **Loading/Error States** — Are all three states (loading, error, empty) explicitly handled?
6. **Security** — No hardcoded secrets, sanitized user input, no `dangerouslySetInnerHTML`
7. **Accessibility** — Are interactive elements keyboard-accessible with proper ARIA attributes?
8. **Performance** — No unnecessary re-renders, no barrel imports, no runtime computation of build-time data
9. **Tests** — Is new behavior covered by Playwright tests?
10. **Documentation** — Are complex functions or game logic documented with JSDoc?

Provide feedback as a prioritized list: **Critical**, **Suggested**, and **Nits**.

Apply guidelines from:
- [Code review guidelines](../instructions/code-review.instructions.md)
