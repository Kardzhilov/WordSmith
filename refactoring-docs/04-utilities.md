# 04 — Utilities & Logic

The utility layer is split across three directories:
- **`src/logic/utils/`** (20 files) — Core application logic: auth, Drive operations, game calculations
- **`src/utils/`** (4 files) — UI-oriented helpers: stat calculations, colors, cookies, monster display
- **`src/hooks/`** (1 file) — React hook for cached data fetching

---

## src/logic/utils/ — Core Logic

### Barrel Exports

**`index.ts`** (11 lines) — Primary barrel file. Re-exports from: `types`, `apiRequestHandler`, `driveFileUtils`, `driveFolderUtils`, `mainFolderUtils`, `characterUtils`, `authUtils`, `apiLoader`, `shareStatsUtils`, `linkedCharactersUtils`.

**`gapiUtils.ts`** (8 lines) — Legacy barrel file. Re-exports a subset of the same modules. Comment: "All functionality has been moved to smaller, more maintainable modules." Kept for backward compatibility.

**Not re-exported** (must be imported directly): `campaignUtils`, `monsterDriveUtils`, `peopleUtils`, `pkceUtils`, `tokenStorage`, `authTokenUtils`, `threatCalculation`.

---

### API & Request Infrastructure

#### apiRequestHandler.ts (92 lines)

The central error-handling wrapper for all Google Drive API calls.

```typescript
export async function handleApiRequest<T>(requestFunction: () => Promise<T>): Promise<T>
```

**Behavior:**
1. Executes `requestFunction()`
2. On auth errors (401, 403, `invalid_grant`, `interaction_required`):
   - Attempts silent token refresh via `globalTokenClient.requestAccessToken({ prompt: 'none' })`
   - On success: retries original request
   - On `interaction_required` failure: triggers `AuthErrorNotification` dialog, calls `window.location.reload()` after 2 seconds
3. Re-throws non-auth errors

**Depends on:** `types.ts` (`getGlobalTokenClient`), `AuthErrorNotification` (`triggerAuthError`, `setGlobalRefreshHandler`)

#### apiLoader.ts (250 lines)

Handles Google API loading and OAuth implicit flow.

```typescript
export async function loadApis(
  apiKey: string, discoveryDoc: string, clientId: string, 
  scopes: string, setIsSignedIn: (v: boolean) => void,
  onCancelled?: () => void, silentMode?: boolean
): Promise<void>
```

**Behavior:**
1. Loads `gapi.client` library
2. Initializes with API key and Drive discovery doc
3. Parses `#access_token=...` from URL fragment (OAuth redirect return)
4. Validates token via Google tokeninfo endpoint
5. Fetches user profile, dispatches `userProfileLoaded` custom event
6. Stores session via `storeUserSession()` from cookieUtils
7. Creates `tokenClient` for initiating auth redirects

**Internal helpers:**
- `buildAuthUrl()` — constructs Google OAuth2 URL with implicit flow (`response_type: 'token'`)
- `parseTokenFromFragment()` — extracts token from URL hash after redirect

#### types.ts (29 lines)

Shared types and mutable global state for the token client.

```typescript
export interface DriveFile { id: string; name: string; mimeType: string; modifiedTime?: string; }
export interface DriveFolder { id: string; name: string; mimeType: string; }

export let globalTokenClient: any;
export function setGlobalTokenClient(client: any): void;
export function getGlobalTokenClient(): any;
export function clearGlobalTokenClient(): void;
```

---

### Authentication Utilities

#### authUtils.ts (80 lines)

Higher-level auth operations.

| Export | Description |
|--------|-------------|
| `handleSignoutClick(setIsSignedIn)` | Full sign-out: clears GAPI token, revokes Google token via REST, signs out of auth2, calls `clearAuthData()` and `clearGlobalTokenClient()` |
| `loadApis` | Re-exported from `apiLoader.ts` |
| `forceTokenExpiration()` | Testing helper — clears current GAPI token to simulate expiration |

#### authTokenUtils.ts (40 lines)

Token access abstraction.

| Export | Description |
|--------|-------------|
| `getAccessToken(): string \| null` | Gets token from `gapi.client.getToken()`, falls back to `gapi.auth2` |
| `isAuthenticated(): boolean` | Returns `getAccessToken() !== null` |

#### pkceUtils.ts (223 lines)

PKCE (Proof Key for Code Exchange) OAuth flow utilities.

