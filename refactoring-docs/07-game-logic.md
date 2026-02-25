# 07 — Game Logic & Mechanics

This document covers all game mechanics implemented in the codebase. All calculations described here are currently treated as correct — the refactor goal is to centralize and clean up, not change behavior.

---

## 1. Leveling & XP System

**Implementation:** `src/services/characterService.ts`  
**Data source:** `src/data/leveling.json`

### XP Requirements

| Current Level | XP to Next Level |
|--------------|-----------------|
| 1–3 | 3 XP |
| 4+ | 5 XP |

Implemented in `getXpNeededForLevel(level)`.

### Level-Up Process (`processXpGain`)

When a character gains XP, the system processes all available level-ups in a loop:

```
while (currentXp >= xpNeeded):
  level += 1
  currentXp -= xpNeeded
  applyLevelUpRewards(character, newLevel)
  recalculate xpNeeded for new level
```

### Level-Up Rewards (`applyLevelUpRewards`)

Rewards are defined in `leveling.json` and parsed from string patterns:

| Reward Pattern | Effect |
|----------------|--------|
| `"Growth Points"` | `growth += growthGain + modifiers.levelStats.growthGain.amount` |
| `"+N Words"` | `wordsNum += N`, extends `words` array |
| `"Favored Ability"` | `favAbility = true` |
| `"+N Interjection"` | `interjections += N` |
| `"(odd level)"` reward at levels ≥21 | `wordsNum += 1` at odd levels |

**Growth halving:** At levels ≥21, even-level growth gain is halved: `Math.floor(growthGain / 2)`.

### Growth Point Spending (`increaseStat`)

Growth points are spent to increase stats:

| Stat | Increase Per Point | Also Affects |
|------|-------------------|--------------|
| `maxHealth` | +5 | `currentHealth` +5 |
| `maxStamina` | +5 | `currentStamina` +5 |
| `defense` | +1 | — |
| `regenerationRate` | +1 | — |
| `speed` | +1 | — |

Cost per increase: `modifiers.levelStats[stat].cost` growth points (can be 0).

### De-leveling (`processDelevel`)

Reverses all rewards gained at each level being removed, iterating from current level down to target. Handles:
- Growth reversal (with level ≥21 halving)
- Word slot removal (trims from end)
- Interjection reversal
- Favored Ability removal (at level 5 only)

### Species-Based Stat Increases (`levelUp`)

An alternative leveling path using growth points with species-specific bonuses:

| Species | Health | Defense | Stamina | Regen | Speed |
|---------|--------|---------|---------|-------|-------|
| Default | +5 | +1 | +5 | +1 | +1 |
| Human | +8 | +1 | +8 | +1 | +1 |
| Elf | +5 | +1 | +10 | +2 | +1 |
| Dwarf | +10 | +2 | +5 | +1 | +1 |

**Note:** These values are hardcoded in `getStatIncreasesForSpecies()`, not from a data file.

---

## 2. Final Stat Calculation

**Implementation:** `src/utils/characterStatsUtils.ts`

### Formula

```
finalStat = baseStat + modifier + armorEffect + shieldEffect
```

Where `modifier` = `character.modifiers[stat]` (a flat numerical modifier).

### Armor System

Three armor types with different defense calculation mechanics:

| Type | Behavior | Example |
|------|----------|---------|
| **Light** | `defense = existing + armorDefense` | Leather: +2 defense on top of existing |
| **Medium** | `defense = min(existing, maxExistingDefense) + armorDefense` | Chainmail: caps existing defense at limit, then adds armor's defense |
| **Heavy** | `defense = min(existing, maxExistingDefense) + armorDefense` | Plate: `maxExistingDefense` is usually 0, so replaces defense entirely |

- Only one worn armor item is considered (first found with `item.worn && item.isArmor`)
- `maxExistingDefense` = `"*"` means unlimited (treated as current defense)
- Shield defense is added on top of armor defense

### Equipment Detection

- `updateCharacterShieldStatus()` — scans inventory for `worn + isShield` items
- `updateProficientWeapons()` — merges worn weapon stats into `proficientWeapons` array

---

## 3. Threat Level Calculation

**Implementation:** `src/logic/utils/threatCalculation.ts`  
**Config:** `src/data/threatConfig.json`

### Formula

