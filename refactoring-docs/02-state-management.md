# 02 — State Management (Context Providers)

All global state is managed via React Context. There is no Redux, Zustand, or other external state library. The app uses five active context providers plus one generic cache layer.

---

## Provider Nesting Order

Defined in `src/App.tsx`:

```
<AuthContextProvider>
  <UserPreferencesProvider>        ← also wraps MUI <ThemeProvider>
    <ActiveCharacterProvider>
      <PartyProvider>
        <CacheProvider>
          <Router> ... </Router>
        </CacheProvider>
      </PartyProvider>
    </ActiveCharacterProvider>
  </UserPreferencesProvider>
</AuthContextProvider>
```

Each inner provider can consume any outer provider via `useContext()`. This means:
- `ActiveCharacterProvider` can read `AuthContext` and `UserPreferencesContext`
- `PartyProvider` can read `AuthContext` and `ActiveCharacterContext`
- `CacheProvider` has no upstream dependencies

---

## 1. AuthContextProvider

**File:** `src/components/contexts/AuthContextProvider.tsx` (442 lines)

### Purpose
Manages OAuth2 authentication state, token lifecycle, and Google API initialization.

### Provided Values

| Value | Type | Description |
|-------|------|-------------|
| `isSignedIn` | `boolean` | Whether user has a valid session |
| `setIsSignedIn` | `Dispatch` | Directly update sign-in state |
| `userEmail` | `string \| null` | Current user's email |
| `setUserEmail` | `Dispatch` | Directly update email |
| `getCurrentUserEmail` | `() => string \| null` | Synchronous email lookup (state → profile → localStorage) |
| `refreshUserEmail` | `() => Promise<string \| null>` | Fetches email from Google userinfo API if not cached |
| `signOut` | `() => Promise<void>` | Full sign-out: revokes tokens, clears storage, resets state |
| `getValidAccessToken` | `() => Promise<string \| null>` | Returns access token, auto-refreshing if expired |
| `refreshSession` | `() => Promise<void>` | Refreshes access token using stored refresh token |
| `isGapiReady` | `boolean` | Whether `gapi.client` has been initialized |

### Internal State

| State | Type | Purpose |
|-------|------|---------|
| `isSignedIn` | `boolean` | Auth flag |
| `userEmail` | `string \| null` | Cached email |
| `userProfile` | `UserProfile \| null` | `{ email, name, picture }` from Google API |
| `isInitializing` | `boolean` | Prevents premature effects during mount |
| `isGapiReady` | `boolean` | Tracks `gapi.client.init()` completion |
| `isRefreshing` | `boolean` | Prevents concurrent token refreshes |
| `apiInitialized` | `Ref<boolean>` | Prevents re-initialization of `gapi` |

### Key Behaviors

1. **On Mount:** Checks `hasValidSession()` from `tokenStorage`. If valid, sets signed-in, loads `gapi.client`, refreshes token if expiring within 60 seconds.

2. **Auto-Refresh Timer:** Every 60 seconds, checks if token expires within 5 minutes → calls `refreshSession()`.

3. **Token Refresh (`refreshSession`):** Uses `refreshAccessToken()` from `pkceUtils.ts` with stored refresh token. On failure → signs out completely.

4. **`getValidAccessToken()`:** Returns current access token if valid, otherwise refreshes first. Used by all Drive API calls.

5. **`signOut()`:** Revokes tokens with Google → clears `localStorage` → clears state → clears `gapi.client` token → resets `apiInitialized` ref.

6. **`userProfileLoaded` Custom Event:** Listens for `window.dispatchEvent` from OAuth2Callback to capture user profile data after redirect.

7. **Email Resolution Chain:** When sign-in detected but no email: waits 1 second, then calls `refreshUserEmail()` → fetches from Google `/oauth2/v3/userinfo`.

### Dependencies
- `src/logic/utils/tokenStorage.ts` — `getStoredTokens`, `hasValidSession`, `clearTokens`, `isTokenExpired`, `getRefreshToken`, `updateAccessToken`, `getUserEmail`, `storeUserEmail`, `clearUserEmail`
- `src/logic/utils/pkceUtils.ts` — `refreshAccessToken`, `revokeToken`
- Environment variables: `VITE_GOOGLE_API_KEY`, `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_SECRET`

---

## 2. ActiveCharacterProvider

**File:** `src/components/contexts/ActiveCharacter.tsx` (565 lines)

> **Note:** A duplicate `ActiveCharacterProvider` also exists at `src/contexts/ActiveCharacter.tsx` (65 lines). The duplicate is simpler (no Drive integration) and appears unused. `App.tsx` imports from `src/components/contexts/ActiveCharacter.tsx`.

### Purpose
Manages the currently loaded character — loading from Drive, auto-saving changes, creating new characters, and preventing hydration loops.

### Provided Values