| Export | Description |
|--------|-------------|
| `generatePkceCodes()` | Generates verifier (96 random bytes) and SHA-256 challenge |
| `generateState()` | Random CSRF state string |
| `storePkceData(verifier, state)` | Stores in `sessionStorage` |
| `retrievePkceData()` | Retrieves and clears from `sessionStorage` (one-time use) |
| `buildAuthorizationUrl(...)` | Google OAuth URL with `response_type: 'code'`, `access_type: 'offline'` |
| `exchangeCodeForTokens(...)` | Exchanges auth code for tokens via Google token endpoint |
| `refreshAccessToken(clientId, secret, refreshToken)` | Refreshes access token using refresh token |
| `revokeToken(token)` | Revokes an OAuth token |

**Note:** Has a fallback non-cryptographic hash for development (non-HTTPS). This is a separate auth flow from the implicit flow in `apiLoader.ts` — the PKCE flow requests refresh tokens for longer sessions.

#### tokenStorage.ts (155 lines)

localStorage-based token persistence for the PKCE flow.

| Export | Description |
|--------|-------------|
| `storeTokens(accessToken, refreshToken, expiresIn)` | Stores all tokens in localStorage |
| `updateAccessToken(accessToken, expiresIn, newRefreshToken?)` | Updates token, handles refresh token rotation |
| `getStoredTokens(): StoredTokens \| null` | Retrieves `{ accessToken, refreshToken, expiresAt }` |
| `getAccessToken(): string \| null` | Returns access token only if not expired |
| `getRefreshToken(): string \| null` | Returns refresh token |
| `isTokenExpired(bufferSeconds?)` | Checks expiry with optional buffer (default 60s) |
| `getTimeUntilExpiry(): number` | Seconds until expiration |
| `clearTokens()` | Removes all token data |
| `storeUserEmail(email)` / `getUserEmail()` / `clearUserEmail()` | Email persistence |
| `hasValidSession(): boolean` | Checks for both access and refresh tokens |

**localStorage keys:** Prefixed with `wordsmith_`.

---

### Google Drive File Operations

#### driveFileUtils.ts (158 lines)

Low-level file CRUD operations via Google Drive API.

| Export | Description |
|--------|-------------|
| `createFileInFolder(parentFolderId, fileName, input)` | Creates `.txt` file in a Drive folder. Two-step: create metadata → PATCH content. Returns file ID. |
| `updateFileInFolder(fileId, fileName, input, parentFolderId?)` | Updates file content, optionally moves to new parent folder |
| `deleteFile(fileId)` | Deletes a Drive file |
| `readFileContent(fileId)` | Reads file content as raw string |
| `fetchDriveSpace(): Promise<StorageQuota>` | Returns Drive storage quota info |
| `loadUserPreferences(preferencesFileId)` | Reads and parses a JSON preferences file |

**Note:** Files are stored as `.txt` with `text/plain` MIME type, even when content is JSON.

#### driveFolderUtils.ts (~265 lines)

Folder management with caching and concurrency control.

| Export | Description |
|--------|-------------|
| `ensureFolderExists(folderName, parentFolderId?)` | Generic find-or-create folder |
| `ensureMiscFolderExists(mainFolderId)` | Ensures `misc/` subfolder |
| `getFolderInfo(folderId)` | Gets folder metadata |
| `ensureMainFolderExists` | Re-exported from `mainFolderUtils` |
| `fetchFilesFromFolder(folderId, query?)` | Lists files in folder, strips `.txt` extension, sorted by `modifiedTime desc` |
| `fetchFiles(query?)` | Lists character files from main folder, excluding `misc/` folder contents |
| `ensureGameMasterFolderExists()` | Finds/creates `GameMaster/` folder with localStorage caching and concurrency lock |

**Concurrency patterns used by `ensureGameMasterFolderExists`:**
- Module-level `gameMasterFolderPromise` — promise lock prevents concurrent calls within same tab
- localStorage timestamp lock — prevents concurrent calls across browser tabs (30-second timeout)

#### mainFolderUtils.ts (148 lines)

Root folder management with sophisticated duplicate resolution.

```typescript
export async function ensureMainFolderExists(folderName?: string): Promise<string>
```

**Behavior:**
1. Checks `localStorage` cache (`wordsmith_main_folder_id`)
2. Verifies cached ID is still valid via Drive API
3. If multiple `WordSmith` folders exist, picks the best one using heuristics:
   - Prefers folders containing a `misc/` subfolder
   - Then prefers folders containing character files
   - Then picks the oldest folder
