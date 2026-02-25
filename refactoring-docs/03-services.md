# 03 — Services Layer

The service layer (`src/services/`) contains four modules that abstract business logic and Google Drive operations away from components. Services are stateless (except `MonsterService` which caches loaded data) and return data rather than managing React state.

---

## 1. characterService.ts

**File:** `src/services/characterService.ts` (388 lines)

### Purpose
Handles XP/leveling mechanics, stat increases, and de-leveling. Pure functions that take a `Character` and return a new `Character` (immutable pattern via `JSON.parse(JSON.stringify(...))`).

### Exported Functions

#### `canLevelUp(character: Character): boolean`
Checks if character has enough XP to level up.
- Levels 1–3 require **3 XP** to reach the next level
- Level 4+ requires **5 XP** to reach the next level
- Also contains legacy fallback logic that parses `levelingData.levels` from `leveling.json`

#### `processXpGain(character: Character): Character`
Main leveling engine — processes accumulated XP into level-ups.
- Loops while XP ≥ required XP for current level
- Each iteration: increments level, subtracts XP cost, applies rewards
- Returns new character with updated level, XP, growth, words, interjections, etc.
- Calls `applyLevelUpRewards()` for each new level reached

#### `levelUp(character: Character): Character`
Alternative manual level-up using growth points.
- Requires `growth > 0`
- Increments level, decrements growth
- Applies species-based stat increases via `getStatIncreasesForSpecies()`

#### `increaseStat(character: Character, stat: LevelStatKeys): Character`
Spends growth points to increase a specific stat.
- `LevelStatKeys` = `'maxHealth' | 'maxStamina' | 'defense' | 'regenerationRate' | 'speed'`
- Health and stamina increase by **5** per growth point
- Other stats increase by **1** per growth point
- Deducts modifier cost from growth (`modifiers.levelStats[stat].cost`)
- Also increases `currentHealth`/`currentStamina` when boosting maxes

#### `processDelevel(character: Character, levelsToDecrease: number): Character`
Reverses leveling — removes rewards gained at each level being removed.
- Iterates from current level down to target level
- For each removed level: reverses growth gain, words, interjections, favored ability
- Handles level 21+ halved growth and odd-level word bonuses
- Trims `words` array if it exceeds new `wordsNum`

### Internal Functions

#### `getXpNeededForLevel(level: number): number`
Returns 3 for levels 1–3, 5 for level 4+.

#### `applyLevelUpRewards(character: Character, newLevelReached: number): void`
Mutates the passed character (called within `processXpGain` which already deep-copied).
- Parses `levelingData.levels` to find rewards for the new level
- Processes:
  - **Growth Points**: Adds `growthGain + modifiers.levelStats.growthGain.amount` (halved at even levels ≥21)
  - **Words**: Parses `"+N Words"` from reward strings, extends `words` array
  - **Odd-level words** (level ≥21): Adds 1 word slot at odd levels
  - **Favored Ability**: Sets `favAbility = true`
  - **Interjections**: Parses `"+N Interjection"` from reward strings

#### `getStatIncreasesForSpecies(species: string): Record<string, number>`
Hardcoded species-based stat increases for `levelUp()`:
```
Default:  { maxHealth: 5, defense: 1, maxStamina: 5, regenerationRate: 1, speed: 1 }
Human:    { maxHealth: 8, defense: 1, maxStamina: 8, regenerationRate: 1, speed: 1 }
Elf:      { maxHealth: 5, defense: 1, maxStamina: 10, regenerationRate: 2, speed: 1 }
Dwarf:    { maxHealth: 10, defense: 2, maxStamina: 5, regenerationRate: 1, speed: 1 }
```

### Dependencies
- `src/types/Character.ts` — `Character`
- `src/data/leveling.json` — level thresholds and reward definitions

---

## 2. combatService.ts

**File:** `src/services/combatService.ts` (264 lines)

### Purpose
CRUD operations for combat sessions stored in Google Drive at `WordSmith/GameMaster/combat/current-combat`.

### Drive Folder Structure
```
WordSmith/
  GameMaster/
    combat/
      current-combat.txt  (or .json)
```

### Module-Level Cache
```typescript
let cachedCombatFolderId: string | null = null;
let folderCreationPromise: Promise<string> | null = null;
```
- `cachedCombatFolderId` avoids repeated folder lookups
- `folderCreationPromise` prevents concurrent folder creation (promise lock pattern)

### Exported Functions

