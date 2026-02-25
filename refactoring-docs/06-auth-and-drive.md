# 06 — Authentication & Google Drive Integration

WordSmith uses Google OAuth 2.0 for authentication and Google Drive API v3 as its sole data backend. There is **no server-side storage** — all user data lives in the user's own Google Drive.

---

## Authentication Architecture

### Dual Auth Flow (Historical)

The codebase contains two OAuth flows. The **PKCE flow** is the active one; the **implicit flow** is legacy but still present in code.

```
┌─────────────────────────────────────────────────────────────────┐
│                      PKCE Flow (Active)                        │
│                                                                │
│  LoginPage.tsx                                                 │
│    │ generatePkceCodes() → sessionStorage                      │
│    │ buildAuthorizationUrl() → response_type=code              │
│    ▼                                                           │
│  Google Consent Screen                                         │
│    │ Redirect → /oauth2callback?code=...&state=...             │
│    ▼                                                           │
│  OAuth2Callback.tsx                                            │
│    │ retrievePkceData() from sessionStorage                    │
│    │ exchangeCodeForTokens() → access + refresh tokens         │
│    │ storeTokens() → localStorage                              │
│    │ storeUserEmail() → localStorage                           │
│    │ window.location.href = '/characters'                      │
│    ▼                                                           │
│  AuthContextProvider                                           │
│    │ hasValidSession() → true                                  │
│    │ initializeGoogleApi() → gapi.client.init()               │
│    │ gapi.client.setToken({ access_token })                    │
│    │ Auto-refresh timer every 60s                              │
│    ▼                                                           │
│  App ready for Drive API calls                                 │
└─────────────────────────────────────────────────────────────────┘
```

```
┌─────────────────────────────────────────────────────────────────┐
│                   Implicit Flow (Legacy)                       │
│                                                                │
│  apiLoader.ts → loadApis()                                     │
│    │ buildAuthUrl() → response_type=token                      │
│    │ Redirect → /#access_token=...                             │
│    │ parseTokenFromFragment()                                  │
│    │ gapi.client.setToken()                                    │
│    │ storeUserSession() → cookies + localStorage               │
│    ▼                                                           │
│  NOT actively used (no refresh tokens, shorter sessions)       │
└─────────────────────────────────────────────────────────────────┘
```

### Token Storage Comparison

| Aspect | PKCE (Active) | Implicit (Legacy) |
|--------|---------------|-------------------|
| **Storage module** | `tokenStorage.ts` | `cookieUtils.ts` |
| **Storage medium** | localStorage only | Cookies + localStorage |
| **Keys** | `wordsmith_access_token`, `wordsmith_refresh_token`, `wordsmith_token_expiry` | `wordsmith_auth`, `wordsmith_email`, `wordsmith_auth_expiry` (cookies + localStorage mirror) |
| **Refresh tokens** | Yes | No |
| **Token retrieval** | `tokenStorage.getAccessToken()` | `authTokenUtils.getAccessToken()` (reads `gapi.client.getToken()`) |

### Session Lifecycle

```
1. Login
   LoginPage → PKCE code generation → Google consent → OAuth2Callback
   → code exchange → store tokens → redirect to /characters

2. Session Initialization (AuthContextProvider mount)
   hasValidSession() → setIsSignedIn(true)
   → getUserEmail() → setUserEmail()
   → initializeGoogleApi() → gapi.client.init() → gapi.client.setToken()
   → isTokenExpired(60)? → refreshSession()

3. Active Session
   Token auto-refresh: every 60s, check if expires within 5 minutes
   → refreshAccessToken(clientId, secret, refreshToken)
   → updateAccessToken() → gapi.client.setToken()

4. API Request
   Component → utility function → handleApiRequest(fn)
   → fn() success → return result
   → fn() 401/403 → silent refresh → retry fn()
   → fn() interaction_required → show AuthErrorNotification → reload

5. Sign Out
   signOut() → revokeToken(refreshToken) → clearTokens()
   → clearUserEmail() → gapi.client.setToken(null)
   → setIsSignedIn(false) → setUserEmail(null) → setIsGapiReady(false)
```

---

## Google Drive Storage Architecture

### Folder Structure

