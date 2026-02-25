# Type Definitions

All type definitions live in `src/types/`. This document catalogs each type, its purpose, and where it's used.

---

## Core Data Types

### `Character` — `src/types/Character.ts`

The central type representing a player character. Stored as JSON in Google Drive.

```typescript
interface Character {
  id?: string;                    // Google Drive file ID
  name: string;
  species: string;                // e.g. "Human", "Elf", "Dwarf"
  level: number;
  xp: number;
  growth: number;                 // Unspent growth points
  growthGain: number;             // Growth points gained per level-up
  age: number;

  // Combat Stats
  currentHealth: number;
  maxHealth: number;
  defense: number;
  regenerationRate: number;
  currentStamina: number;
  maxStamina: number;
  speed: number;
  shield: boolean;                // Whether a shield is equipped

  // Magic System
  words: string[];                // Magic words array
  wordsNum: number;               // Number of word slots
  favAbility: boolean;            // Has favored ability feature
  interjections: number;          // Available interjection uses
  channelingStone?: string;       // Color of equipped channeling stone

  // Equipment & Items
  inventory?: Item[];
  creatures?: Creature[];
  proficientWeapons?: Weapon[];
  specialCombatAbilities?: SpecialCombatAbility[];

  // Notes
  notes?: {
    appearance?: string;
    backstory?: string;
    other?: string;
  };

  // Stat Modifiers (bonuses/penalties from equipment, effects, etc.)
  modifiers?: CharacterModifiers;

  // Combat Tracking
  vitalityChecks: { passed: boolean }[];

  // Social
  parties?: CharacterParties;
  credits?: number;
  learnedSkills?: { name: string; description: string }[];
  sharingInfo?: CharacterSharingInfo;
}
```

**Used by**: `ActiveCharacterContext`, `CharactersPage`, all `CharacterComponents/*`, `characterService`, `characterUtils`, `shareStatsUtils`

### `CharacterModifiers` — `src/types/Character.ts`

Numeric modifiers applied on top of base character stats. Affects final stat calculations.

```typescript
interface CharacterModifiers {
  maxHealth?: number;
  defense?: number;
  regenerationRate?: number;
  maxStamina?: number;
  speed?: number;
  wordsNum?: number;
  numSpecialAbilities?: number;
  levelStats?: {
    growth?: { amount?: number; cost?: number };
    growthGainedAsBonus?: { amount?: number; cost?: number };
    growthGain?: { amount?: number; cost?: number };
    health?: { cost?: number; amount?: number };
    stamina?: { cost?: number; amount?: number };
    regeneration?: { cost?: number; amount?: number };
    speed?: { cost?: number; amount?: number };
    defense?: { cost?: number; amount?: number };
  };
}
```

**Used by**: `CharacterModifiersBase`, `CharacterModifiersGrowth`, `CharacterModifiersOther`, `CharacterModifiersWords`, `calculateFinalStats`, `characterService`

---

## Item Types

### `Item` — `src/types/Item.ts`

Inventory item with optional weapon/armor/shield sub-stats.

```typescript
interface Item {
  name: string;
  carrying: boolean;
  graphic?: string;
  description?: string;
  count?: number;
  rarity?: string;
  weight?: number;
  ageWhenObtained?: number;
  charges?: number;
  maxCharges?: number;
  expiryDays?: number;
  worn?: boolean;
  isWeapon?: boolean;
  weaponStats?: { hit: number; damage: string; description?: string };
  isArmor?: boolean;
  armorStats?: {
    defense: number;
    maxExistingDefense: number | "*";
    type: "light" | "medium" | "heavy";
    description?: string;
  };
  isShield?: boolean;
  shieldStats?: { defense: number; description?: string };
}
```

**Note**: Items can be flagged as weapons, armor, or shields. When `worn: true`, their stats are factored into `calculateFinalStats()`.

### `Weapon` — `src/types/Weapon.ts`

Proficient weapon definition (separate from inventory items).

```typescript
interface Weapon {
  name: string;
  description?: string;
  hit?: number;
  damage?: string;    // e.g. "1d6+2"
  cost?: number;      // Stamina cost
}
```

### `Creature` — `src/types/Creature.ts`

Creature companion owned by a character.

```typescript
interface Creature {
  name: string;
  description?: string;
  count?: number;
  rarity?: string;
  graphic?: string;
  ageWhenObtained?: number;
}
```

---

## Monster Types