4. Cross-tab locking via localStorage timestamps with 30-second stale detection

---

### Feature-Specific Utilities

#### characterUtils.ts (72 lines)

| Export | Description |
|--------|-------------|
| `loadCharacterFromFile(fileId, setCharacter)` | Fetches character JSON from Drive, ensures `words` array has min 3 elements, calls callback. On error, creates fallback "Error Loading Character" object. |
| `handleFileSelect(fileId, setCharacter)` | Alias for `loadCharacterFromFile` |

#### campaignUtils.ts (328 lines)

Campaign management — mix of pure functions and Drive I/O.

| Export | Description |
|--------|-------------|
| `getGameMasterFolderId()` | Wraps `ensureGameMasterFolderExists()` |
| `loadCampaignsFromDrive()` | Scans GameMaster folder for campaign subfolders, filtering out rank folders (S/A/B/C/D/E/F) |
| `loadSingleCampaign(name, folderId?)` | Loads `{name}.json` from campaign folder |
| `saveSingleCampaign(campaign)` | Creates/updates campaign JSON in its own folder |
| `saveCampaignsToDrive(campaigns)` | **Deprecated** — batch save, calls `saveSingleCampaign` per campaign |
| `deleteCampaign(name)` | Deletes campaign folder + contents |
| `createCampaign(name): Campaign` | Pure factory — creates campaign object |
| `endSession(campaign): Campaign` | Archives `currentSessionNotes` into `sessions` array |
| `updateSessionNotes(campaign, sessionId, notes): Campaign` | Immutably updates session notes |

**Drive structure:** `WordSmith/GameMaster/{CampaignName}/{CampaignName}.json`

#### linkedCharactersUtils.ts (419 lines)

Manages linked (shared) characters in the GM view.

| Export | Description |
|--------|-------------|
| `extractFileIdFromLink(shareLink)` | Regex extraction of Google Drive file ID from share URLs |
| `validateShareLink(shareLink)` | Extracts file ID + verifies file exists and is JSON via Drive API |
| `fetchSharedStats(fileId)` | Downloads and parses shared stats JSON |
| `loadLinkedCharacters()` | Loads `linked-characters.json` from GameMaster folder; uses in-memory cache |
| `saveLinkedCharacters(data)` | Saves to `linked-characters.json` using multipart upload for creation |
| `addLinkedCharacter(shareLink)` | Validates link → fetches stats → adds to data → saves |
| `removeLinkedCharacter(linkId)` | Filters out character and saves |
| `updateLinkedCharacterStats(linkId)` | Refetches stats, marks `connected`/`disconnected` |
| `refreshAllLinkedCharacters()` | Parallel refresh via `Promise.all` |
| `clearLinkedCharactersCache()` | Resets module-level cache |

#### shareStatsUtils.ts (331 lines)

Manages shared character stat files for cross-player visibility.

| Export | Description |
|--------|-------------|
| `ensureShareFolderExists()` | Ensures `share/` folder under main WordSmith folder, localStorage cache |
| `enableStatSharing(character)` | Creates shared stats JSON, sets public read permission, returns share link |
| `disableStatSharing(sharingInfo, deleteFile?)` | Optionally deletes the shared file |
| `updateSharedStats(character, sharingInfo, force?)` | Updates shared file; throttled to 5-second intervals unless forced. Renames file if character name changes. |
| `getShareLink(sharingInfo)` | Returns shareable Google Drive link |
| `verifySharedStatsFile(fileId)` | Checks if file still exists |

**Drive structure:** `WordSmith/share/{CharacterName}-stats.txt`

**Internal:** `characterToSharedStats(character)` maps Character → SharedStats format (selected fields only).

#### monsterDriveUtils.ts (~250 lines)

User-created monster persistence in Google Drive.

| Export | Description |
|--------|-------------|
| `GoogleDriveMonster` | Interface extending Monster with `_sourceFile`, `_rank`, `_driveFileId`, `_isUserCreated` |
| `saveMonsterToDrive(monster)` | Saves to `GameMaster/{rank}/`, creates rank folder if needed. Uses `FormData` multipart upload. |
| `updateMonsterInDrive(fileId, monster)` | Updates via `fetch` PATCH |
| `loadMonstersFromDrive()` | Iterates all rank folders (F–S), loads all JSON files |
| `copyMonsterInDrive(original, newName)` | Copies with new name |
| `deleteMonsterFromDrive(fileId)` | Deletes monster file |
| `renameMonsterFile(fileId, newName)` | Renames file |
| `moveMonsterToRankFolder(fileId, newRank)` | Moves to different rank folder |