| Value | Type | Description |
|-------|------|-------------|
| `character` | `Character` | Current character data |
| `setCharacter` | `Dispatch` (actually `safeSetCharacter`) | Sets character with safety checks and deep-copy logic |
| `selectedFileId` | `string` | Google Drive file ID of active character |
| `setSelectedFileId` | `Dispatch<string>` | Change active file |
| `setCharacterToDefault` | `() => void` | Resets to blank character, enables creation mode |
| `finishCreatingCharacter` | `() => void` | Ends creation mode, sets skip-auto-load flag |
| `isLoading` | `boolean` | Loading state for Drive fetch |
| `isCreatingNewCharacter` | `boolean` | Whether user is in new-character wizard |
| `setIsCreatingNewCharacter` | `Dispatch<boolean>` | Control creation mode externally |
| `saveCharacter` | `() => Promise<void>` | Explicit save to Drive |
| `isSaving` | `boolean` | Whether an active save is in progress |

### Internal Refs (Concurrency Guards)

| Ref | Purpose |
|-----|---------|
| `wasJustLoadedRef` | Prevents auto-save firing immediately after loading from Drive (3-second window) |
| `isCreatingFileRef` | Prevents duplicate file creation during concurrent saves |
| `wordsmithFolderIdRef` | Caches WordSmith folder ID to avoid repeated lookups |
| `skipNextAutoLoadRef` | Prevents auto-load after character creation completes |
| `characterDebounceRef` | Holds debounce timer for auto-save |

### Key Behaviors

1. **Auto-Load on Sign-In:** When `isSignedIn` and `isGapiReady` become true and `selectedFileId` is empty:
   - Calls `fetchFiles()` to list files in WordSmith folder
   - Filters out `userPreferences` files
   - Loads the first character file found
   - If no files exist → enters creation mode automatically

2. **`safeSetCharacter` (exposed as `setCharacter`):** 
   - Accepts function updates or direct objects
   - During creation mode: sets object directly without merging
   - For full loads (has `id` and `species`): merges with `defaultCharacter` as fallback
   - For partial updates: merges with both `defaultCharacter` and current `character`
   - Ensures `words` array has correct length, `parties` object is structured, etc.

3. **Auto-Save (Debounced):**
   - Watches `JSON.stringify(character)` for changes
   - Skips if `wasJustLoadedRef` is true (hydration protection)
   - Debounce: 3 seconds for existing characters, 5 seconds for new
   - Skips if character is missing `name` or `species`
   - Skips if still in creation mode with incomplete data

4. **`saveCharacter()`:**
   - If `selectedFileId` exists → updates existing file via `updateFileInFolder()`
   - If no file ID → checks for existing file with same name → creates new via `createFileInFolder()`
   - Uses `isCreatingFileRef` lock to prevent duplicate creation
   - Has 30-second safety timeout to reset `isSaving` if stuck
   - After save, updates shared stats if character has `sharingInfo.isSharing`

5. **Default Character Shape:**
   ```typescript
   {
     id: '', name: '', species: '', level: 1, xp: 0,
     growth: 0, growthGain: 0, age: 20,
     currentHealth: 1, maxHealth: 1, defense: 0,
     regenerationRate: 0, currentStamina: 1, maxStamina: 1,
     speed: 1, shield: false, words: ["","",""], wordsNum: 3,
     favAbility: false, interjections: 0, inventory: [],
     creatures: [], notes: { appearance: '', backstory: '', other: '' },
     modifiers: { maxHealth: 0, defense: 0, ... levelStats: { ... } },
     proficientWeapons: [], vitalityChecks: [],
     parties: { joinedParties: [], activePartyId: undefined }
   }
   ```

### Dependencies
- `AuthContext` — `isSignedIn`, `isGapiReady`
- `src/logic/utils/index.ts` — `fetchFiles`, `handleFileSelect`, `updateFileInFolder`, `createFileInFolder`, `ensureMainFolderExists`, `updateSharedStats`
- `src/types/Character.ts` — `Character` type

---

## 3. PartyProvider

**File:** `src/components/contexts/PartyContext.tsx` (671 lines)

### Purpose
Manages party state — creating/joining/leaving parties, quests, loot, notes, and periodic polling for updates.

### Provided Values