### `Monster` — `src/types/Monster.ts`

Core monster definition used throughout the bestiary system.

```typescript
interface Monster {
  name: string;
  description: string;
  health: number;
  defense: number;
  actions: number;
  speed: number;
  movement_types: ("Land" | "Fly" | "Swim" | "Burrow" | "Climb" | "Teleport" | "Hover" | "Levitate")[];
  attacks: Attack[];
  specialAbilities?: string[];
  restCheck: number;
  immunities: string[];
  relations?: string[];
  size: "Tiny" | "Small" | "Average" | "Large" | "Huge" | "Colossal";
  type: string[];
  rank: "F" | "E" | "D" | "C" | "B" | "A" | "S";
  attitude: "Friendly" | "Neutral" | "Wary" | "Hostile" | "Predatory";
}
```

### `Attack` — `src/types/Monster.ts`

```typescript
interface Attack {
  name: string;
  toHit: string;
  damage: string;
  range: string;
  target: string;
  exertion: number;
}
```

### `MonsterWithSource` — `src/services/monsterService.ts`

Extended Monster with metadata about its file source.

```typescript
interface MonsterWithSource extends Monster {
  _sourceFile: string;   // e.g. "chicken.json"
  _rank: string;         // e.g. "F"
}
```

### `GoogleDriveMonster` — `src/logic/utils/monsterDriveUtils.ts`

User-created monster stored in Google Drive.

```typescript
interface GoogleDriveMonster extends Monster {
  _sourceFile: string;
  _rank: string;
  _driveFileId: string;
  _isUserCreated: true;
}
```

---

## Combat Types

### `CombatSession` — `src/types/Combat.ts`

Active combat session state, persisted to Google Drive.

```typescript
interface CombatSession {
  id: string;
  round: number;
  currentParticipantId: string | null;
  participants: InitiativeEntry[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### `InitiativeEntry` — `src/types/Combat.ts`

A participant in combat (character or monster).

```typescript
interface InitiativeEntry {
  id: string;
  name: string;
  type: 'character' | 'monster';
  initiative: number;
  isDown: boolean;
  statusEffects?: StatusEffect[];

  // Turn delay tracking
  delayedThisTurn?: boolean;
  delayTargetId?: string;
  delayInsertBefore?: boolean;

  // Character-specific
  characterId?: string;
  linkedStats?: any;
  shareFileId?: string;
  lastFetched?: string;

