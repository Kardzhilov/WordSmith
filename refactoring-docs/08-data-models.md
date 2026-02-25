# 08 — Data Models & Static Data Files

All static game data lives in `src/data/`. These JSON files drive game mechanics, character creation, combat, and monster generation. None of this data is user-specific — user data lives entirely in Google Drive.

---

## 1. Threat Configuration — `threatConfig.json`

Weights and multipliers for automated threat level calculation.

| Key | Value | Purpose |
|-----|-------|---------|
| `healthWeight` | 0.3 | Multiplier for monster HP |
| `defenseWeight` | 0.2 | Multiplier for defense stat |
| `actionsWeight` | 3 | Multiplier for action count |
| `speedWeight` | 0.4 | Multiplier for speed |
| `speedMultiplier` | 0.1 | Additional speed scaling |
| `attacksWeight` | 1 | Multiplier for attack count |
| `attackExertionMultiplier` | 2 | Scales exertion cost of attacks |
| `specialAbilitiesWeight` | 4 | Multiplier for ability count |
| `specialAbilitiesMultiplier` | 2 | Additional ability scaling |
| `immunitiesWeight` | 10 | Per-immunity flat bonus |
| `sizeModifiers` | Tiny→0.5 … Colossal→2.0 | Size-based scaling |
| `rankModifiers` | F→0.5 … S→5.0 | Rank-based scaling |

**Consumed by:** `src/logic/utils/threatCalculation.ts` and `.cjs` mirror.

---

## 2. Leveling — `leveling.json`

Defines XP requirements and rewards per level range.

```
{ levels: [{ levelRange, xp, rewards[] }] }
```

| Level Range | XP Required | Key Rewards |
|-------------|-------------|-------------|
| 1 | 0 | Racial Stats, 3 Words |
| 2–4 | 3 | Growth Points, +2 Words |
| 5 | 3 | Growth Points, +2 Words, Favored Ability |
| 6–9 | 5 | Growth Points, +2 Words |
| 10 | 5 | Growth Points, +2 Words, +1 Interjection |
| 11–19 | 5 | Growth Points, +2 Words |
| 20 | 5 | Growth Points, +2 Words, +1 Interjection |
| 21+ | 5 | ½ Growth (even levels), +1 Word (odd levels) |

**Consumed by:** `characterService.ts` → `processXpGain()`, `applyLevelUpRewards()`.

---

## 3. Species Starting Stats — `speciesStartStats.json`

Defines base stats and level-up costs per species. Keyed by species name.

### Shape

```typescript
{
  [species: string]: {
    baseStats: { health, stamina, regeneration, speed, defense },
    levelStats: {
      growthGain: { amount },
      health:     { cost, amount },
      stamina:    { cost, amount },
      regeneration: { cost, amount },
      speed:      { cost, amount },
      defense:    { cost, amount }
    },
    inheritedSkills: [{ name, description }]
  }
}
```

### Species: Human, Arcan, Beastkin, Changeling, Dwarf, Elf, Ivoran, Moleman

| Species | HP | Stamina | Regen | Speed | Defense | Growth/Level |
|---------|-----|---------|-------|-------|---------|-------------|
| Human | 13 | 5 | 1 | 10 | 40 | 7 |
| Arcan | 15 | 3 | 1 | 8 | 50 | 8 |
| Beastkin | 14 | 3 | 2 | 8 | 40 | 7 |
| Changeling | 10 | 4 | 1 | 8 | 50 | 7 |
| Dwarf | 14 | 4 | 1 | 8 | 50 | 8 |
| Elf | 12 | 6 | 1 | 10 | 45 | 8 |
| Ivoran | 16 | 6 | 2 | 9 | 45 | 8 |
| Moleman | 10 | 6 | 2 | 9 | 45 | 8 |

Each species has 2–3 inherited skills (e.g., Human gets "Adaptability" and "Determination").

**Consumed by:** `ActiveCharacterProvider` (character creation), `CharacterCreationModal`, `characterService.ts`.

