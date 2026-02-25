# 10 — Refactoring Recommendations

This document consolidates all refactoring opportunities discovered during the codebase audit. Items are grouped by category and ordered by estimated impact. All game mechanics are treated as correct — recommendations focus on code organization, duplication removal, and maintainability.

---

## Priority 1: Structural Cleanup (High Impact, Low Risk)

### 1.1 Remove Duplicate Files

Several components exist in two locations with identical or near-identical functionality.

| Duplicate | Location A | Location B | Action |
|-----------|-----------|-----------|--------|
| `CurrencySection` | `CharacterComponents/` root | `CharacterComponents/Inventory/` | Keep Inventory version, update imports |
| `CurrencyModal` | `CharacterComponents/` root | `CharacterComponents/Inventory/` | Keep Inventory version, update imports |
| `ChannelingStoneSection` | `CharacterComponents/` root | `CharacterComponents/Inventory/` | Keep Inventory version, update imports |
| `InventoryList` | `CharacterComponents/` root | `CharacterComponents/Inventory/` | Keep Inventory version, update imports |
| `ActiveCharacter.tsx` | `src/contexts/` | `src/components/contexts/` | Keep `components/contexts/` version (the real provider), remove stub |
| `generateBestiary.js` | `scripts/` (ESM) | `scripts/` (CJS — active) | Remove `.js` version |
| `gapiUtils.ts` | `src/logic/utils/` | Barrel re-export of `apiLoader.ts` | Remove, update imports to use `apiLoader.ts` directly |

### 1.2 Remove Dead Code

| Item | Location | Issue |
|------|----------|-------|
| `canLevelUp()` complex parser | `characterService.ts` | The simple 3/5 XP rule always runs first; the `levelingData.levels` parser is unreachable |
| `setupGapiClient()` | `apiLoader.ts` | Legacy implicit flow function, superseded by PKCE flow |
| `hasGrantedAllScopes()` | `apiLoader.ts` | Only used in legacy flow |
| `scripts/public/docs/` | `scripts/` directory | Appears to be orphaned output directory |

### 1.3 Consolidate File Naming

Current naming is inconsistent:

| Pattern | Examples | Suggested Convention |
|---------|----------|---------------------|
| PascalCase `.tsx` | `LoginPage.tsx`, `CharactersPage.tsx` | ✅ Keep for components |
| camelCase `.ts` | `characterService.ts`, `cookieUtils.ts` | ✅ Keep for non-components |
| camelCase `.tsx` | `authType.tsx` (types only, no JSX) | ❌ Rename to `.ts` |
| Inconsistent naming | `ActiveCharacter.tsx` (PascalCase) is a context, not a component | Rename to `activeCharacterContext.ts` |

---

## Priority 2: Architecture Improvements (High Impact, Medium Risk)

### 2.1 Centralize Google Drive Operations

**Current state:** Each service (`characterService`, `combatService`, `monsterService`, `partyService`) and several utility files independently implement:
- Folder finding/creation
- File listing with query filters
- File content reading/updating
- File creation with metadata

**Recommendation:** Create a unified `DriveService` class or module:

```typescript
// Proposed: src/services/driveService.ts
class DriveService {
  // Folder operations
  findOrCreateFolder(name: string, parentId?: string): Promise<string>
  
  // File CRUD
  listFiles(folderId: string, query?: string): Promise<DriveFile[]>
  readFile<T>(fileId: string): Promise<T>
  createFile(name: string, content: any, folderId: string, mimeType?: string): Promise<string>
  updateFile(fileId: string, content: any): Promise<void>
  deleteFile(fileId: string): Promise<void>
  
  // Sharing
  shareFile(fileId: string, email: string, role: string): Promise<void>
}
```

Then refactor existing services to use this abstraction. This eliminates ~60% of code in each service file.

### 2.2 Consolidate Auth Flows

**Current state:** Two complete OAuth flows exist:
- **PKCE flow** (active) — `handleGoogleSignIn()`, `handleOAuth2Callback()`, `exchangeCodeForToken()`
- **Implicit flow** (legacy) — `handleTokenResponse()`, `setupGapiClient()`

**Recommendation:** Remove the implicit flow entirely. Keep only PKCE. Remove related utility functions, simplify `AuthContextProvider`, and remove the `OAuth2Callback` component if it's only used by the old flow.

### 2.3 Standardize File Upload Patterns

**Current state:** Three different patterns for uploading files to Drive:

