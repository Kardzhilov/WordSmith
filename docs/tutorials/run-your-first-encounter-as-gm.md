---
title: Run your first encounter as GM
summary: GM walkthrough — create a party, invite a player, build a team-based encounter, simulate it, and run a live combat.
mode: tutorial
status: stable
last_updated: 2026-06-19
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

## Build a team-based encounter (Encounter Builder)

The Initiative Tracker is the fastest way to start a fight, but the **Encounter Builder** lets you assemble combatants from multiple parties, split them into teams, simulate the outcome, and save the encounter for later.

Open **Game Master → Encounter Builder**.

### Add combatants

- **Monsters** — search the bestiary list and click **Add** next to a monster. New monsters join the reserved **Enemies** team by default. Use the **+ / −** controls on a draft row to change quantity.
- **Active-party characters** — under **Party members**, click **Add** next to a member. They join the **Players** team by default.
- **Other parties** — click **Add from other parties** to open the cross-party picker. Select characters from any party you manage (and your GM/people parties) and click **Add Member**. This is how you build a player-versus-player or multi-party fight.

### Assign teams

Every draft row has a **Team** selector. Pick any team for any combatant — monsters can join player teams and characters can join enemy teams.

To model more than two sides, use the **Teams** controls:

- Type a name in **New team** and click **Add team** to create a team (for example *Raiders*).
- Remove a custom team with the chip's delete icon. The reserved **Enemies** team cannot be removed, and a team that still has combatants assigned to it cannot be removed until you reassign them.

The simulator treats every distinct team as hostile to all others (a free-for-all), and the last team with a living member wins.

### Simulate

Click **Run Simulation**. The builder runs a Monte Carlo simulation and shows a **win rate per team**, plus a result tab for each team with per-combatant survival rates. Adjust **Iterations** for a tighter estimate.

### Save

Give the encounter a name and click **Save**. The encounter is stored against your GM account (`POST /api/gm/encounters`) with its teams and team-tagged combatants, so it survives reloads and can reference characters from several parties.

### Start combat with teams

Click **Start Combat**. Every selected combatant — characters and monsters — is added to the Initiative Tracker tagged with its team. A **team legend** at the top of the tracker lists each team with a colour swatch and the number of combatants on it, and those team assignments persist with the saved combat session.

From here, roll initiative and run the encounter exactly as in [Step 5](#step-5--roll-initiative) onward.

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
