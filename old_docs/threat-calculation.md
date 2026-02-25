# Centralized Threat Level Calculation

## Overview

The threat level calculation has been centralized into a single source of truth to ensure consistency across all parts of the application. All configuration is now stored in a shared JSON file that both TypeScript and CommonJS implementations import from.

## Architecture

### Core Files

1. **`src/data/threatConfig.json`** - **Single Source Configuration**
   - Contains all weights, modifiers, and calculation parameters
   - Shared by both TypeScript and CommonJS implementations
   - **Edit this file to change threat calculation behavior**

2. **`src/logic/utils/threatCalculation.ts`** - TypeScript implementation
   - Imports configuration from shared JSON file
   - Exports `calculateThreatLevel()` function and interfaces
   - Used by the frontend React components

3. **`src/logic/utils/threatCalculation.cjs`** - CommonJS implementation  
   - Imports configuration from shared JSON file
   - Used by Node.js scripts (bestiary generation)

4. **`src/types/Monster.ts`** - Helper wrapper
   - Contains `getMonsterThreatLevel()` that calls the centralized function
   - Maintains backward compatibility for Monster interface

### Usage Locations

The centralized calculation is now used by:

- **Frontend Components:**
  - `MonsterForm.tsx` - Real-time threat preview when creating/editing monsters
  - `MonsterDetail.tsx` - Displays threat level in monster details
  - `monsterUtils.ts` - Utility functions for monster operations

- **Backend Scripts:**
  - `generateBestiary.cjs` - Calculates threat levels for static bestiary generation

## Configuration

All weights and modifiers are defined in `src/data/threatConfig.json`:

```json
{
  "healthWeight": 0.3,
  "defenseWeight": 0.2,
  "actionsWeight": 3,
  "speedWeight": 0.4,
  "speedMultiplier": 0.1,
  "attacksWeight": 1,
  "attackExertionMultiplier": 2,
  "specialAbilitiesWeight": 4,
  "specialAbilitiesMultiplier": 2,
  "immunitiesWeight": 10,
  "sizeModifiers": {
    "Tiny": 0.5,
    "Small": 0.8,
    "Average": 1.0,
    "Large": 1.3,
    "Huge": 1.6,
    "Colossal": 2.0
  },
  "rankModifiers": {
    "F": 0.5,
    "E": 1.0,
    "D": 1.5,
    "C": 2.0,
    "B": 3.0,
    "A": 4.0,
    "S": 5.0
  }
}
```

## How to Modify Weights

To change the threat calculation weights:

1. **Edit** `src/data/threatConfig.json` - Update any values in the configuration object
2. **Regenerate** bestiary: Run `npm run generate-bestiary` to update static documentation  
3. **Test** in the Monster Form to see real-time preview changes

**No need to manually sync multiple files!** Both the TypeScript and CommonJS implementations automatically import from the shared configuration file.

## Benefits

- ✅ **Single Source of Truth** - All threat calculations use the same configuration
- ✅ **Zero Duplication** - Configuration lives in one JSON file, imported by both implementations  
- ✅ **Easy Maintenance** - Change weights in one place, affects everything instantly
- ✅ **Consistency** - Frontend and backend always match automatically
- ✅ **Flexibility** - Can easily add new factors or modify existing ones
- ✅ **Type Safety** - Full TypeScript support with proper interfaces

## Algorithm Details

The threat level is calculated as:

1. **Base Threat** = (health × healthWeight) + (defense × defenseWeight) + (actions × actionsWeight) + (speed × speedWeight × speedMultiplier)
2. **Attack Threat** = Σ(attack.exertion × attackExertionMultiplier) × attacksWeight
3. **Immunity Threat** = immunities.length × immunitiesWeight
4. **Special Ability Threat** = specialAbilities.length × specialAbilitiesMultiplier × specialAbilitiesWeight
5. **Final Threat** = (baseThreat + attackThreat + immunityThreat + abilityThreat) × sizeModifier × rankModifier

The result is rounded to the nearest integer with a minimum value of 1.