| Value | Type | Description |
|-------|------|-------------|
| `party` | `Party \| null` | Current party data |
| `isLoadingParty` | `boolean` | Loading flag |
| `error` | `string \| null` | Error message |
| `createNewParty` | `(name, desc) => Promise` | Create party and update character |
| `joinExistingParty` | `(partyId) => Promise` | Join by ID and update character |
| `leaveCurrentParty` | `() => Promise` | Leave party, cleanup character |
| `deleteParty` | `() => Promise` | Delete party (creator only) |
| `addPartyQuest` | `(title, desc, rank, reward) => Promise` | Add quest |
| `updatePartyQuest` | `(questId, updates) => Promise` | Modify quest |
| `addPartyLoot` | `(name, desc, quantity) => Promise` | Add loot item |
| `updatePartyNotes` | `(notes) => Promise` | Update group notes |
| `refreshParty` | `(forcePartyId?) => Promise<Party \| undefined>` | Reload party data |
| `partySaveInProgress` | `boolean` | Save lock |
| `setIsPartyPageActive` | `(isActive) => void` | Controls polling activation |
| `updateParty` | `(updates) => Promise` | Update name/desc/rank |
| `updatePartyCredits` | `(credits) => Promise` | Update party credits |

### Key Behaviors

1. **Character-Driven Loading:** Watches `character.parties.activePartyId`. When character changes (detected via `prevCharacterIdRef`), loads new party or clears state.

2. **Polling:** When `isPartyPageActive` is true and a party exists:
   - Polls every 10 seconds via `partyService.getPartyData()`
   - Stops after 5 consecutive errors
   - Includes 8-second timeout on each refresh
   - Only updates state if data actually changed (JSON comparison)

3. **Party Operations Pattern:** Each mutation (create, join, leave, delete, add quest, etc.):
   - Sets `partySaveInProgress` or `isLoadingParty`
   - Calls corresponding `partyService` function
   - Updates local `party` state
   - For membership changes: updates `character.parties` and calls `saveCharacter()`
   - Catches errors → sets `error` message

4. **Email Resolution for Party Operations:** Uses cascading lookup: `userEmail` → `getCurrentUserEmail()` → `refreshUserEmail()`. Required for party creation and joining.

5. **Invalid Party ID Handling:** `leaveCurrentParty()` gracefully handles `party.id === 'undefined'` by cleaning up local state without API calls.

### Custom Hook
```typescript
export const useParty = () => {
  const context = useContext(PartyContext);
  if (context === undefined) {
    throw new Error('useParty must be used within a PartyProvider');
  }
  return context;
};
```

### Dependencies
- `AuthContext` — `isSignedIn`, `userEmail`, `getCurrentUserEmail`, `refreshUserEmail`
- `ActiveCharacterContext` — `character`, `setCharacter`, `saveCharacter`
- `src/services/partyService.ts` — all party CRUD operations
- `src/types/Party.ts` — `Party`, `Quest` types

---

## 4. UserPreferencesProvider

**File:** `src/components/contexts/UserPreferencesContext.tsx` (320 lines)

### Purpose
Manages user preferences (theme, font size, sidebar position) and provides MUI theming. Also wraps children in MUI `<ThemeProvider>` and `<CssBaseline>`.

### Provided Values

| Value | Type | Description |
|-------|------|-------------|
| `preferences` | `UserPreferences` | Full preferences object |
| `setPreferences` | `Dispatch` | Update preferences |
| `preferencesFileId` | `string` | Drive file ID for prefs |
| `setPreferencesFileId` | `Dispatch` | Update file ID |
| `resetPreferences` | `() => void` | Reset to defaults |
| `savePreferences` | `() => Promise<void>` | Save to Drive |
| `applyTheme` | `(theme) => void` | Apply light/dark |
| `applyFontSize` | `(size) => void` | Apply small/medium/large |
| `applySidebarPosition` | `(position) => void` | Apply left/right |

### Key Behaviors

1. **MUI Theme Generation:** Creates a dynamic MUI theme based on current `theme` and `fontSize` values. Includes overrides for `CssBaseline`, `Button`, `MenuItem`, `AppBar`, `IconButton`, `Paper`.

2. **Body Data Attributes:** Sets `data-theme`, `data-font-size`, `data-sidebar-position` on `document.body` for CSS targeting.

3. **Load from Drive:** On sign-in + `isGapiReady`:
   - Ensures `WordSmith/` folder exists
   - Ensures `WordSmith/misc/` subfolder exists
   - Fetches files from misc folder
   - Finds all `userPreferences` files
   - Uses the most recently modified one
   - **Deduplication:** Deletes older duplicate preference files automatically

4. **Save to Drive:** 
   - If `preferencesFileId` exists → updates existing file
   - If no ID → checks misc folder for existing `userPreferences` file → updates or creates new

### Dependencies
- `AuthContext` — `isSignedIn`, `isGapiReady`
- `src/logic/utils/index.ts` — `createFileInFolder`, `updateFileInFolder`, `fetchFilesFromFolder`, `ensureMiscFolderExists`, `loadUserPreferences`, `ensureMainFolderExists`, `deleteFile`
- `src/types/UserPreferences.ts` — `UserPreferences`, `defaultUserPreferences`
- `src/App.tsx` — `appStyles` (imported for CssBaseline overrides)

---

## 5. CacheProvider

**File:** `src/contexts/CacheContext.tsx` (100 lines)