---

## 4. Channeling Stones — `channelingStones.json`

Defines magical stones that modify special combat ability costs.

```
{ stones: [{ color, modifier, minLevel, description? }] }
```

| Color | Modifier | Min Level | Special |
|-------|----------|-----------|---------|
| None | 0 | 0 | — |
| White | 0 | 1 | — |
| Pink | 3 | 3 | — |
| Red | 6 | 5 | — |
| Orange | 9 | 7 | — |
| Yellow | 12 | 9 | — |
| Green | 15 | 11 | — |
| Blue | 18 | 14 | — |
| Violet | 20 | 17 | — |
| Black | 30 | 20 | 50% cost reduction (special case in code) |

**Consumed by:** `SpecialCombatAbilities/` components, ability cost calculation.

---

## 5. Currencies — `currencies.json`

```json
{
  "baseCurrency": "Credits",
  "exchangeCurrencies": [
    { "name": "Shilling", "id": "shilling", "rateToCredit": 0.1, "symbol": "Sh" },
    { "name": "Dinar",    "id": "dinar",    "rateToCredit": 0.5, "symbol": "D" },
    { "name": "Mark",     "id": "mark",     "rateToCredit": 1.2, "symbol": "Mk" },
    { "name": "Ruble",    "id": "ruble",    "rateToCredit": 0.05,"symbol": "Rb" }
  ]
}
```

**Consumed by:** `CurrencySection`, `CurrencyModal`.

---

## 6. Resting — `resting.json`

Defines rest type and medicine multipliers for healing calculations.

| Category | Options | Multiplier Range |
|----------|---------|-----------------|
| **Rest type** | On the Road, Tent, Room/Bed, Infirmary, Medical Professional | 1× → 3× |
| **Medicine** | None, Low-grade, Medicine, High-grade, Medical magic | 1× → 2.5× |

**Formula:** `healing = regenRate × restMultiplier × medicineMultiplier × days`

**Consumed by:** `PassTimeModal.tsx`.

---

## 7. Names — `names.json`

NPC name generation data organized by region.

| Region | Structure | Approx Names |
|--------|-----------|-------------|
| Rosethorn | `{ maleNames, femaleNames, nonBinaryNames, lastNames }` | ~200 |
| Blix | Same structure (fungal/mushroom genus names, identical across genders) | ~200 |
| Stonewall | Sub-keyed by species: `{ Dwarf: {...}, Mole: {...} }` | ~400 |
| Mayania | Standard gender-split structure | ~200 |
| Montclair | Standard gender-split structure | ~200 |

**Total:** ~2,000+ names.

**Consumed by:** `peopleUtils.ts` → `generateRandomNPC()`.

---

## 8. Image Links — `imgLinks.json`

HTML `<img>` tag strings organized by category:

| Category | Count | Contents |
|----------|-------|----------|
| `stat` | 7 | health, stamina, defence, movementSpeed, regeneration, growth, fatigue icons |
| `species` | 8 | Species portrait art (one per species) |
| `random` | 2 | 10cube, ID card example |

**Note:** These are full HTML strings (`<img src="..." />`), not URLs. Used in documentation rendering.

**Consumed by:** Docsify docs, bestiary generation scripts.

---

## 9. Combat Data — `src/data/combat/`

### Action Count — `actionCount.json`

Maps stamina ranges to available actions per turn:

| Actions | Stamina Required |
|---------|-----------------|
| 0 | 0 |
| 1 | 1–10 |
| 2 | 11–20 |
| 3 | 21–30 |
| 4 | 31–40 |
| 5 | 41–50 |
| 6 | 51+ |

**Duplicate:** `rulesActionCount.json` contains the same data in a flat key-value format for doc rendering.

### Standard Actions — `standardActions.json`

