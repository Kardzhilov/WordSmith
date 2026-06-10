---
mode: agent
model: Claude Sonnet 4
tools: ["codebase", "search", "problems", "terminalLastCommand", "terminalSelection"]
description: "Debug an issue in WordSmith by investigating root cause and proposing a fix"
---

# Debug Issue

Investigate and resolve a bug or unexpected behavior in WordSmith.

Provide as much context as possible:
- What is the observed behavior?
- What is the expected behavior?
- Any error messages, console output, or failing test names?
- Which feature area is affected (character, party, game master, auth, backend sync)?

## Investigation Steps

1. **Reproduce** — Understand the exact steps that trigger the issue
2. **Locate** — Search `#codebase` for the relevant component, hook, or service
3. **Identify root cause** — Trace the data flow from user action to symptom
4. **Verify assumptions** — Check `src/data/threatConfig.json` for game-logic issues; check token/session state for auth issues
5. **Propose fix** — Describe the fix before implementing; confirm it doesn't break related behavior
6. **Check for similar issues** — Search for the same pattern elsewhere in the codebase

## Common Issue Areas

- **Backend sync** — 4xx/5xx responses from `/api/*`, validation errors, stale cached responses
- **Auth flow** — access-token expiry, refresh-token rotation, missing email verification, missing cookie on request
- **Game logic** — Threat calculations deviating from `src/data/threatConfig.json`, stat computations in `src/logic/`
- **React state** — Stale closures in `useEffect`, missing dependencies, incorrect initial state

After identifying the cause, implement the minimal fix and suggest a Playwright test to prevent regression.