| Pattern | Used By | Method |
|---------|---------|--------|
| Multipart with boundary | `driveFileUtils.ts` | Manual multipart construction |
| JSON body only | `combatService.ts` | `gapi.client.request` with JSON body |
| Simple media upload | `partyService.ts` | `uploadType=media` parameter |

**Recommendation:** Standardize on one pattern (multipart with boundary is the most flexible) and implement it in the proposed `DriveService`.

### 2.4 Add TypeScript Interfaces for Data Files

**Current state:** JSON data files are imported with implicit `any` typing.

**Recommendation:** Create explicit interfaces in `src/types/`:

```typescript
// src/types/GameData.ts
interface ThreatConfig { healthWeight: number; ... }
interface LevelingData { levels: LevelRange[] }
interface SpeciesData { [species: string]: SpeciesConfig }
interface WeaponData { Melee: Weapon[]; Ranged: Weapon[] }
// etc.
```

---

## Priority 3: Component Refactoring (Medium Impact, Medium Risk)

### 3.1 Break Up Large Components

Components exceeding 500 lines should be split:

| Component | Lines | Suggested Split |
|-----------|-------|-----------------|
| `CharacterSheet.tsx` | ~800 | Extract stat sections, tab panels into sub-components |
| `PartyContext.tsx` | 671 | Extract Drive operations into `partyService`, keep only state in context |
| `ActiveCharacterProvider` | 565 | Extract Drive operations into `characterService`, keep only state |
| `AbilityForm.tsx` | ~567 | Extract cost calculator, component selector, preview into sub-components |
| `AuthContextProvider.tsx` | 442 | Extract auth state machine, token management into utility |
| `combatEngine.ts` | 435 | Already well-structured pure functions — good as-is |
| `InitiativeTracker.tsx` | ~400 | Extract participant list, turn controls, effects panel |

### 3.2 Fix Context / Service Boundary

**Current state:** Context providers contain business logic that should be in services:

| Logic | Currently In | Should Be In |
|-------|-------------|-------------|
| Drive folder creation | `ActiveCharacterProvider` | `characterService` |
| File listing/loading | `ActiveCharacterProvider` | `characterService` |
| Party CRUD operations | `PartyContext` | `partyService` (partially there) |
| Campaign management | `PartyContext` | New `campaignService` |
| User preferences save/load | `UserPreferencesProvider` | New `preferencesService` |

**Principle:** Contexts should hold state and expose actions. Services should contain the logic for those actions.

### 3.3 Extract Custom Hooks

Several components have complex `useEffect` chains that should be custom hooks:

| Hook | Extract From | Logic |
|------|-------------|-------|
| `useAutoSave` | `ActiveCharacterProvider` | Debounced auto-save to Drive with `wasJustLoadedRef` guard |
| `useDriveFolder` | Multiple contexts | Folder finding/creation with localStorage cache |
| `useSessionRefresh` | `AuthContextProvider` | Silent token refresh with retry |
| `useCombatSession` | `InitiativeTracker` | Already partially extracted as `useInitiativeSession` |

---

## Priority 4: Type System Cleanup (Low Impact, Low Risk)

### 4.1 Resolve Naming Conflicts

| Type | File A | File B | Issue |
|------|--------|--------|-------|
| `Party` | `Party.ts` | `People.ts` | Both define `Party` — `People.ts` version is for NPC groups |
| `Creature` | `Creature.ts` | `Monster.ts` | `Creature` is combat participant, `Monster` is bestiary entry — overlap unclear |

**Recommendation:** Rename `People.ts`'s `Party` to `NPCGroup` or `PeopleGroup`. Clarify `Creature` vs `Monster` with documentation or merging.

### 4.2 Remove Empty/Stub Interfaces

| Interface | File | Issue |
|-----------|------|-------|
| `Talent` | `Talent.ts` | Empty interface `{}` |
| `Injury` | `Injury.ts` | Empty interface `{}` |
| `MonsterAttack` | `Monster.ts` | Duplicates `Attack` from `Creature.ts` |

### 4.3 Centralize Shared Types

Types like `Attack`, `StatusEffect`, `Participant` are used across combat, character, and monster systems but defined in scattered locations. Consider a `src/types/Combat.ts` that holds all combat-related types.

---

## Priority 5: Data & Build Improvements (Low Impact, Low Risk)

### 5.1 Eliminate Duplicate Data Files

| Structured File | Flat Duplicate | Used By |
|----------------|---------------|---------|
| `actionCount.json` | `rulesActionCount.json` | Flat version used only for docs display |
| `standardActions.json` | `rulesActions.json` | Flat version used only for docs display |

**Recommendation:** Generate the flat versions from the structured versions at build time, or parse the structured versions in the doc templates.