**Note:** Uses native `fetch` + `FormData` instead of `gapi.client.request` — different pattern from other utils.

#### peopleUtils.ts (332 lines)

NPC and party (GM-side) management.

| Export | Description |
|--------|-------------|
| `createNPC(name, species, description)` | Pure factory |
| `createParty(name, description?)` | Pure factory |
| `loadPeopleFromDrive()` | Loads `people.json` from GameMaster folder |
| `savePeopleToDrive(peopleData)` | Saves `people.json` |
| `saveNPC(peopleData, npc)` | Immutable add/update NPC |
| `deleteNPC(peopleData, npcId)` | Immutable delete |
| `saveParty(peopleData, party)` | Immutable add/update party |
| `deleteParty(peopleData, partyId)` | Immutable delete |
| `generateRandomNPC(location?, gender?)` | Random NPC with location-based species distributions, gendered names from `names.json` |

**NPC generation details:**
- Species selected from location-specific distribution weights (e.g., Stonewall favors Dwarves/Moles)
- Names come from `src/data/names.json` with species-specific name sets
- Random occupation/personality selected from predefined arrays
- Random stats: `Math.floor(Math.random() * 10) + 1`

#### threatCalculation.ts (81 lines)

Browser-side threat level calculation engine.

```typescript
export function calculateThreatLevel(
  monster: MonsterForThreatCalculation, 
  config?: ThreatCalculationConfig
): number
```

**Formula:** `baseThreat = Σ(weekWeights * stats) + attackExertion + immunityBonus + specialAbilityBonus`
then: `finalThreat = baseThreat * sizeModifier * rankModifier`

Config weights loaded from `src/data/threatConfig.json`.

#### threatCalculation.cjs (48 lines)

CommonJS mirror of `threatCalculation.ts` for Node.js build scripts. **Must be kept in sync manually.**

---

## src/utils/ — UI Utilities

### characterStatsUtils.ts (92 lines)

Computes final character stats with equipment effects.

| Export | Description |
|--------|-------------|
| `calculateFinalStats(character)` | Returns `FinalStats` — base + modifiers + armor effects |
| `updateCharacterShieldStatus(character)` | Sets `shield` boolean from inventory |
| `updateProficientWeapons(character)` | Merges worn weapon stats into `proficientWeapons` |
| `getShieldDefenseBonus(character)` | Returns shield's defense value or 0 |

**Armor system:**
- **Light armor:** Adds defense directly
- **Medium armor:** Caps existing defense at a limit, then adds armor's defense
- **Heavy armor:** Replaces defense entirely with armor's defense value

### colorUtils.ts (32 lines)

Channeling stone color lookups.

| Export | Description |
|--------|-------------|
| `getStoneColorEmoji(color)` | Returns '❌' for 'None', '' for others |
| `getStoneColorValue(color)` | Maps color names → CSS hex values |

**Color map:** White=#ffffff, Pink=#ff69b4, Red=#ff0000, Orange=#ff8c00, Yellow=#ffd700, Green=#00ff00, Blue=#0000ff, Violet=#8b00ff, Black=#000000, default=#cccccc

### cookieUtils.ts (235 lines)

Cookie management and session persistence for auth.

| Export | Description |
|--------|-------------|
| `setCookie(name, value, options?)` | Sets browser cookie with environment-aware security settings |
| `getCookie(name)` | Reads cookie by name |
| `removeCookie(name, path?)` | Expires cookie |
| `hasAcceptedCookies()` | Checks `wordsmith_cookie_consent` |
| `setCookieConsent(accepted)` | Sets/removes consent cookie |
| `storeUserSession(googleResponse)` | Stores auth data in cookies AND localStorage |
| `checkSessionValidity()` | Checks cookies/localStorage for valid session |
| `clearAuthData()` | Removes all auth cookies and localStorage entries |

**Cookie constants:** `AUTH_COOKIE`, `USER_EMAIL_COOKIE`, `AUTH_EXPIRY_COOKIE`, `ACCESS_TOKEN_COOKIE`, `REFRESH_TOKEN_COOKIE`

**Environment detection:** `isProduction()` checks `window.location.protocol === 'https:'` for cookie security settings.

