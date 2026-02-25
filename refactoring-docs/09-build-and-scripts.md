# 09 — Build System, Scripts & Configuration

---

## 1. Package Manager & Scripts

**Runtime:** Node.js / npm (ESM project — `"type": "module"`)

| npm Script | Command | Purpose |
|-----------|---------|---------|
| `dev` | `vite` | Development server |
| `build` | `npm run generate-bestiary && tsc -b && vite build` | Full production build |
| `lint` | `eslint .` | ESLint check |
| `preview` | `vite preview` | Preview production build |
| `generate-bestiary` | `node scripts/generateBestiary.cjs` | Generate monster docs from JSON |
| `create-sidebars` | `node scripts/createSidebars.cjs all` | Copy sidebars to doc subdirs |
| `test` | `playwright test` | Run E2E tests |
| `test:ui` | `playwright test --ui` | Interactive test runner |
| `test:debug` | `playwright test --debug` | Debug mode tests |
| `test:report` | `playwright show-report` | View HTML test report |

### Makefile Shortcuts

| Target | Effect |
|--------|--------|
| `make start` | `npm run dev -- --host 0.0.0.0` |
| `make setup` | `npm install` |
| `make build` | `npm run build` |
| `make beasts` | `npm run generate-bestiary` |
| `make updateProd` | `git pull origin main && npm run build` |

---

## 2. Vite Configuration — `vite.config.ts`

### Secrets Loading

Vite loads environment variables from two sources, merged at build time:

1. **`.env`** — Safe to commit, contains discovery doc URLs, OAuth scopes, empty credential placeholders
2. **`.secrets`** — Git-ignored, contains actual `VITE_GOOGLE_CLIENT_ID` and `VITE_GOOGLE_API_KEY`

The config manually parses `.secrets` line-by-line, strips quotes, and merges into `process.env`. Only variables prefixed with `VITE_` are exposed to client code via `import.meta.env`.

### Environment Variables

| Variable | Source | Purpose |
|----------|--------|---------|
| `VITE_GOOGLE_CLIENT_ID` | `.secrets` | OAuth 2.0 client ID |
| `VITE_GOOGLE_API_KEY` | `.secrets` | Google API key |
| `VITE_GOOGLE_DISCOVERY_DOCS` | `.env` | Drive API discovery URL |
| `VITE_GOOGLE_SCOPES` | `.env` | OAuth scopes (drive, profile, email) |

### Server Configuration

```
Host: 0.0.0.0 (all interfaces)
Allowed hosts: 192.168.50.24.nip.io, wordsmithrpg.com, localhost
CORS: Configured for all allowed origins + credentials
```

The `nip.io` domain is required for OAuth redirect — Google doesn't allow bare IPs as redirect URIs.

### Static File Copying

`vite-plugin-static-copy` copies `src/data/` to the build output root. This makes data files accessible at runtime for the bestiary plugin and other direct fetches.

### Manual Chunk Splitting

Production builds split into optimized chunks:

| Chunk | Contents |
|-------|----------|
| `react-core` | react, react-dom |
| `react-router` | react-router-dom |
| `mui-bundle` | @mui/material, @mui/icons-material, @emotion/*, @mui/x-charts |
| `charts` | chart.js, react-chartjs-2 |
| `google` | @react-oauth/google, google-auth-library, gapi-script |
| `utils` | date-fns, uuid |

---

## 3. TypeScript Configuration

### Project References (`tsconfig.json`)

Uses composite project references:
- `tsconfig.app.json` — Application code (`src/`)
- `tsconfig.node.json` — Node-side config files

### App Config (`tsconfig.app.json`)

| Setting | Value | Note |
|---------|-------|------|
| `target` | ES2020 | Modern browser target |
| `module` | ESNext | ES module output |
| `moduleResolution` | Bundler | Vite bundler mode |
| `jsx` | react-jsx | React 17+ JSX transform |
| `strict` | true | Full strict mode |
| `noUnusedLocals` | true | Error on unused variables |
| `noUnusedParameters` | true | Error on unused params |
| `resolveJsonModule` | true | Import JSON as modules |
| `isolatedModules` | true | Required for Vite |
| `noEmit` | true | Vite handles emit |

---

## 4. ESLint Configuration — `eslint.config.js`

Flat config format (ESLint 9+):

- Extends: `@eslint/js` recommended + `typescript-eslint` recommended
- Targets: `**/*.{ts,tsx}`
- Plugins: `react-hooks` (recommended rules), `react-refresh` (export warnings)
- Ignores: `dist/`

---

## 5. Build Scripts

### Bestiary Generator — `scripts/generateBestiary.cjs`

**Runs as:** Pre-build step (`npm run build` triggers it first)

**Process:**
1. Scans `src/data/monsters/{rank}/` for all `.json` files recursively
2. Loads each monster JSON file
3. Calculates threat level using `threatCalculation.cjs` (CommonJS mirror)
4. Deduplicates by name (lower priority number wins)
5. Sorts by rank (F→S), then alphabetically
6. Generates per-monster markdown pages in `public/docs/bestiary/`
7. Generates `bestiary.md` index with links and threat levels
8. Updates sidebars for subdirectories (bestiary, combat, species)

**Output structure:**
```
public/docs/
  bestiary.md           ← Index with all monsters grouped by rank
  bestiary/
    chicken.md          ← Individual monster pages
    cow.md
    goblin.md
    ...
    _sidebar.md         ← Copy of main sidebar with bestiary entries injected
  combat/_sidebar.md    ← Copy of main sidebar
  species/_sidebar.md   ← Copy of main sidebar
