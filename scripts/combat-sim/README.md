# Combat Simulation CLI Tool

A command-line tool for batch-testing combat encounters between player characters and monsters. Simulates hundreds or thousands of mock battles to produce statistical estimates of battle outcomes, helping balance enemy difficulty.

## Quick Start

```bash
# Run against generated Rank-E monsters
npm run combat-sim -- -c ./my-characters/ -g E

# Or use the makefile
make sim ARGS="-c ./my-characters/ -g D -n 3 -i 500"
```

## Usage

```
npm run combat-sim -- [options]
```

### Required Options

| Flag | Short | Description |
|------|-------|-------------|
| `--characters <dir>` | `-c` | Directory containing character `.json` files (party side) |

Plus **one or both** of:

| Flag | Short | Description |
|------|-------|-------------|
| `--monsters <dir>` | `-m` | Directory containing monster `.json` files (enemy side) |
| `--generate <rank>` | `-g` | Generate random monsters at rank F/E/D/C/B/A/S |

### Optional Flags

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--monster-count <n>` | `-n` | party size | How many monsters to generate |
| `--iterations <n>` | `-i` | 1000 | Number of battles to simulate |
| `--runs <n>` | `-r` | 1 | Number of monster generation runs to average (multi-run mode) |
| `--verbose` | `-v` | off | Print one full sample battle log |
| `--help` | `-h` | — | Show help text |

### Stat Overrides

Override generated monster stats for testing:

| Flag | Description |
|------|-------------|
| `--defense-override <n>` | Set all monster defense to this value |
| `--hp-override <n>` | Set all monster HP to this value |
| `--tohit-override <n>` | Set all monster attack toHit modifiers |
| `--damage-override <expr>` | Set all monster attack damage (e.g. `2d6+3`) |
| `--actions-override <n>` | Set monster action count (adjusts synthetic stamina) |

### Calibration Sweep

Sweep a stat across a range to find optimal values:

| Flag | Default | Description |
|------|---------|-------------|
| `--sweep <stat>` | — | Stat to sweep: `defense`, `hp`, `tohit`, `damage`, `actions` |
| `--sweep-min <n>` | 10 | Sweep range minimum |
| `--sweep-max <n>` | 80 | Sweep range maximum |
| `--sweep-step <n>` | 5 | Sweep step size |
| `--sweep2 <stat>` | — | Second sweep dimension (2D grid search) |
| `--sweep2-min <n>` | 10 | Second sweep minimum |
| `--sweep2-max <n>` | 80 | Second sweep maximum |
| `--sweep2-step <n>` | 5 | Second sweep step size |

## Examples

```bash
# 4 characters vs 3 Rank-D monsters, 500 battles
npm run combat-sim -- -c ./party/ -g D -n 3 -i 500

# Characters vs existing goblin file
npm run combat-sim -- -c ./party/ -m ./src/data/monsters/E/

# Quick test with verbose output
npm run combat-sim -- -c ./party/ -g F -i 10 -v

# Stress test against S-rank boss
npm run combat-sim -- -c ./party/ -g S -n 1 -i 200

# Multi-run validation (averaging across 20 different monster generations)
npm run combat-sim -- -c ./party/ -g D -n 2 -i 500 -r 20

# Override monster defense for testing
npm run combat-sim -- -c ./party/ -g F -n 2 --defense-override 40

# 1D sweep: find optimal defense value
npm run combat-sim -- -c ./party/ -g F -n 2 --sweep defense --sweep-min 15 --sweep-max 50

# 2D sweep: grid search defense × HP
npm run combat-sim -- -c ./party/ -g E -n 2 --actions-override 4 \
  --sweep defense --sweep-min 30 --sweep-max 70 --sweep-step 5 \
  --sweep2 hp --sweep2-min 15 --sweep2-max 35 --sweep2-step 5
