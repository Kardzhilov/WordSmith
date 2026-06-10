---
title: Run your first encounter as GM
summary: GM walkthrough — create a party, invite a player, open the Initiative Tracker, add monsters, run a turn.
mode: tutorial
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Run your first encounter as GM

This tutorial takes a verified user from "I want to GM" to a live combat encounter with one party member and a goblin. You will need two browser profiles (or two browsers) to play both the GM and the player.

You should have completed [Getting started](getting-started.md) and [Create your first character](create-your-first-character.md). Make a *second* verified account in another browser profile for the GM role.

## Step 1 — Create a party (as the GM)

Sign in as the GM account. Open **Game Master** in the nav (`/game-master`).

Click **New party**. Fill in:

- **Name** — e.g. *The Frost Wardens*.
- **Description** — optional.
- **Starting character** — leave blank for now (the GM doesn't need a character in their own party).

Click **Create**. The new party opens with an **Invite code** prominently displayed.

## Step 2 — Share the invite code with the player

Copy the invite code. Switch to the player browser, sign in as the player account, open **Characters → Party**, paste the invite code, and click **Join**. The SPA calls `POST /api/parties/join-by-code` and the player's character joins as a `standard` member.

Switch back to the GM browser. Refresh the party view — the player's character now appears under **Members**.

## Step 3 — Open the Initiative Tracker

From the party view, click **Run combat**. The Initiative Tracker opens with the party members already added.

## Step 4 — Add a monster

Click **Add monster**. The picker shows two tabs:

- **Bestiary** — static monsters shipped with the app, grouped by rank.
- **Custom** — monsters you've authored under `/api/monsters/custom`.

In the Bestiary tab, pick `E` rank, then **Goblin**. The goblin is added at the end of the initiative order with its full stat block.

## Step 5 — Roll initiative

Drag-and-drop the participants into the initiative order you rolled at the table. (WordSmith does not roll initiative for you — see [combat system](../explanation/combat-system.md).)

Click **Start combat**. The first combatant is highlighted.

## Step 6 — Run one turn

For the active combatant:

- The action panel shows the standard actions (Attack, Defend, Rest) and any special abilities they have.
- Tap **Attack** to bring up the target picker. Pick a target, roll the d100 + `toHit` at the table, and enter the result. The SPA confirms hit/miss and prompts for damage if it hit.
- Or tap **Defend** for +10 defense until the next turn.
- Or tap **Rest** to recover stamina.

The action consumes stamina; the action counter at the top updates. When the combatant has no more actions, click **End turn**. Initiative advances to the next combatant.

## Step 7 — Save and resume

Combat state is persisted to `POST /api/combat` after every meaningful change. You can close the browser tab and reopen the Initiative Tracker — the session resumes where you left off. Only one combat session exists per user at a time — starting a new one overwrites the old one.

## Step 8 — End the encounter

When combat is resolved, click **End combat**. The Initiative Tracker calls `DELETE /api/combat` and you are back at the party view.

## What's next

- Try adding a custom monster: **Game Master → Bestiary → New monster**.
- Promote a player member to `admin` so they can edit quests and loot: click their card → **Change role**.
- Pin a player's shared stats so you can see them without them being in your party: see [sharing and linked characters](../explanation/sharing-and-linked-characters.md).
- Read [GM tools](../explanation/gm-tools.md) for the full GM surface.

## See also

- [Party system](../explanation/party-system.md).
- [Combat system](../explanation/combat-system.md).
- [API — Parties](../reference/api/parties.md).
- [API — Combat](../reference/api/combat.md).