```

**Monster page format:** Uses docsify `<!-- tabs:start -->` for tabbed display (Basic Info, Statistics, Attacks tabs).

**Multi-source design:** The `MONSTER_SOURCES` array supports multiple source directories with priority-based deduplication. Currently only `src/data/monsters/` is configured.

### Sidebar Creator — `scripts/createSidebars.cjs`

Copies the main sidebar (`public/docs/_sidebar.md`) to subdirectories, optionally injecting extra entries under a named section.

**Usage:**
- `node scripts/createSidebars.cjs all` — Create for all known subdirs (combat, species)
- `node scripts/createSidebars.cjs bestiary` — Create for a specific subdir
- Called by `generateBestiary.cjs` internally for bestiary sidebar

### Legacy Script — `scripts/generateBestiary.js`

ESM version of the bestiary generator. Not referenced by any npm script — the `.cjs` version is the active one.

---

## 6. Docsify Documentation System

**Serves from:** `public/docs/`  
**Entry point:** `public/docs/index.html`  
**Theme:** Custom dark theme (`dark-theme.css`, `custom-fixes.css`)

### Key Files

| File | Purpose |
|------|---------|
| `index.html` | Docsify config (plugins, theme, search) |
| `_sidebar.md` | Main navigation sidebar |
| `README.md` | Landing page |
| `bestiary-plugin.js` | Dynamic bestiary page loader |
| `icons.js` | Icon injection for stat displays |

### Bestiary Plugin (`bestiary-plugin.js`)

Custom docsify plugin that dynamically loads monster markdown when navigating to bestiary pages. Intercepts route changes and fetches monster files from the `bestiary/` directory.

### Documentation Topics

| File | Content |
|------|---------|
| `characterCreation.md` | Character creation guide |
| `combat.md` | Combat system rules |
| `combat-reference.md` | Quick combat reference |
| `currency.md` | Currency/economy guide |
| `levelUp.md` | Leveling progression |
| `magic.md` | Magic system |
| `progression.md` | Character progression |
| `rolls.md` | Dice rolling rules |
| `stats.md` | Stat explanations |
| `words.md` | Word/magic system |
| `adventurersGuild.md` | Adventurers Guild lore |

---

## 7. Playwright E2E Tests

**Config:** `playwright.config.ts`  
**Test directory:** `tests/e2e/`  
**Base URL:** `http://192.168.50.24.nip.io:5173`

### Configuration

| Setting | Value |
|---------|-------|
| Parallel | Disabled (`fullyParallel: false`, `workers: 1`) |
| Browser | Chromium only |
| Retries | 0 (local), 2 (CI) |
| Traces | On first retry |
| Screenshots | On failure |
| Video | Retain on failure |
| Server timeout | 120s |

### Test Server

Playwright starts the dev server automatically via `make start`. Reuses existing server when not on CI.

### Credentials

Tests require `tests/e2e/test-credentials.json` (git-ignored) with actual Google account credentials for OAuth flow testing. Example template at `test-credentials.example.json`.

---

## 8. Other Configuration Files

| File | Purpose |
|------|---------|
| `.env` | Non-sensitive env vars (discovery docs URL, scopes) |
| `.secrets` | Sensitive credentials (git-ignored) |
| `.secrets.example` | Template for `.secrets` file |
| `index.html` | Vite entry point, loads `src/main.tsx` |
| `setup.sh` | Initial dependency installation (manual, outdated) |

---

## Refactoring Notes

1. **`setup.sh` is outdated** — Installs individual packages that are already in `package.json`. Should just run `npm install` or be removed entirely.

2. **Dual bestiary scripts** — `generateBestiary.js` (ESM) and `generateBestiary.cjs` (CJS) both exist. Only `.cjs` is used. Remove the `.js` version.

3. **`threatCalculation.ts` / `.cjs` sync issue** — The CJS version used by the build script must be manually kept in sync with the TS version used at runtime. Consider generating one from the other, or using a build step to compile the TS to CJS.

4. **No unit test framework** — Only E2E tests exist via Playwright. Pure logic modules (combatEngine, threatCalculation, characterService) are ideal candidates for unit tests (Vitest integrates naturally with Vite).

5. **Static copy of `src/data/`** — `vite-plugin-static-copy` copies all data files to the build output. This means the same data is in both the JS bundle (via imports) and as static files. Consider whether both are needed.