| Category | Count | Examples |
|----------|-------|---------|
| Free Actions | 5 | Talking, Walking (half speed), Drawing, Dropping, Picking Up |
| Stamina Actions | 4 | Moving, Catch Breath, Continued Catch, Defend |
| Stamina Attacks | 3 | Unarmed, Improvised, Proficient |

Each attack includes `{ name, description, hit, damage, cost }`.

**Duplicate:** `rulesActions.json` contains the same data in flat format for doc rendering.

### Basic Weapons — `basicWeapons.json`

**52 weapons** across two categories:

| Category | Count | Types |
|----------|-------|-------|
| Melee | 28 | Light (+hit), Medium (+hit), Heavy (−hit, +damage) |
| Ranged | 24 | Light, Medium, Heavy |

Each weapon: `{ name, damage, hit, type, handedness }`

- Damage ranges from 1d4 (daggers/darts) to 2d12 (mauls/great bows)
- Hit modifiers: Light ≈ +25–35, Medium ≈ +10–20, Heavy ≈ −10–20

### Basic Armor — `basicArmor.json`

**30 armor pieces** across three weight classes:

| Class | Count | Defense Range | `max_existing_defense` |
|-------|-------|--------------|----------------------|
| Light | 10 | 20–45 | `"*"` (unlimited) |
| Medium | 10 | 45–80 | 30–55 (cap) |
| Heavy | 10 | 90–140 | 0 (replaces) |

### Basic Shields — `basicShields.json`

**12 shields** across three weight classes:

| Class | Count | Defense Range |
|-------|-------|--------------|
| Light | 4 | 6–11 |
| Medium | 4 | 15–19 |
| Heavy | 4 | 23–38 |

Each shield: `{ name, defense_bonus, two_handed }`.

---

## 10. Special Ability Options — `src/data/combat/specialAbility/`

Three JSON files define the building blocks for custom combat abilities. Each file has `{ id, name, description, options }` where options are keyed by `subType`.

### Damage Abilities — `damageAbilities.json` (268 lines)

| SubType | Options | Cost Range | Exclusive |
|---------|---------|-----------|-----------|
| dice | d4→d20 | 0–15 | Yes |
| multiplier | 1×→8× | 0–30 | Yes |
| aoe | Single→Large City | 0–30 | Yes |
| range | Melee→5km | 0–30 | Yes |

### Effect Abilities — `effectAbilities.json` (628 lines)

| SubType | Options | Cost Range | Exclusive |
|---------|---------|-----------|-----------|
| debuffs | Frightened, Slow, Prone, Blind, Stun, Paralysis, Time Deceleration | 1–15 | No (stackable) |
| buffs | Inspire, Haste, Truesight, Freedom, Invisibility, Time Acceleration | 1–15 | No (stackable) |
| target | Single→City Block | 0–30 | Yes |
| duration | 1 Round→4 Hours | 0–30 | Yes |
| range | Melee→5km | 0–30 | Yes |

### Movement Abilities — `movementAbilities.json` (187 lines)

| SubType | Options | Cost Range | Exclusive |
|---------|---------|-----------|-----------|
| movement_type | Run, Fly, Teleport, Interdimensional | 0–30 | Yes |
| range | 10m→Any Known Location | 0–30 | Yes |
| target | Self→Up to 500 | 0–30 | Yes |
| extra | Repeat 2×, Repeat 4× | 4–8 | Yes |

### Index Module — `specialAbility/index.ts`

Exports:
- `abilityCategories` — transformed data from all three JSONs
- `getOptionsByType(categoryId, subType)` — filter helper
- `calculateSuccessChance(...)` — success calculation

---

## 11. Monster Generation Templates — `src/data/generation/`

### Ability Tables (6 files)

Arrays of ~40 ability name strings each, tiered by power level:

| File | Tier | Example |
|------|------|---------|
| `AbilitiesLow.json` | Low | "Shadow Strike", "Venomous Bite" |
| `AbilitiesMid.json` | Mid | Mid-tier abilities |
| `AbilitiesHigh.json` | High | "Phase Assault", "Reality Rend" |
| `AbilitiesLegendary.json` | Legendary | Legendary-tier abilities |
| `AbilitiesMythic.json` | Mythic | Mythic-tier abilities |
| `AbilitiesOmnipotent.json` | Omnipotent | "Cosmic Annihilation" etc. |