#### `saveCombatSession(session: CombatSession): Promise<void>`
Saves session JSON to Drive.
- Skips save if `session.isActive === false`
- If existing combat file found → updates first, deletes duplicates
- If no file found → creates new file
- Uses `gapiUtils.updateFileInFolder()` and `gapiUtils.createFileInFolder()`

#### `loadCombatSession(): Promise<CombatSession | null>`
Loads session from Drive.
- Finds combat file in the combat folder
- Parses JSON content
- **Backward compatibility**: Migrates old `currentTurnIndex` field to new `currentParticipantId` field

#### `createCombatSession(): CombatSession`
Factory function — returns a new session object:
```typescript
{ id: uuidv4(), round: 1, currentParticipantId: null,
  participants: [], isActive: true, createdAt: now, updatedAt: now }
```

#### `deleteCombatSession(): Promise<void>`
Deletes all combat files from the combat folder. Continues even if individual deletes fail.

#### `addParticipantToCombat(session, participant): Promise<CombatSession>`
Adds participant to session, saves, returns updated session.

#### `updateParticipantInCombat(session, updatedParticipant): Promise<CombatSession>`
Updates participant by ID, saves, returns updated session.

#### `removeParticipantFromCombat(session, participantId): Promise<CombatSession>`
Removes participant by ID, saves, returns updated session.

#### `endCombatSession(session): Promise<void>`
Sets `isActive = false`, saves, then deletes the file.

#### `clearCache(): void`
Resets `cachedCombatFolderId` and `folderCreationPromise`.

### Internal Functions

#### `getCombatFolderId(): Promise<string>`
Ensures the `WordSmith/GameMaster/combat/` folder hierarchy exists. Uses promise lock to prevent concurrent creation.

#### `findCombatFile(folderId): Promise<any[]>`
Direct `gapi.client.drive.files.list` call searching for `current-combat.txt` or `current-combat.json`.

### Dependencies
- `uuid` — `v4` for session IDs
- `src/types/Combat.ts` — `CombatSession`, `InitiativeEntry`
- `src/logic/utils/index.ts` — folder and file utilities

### Refactoring Note
`findCombatFile` uses a raw `gapi.client.drive.files.list` call instead of the shared utility layer, bypassing error handling and retry logic.

---

## 3. monsterService.ts

**File:** `src/services/monsterService.ts` (114 lines)

### Purpose
Loads and manages monster data from two sources: static JSON files bundled with the app and user-created monsters stored in Google Drive.

### Architecture
Uses a **singleton class** pattern — `MonsterService` with instance cached as `monsterService`.

### Types
```typescript
interface MonsterWithSource extends Monster {
  _sourceFile: string;  // e.g. "chicken.json"
  _rank: string;        // e.g. "F"
}

type CombinedMonster = MonsterWithSource | GoogleDriveMonster;
```

### Class: `MonsterService`

#### `loadMonsters(): Promise<MonsterWithSource[]>`
Loads static monsters from `src/data/monsters/{rank}/*.json` using Vite's `import.meta.glob` (eager mode).
- Extracts rank from folder path (e.g., `../data/monsters/F/chicken.json` → rank `F`)
- Falls back to `monster.rank` if folder doesn't match rank pattern
- Sorts by rank (S→F) then alphabetically
- Cached after first load (`this.loaded` flag)

#### `loadAllMonsters(): Promise<CombinedMonster[]>`
Combines static monsters with user-created monsters from Google Drive.
- Calls `loadMonsters()` for static data
- Calls `loadMonstersFromDrive()` for Drive data (gracefully degrades on failure)
- Merges and sorts all monsters

#### `getFilteredMonsters(searchTerm): MonsterWithSource[]`
Filters static monsters by name, type, or description match. Synchronous (uses cached data).

#### `getMonstersByRank(): Record<string, MonsterWithSource[]>`
Groups static monsters by rank. Returns `{ "F": [...], "E": [...], ... }`.

### Exported Singleton
```typescript
export const monsterService = new MonsterService();
```

### Dependencies
- `src/types/Monster.ts` — `Monster`
- `src/logic/utils/monsterDriveUtils.ts` — `GoogleDriveMonster`, `loadMonstersFromDrive`
- `src/data/monsters/**/*.json` — static monster data via Vite glob import

---

## 4. partyService.ts

**File:** `src/services/partyService.ts` (484 lines)

### Purpose
Full CRUD for party data stored in Google Drive. Parties are stored as shared folders with public write access.

### Drive Folder Structure
```
WordSmith/
  party/
    {PartyName}/
      content.json      ← party data
```

### Exported Functions