```

## Character JSON Format

Character files must match the `Character` interface from `src/types/Character.ts`. Required fields:

```json
{
  "name": "Aria",
  "species": "Elf",
  "level": 5,
  "xp": 15,
  "growth": 35,
  "growthGain": 8,
  "age": 120,
  "currentHealth": 18,
  "maxHealth": 18,
  "defense": 50,
  "regenerationRate": 2,
  "currentStamina": 12,
  "maxStamina": 12,
  "speed": 12,
  "shield": false,
  "words": ["Fire", "Force"],
  "wordsNum": 5,
  "favAbility": true,
  "interjections": 0,
  "vitalityChecks": [],
  "proficientWeapons": [
    { "name": "Longsword", "hit": 20, "damage": "1d10", "cost": 3 }
  ],
  "inventory": [
    {
      "name": "Chain Mail",
      "carrying": true,
      "worn": true,
      "isArmor": true,
      "armorStats": { "defense": 60, "maxExistingDefense": 40, "type": "medium" }
    }
  ]
}
```

## Monster JSON Format

Monster files must match the `Monster` interface from `src/types/Monster.ts`:

```json
{
  "name": "Goblin",
  "description": "A small green humanoid.",
  "health": 15,
  "defense": 4,
  "actions": 3,
  "speed": 6,
  "movement_types": ["Land"],
  "attacks": [
    { "name": "Rusty Dagger", "toHit": "+3", "damage": "1d4+2", "range": "Melee", "target": "Single", "exertion": 1 }
  ],
  "restCheck": 10,
  "immunities": [],
  "size": "Small",
  "type": ["Humanoid"],
  "rank": "E",
  "attitude": "Hostile"
}
```

## Simulation Details

### Assumptions (v1)
- All combatants are at **melee range** — no movement or positioning
- **Theatre of mind** — AoE abilities hit up to 3 enemies, not spatially modeled
- AI uses **basic tactical** decision-making (focus fire, stamina management, DPS optimization)

### Combat Rules Implemented
- **d100 hit resolution**: roll + modifier vs target defence
- **Stamina/action economy**: actions per turn from stamina table, attacks cost stamina
- **Catch your breath**: 1/4 max stamina normally, 1/2 if continued next turn
- **Defend action**: +10 defence, or double shield defence if equipped
- **Special combat abilities**: hit mod = (level − cost) × 3, channeling stone cost reduction
- **Death saves**: d10 vs regeneration rate (characters) or rest check (monsters)
- **Status effects**: tracked with durations, tick down per round

### AI Behavior
1. **Catch breath** if next turn would have ≤1 actions
2. **Defend** if HP < 25% and multiple enemies remain
3. **Attack** with the option (weapon or special ability) that has the best expected DPS
4. **Target selection**: focus-fire the enemy with the lowest current HP
5. **Stamina reserve**: avoid fully depleting stamina unless finishing an enemy

## Output

The tool produces:
- **Battle outcomes**: Party win %, Enemy win %, Draw %, average rounds
- **Per-combatant averages**: damage dealt/taken, hit/miss rates, ability usage, survival rate, average HP remaining

## Architecture

```
scripts/combat-sim/
├── main.ts           # CLI entry point & argument parsing
├── types.ts          # Simulation-specific type definitions
├── dice.ts           # Dice expression parser & roller
├── combatant.ts      # Character/Monster → SimCombatant converters
├── actions.ts        # Stamina/action economy (action count table)
├── combat.ts         # Hit resolution, damage, death saves
├── ai.ts             # Tactical AI decision engine
├── simulation.ts     # Full battle loop
├── generator.ts      # Random monster generation per rank
├── stats.ts          # Multi-battle aggregation & report formatting
└── README.md         # This file
```

## Calibration Results

Monster stats in `src/data/generation/rank*.json` were calibrated using this simulator
targeting **~65% party win rate** and **3–6 average rounds** for 4-character parties vs 2
same-rank monsters.

### Calibrated Values (F–C)

| Rank | Defense | HP | Actions | Avg Win% | Avg Rounds |
|------|---------|----|---------|----------|------------|
| F | 17–22 | 15–20 | 3 | ~69% | ~5.0 |
| E | 53–63 | 18–24 | 4 | ~68% | ~5.9 |
| D | 58–68 | 30–38 | 5 | ~69% | ~4.8 |
| C | 92–98 | 36–46 | 6 | ~67% | ~5.8 |

### Key Findings

- **Defense scale**: Monster defense must be on the d100 scale (matching character defense),
  not the d20 scale present in original configs
- **Action count**: Has the single largest impact on monster power; fixed values produce
  more consistent encounters than ranges
- **Attack template cost**: Low-exertion attacks (cost 1) are dramatically more efficient
  than cost 2+, causing high variance when attack template count is low

### Calibration Parties

Pre-built calibration parties are in `scripts/combat-sim/calibration/`:

| Party | Levels | Character Defense | Character HP |
|-------|--------|-------------------|--------------|
| F-party | Lv.2 | 42–57 | 15–18 |
| E-party | Lv.5 | 71–83 | 22–26 |
| D-party | Lv.9 | 85–102 | 32–36 |
| C-party | Lv.13 | 110–130 | 36–46 |