```
Google Drive (user's account)
└── WordSmith/                          ← ensureMainFolderExists()
    ├── {CharacterName}.txt             ← character JSON (text/plain)
    ├── misc/                           ← ensureMiscFolderExists()
    │   └── userPreferences             ← preferences JSON (no extension)
    ├── share/                          ← ensureShareFolderExists()
    │   └── {CharacterName}-stats.txt   ← shared stats JSON (text/plain)
    ├── party/
    │   └── {PartyName}/                ← party folder (publicly shared)
    │       └── content.json            ← party data (application/json)
    └── GameMaster/                     ← ensureGameMasterFolderExists()
        ├── people.json
        ├── linked-characters.json
        ├── {CampaignName}/
        │   └── {CampaignName}.json
        ├── combat/
        │   └── current-combat.txt
        ├── F/                          ← monster rank folders
        │   └── {MonsterName}.json
        ├── E/
        ├── D/
        ├── C/
        ├── B/
        ├── A/
        └── S/
```

### File Naming & MIME Types

| Content | File Extension | MIME Type | Why |
|---------|---------------|-----------|-----|
| Character data | `.txt` | `text/plain` | `driveFileUtils.createFileInFolder()` always creates `.txt` |
| User preferences | none | `text/plain` | Created via `createFileInFolder()` |
| Shared stats | `.txt` | `text/plain` | Created via `shareStatsUtils` |
| Party data | `.json` | `application/json` | `partyService` uses explicit JSON MIME |
| Monster data | `.json` | `application/json` | `monsterDriveUtils` uses `FormData` upload |
| Campaign data | `.json` | inferred | Created via `createFileInFolder()` |
| Combat session | `.txt` or `.json` | varies | `combatService` searches for both |
| Linked characters | `.json` | `application/json` | `linkedCharactersUtils` uses multipart upload |

### Folder ID Caching

All folder utilities use a three-tier caching strategy:

```
Tier 1: Module-level variable (fastest, per-tab)
  ↓ miss
Tier 2: localStorage (persists across page loads, shared across tabs)
  ↓ miss or stale
Tier 3: Google Drive API call (authoritative, slowest)
```

**Cached folder IDs:**
| Folder | localStorage Key | Module Variable |
|--------|-----------------|-----------------|
| WordSmith (main) | `wordsmith_main_folder_id` | N/A (uses localStorage) |
| GameMaster | `wordsmith_gamemaster_folder_id` | `gameMasterFolderPromise` (promise lock) |
| share | `wordsmith_share_folder_id` | N/A |
| combat | N/A | `cachedCombatFolderId` |
| WordSmith (in ActiveCharacter) | N/A | `wordsmithFolderIdRef` |

### Cross-Tab Locking

`ensureMainFolderExists` and `ensureGameMasterFolderExists` use localStorage-based locks to prevent concurrent folder creation across browser tabs:

```typescript
// Lock pattern:
localStorage.setItem('wordsmith_main_folder_lock', Date.now().toString());
// ... do work ...
localStorage.removeItem('wordsmith_main_folder_lock');

// Stale lock detection: lock older than 30 seconds is ignored
```

### Duplicate Folder Resolution

`ensureMainFolderExists` handles the case where multiple `WordSmith` folders exist in a user's Drive:

1. Prefers folders containing a `misc/` subfolder (indicates established usage)
2. Then prefers folders containing character files
3. Then picks the oldest folder

---

## API Request Pattern

### handleApiRequest Wrapper

All Drive operations should go through the `handleApiRequest` wrapper:

```typescript
import { handleApiRequest } from './apiRequestHandler';

// ✅ Correct — wrapped call
const result = await handleApiRequest(async () => {
  return await gapi.client.drive.files.list({ ... });
});

// ❌ Wrong — raw call bypasses error handling
const result = await gapi.client.drive.files.list({ ... });
```

The wrapper provides:
1. **Auth error detection** (401, 403, `invalid_grant`, `interaction_required`)
2. **Silent token refresh** on auth failure
3. **Automatic retry** of the original request after refresh
4. **User notification** via `AuthErrorNotification` when silent refresh fails

### File Upload Patterns

Three different upload patterns exist in the codebase:

**1. Two-step create (driveFileUtils pattern):**
```typescript
// Step 1: Create metadata
const file = await gapi.client.drive.files.create({
  resource: { name: 'file.txt', parents: [folderId] }
});
// Step 2: Upload content
await gapi.client.request({
  path: `/upload/drive/v3/files/${file.result.id}`,
  method: 'PATCH',
  params: { uploadType: 'media' },
  body: content
});
```

**2. FormData multipart (monsterDriveUtils pattern):**
```typescript
const formData = new FormData();
formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
formData.append('file', new Blob([content], { type: 'application/json' }));
await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
  method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData
});
```

**3. String multipart (linkedCharactersUtils pattern):**
```typescript
const boundary = '-------314159265358979323846';
const body = `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`;
await gapi.client.request({
  path: '/upload/drive/v3/files?uploadType=multipart',
  method: 'POST',
  headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
  body: body
});
```

### Party Sharing Model

Parties use Google Drive's sharing permissions for multiplayer:

```
Creator creates party
  → ensureFolderExists('party/{PartyName}')
  → makePartyFolderAccessible(folderId)
      → permissions.create({ role: 'writer', type: 'anyone', allowFileDiscovery: false })
      → Also sets same permission on content.json

Other players join
  → Use the folder ID as the "party ID"
  → Read/write content.json directly via Drive API
  → Anyone with the folder ID can edit (no authentication check beyond Google)

Polling
  → Party page polls getPartyData() every 10 seconds
  → JSON comparison to avoid unnecessary state updates
```

### Character Stat Sharing Model

Characters can share their stats with a GM via read-only shared files:

```
Player enables sharing
  → enableStatSharing(character)
      → Creates {Name}-stats.txt in WordSmith/share/
      → Sets permission: { role: 'reader', type: 'anyone' }
      → Returns share link (Google Drive file URL)
  
Player's character changes
  → Auto-save triggers updateSharedStats()
      → Throttled to 5-second intervals
      → Updates the shared file content
      → Renames file if character name changed

GM links character
  → addLinkedCharacter(shareLink)
      → extractFileIdFromLink(shareLink)
      → fetchSharedStats(fileId) → reads shared file
      → Stores in linked-characters.json in GameMaster/
  
GM refreshes stats
  → updateLinkedCharacterStats(linkId)
      → Re-reads shared file from Drive
      → Marks connected/disconnected status
```

---

## Environment Variables

| Variable | Purpose | Used In |
|----------|---------|---------|
| `VITE_GOOGLE_CLIENT_ID` | OAuth client ID | AuthContextProvider, LoginPage, OAuth2Callback |
| `VITE_GOOGLE_CLIENT_SECRET` | OAuth client secret | AuthContextProvider, OAuth2Callback |
| `VITE_GOOGLE_API_KEY` | Google API key for Drive | AuthContextProvider |
| `VITE_OAUTH_REDIRECT_URI` | OAuth redirect URL | OAuth2Callback (fallback: `${origin}/oauth2callback`) |

Stored in `.secrets` file (git-ignored), merged with `.env` by Vite config.

---

## Refactoring Notes

1. **Consolidate auth flows** — Remove the implicit flow code in `apiLoader.ts` and `cookieUtils.ts` since the PKCE flow is active. This eliminates ~450 lines and two redundant token storage systems.

2. **Unify token storage** — `tokenStorage.ts` and `cookieUtils.ts` both store tokens. Pick one (localStorage via `tokenStorage.ts` is simpler) and remove the other.

3. **Standardize file upload** — Three different upload patterns exist. Choose one (FormData multipart is most reliable) and use it everywhere.

4. **Standardize file naming** — Storing JSON content as `.txt` files with `text/plain` MIME type obscures intent. Use `.json` and `application/json` consistently.

5. **Abstract Drive operations** — Each service (`partyService`, `combatService`, `monsterDriveUtils`) reimplements folder-finding, file-listing, and content-saving. A shared `DriveDocument` or `DriveCollection` abstraction could eliminate significant duplication.

6. **Party security model** — Using `role: 'writer', type: 'anyone'` means anyone with the folder ID can modify party data without authentication. Consider whether this is acceptable or if a more restrictive sharing model is needed.