### monsterUtils.ts (107 lines)

Monster UI utilities and rest mechanics.

| Export | Description |
|--------|-------------|
| `createMonsterWithThreat(data)` | Wraps threat level calculation |
| `createMonstersWithThreat(dataArray)` | Batch version |
| `demonstrateThreatCalculation()` | Demo function with hardcoded goblin |
| `getRestIncrementByRank(rank)` | F=40, E=35, D=30, C=20, B=15, A=10, S=3 |
| `initializeMonsterRestValues(base)` | Initializes rest tracking |
| `incrementMonsterRest(current, rank)` | Adds rank-based increment |
| `resetMonsterRest(base)` | Resets to base |

---

## src/hooks/

### useCachedData.ts (105 lines)

React hook implementing stale-while-revalidate caching.

```typescript
export function useCachedData<T>(
  loadFunction: () => Promise<T>,
  options: { cacheKey: string; cacheDuration?: number; loadImmediately?: boolean }
): {
  data: T | null;
  loading: boolean;
  error: string | null;
  isStale: boolean;
  refresh(): Promise<void>;
  invalidate(): void;
}
```

**Behavior:**
1. On mount (if `loadImmediately !== false`): checks `CacheContext`
2. If cache hit and not stale: uses cached data
3. If no cache or stale: fetches via `loadFunction`
4. If stale but cached: returns stale data immediately, fetches in background
5. Background errors suppressed if cached data exists
6. `refresh()` forces fresh fetch; `invalidate()` clears cache

**Depends on:** `CacheContext` (`useCache`)

---

## Cross-Cutting Patterns & Issues

### Dual Authentication Flows

| Aspect | Implicit Flow | PKCE Flow |
|--------|---------------|-----------|
| **Entry point** | `apiLoader.ts` | `pkceUtils.ts` |
| **Token storage** | `cookieUtils.ts` (cookies + localStorage) | `tokenStorage.ts` (localStorage) |
| **Token retrieval** | `authTokenUtils.ts` (from gapi) | `tokenStorage.getAccessToken()` |
| **Redirect URL** | `#access_token=...` (fragment) | `?code=...` (query param) |
| **Refresh tokens** | No | Yes |
| **Used by** | `apiLoader.ts`, legacy flow | `AuthContextProvider`, `OAuth2Callback` |

Both flows coexist. The PKCE flow is the newer one used by `AuthContextProvider`, while the implicit flow remains in `apiLoader.ts`.

### Folder ID Caching Strategy

All folder utilities use a three-tier approach:
1. **Module-level variable** (fastest, per-tab)
2. **localStorage** (persists across page loads, shared across tabs)
3. **Drive API call** (authoritative, slowest)

Cross-tab locking uses localStorage timestamps with 30-second stale detection.

### File Naming Inconsistency

| Storage | Extension | MIME Type |
|---------|-----------|-----------|
| Character files | `.txt` | `text/plain` |
| Monster files (Drive) | `.json` | `application/json` (via FormData) |
| Party content | `.json` | `application/json` |
| Campaign files | `.json` | inferred |
| User preferences | no extension | `text/plain` |
| Shared stats | `.txt` | `text/plain` |
| Linked characters | `.json` | `application/json` |

### Refactoring Opportunities

1. **Consolidate auth flows** — The dual implicit/PKCE approach creates confusion. Token storage is split across `cookieUtils`, `tokenStorage`, and `authTokenUtils`. A single `AuthService` could unify all of this.

2. **Standardize Drive file operations** — `monsterDriveUtils` uses `fetch` + `FormData`, `linkedCharactersUtils` uses multipart upload strings, `driveFileUtils` uses `gapi.client.request`. All achieve the same thing with different patterns.

3. **Extract folder management** — `ensureMainFolderExists`, `ensureGameMasterFolderExists`, `ensureMiscFolderExists`, `ensureFolderExists`, `ensureShareFolderExists` all follow the same pattern. A generic `FolderManager` class could eliminate ~300 lines of duplication.

4. **Delete `gapiUtils.ts`** — It's a redundant barrel file superseded by `index.ts`.

5. **Merge `threatCalculation.ts` and `.cjs`** — Consider using ES modules for build scripts or generating the CJS version automatically.

6. **Remove `demonstrateThreatCalculation()`** — Demo function with hardcoded data in production code.

7. **Standardize file MIME types** — Storing JSON as `text/plain` with `.txt` extension obscures intent.