### 5.2 Move Hardcoded Values to Data Files

| Hardcoded In | Value | Should Be In |
|-------------|-------|-------------|
| `characterService.ts` → `getStatIncreasesForSpecies()` | Species growth values | `speciesStartStats.json` |
| `monsterUtils.ts` → `getRestIncrement()` | Rank rest increments | `threatConfig.json` or new `monsterConfig.json` |
| `characterService.ts` → `getXpNeededForLevel()` | 3 XP / 5 XP thresholds | `leveling.json` (already there, but code uses hardcoded values) |

### 5.3 Unify Threat Calculation

**Current state:** `threatCalculation.ts` (ESM for browser) and `threatCalculation.cjs` (CJS for build script) must be manually kept in sync.

**Options:**
1. Use Vite to compile the TS version to CJS as a build step
2. Write in CJS only and import via `createRequire` in ESM contexts
3. Move bestiary generation to an ESM script (rename to `.mjs`)

### 5.4 Add Unit Testing

Pure logic modules are untested but highly testable:

| Module | Test Priority | Reason |
|--------|--------------|--------|
| `combatEngine.ts` | High | Complex turn/delay logic, already pure functions |
| `threatCalculation.ts` | High | Critical formula, easy to test |
| `characterService.ts` | High | XP/leveling edge cases |
| `characterStatsUtils.ts` | Medium | Armor calculation correctness |
| `peopleUtils.ts` | Low | Randomized, but distribution can be tested |

**Framework:** Vitest integrates natively with Vite — zero config.

---

## Priority 6: Performance & UX (Low Priority)

### 6.1 Reduce Drive API Calls

- **Folder ID caching** is already implemented but inconsistently used across services
- **File listing** is repeated on every context mount — consider caching file metadata with TTL
- **Cross-tab locking** (`BroadcastChannel` in `useInitiativeSession`) prevents concurrent edits but could be expanded to character saves

### 6.2 Image Links Cleanup

`imgLinks.json` stores raw HTML `<img>` tags instead of URLs. Refactor to store URLs only and render HTML in consumers.

### 6.3 `setup.sh` Cleanup

Replace the manual package installation script with a simple `npm install` or remove it — all dependencies are in `package.json`.

---

## Summary Matrix

| # | Item | Impact | Risk | Effort |
|---|------|--------|------|--------|
| 1.1 | Remove duplicate files | High | Low | Small |
| 1.2 | Remove dead code | Medium | Low | Small |
| 1.3 | Fix file naming | Low | Low | Small |
| 2.1 | Centralize Drive operations | **Very High** | Medium | Large |
| 2.2 | Consolidate auth flows | High | Medium | Medium |
| 2.3 | Standardize file uploads | Medium | Medium | Medium |
| 2.4 | Type data files | Medium | Low | Medium |
| 3.1 | Break up large components | High | Medium | Large |
| 3.2 | Fix context/service boundary | **Very High** | Medium | Large |
| 3.3 | Extract custom hooks | Medium | Low | Medium |
| 4.1 | Resolve naming conflicts | Low | Low | Small |
| 4.2 | Remove empty interfaces | Low | Low | Tiny |
| 4.3 | Centralize shared types | Medium | Low | Medium |
| 5.1 | Eliminate duplicate data | Low | Low | Small |
| 5.2 | Move hardcoded values | Medium | Low | Small |
| 5.3 | Unify threat calculation | Medium | Low | Small |
| 5.4 | Add unit tests | **Very High** | None | Large |
| 6.1 | Reduce Drive API calls | Medium | Low | Medium |
| 6.2 | Image links cleanup | Low | Low | Tiny |
| 6.3 | setup.sh cleanup | Low | Low | Tiny |

### Suggested Refactoring Order

1. **Phase 1 — Quick wins:** 1.1, 1.2, 1.3, 4.2, 6.3 (remove duplicates, dead code, fix naming)
2. **Phase 2 — Foundation:** 2.1, 2.3 (centralize Drive operations — this unlocks everything else)
3. **Phase 3 — Architecture:** 3.2, 3.3, 2.2 (fix context/service boundaries, extract hooks, consolidate auth)
4. **Phase 4 — Components:** 3.1 (break up large components — easier once services are clean)
5. **Phase 5 — Type safety:** 2.4, 4.1, 4.3 (type data files, resolve naming, centralize types)
6. **Phase 6 — Quality:** 5.4 (add unit tests for all pure logic modules)
7. **Phase 7 — Polish:** 5.1, 5.2, 5.3, 6.1, 6.2 (data cleanup, build improvements)
