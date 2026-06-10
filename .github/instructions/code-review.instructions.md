<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/code-review-generic.instructions.md -->
---
applyTo: "src/**"
description: "Code review standards for WordSmith"
---

# Code Review Guidelines

Use these standards when reviewing code changes in WordSmith.

## Checklist

### Correctness
- Does the code do what the PR description says it does?
- Are all edge cases handled (empty state, error state, loading state)?
- Does game logic correctly implement the rules from `public/docs/`?
- Are threat calculations using `src/data/threatConfig.json` rather than hardcoded values?

### TypeScript & Type Safety
- Is `any` avoided throughout? Prefer specific types or `unknown` with narrowing
- Are new types/interfaces defined in `src/types/` or co-located with their module?
- Are all component props properly typed?

### React Quality
- Do hooks follow the Rules of Hooks?
- Are `useEffect` dependency arrays correct and complete?
- Are loading, error, and empty states handled?
- Are new components placed in the correct domain folder under `src/components/`?

### Performance
- Are MUI components imported individually (not via barrel imports)?
- Is there unnecessary re-rendering due to unstable object/array references in JSX?
- Is any expensive computation happening outside of `useMemo` or build-time scripts?

### Security
- Are JWT secrets and database credentials out of source code?
- Is user input validated before use?
- Is `dangerouslySetInnerHTML` avoided or, if used, is the input sanitized?
- Does code that consumes backend responses validate the data shape against shared contract types?

### Accessibility
- Are all new interactive elements keyboard-accessible?
- Do icon-only buttons have `aria-label`?
- Are form fields associated with labels?

### Tests
- Are new features or bug fixes covered by Playwright tests?
- Do tests use resilient, role-based locators rather than CSS selectors or text that may change?

### Documentation
- Are complex functions or game-logic changes documented with JSDoc?
- Is `README.md` or `public/docs/` updated if the change affects setup or rules?
