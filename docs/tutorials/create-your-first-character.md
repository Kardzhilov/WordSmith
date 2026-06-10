---
title: Create your first character
summary: Player walkthrough — sign in, create a character, allocate words and stats, and save.
mode: tutorial
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Create your first character

This tutorial takes a new WordSmith user from a freshly verified account to a saved level-1 character with stats, three Words, and a portrait.

You should have completed [Getting started](getting-started.md) and have a verified account.

## Step 1 — Open the characters page

Sign in. The top-right of the nav shows your display name. Click **Characters** in the nav. You will land on `/characters` with an empty list and a **New character** button.

## Step 2 — Create the character

Click **New character**. A wizard opens with three short steps:

### a. Choose a species

Pick one of the species (Human, Arcan, Beastkin, Changeling, …). The right-hand panel previews:

- Starting stats (`health`, `stamina`, `regeneration`, `speed`, `defense`).
- Inherited skills the species carries.

Pick a species and click **Next**.

> [!TIP]
> Species starting stats are listed in [reference/leveling.md — species starting stats](../reference/leveling.md#species-starting-stats). For a balanced first pick, Human is the most generalist.

### b. Name and basics

Enter a name (1–120 chars) and an age. The wizard preselects level 1 and 0 XP.

### c. Pick three Words

At level 1 every character gets three Words. The Word list is the SPA's master vocabulary; hover for a description, tap to add. You can change Words later through the level-up flow.

Click **Create character**. The wizard closes and the character sheet opens.

## Step 3 — Verify the sheet

The sheet has three tabs:

- **Combat** — current/max health and stamina, defense, speed, regeneration. These should match the species' base stats.
- **Inventory** — empty for now.
- **Notes** — free text. Try typing a sentence and hitting save (Ctrl/Cmd+S) — the SPA persists via `PUT /api/characters/:id`.

Across the top: the radar chart shows your spread.

## Step 4 — (Optional) Add a portrait

Click the portrait avatar. Upload a PNG, JPEG, or WebP under 10 MiB. The backend resizes it to 1024 px wide and re-encodes as WebP. After the upload the avatar refreshes.

If you hit *"Storage quota exceeded"*, you have used your 200 MiB allowance — delete an older portrait to free space.

## Step 5 — Save and reload

Use Ctrl/Cmd+S (or wait for autosave). Reload the page; the sheet should come back exactly as you left it.

## What just happened on the backend

Each save called `PUT /api/characters/:id` with the full character payload plus your `updatedAt`. The backend ran the request through `requireAuth` and `requireVerified`, diffed the three reviewable fields (`specialCombatAbilities`, `wordPresets`, `learnedSkills`), and wrote the row in a single transaction. See [API — Characters](../reference/api/characters.md) and [character review workflow](../explanation/character-review-workflow.md).

## What's next

- Join a GM's party with an invite code (Step 1 of [Run your first encounter as GM](run-your-first-encounter-as-gm.md) shows the GM side).
- Browse the bestiary at `/rules/bestiary` to see what your character might fight.
- Read the [character system explanation](../explanation/character-system.md) for the rules layer.

## See also

- [Character schema reference](../reference/character-schema.md).
- [API — Characters](../reference/api/characters.md).
- [API — Portraits](../reference/api/portraits.md).