### Rank Configuration Files (7 files: `rankF.json` → `rankS.json`)

Each defines generation parameters for that monster rank:

```typescript
{
  health:      { min, max },
  defense:     { min, max },
  actions:     { min, max },
  speed:       { min, max },
  restCheck:   { min, max },
  sizes:       string[],
  movementTypes: string[][],
  types:       string[][],
  attitudes:   string[],
  attacks: {
    count:     { min, max },
    templates: [{ name, toHit, damage, range, target, exertion }]
  },
  abilities: {
    count:     { min, max },
    table:     string  // references an Abilities*.json filename
  },
  immunities: {
    count:     { min, max },
    options:   string[]
  },
  namePatterns:         string[],
  creatureTypes:        string[],
  descriptionTemplates: string[]
}
```

**Stat scaling across ranks:**

| Rank | HP | Defense | Actions | Speed | Sizes | Ability Tier |
|------|-----|---------|---------|-------|-------|-------------|
| F | 5–15 | 8–12 | 1–2 | 2–6 | Tiny, Small | Low |
| E | ↑ | ↑ | ↑ | ↑ | Small, Average | Low–Mid |
| D | ↑ | ↑ | ↑ | ↑ | Average | Mid |
| C | ↑ | ↑ | ↑ | ↑ | Average, Large | High |
| B | ↑ | ↑ | ↑ | ↑ | Large | Legendary |
| A | 80–150 | 22–30 | 5–8 | 8–20 | Huge, Colossal | Mythic |
| S | highest | highest | highest | highest | Colossal | Omnipotent |

**Consumed by:** `GameMasterComponents/GenerateMonsterModal.tsx`, `monsterUtils.ts`.

---

## 12. Static Monster Data — `src/data/monsters/`

Pre-defined monster JSON files organized by rank subdirectories.

| Rank | Monsters |
|------|----------|
| F | chicken, cow, goat, pig, sheep |
| E | goblin |
| D–S | (empty — populated by users via Drive) |

### Monster JSON Schema

```typescript
{
  name:            string,
  description:     string,
  health:          number,
  defense:         number,
  actions:         number,
  speed:           number,
  movement_types:  string[],
  attacks: [{
    name:      string,
    toHit:     string,
    damage:    string,
    range:     string,
    target:    string,
    exertion:  number
  }],
  specialAbilities: string[],
  restCheck:        number,
  immunities:       string[],
  threatLevel?:     number,
  relations:        string[],
  size:             string,
  type:             string[],
  rank:             string,
  attitude:         string
}
```

**Consumed by:** `monsterService.ts`, bestiary generation scripts.

---

## Refactoring Notes

1. **Duplicate action/rules files** — `actionCount.json` / `rulesActionCount.json` and `standardActions.json` / `rulesActions.json` contain the same data in different formats. Consider generating the flat "rules" format from the structured source at build time.

2. **`imgLinks.json` stores raw HTML** — Contains `<img>` tag strings instead of URLs. Should store URLs and let consumers render the HTML.

3. **Species stats partially in code** — `getStatIncreasesForSpecies()` in `characterService.ts` hardcodes growth values that could be derived from `speciesStartStats.json`.

4. **Sparse monster data** — Only 6 static monsters exist (ranks F and E). Ranks D–S are empty. User-created monsters live in Google Drive.

5. **Ability data path inconsistency** — Special ability JSONs are at `combat/specialAbility/` but `07-game-logic.md` and some imports reference `combat/` directly.

6. **No TypeScript types for data files** — Most JSON files are imported with implicit typing. Consider adding explicit interfaces (e.g., `ThreatConfig`, `LevelingData`, `WeaponData`) in `src/types/`.
