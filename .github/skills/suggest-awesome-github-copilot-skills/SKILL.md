---
name: suggest-awesome-github-copilot-skills
description: "Suggest relevant GitHub Copilot skills from github/awesome-copilot by comparing local skill folders with remote skills and WordSmith needs."
argument-hint: "Describe the capability gap to search for"
---
# Suggest Awesome GitHub Copilot Skills

Use this skill to evaluate skills from `github/awesome-copilot` without blindly installing them.

## Procedure

1. Fetch the awesome-copilot skills index or README.
2. Scan local `.github/skills/*/SKILL.md` files.
3. Compare local skill names and descriptions with remote candidates.
4. Identify duplicates, outdated local copies, and gaps relevant to WordSmith.
5. Prefer WordSmith-specific local skills when they already cover the need.
6. Present recommendations with rationale and links.
7. Do not install or update skills unless the user explicitly requests it.

## Output

Use a table with:

- Remote skill.
- Description.
- Already installed status.
- Similar local skill.
- Recommendation rationale.

If the user requests installation, preserve the remote folder structure under `.github/skills/<skill-name>/` and verify the `name` field matches the folder.