### Purpose
Generic in-memory cache with stale-while-revalidate pattern. Uses a `Map` stored in a `useRef` (no re-renders on cache updates).

### Provided Values

| Value | Type | Description |
|-------|------|-------------|
| `getCache` | `<T>(key) => CacheEntry<T> \| null` | Retrieve cached data |
| `setCache` | `<T>(key, data, maxAge?) => void` | Store data with auto-stale timer |
| `invalidateCache` | `(key) => void` | Remove entry |
| `clearCache` | `() => void` | Clear all entries |
| `markAsStale` | `(key) => void` | Mark entry as stale |
| `updateFromBackground` | `<T>(key, data) => void` | Update data without changing stale flag setup |

### Cache Entry Shape
```typescript
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  isStale: boolean;
}
```

### Key Behaviors
- Default `maxAge` is 5 minutes
- After `maxAge`, entry is automatically marked as stale (not deleted)
- Consumers read `isStale` to decide whether to revalidate
- `updateFromBackground` resets the stale flag — designed for background refresh results
- The `Map` is stored in `useRef`, so cache mutations do NOT trigger re-renders

### Custom Hook
```typescript
export const useCache = () => {
  const context = useContext(CacheContext);
  if (!context) throw new Error('useCache must be used within a CacheProvider');
  return context;
};
```

---

## 6. useCachedData Hook

**File:** `src/hooks/useCachedData.ts`

### Purpose
Generic hook that wraps the `CacheProvider` with auto-fetch + stale-while-revalidate logic.

### Signature
```typescript
function useCachedData<T>(
  cacheKey: string,
  fetchFn: () => Promise<T>,
  options?: {
    maxAge?: number;
    enabled?: boolean;
    onSuccess?: (data: T) => void;
  }
): {
  data: T | null;
  isLoading: boolean;
  isRevalidating: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}
```

### Behavior
1. On mount (if `enabled !== false`): checks cache → if hit and not stale, uses cached data
2. If no cache or stale: fetches via `fetchFn`, updates cache, returns fresh data
3. If cache exists but stale: returns stale data immediately, fetches in background, swaps when ready
4. `refetch()` forces a fresh fetch regardless of cache

---

## Data Flow Diagram

```
User signs in (OAuth2Callback)
    │
    ▼
AuthContextProvider: isSignedIn=true, initializes gapi
    │
    ├──▶ UserPreferencesProvider: loads prefs from WordSmith/misc/
    │
    ├──▶ ActiveCharacterProvider: auto-loads first character from WordSmith/
    │       │
    │       ├── Character changes → 3s debounced auto-save to Drive
    │       │
    │       └── character.parties.activePartyId set
    │               │
    │               ▼
    │           PartyProvider: loads party data from Drive
    │               │
    │               └── Polls every 10s when party page active
    │
    └──▶ CacheProvider: generic cache available to any component
```

---

## Duplicate ActiveCharacter Context

**`src/contexts/ActiveCharacter.tsx`** (65 lines) is a simpler version that:
- Does NOT import from `AuthContext`
- Does NOT interact with Google Drive
- Has a different `defaultCharacter` (level 0 instead of 1, `currentHealth: 0`, no `modifiers.levelStats`, etc.)
- Has no `safeSetCharacter`, no `saveCharacter`, no loading/creation flags
- Is NOT imported anywhere in the active codebase

**Recommendation:** Delete `src/contexts/ActiveCharacter.tsx` to avoid confusion. The active version at `src/components/contexts/ActiveCharacter.tsx` is the one used by `App.tsx`.

---

## Refactoring Notes

1. **`ActiveCharacterProvider` is 565 lines** — the largest context. The `safeSetCharacter` function alone is ~60 lines of defensive merging logic. Consider extracting save logic and character normalization into separate utility functions.

2. **`PartyProvider` duplicates email resolution** — the same "try email → try getCurrentUserEmail → try refreshUserEmail" pattern appears in `createNewParty`, `joinExistingParty`, and `deleteParty`. Extract to a shared helper.

3. **`setCharacter` vs `safeSetCharacter`** — The provider exposes `safeSetCharacter` under the name `setCharacter`, which is confusing since the underlying React state setter is also called `setCharacter`. Consider renaming.

4. **`JSON.stringify(character)` in useEffect dependency** — The auto-save effect uses `JSON.stringify(character)` as a dependency, which re-serializes the entire character object on every render. Consider using a ref-based comparison or a more targeted change detection.

5. **`UserPreferencesProvider` duplicates folder-ensure logic** — Calls `ensureMainFolderExists()` then `ensureMiscFolderExists()` in both load and save paths. The misc folder utility already handles this internally.

6. **No error boundary per context** — All contexts propagate errors via `console.error`. The global `<ErrorBoundary>` in App catches render errors but not async errors from context effects.
