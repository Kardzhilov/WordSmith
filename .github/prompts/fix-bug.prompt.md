---
description: "Investigate and fix a WordSmith bug through root-cause analysis, failing reproduction test, implementation, and verification."
agent: "Swarm Coordinator"
argument-hint: "Describe the bug, observed behavior, expected behavior, and reproduction clues"
tools: [read, search, edit, execute, web, agent, todo]
---
Coordinate a bug fix for WordSmith.

Required workflow:
- Investigate root cause before changing code.
- If root cause is uncertain, hand off to Research Analyst.
- Create or update a failing test that reproduces the bug before implementation.
- Implement the smallest fix, verify the test passes, and run affected gates.
- Record evidence in `AI_Notes/`.
- Send completed implementation through Code Reviewer and Test Engineer.