```
baseThreat = (health × healthWeight)
           + (defense × defenseWeight)
           + (actions × actionsWeight)
           + (speed × speedWeight × speedMultiplier)
           + Σ(attack.exertion × attackExertionMultiplier) × attacksWeight
           + immunities.length × immunitiesWeight
           + specialAbilities.length × specialAbilitiesMultiplier × specialAbilitiesWeight

finalThreat = baseThreat × sizeModifier × rankModifier

result = max(1, round(finalThreat))
```

### Config Weights (from `threatConfig.json`)

The weights are loaded from a JSON file, making them configurable without code changes. Key categories:
- **Base stats:** health, defense, actions, speed (with speed multiplier)
- **Combat:** attacks exertion, special abilities count
- **Size modifiers:** per-size multipliers (e.g., Tiny, Small, Medium, Large, Huge)
- **Rank modifiers:** per-rank multipliers (F through S)

### Dual Implementation

- `threatCalculation.ts` — ES module for browser use
- `threatCalculation.cjs` — CommonJS mirror for Node.js build scripts
- Both must be kept in sync manually

---

## 4. Combat System

### Initiative Tracking

**Implementation:** `src/components/GameMasterComponents/InitiativeTracker/combatEngine.ts`

#### Turn Order

```
1. Sort participants by initiative value (configurable: ascending or descending)
2. Active participants always listed before downed participants
3. Current participant tracked by ID (not array index)
4. Turn advances to next active, non-delayed participant
```

#### Carousel Display

The initiative list generates a "carousel" view:
- Current participant at position 0
- Remaining participants in initiative order
- Downed participants at the end
- Respects delay positioning

#### Delay Turn System

A participant can delay their turn to act before or after another specific participant:

```typescript
{
  delayedThisTurn: true,      // Skip normal turn
  delayTargetId: string,       // Act relative to this participant
  delayInsertBefore: boolean   // Before (true) or after (false) target
}
```

Delays reset at the start of each new round via `resetDelayedParticipants()`.

#### Turn Advancement (`nextTurn` in `useCombatTurns`)

When advancing a turn:
1. Decrement all status effect durations (remove effects at duration 0; -1 = permanent)
2. Increment monster rest values (via `monsterUtils.incrementMonsterRest`)
3. Clear delay flags on current participant
4. Get next participant (respecting delays)
5. Check if round completed → increment round counter → reset all delays

#### Downing a Participant

When a participant is marked as down:
- Moved to the end of the initiative order
- If they were the current participant → auto-advance turn
- Can be restored (marked up) → returns to initiative order

#### Auto-Naming

Duplicate participant names get auto-numbered: `Goblin`, `Goblin #2`, `Goblin #3`.

### Combat Session Persistence

**Implementation:** `src/services/combatService.ts`, `useInitiativeSession` hook

- Sessions auto-save to Google Drive with 200ms debounce
- Retry logic: exponential backoff (500ms → 2s → 5s, max 3 retries)
- Error notification after 3 consecutive failures
- Backward compatibility: migrates old `currentTurnIndex` to `currentParticipantId`

### Action System

**Data source:** `src/data/combat/actionCount.json`, `standardActions.json`

- Actions per turn determined by character stamina
- Free actions (no stamina cost): Walking (half speed), etc.
- Basic actions: Catch Breath, Continued Catch Breath, Defend, Moving, standard attacks
- Special combat abilities: custom abilities using the ability system (see below)

---

## 5. Special Combat Abilities

**Implementation:** `src/components/CharacterComponents/SpecialCombatAbilities/`

### Ability Structure

Each ability has:
- **Primary category:** damage, effect, or movement (determines base cost)
- **Components:** selected from predefined lists (`damageAbilities.json`, `effectAbilities.json`, `movementAbilities.json`)
- **Words:** selected from character's word array (links to magic system)
- **Cost classification:** based on category relationship to primary

### Cost Calculation

```
componentCost = Σ(component.cost × classificationMultiplier)

Classification multipliers:
  Primary category:    1× (minimum 1)
  Secondary category:  2× (minimum 1)  
  Tertiary category:   3× (minimum 2)

totalCost = max(1, componentCost) + stoneModifier

stoneModifier:
  Black stone: -50% (floor)
  Other stones: flat reduction
```

### Hit Modifier

