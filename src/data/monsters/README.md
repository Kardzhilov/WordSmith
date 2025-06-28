# Monster Data & Bestiary System

This directory contains the dynamic bestiary generation system for WordSmith Web.

## Overview

The bestiary system automatically converts JSON monster data files into formatted markdown documentation that integrates with docsify.

## Directory Structure

```
src/data/monsters/
├── F/                  # F-rank monsters (weakest)
│   ├── chicken.json
│   ├── cow.json
│   └── ...
├── E/                  # E-rank monsters
│   ├── goblin.json
│   └── ...
└── [D,C,B,A,S]/       # Higher rank folders (as needed)
```

## Monster JSON Format

Each monster file should follow the Monster TypeScript interface:

```json
{
  "name": "Creature Name",
  "description": "Detailed description of the creature...",
  "health": 10,
  "defense": 3,
  "actions": 2,
  "speed": 5,
  "movement_types": ["Land", "Fly"],
  "attacks": [
    {
      "name": "Attack Name",
      "toHit": "+2",
      "damage": "1d6+1",
      "range": "Melee",
      "target": "Single",
      "exertion": 1
    }
  ],
  "specialAbilities": [
    "Ability: Description of the ability"
  ],
  "restCheck": 8,
  "immunities": ["Poison"],
  "relations": ["Behavioral notes"],
  "size": "Small",
  "type": ["Beast", "Creature Type"],
  "rank": "E",
  "attitude": "Hostile"
}
```

**Note:** `threatLevel` is automatically calculated and should NOT be included in JSON files.

## Usage

### Generate Bestiary
```bash
npm run generate-bestiary
```

### Build with Bestiary Generation
```bash
npm run build
```
(Automatically generates bestiary before building)

## Adding New Monsters

1. Create a new JSON file in the appropriate rank folder (`F`, `E`, `D`, etc.)
2. Follow the JSON format above
3. Run `npm run generate-bestiary` to update the documentation
4. The new monster will appear in the docsify bestiary automatically

## Multiple Sources Support

The system supports loading monsters from multiple sources with priority handling:

- **Local Monsters** (priority 1): `src/data/monsters/`
- Future sources can be added to `scripts/generateBestiary.cjs`

Higher priority numbers override lower ones for duplicate monster names.

## Threat Level Calculation

Threat levels are automatically calculated using a weighted algorithm:

- **Health** (30%): Primary survivability factor
- **Defense** (20%): Damage mitigation
- **Actions** (15%): Action economy
- **Attacks** (15%): Based on exertion costs
- **Special Abilities** (10%): Each ability adds threat
- **Speed** (10%): Mobility factor

Modified by:
- **Size**: Tiny (0.5x) → Colossal (2.0x)
- **Rank**: F (0.5x) → S (5.0x)

## Generated Files

The system generates:
- `public/docs/bestiary.md` - Main bestiary index
- `public/docs/bestiary/[monster-name].md` - Individual monster pages
- Automatic integration with docsify sidebar

## Development

- Monster type definitions: `src/types/Monster.ts`
- Generation script: `scripts/generateBestiary.cjs`
- Docsify plugin: `public/docs/bestiary-plugin.js`