#### `createParty(name, description, character, creatorEmail): Promise<Party>`
1. Ensures `WordSmith/party/` folder hierarchy exists
2. Creates a subfolder with the party name
3. Makes folder publicly accessible (anyone with link can edit)
4. Creates `Party` object with creator as first member
5. Saves as `content.json` in the party folder

#### `joinParty(partyFolderId, character): Promise<Party>`
1. Verifies folder exists via `gapiUtils.getFolderInfo()`
2. Loads existing party data
3. Checks for duplicate membership
4. Adds character as member if not already present
5. Saves updated party

#### `leaveParty(partyFolderId, character): Promise<boolean>`
1. Validates party ID (rejects `'undefined'`)
2. Loads party data
3. Removes character from members array
4. Returns `true` if removed, `false` if not found

#### `getPartyData(partyFolderId): Promise<Party>`
Loads party data from Drive with multiple fallback strategies:
1. Fetches files from party folder → looks for `content.json` or `content`
2. If not found: retries with specific Drive API query
3. If still not found: creates a new default `content.json` from folder metadata
4. Ensures required fields (`members`, `quests`, `loot`, `notes`) exist

#### `savePartyData(partyFolderId, party): Promise<void>`
1. Checks if `content.json` or `content` file exists
2. If exists → updates via `gapiUtils.updateFileInFolder()`
3. If not → creates directly via `gapi.client.drive.files.create()` with explicit `application/json` MIME type
4. Has fallback to `gapiUtils.createFileInFolder()` if direct creation fails

#### `addQuest(partyFolderId, title, description, rank, reward): Promise<Party>`
Adds a new `Quest` (with `uuidv4()` ID) to the party's quests array and saves.

#### `updateQuest(partyFolderId, questId, updates): Promise<Party>`
Merges partial updates into an existing quest by ID.

#### `addLoot(partyFolderId, name, description, quantity): Promise<Party>`
Adds a new `PartyLoot` item and saves.

#### `updatePartyNotes(partyFolderId, notes): Promise<Party>`
Updates the party's `notes` string and saves.

#### `updateParty(partyFolderId, updates): Promise<Party>`
Updates party-level fields: `name`, `description`, `rank`.

#### `updatePartyCredits(partyFolderId, credits): Promise<Party>`
Updates party credits and saves.

#### `deleteParty(partyFolderId): Promise<boolean>`
Moves the party folder to trash (soft delete, not permanent).

#### `makePartyFolderAccessible(partyFolderId): Promise<void>`
Sets permissions: `{ role: 'writer', type: 'anyone', allowFileDiscovery: false }` on both the folder and its `content.json` file.

### Dependencies
- `uuid` — `v4` for quest/loot IDs
- `src/types/Party.ts` — `Party`, `Quest`, `PartyLoot`
- `src/types/Character.ts` — `Character`
- `src/logic/utils/index.ts` — folder and file utilities

### Refactoring Notes
1. **`savePartyData` uses raw `gapi.client.drive` calls** for file creation instead of the shared utility layer
2. **`deleteParty` uses raw `gapi.client.drive.files.update`** instead of a utility function
3. **`getPartyData` has 3 nested fallback strategies** — complex error recovery that could be simplified
4. **Party ID = folder ID** — the party's `id` field is the Google Drive folder ID, coupling data identity to storage implementation

---

## Service Layer Summary

| Service | Pattern | Storage Location | State | Lines |
|---------|---------|-----------------|-------|-------|
| `characterService` | Pure functions | N/A (transforms data) | Stateless | 388 |
| `combatService` | Module functions | `WordSmith/GameMaster/combat/` | Module cache | 264 |
| `monsterService` | Singleton class | Static JSON + `WordSmith/GameMaster/{rank}/` | Instance cache | 114 |
| `partyService` | Module functions | `WordSmith/party/{name}/` | Stateless | 484 |

### Cross-Cutting Issues

1. **Inconsistent Google Drive access**: `combatService` and `partyService` mix `gapiUtils.*` calls with raw `gapi.client.drive.*` calls. The shared utilities provide error handling and retry logic that raw calls bypass.

2. **No shared save/load abstraction**: Each service implements its own folder-creation, file-finding, and content-saving logic. A shared `DriveDocument` abstraction could reduce ~200 lines of duplicated patterns.

3. **`characterService` is purely computational** while the others are I/O-heavy. Consider whether `characterService` functions should live in `logic/utils/` instead, since they perform game logic rather than Drive operations.

4. **Duplicate sorting logic**: `monsterService` duplicates the rank ordering (`{ 'S': 0, 'A': 1, ... }`) in both `loadMonsters()` and `loadAllMonsters()`.
