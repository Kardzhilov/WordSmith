# WordSmith — Architecture Overview

## What is WordSmith?

WordSmith is a browser-based RPG character management platform built with React + TypeScript + Vite. It uses Google Drive as its sole data storage backend — there is **no server-side database**. All user data lives in the user's own Google Drive under a `WordSmith/` folder structure.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript 5.9 |
| Build | Vite 7 |
| UI Library | Material UI (MUI) v7 |
| Auth | Google OAuth 2.0 (Implicit flow + PKCE) |
| Storage | Google Drive API v3 |
| Routing | React Router v7 |
| Charts | Chart.js + react-chartjs-2, MUI X Charts |
| Markdown | react-markdown + remark-gfm |
| Testing | Playwright (E2E) |
| Docs | Docsify (runtime-generated from `public/docs/`) |
| Icons | react-icons |

## Application Entry Points

```
index.html          → Loads /src/main.tsx + Google API script
src/main.tsx        → React root render (StrictMode)
src/App.tsx         → Router + Context providers + Route definitions
```

## Route Map

| Route | Component | Auth Required | Description |
|-------|-----------|---------------|-------------|
| `/` | `HomePage` | No | Landing page |
| `/login` | `LoginPage` | No | OAuth login + redirect handler |
| `/oauth2callback` | `OAuth2Callback` | No | PKCE token exchange |
| `/rules/*` | `RulesPage` | No | Docsify documentation viewer |
| `/characters` | `CharactersPage` | Yes | Character management (default) |
| `/characters/party` | `CharactersPage` | Yes | Character page with Party tab pre-selected |
| `/game-master` | `GameMasterPage` | Yes | GM tools (bestiary, combat, notes, people) |
| `/attributions` | `AttributionsPage` | No | Credits/license info |
| `/privacy` | `PrivacyPolicy` | No | Privacy policy |
| `/tos` | `TermsOfService` | No | Terms of service |

## Context Provider Tree

The app wraps all routes in a nested context provider tree:

```
AuthContextProvider          ← OAuth state, token management, auto-refresh
  └── UserPreferencesProvider  ← Theme, sidebar position, font size
    └── ActiveCharacterProvider  ← Selected character, auto-save, file management
      └── PartyProvider          ← Active party data, member management
        └── CacheProvider        ← Generic data caching layer
          └── Router             ← React Router
            └── NavBar + Routes
```

## Google Drive Folder Structure

```
Google Drive Root/
└── WordSmith/                           ← Main folder (cached in localStorage)
    ├── {CharacterName}.txt              ← Character JSON files
    ├── misc/                            ← User preferences, metadata
    ├── share/                           ← Shared stats files (read-only links)
    ├── party/                           ← Party folders
    │   └── {PartyName}/
    │       └── content.json             ← Party data (publicly writable)
    └── GameMaster/                      ← GM data folder
        ├── {CampaignName}/
        │   └── {CampaignName}.json      ← Campaign/session notes
        ├── people.json                  ← NPCs and GM parties data
        ├── linked-characters.json       ← Linked player character references
        ├── combat/
        │   └── current-combat.txt       ← Active combat session
        └── {Rank}/                      ← Custom monsters by rank (F-S)
            └── {MonsterName}.json
```

## Key Architectural Patterns

### 1. API Request Wrapper
All Google Drive operations go through `handleApiRequest()` which provides:
- Automatic token refresh on 401/403 errors
- Silent refresh attempt before prompting user
- `AuthErrorNotification` dialog for interactive re-auth

### 2. Folder ID Caching
Folder IDs are cached in `localStorage` to avoid repeated Drive API lookups:
- `wordsmith_main_folder_id` — Root WordSmith folder
- `wordsmith_gamemaster_folder_id` — GameMaster folder
- `wordsmith_share_folder_id` — Share folder

### 3. Concurrent Operation Prevention
Promise locks prevent duplicate folder creation from race conditions:
- `ensureMainFolderExists()` uses `FOLDER_CREATION_LOCK_KEY`
- `ensureGameMasterFolderExists()` uses a module-level `gameMasterFolderPromise`
- `getCombatFolderId()` uses `folderCreationPromise`

### 4. Auto-Save with Hydration Protection
Character changes auto-save to Drive, but loading a character from Drive must not trigger a save-back:
- `wasJustLoadedRef` flag prevents save during hydration
- Debounced save with configurable delay

### 5. Lazy Loading
All page-level components use `React.lazy()` with a shared `LazyLoadFallback` component.

### 6. Data Caching Hook
`useCachedData<T>()` provides a generic caching layer with:
- Configurable cache duration
- Stale-while-revalidate pattern
- Background refresh for stale data
- Manual invalidation

## File Organization

```
src/
├── App.tsx                              ← App root, routing, context tree
├── main.tsx                             ← React DOM entry
├── components/
│   ├── {PageName}.tsx                   ← Top-level page components
│   ├── CharacterComponents/             ← Character page sub-components
│   │   ├── SubPage{Name}.tsx            ← Tab content components
│   │   ├── Inventory/                   ← Inventory sub-components
│   │   └── SpecialCombatAbilities/      ← Ability system components
│   ├── GameMasterComponents/            ← GM page sub-components
│   │   └── InitiativeTracker/           ← Combat tracker components + hooks
│   ├── PartyComponents/                 ← Party page sub-components
│   ├── common/                          ← Shared UI components
│   ├── contexts/                        ← Context providers (component-level)
│   └── styles/                          ← CSS modules
├── contexts/                            ← Context providers (app-level)
├── data/                                ← Static JSON data files
│   ├── monsters/{Rank}/                 ← Monster definitions
│   ├── combat/                          ← Combat rules data
│   └── generation/                      ← Monster generation tables
├── hooks/                               ← Custom React hooks
├── logic/utils/                         ← Business logic & Drive utilities
├── services/                            ← Service layer (character, combat, monster, party)
├── types/                               ← TypeScript type definitions
└── utils/                               ← General helper utilities
```

## Build Pipeline

```bash
npm run dev              # Vite dev server (HMR)
npm run build            # generate-bestiary → tsc → vite build
npm run generate-bestiary  # JSON monsters → Markdown docs
npm run create-sidebars  # Auto-generate docsify sidebar files
npm test                 # Playwright E2E tests
```