```
hitModifier = (characterLevel - modifiedCost) × 3
```

### Favored Ability

One ability can be designated as "favored" (requires `favAbility = true` from leveling):
- Gains configurable range options based on category
- Only one ability can be favored at a time

### Maximum Abilities

```
maxAbilities = character.level + modifiers.numSpecialAbilities
```

---

## 6. Resting & Recovery

**Implementation:** `src/components/CharacterComponents/PassTimeModal.tsx`  
**Data source:** `src/data/resting.json`

### Rest Formula

```
healing = regenerationRate × restMultiplier × medicineMultiplier × days
```

Where:
- `restMultiplier` comes from the chosen rest type (from `resting.json`)
- `medicineMultiplier` comes from available medicine (from `resting.json`)
- `days` is user-specified number of rest days

Side effects:
- `character.age += days` (ages the character)
- Health capped at `maxHealth`

### Monster Rest

**Implementation:** `src/utils/monsterUtils.ts`

Monsters have a rest check that increments each turn based on rank:

| Rank | Rest Increment |
|------|---------------|
| F | +40 |
| E | +35 |
| D | +30 |
| C | +20 |
| B | +15 |
| A | +10 |
| S | +3 |

Higher rank = harder to rest (smaller increment). When rest is triggered (Rest button), `currentRestCheck` resets to `baseRestCheck`.

---

## 7. Vitality System

**Implementation:** `src/components/CharacterComponents/CharacterVitalityCheck.tsx`

When `currentHealth ≤ 0`:
- Character enters vitality check mode
- 10-circle tracker displayed
- Each check results in Pass or Fail
- **3 Passes** → revived to 1 HP
- **10 Fails** → character death ("You Died" modal with hidden reset)
- Check results stored in `character.vitalityChecks` array

---

## 8. Currency System

**Data source:** `src/data/currencies.json`

Credits are the base currency with exchange rates to other denominations defined in the data file. Transactions support:
- Add/Spend operations
- Currency type selection
- Automatic exchange rate calculation

---

## 9. NPC Generation

**Implementation:** `src/logic/utils/peopleUtils.ts`

### Random NPC Generator

`generateRandomNPC(location?, gender?)` creates NPCs with:

- **Species:** selected from location-specific distribution weights  
  - Example: Stonewall favors Dwarves/Moles
  - Each location has a different distribution of species
- **Names:** from `src/data/names.json`, species-specific name sets, gender-aware
- **Occupation/Personality:** random selection from predefined arrays
- **Stats:** `Math.floor(Math.random() * 10) + 1` for each stat

### Location-Based Species Distribution

Each location (e.g., Stonewall, Esteroak, etc.) has weighted species probabilities that determine which species are common/rare in that area.

---

## 10. Magic System (Words)

### Structure

- Characters have `wordsNum` word slots (starts at 3, increases with levels)
- Words are stored in the `words` array
- Words are associated with special combat abilities
- Channeling stones are required to use words (no stone = words disabled)

### Channeling Stones

**Data source:** `src/data/channelingStones.json`

- Each stone has a color and level requirement
- Stones provide modifiers to ability costs
- Black stone provides 50% cost reduction
- Other stones provide flat cost reductions
- Stone availability is level-gated (`character.level >= stone.minLevel`)

---

## Refactoring Notes

1. **`levelUp()` vs `processXpGain()`** — Two different leveling paths exist. `processXpGain` handles XP→level conversion with rewards. `levelUp` handles growth-point-based leveling with species bonuses. These serve different purposes but both increment `level`, creating potential confusion.

2. **Hardcoded species stats** — `getStatIncreasesForSpecies()` uses a switch statement with hardcoded values instead of loading from `speciesStartStats.json`. Consider moving to data file.

3. **`canLevelUp()` has redundant logic** — Contains both the simple 3/5 rule AND a complex `levelingData.levels` parser. The simple rule always runs first, making the complex parser dead code.

4. **Threat calculation duplication** — `.ts` and `.cjs` versions must be manually synced.

5. **Combat engine is well-separated** — `combatEngine.ts` is already pure logic with no UI dependencies. Good candidate for unit testing.

6. **Ability cost calculation is complex** — The classification multiplier, stone modifier, and hit modifier calculations in `abilityUtils.ts` (~567 lines) could benefit from extracted pure functions with unit tests.
