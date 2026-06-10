---
description: "Check whether recent WordSmith changes or commits require documentation updates."
agent: "Documentation Maintainer"
argument-hint: "Describe the change, files, PR, or commit range to inspect"
tools: [read, search, edit, execute, web, todo]
---
Run a documentation impact check for WordSmith.

Use the `documentation-impact` skill:
- Inspect the provided change or recent diff.
- Decide whether docs updates are required.
- Update the smallest authoritative documentation surface when needed.
- Record the decision and evidence in `AI_Notes/docs/`.
- Report docs changed, docs skipped with rationale, and follow-up docs debt.