  // Monster-specific
  monsterId?: string;
  monsterData?: {
    health: number;
    defense: number;
    rank: string;
    maxHealth?: number;
    currentHealth?: number;
    baseRestCheck?: number;
    currentRestCheck?: number;
  };
  instanceNumber?: number;
}
```

### `StatusEffect` — `src/types/Combat.ts`

```typescript
interface StatusEffect {
  id: string;
  name: string;
  description: string;
  duration: number;      // Rounds remaining, -1 for indefinite
  appliedAt: string;
}
```

---

## Party Types

### `Party` — `src/types/Party.ts`

Party data stored in Google Drive as `content.json`.

```typescript
interface Party {
  id: string;              // Google Drive folder ID
  name: string;
  description: string;
  rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  credits: number;
  createdBy: string;       // Creator email (plaintext)
  createdAt: string;
  updatedAt: string;
  members: PartyMember[];
  quests: Quest[];
  loot: PartyLoot[];
  notes: string;
}
```

### `PartyMember` — `src/types/Party.ts`

```typescript
interface PartyMember {
  id: string;
  name: string;
  owner?: string;
  joinedAt: string;
  linkedStats?: any;
  shareFileId?: string;
  lastFetched?: string;
}
```

### `Quest` — `src/types/Party.ts`

```typescript
interface Quest {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'failed';
  rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
  reward: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
```

---

## GM Types

### `Campaign` / `Session` — `src/types/Campaign.ts`

```typescript
interface Campaign {
  id: string;
  name: string;
  currentSessionNotes: string;
  sessions: Session[];
  lastAccessed: string;
  nextSessionId: number;
}

interface Session {
  id: number;
  notes: string;
  timestamp: string;
  isCollapsed: boolean;
}
```

### `NPC` — `src/types/People.ts`

```typescript
interface NPC {
  id: string;
  name: string;
  species: string;
  description: string;
  occupation?: string;
  location?: string;
  personality?: string;
  appearance?: string;
  relationships?: string;
  notes?: string;
  stats?: { might: number; agility: number; intellect: number; willpower: number };
  skills?: Array<{ name: string; level: number }>;
  equipment?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}
```

### `PeopleData` — `src/types/People.ts`

```typescript
interface PeopleData {
  npcs: NPC[];
  parties: Party[];    // Note: This is a different Party type from Party.ts
}
```

### `LinkedCharacter` / `LinkedCharactersData` — `src/types/LinkedCharacter.ts`

```typescript
interface LinkedCharacter {
  id: string;
  name: string;
  shareFileId: string;
  shareLink: string;
  lastFetched: string;
  status: 'connected' | 'disconnected' | 'fetching';
  stats?: SharedStats;
}
```

### `SharedStats` — `src/types/SharedStats.ts`

Read-only stats shared by players with their GM via Google Drive.

```typescript
interface SharedStats {
  version: string;
  lastUpdated: string;
  characterId: string;
  characterName: string;
  species: string;
  level: number;
  xp: number;
  stats: {
    health: { current: number; max: number };
    stamina: { current: number; max: number };
    defence: number;
    regen: number;
    speed: number;
  };
  words: string[];
}
```

---

## Special Combat Ability Types

### `SpecialCombatAbility` — `src/types/SpecialCombatAbility.ts`

```typescript
interface SpecialCombatAbility {
  id: string;
  name: string;
  description: string;
  characterId: string;
  optionIds: string[];
  componentIds?: string[];
  selectedWords?: string[];
  baseCost: number;
  totalCost: number;
  successChance: number;      // d20 roll needed
  damageBase?: string;
  range?: string;
  areaOfEffect?: string;
  duration?: string;
  conditions?: string[];
  primaryCategory?: 'damage' | 'effect' | 'movement';
  isFavoredAbility?: boolean;
  favoredRanges?: string[];
  selectedFavoredRange?: string;
}
```

---

## Species Types

### `SpeciesStats` — `src/types/speciesType.ts`

```typescript
interface SpeciesStats {
  baseStats: BaseStats;        // { health, stamina, regeneration, speed, defense }
  levelStats: LevelStats;      // Stat gain rates per level
  inheritedSkills?: InheritedSkill[];
}

type SpeciesName = "Human" | "Arcan" | "Beastkin" | "Changeling" | "Dwarf" | "Elf" | "Ivoran" | "Moleman";
```

---

## Utility Types

### `DriveFile` / `DriveFolder` — `src/logic/utils/types.ts`

```typescript
interface DriveFile { id: string; name: string; mimeType: string; modifiedTime?: string; }
interface DriveFolder { id: string; name: string; mimeType: string; }
```

### `UserPreferences` — `src/types/UserPreferences.ts`

```typescript
interface UserPreferences {
  id: string;
  theme: 'light' | 'dark';
  fontSize: 'small' | 'medium' | 'large';
  sidebarPosition: 'left' | 'right';
  notificationsEnabled: boolean;
  autoSave: boolean;
  customSettings: Record<string, any>;
}
```

### `AuthType` — `src/types/authType.tsx`

```typescript
type AuthType = "google" | "microsoft" | "";
```

---

## Naming Conflicts & Ambiguities

| Type Name | File | Description |
|-----------|------|-------------|
| `Party` | `src/types/Party.ts` | Player party (character-facing) |
| `Party` | `src/types/People.ts` | GM party (NPC group) — **name collision** |
| `ActiveCharacter.tsx` | `src/contexts/` | Unused duplicate context definition |
| `ActiveCharacter.tsx` | `src/components/contexts/` | Active context provider used in app |
| `CurrencySection.tsx` | `CharacterComponents/` | Legacy file |
| `CurrencySection.tsx` | `CharacterComponents/Inventory/` | Active inventory currency display |
| `CurrencyModal.tsx` | `CharacterComponents/` | Legacy file |
| `CurrencyModal.tsx` | `CharacterComponents/Inventory/` | Active inventory currency modal |
| `ChannelingStoneSection.tsx` | `CharacterComponents/` | Legacy file |
| `ChannelingStoneSection.tsx` | `CharacterComponents/Inventory/` | Active inventory stone selector |
| `InventoryList.tsx` | `CharacterComponents/` | Legacy file |
| `InventoryList.tsx` | `CharacterComponents/Inventory/` | Active inventory list |
| `LevelingChoice` | `Character.ts` | Empty stub interface |
| `CharacterContextType` | `Character.ts` | Empty stub interface |
