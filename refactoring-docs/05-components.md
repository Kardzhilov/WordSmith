# 05 — Components

> **Total**: ~98 files, ~25,700 lines across `src/components/` and `src/contexts/`

---

## Table of Contents

1. [Root-Level Page Components](#root-level-page-components) (11 files)
2. [common/](#common-directory) (9 files)
3. [CharacterComponents/](#charactercomponents-directory) (~25 root files)
4. [CharacterComponents/Inventory/](#charactercomponentsinventory) (8 files)
5. [CharacterComponents/SpecialCombatAbilities/](#charactercomponentsspecialcombatabilities) (8 files)
6. [GameMasterComponents/](#gamemastercomponents-directory) (13 files)
7. [GameMasterComponents/InitiativeTracker/](#gamemastercomponentsinitiativetracker) (8 files)
8. [PartyComponents/](#partycomponents-directory) (7 files)
9. [contexts/ (inside components/)](#contextscomponents) (4 files)
10. [contexts/ (top-level src/)](#contextstop-level) (2 files)

---

## Root-Level Page Components

### `HomePage.tsx` (124 lines)
- **Purpose**: Landing page with hero section, license info (CC BY-NC-SA 4.0), and navigation links.
- **Props/Context**: None.
- **Children**: `NavBar`.
- **Key Logic**: Static content. Links to rules, characters, attributions, privacy policy, ToS.

### `LoginPage.tsx` (247 lines)
- **Purpose**: Google OAuth login page using PKCE flow.
- **Props/Context**: `AuthContext` (`isSignedIn`).
- **Children**: `CookieConsent` dialog.
- **Key Logic**: Generates PKCE code verifier/challenge, stores in `sessionStorage`, redirects to Google OAuth consent screen. Shows `CookieConsent` before login. Redirects to `/characters` if already signed in.

### `OAuth2Callback.tsx` (192 lines)
- **Purpose**: Handles OAuth redirect, exchanges authorization code for tokens.
- **Props/Context**: `AuthContext` (`setIsSignedIn`, `setUserEmail`).
- **Children**: `LoadingScreen`.
- **Key Logic**: Parses URL `?code=` parameter, exchanges code for tokens via PKCE, stores tokens in `localStorage`, fetches user email from Google userinfo API, redirects to `/characters`. Uses `hasProcessedRef` to prevent double-processing in StrictMode.

### `CharactersPage.tsx` (471 lines)
- **Purpose**: Main character management page with sub-page navigation.
- **Props/Context**: `ActiveCharacterContext`, `AuthContext`. Props: `subpage?: string`.
- **Children**: `SideBar`, `CharacterNameBar`, `PassTimeModal`. Lazy-loads 6 sub-pages: `SubPageCharacter`, `SubPageInventory`, `SubPageNotes`, `SubPageCombat`, `SubPageSkills`, `IncreaseStatsSection`.
- **Key Logic**: Manages `activePage` state, species selection flow (species must be set before accessing pages), word array adjustment on species change, equipment status change handlers for shield/armor. Calculates `finalStats` via `calculateFinalStats()`. Handles navigation via URL params and icon sidebar.

### `GameMasterPage.tsx` (106 lines)
- **Purpose**: Tab-based GM tools page.
- **Props/Context**: `AuthContext` (`isSignedIn`).
- **Children**: `NavBar`, 4 tab panels: `BestiarySubPage`, `NotesSubPage`, `PeopleSubPage`, `CombatSubPage`.
- **Key Logic**: Creates GameMaster folder in Google Drive on mount via `ensureGameMasterFolderExists()`. Uses MUI Tab component.

### `PartyPage.tsx` (336 lines)
- **Purpose**: Party management page for creating/joining/managing parties.
- **Props/Context**: `PartyContext`, `AuthContext`, `ActiveCharacterContext`.
- **Children**: `NavBar`, `CreatePartyForm`, `JoinPartyForm`, `PartyQuests`, `PartyLoot`, `PartyNotes`, `MorePartyOptions`, `PartyMembers`.
- **Key Logic**: 4 tabs when in a party (Quests, Loot, Notes, More). Shows create/join forms when no party. Calls `setIsPartyPageActive(true/false)` on mount/unmount to control party polling. Handles party creation and join via PartyContext.

### `RulesPage.tsx` (91 lines)
- **Purpose**: Embeds Docsify documentation site in an iframe.
- **Props/Context**: `UserPreferencesContext` (theme).
- **Children**: `NavBar`, `<iframe>`.
- **Key Logic**: Syncs theme from UserPreferencesContext to iframe via `postMessage`. Listens for iframe load events to apply theme.

### `AttributionsPage.tsx` (165 lines)
- **Purpose**: Static page listing third-party attributions and credits.
- **Props/Context**: None.
- **Children**: `NavBar`.
- **Key Logic**: Static content only.

### `PrivacyPolicy.tsx` (282 lines)
- **Purpose**: Privacy policy page.
- **Props/Context**: None.
- **Children**: `NavBar`.
- **Key Logic**: Static content. Details data storage (Google Drive only, zero server-side), OAuth tokens in localStorage, Google API compliance.

### `TermsOfService.tsx` (417 lines)
- **Purpose**: Terms of service page.
- **Props/Context**: None.
- **Children**: `NavBar`.
- **Key Logic**: Static content covering service description, Google Drive integration, party sharing security.

### `UserPreferencesModal.tsx` (210 lines)
- **Purpose**: Modal for user preferences (theme, font size, sidebar position).
- **Props/Context**: `UserPreferencesContext`. Props: `open: boolean`, `setOpen: (open: boolean) => void`.
- **Children**: MUI Dialog with select inputs.
- **Key Logic**: Three settings: theme (light/dark), fontSize (small/medium/large), sidebarPosition (left/right). Calls `savePreferences()` on save, `resetPreferences()` on reset.

---

## common/ Directory

### `NavBar.tsx` (192 lines)
- **Purpose**: Top app bar with navigation and user actions.
- **Props/Context**: `AuthContext` (`isSignedIn`, `signOut`), `ActiveCharacterContext` (`setCharacterToDefault`).
- **Children**: `CharacterFileSelector`, `UserPreferencesModal`, `DebugModal`.
- **Key Logic**: Hamburger menu with: New Character, Load Character, User Preferences, Logout, Debug (localhost only). Navigation links to Home, Characters, GM, Party, Rules.

### `AuthErrorNotification.tsx` (182 lines)
- **Purpose**: Global auth error notification with retry button.
- **Props/Context**: None (uses exported functions for global state).
- **Children**: MUI Snackbar/Dialog.
- **Key Logic**: Exports `triggerAuthError()` and `setGlobalRefreshHandler()` for use anywhere in the app. Shows error message with refresh button on auth failures.

### `CookieConsent.tsx` (123 lines)
- **Purpose**: EU cookie consent dialog.
- **Props/Context**: Props: `onAccept: () => void`, `onDecline: () => void`.
- **Children**: MUI Dialog.
- **Key Logic**: Standard cookie consent with accept/decline buttons.

### `LoadingScreen.tsx` (84 lines)
- **Purpose**: Full-screen loading overlay.
- **Props/Context**: Props: `message?: string`.
- **Children**: MUI CircularProgress.
- **Key Logic**: Centered overlay with spinner and optional message text.

### `ErrorBoundary.tsx` (42 lines)
- **Purpose**: React error boundary for catching render errors.
- **Props/Context**: Props: `children: ReactNode`.
- **Children**: Error fallback UI or children.
- **Key Logic**: Class component. Catches errors in child tree, displays fallback.

### `DebugModal.tsx` (36 lines)
- **Purpose**: Placeholder debug dialog (localhost only).
- **Props/Context**: Props: `open: boolean`, `setOpen: (open: boolean) => void`.
- **Children**: MUI Dialog.
- **Key Logic**: Empty debug modal, only accessible on localhost.

### `ProtectedRoute.tsx` (32 lines)
- **Purpose**: Route guard for authenticated routes.
- **Props/Context**: `AuthContext` (`isSignedIn`). Props: `element: React.ReactElement`.
- **Children**: Passed element or `Navigate` redirect.
- **Key Logic**: Redirects to `/login` if not signed in, otherwise renders the element.

### `LazyLoadFallback.tsx` (8 lines)
- **Purpose**: Fallback for React.lazy Suspense boundaries.
- **Props/Context**: None.
- **Children**: `LoadingScreen`.
- **Key Logic**: Wraps `LoadingScreen` with "Loading..." message.

### `StoneColorCircle.tsx` (41 lines)
- **Purpose**: Renders a colored circle for channeling stone display.
- **Props/Context**: Props: `color: string`, `size?: number`, `style?: CSSProperties`.
- **Children**: None.
- **Key Logic**: SVG circle with color fill and border.

---

## CharacterComponents/ Directory

### `SideBar.tsx` (647 lines)
- **Purpose**: Fixed sidebar with page navigation and character settings.
- **Props/Context**: `ActiveCharacterContext`, `UserPreferencesContext` (sidebarPosition).
- **Children**: `ShareStatsModal`, `CharacterModifiersBase`, `CharacterModifiersWords`, `CharacterModifiersGrowth`, `CharacterModifiersOther`.
- **Key Logic**: Icon buttons for navigating between Character, Inventory, Notes, Combat, Skills pages. Settings menu with: Save, Modify Values (4 accordion sections for modifiers), Share Stats, Delete Character. De-level modal. Auto-collapses on small mobile screens.

### `CharacterNameBar.tsx` (223 lines)
- **Purpose**: Displays and allows editing of character name and species.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: TextField, species Select.
- **Key Logic**: Lock/edit toggle for name. Auto-locks name after 30-second debounce. Species selection from `speciesStartStats.json`. Species can only be set once (disabled after selection).

### `SubPageCharacter.tsx` (570 lines)
- **Purpose**: Main character overview page.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `CharacterStats`, `CharacterWords`, `StatusBar`, MUI `RadarChart` (in modal).
- **Key Logic**: XP progress bar (clickable for XP modal with level-up preview), Growth button (pulses when growth > 0, opens `IncreaseStatsSection`), Radar Chart modal (MUI X RadarChart visualizing stats), Pass Time button, Interjections section. Uses `leveling.json` for level thresholds.

### `SubPageInventory.tsx` (495 lines)
- **Purpose**: Character inventory management.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `ChannelingStoneSection`, `CurrencySection`, `InventoryList`, `CurrencyModal`.
- **Key Logic**: Debounced auto-save. Manages items and creatures arrays. Item reordering, multi-delete mode, currency transactions with exchange rates.

### `SubPageNotes.tsx` (146 lines)
- **Purpose**: Character notes editor (Appearance, Backstory, Other).
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: MUI Accordion, TextField, ReactMarkdown.
- **Key Logic**: Three accordion sections. Toggle between edit (TextField) and read (ReactMarkdown) modes. 2-second debounced save.

### `SubPageCombat.tsx` (180 lines)
- **Purpose**: Combat management page with action tracking.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `CharacterStats`, `CharacterFreeActions`, `CharacterBasicActions`, `CharacterSpecialCombatAbilities`, `CharacterVitalityCheck`.
- **Key Logic**: Action tracking based on stamina from `actionCount.json`. Temp defense modifiers. Turn management (start/end). Shows `CharacterVitalityCheck` when health ≤ 0.

### `SubPageSkills.tsx` (390 lines)
- **Purpose**: Skills management (inherited + learned).
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `AddLearnedSkillModal`, `EditLearnedSkillModal`, `ConfirmDeleteSkillModal`.
- **Key Logic**: Inherited skills (from species data, read-only). Learned skills (user-created, CRUD). Drag-and-drop reordering with mouse and touch support.

### `CharacterStats.tsx` (345 lines)
- **Purpose**: Health/Stamina status bars with controls.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `StatusBar`.
- **Key Logic**: Heal/damage buttons for health, spend/gain for stamina. Catch Breath and Continue Breath stamina recovery. Defense, Regen, Speed display with animated stat changes. Shows shield icon when equipped.

### `CharacterFileSelector.tsx` (131 lines)
- **Purpose**: Modal for loading saved characters from Google Drive.
- **Props/Context**: `ActiveCharacterContext`, `AuthContext`. Props: `open: boolean`, `setOpen`.
- **Children**: MUI Dialog with file list.
- **Key Logic**: Fetches files on open, filters non-character files (e.g., `userPreferences`). Click to load character.

### `IncreaseStatsSection.tsx` (338 lines)
- **Purpose**: Growth point spending interface.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: MUI Table, confirmation Dialog.
- **Key Logic**: Table of stats with +/- buttons showing current → projected values. Growth point costs per stat from species data. Confirmation modal before applying changes.

### `CharacterBasicActions.tsx` (258 lines)
- **Purpose**: Standard combat actions.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `CharacterProficientWeapon`, action accordions.
- **Key Logic**: Displays Catch Breath, Continued Catch Breath, Defend, Moving, standard attacks from `standardActions.json`, and proficient weapon attacks.

### `CharacterFreeActions.tsx` (63 lines)
- **Purpose**: Free combat actions display.
- **Props/Context**: None (receives data via props from `SubPageCombat`).
- **Children**: Action list.
- **Key Logic**: Displays free actions from `standardActions.json`. Walking uses half speed.

### `CharacterVitalityCheck.tsx` (177 lines)
- **Purpose**: Vitality tracker for downed characters.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: Circle indicators, "You Died" modal.
- **Key Logic**: 10-circle vitality tracker. 3 passes = revive to 1 HP. 10 fails = "You Died" modal with hidden reset button.

### `CharacterWords.tsx` (172 lines)
- **Purpose**: Word text fields for magic system.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: `ChannelingStoneIcon`, TextField array.
- **Key Logic**: Word fields disabled without channeling stone. Grid layout responsive to mobile.

### `CharacterProficientWeapon.tsx` (160 lines)
- **Purpose**: Proficient weapon management.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: MUI Autocomplete.
- **Key Logic**: Select from `basicWeapons.json` (Melee/Ranged categories) or add custom weapons. Autocomplete search.

### `ShareStatsModal.tsx` (211 lines)
- **Purpose**: Enable/disable stat sharing via Google Drive.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: MUI Dialog.
- **Key Logic**: Toggle sharing on/off. Generates shareable link for GM. Uses `enableStatSharing`, `disableStatSharing`, `getShareLink` utilities.

### `PassTimeModal.tsx` (120 lines)
- **Purpose**: Rest/heal over multiple days modal.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: MUI Dialog with selects and number input.
- **Key Logic**: Select rest type and medicine from `resting.json`. Calculates healing: `regenerationRate × restMultiplier × medicineMultiplier × days`. Increments character age.

### `StatusBar.tsx` (72 lines)
- **Purpose**: Health/Stamina progress bar component.
- **Props/Context**: Props: value, max, color type.
- **Children**: MUI LinearProgress.
- **Key Logic**: Color gradient (green→red for health, yellow→red for stamina). Shows current/max text overlay.

### `ChannelingStoneIcon.tsx` (89 lines)
- **Purpose**: Gem icon for channeling stone display.
- **Props/Context**: Props: stone color/type.
- **Children**: SVG icon.
- **Key Logic**: Color-specific styling with contrast background circle.

### `ChannelingStoneSection.tsx` (80 lines)
- **Purpose**: Stone selection dropdown.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: Select dropdown, `ChannelingStoneIcon`.
- **Key Logic**: Options from `channelingStones.json`. Level-gated availability (`character.level >= stone.minLevel`). Shows modifier info.

### `CharacterModifiersBase.tsx` (66 lines)
- **Purpose**: Base stat modifier inputs.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: Number TextFields.
- **Key Logic**: Modifier inputs for maxHealth, maxStamina, defense, regenerationRate, speed. Auto-adjusts words array if `wordsNum` changes.

### `CharacterModifiersWords.tsx` (62 lines)
- **Purpose**: Words modifier input.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: Number TextField.
- **Key Logic**: Modifier input for `wordsNum` with word array length adjustment.

### `CharacterModifiersGrowth.tsx` (118 lines)
- **Purpose**: Growth stat modifier inputs.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: Number TextFields.
- **Key Logic**: Inputs for: bonus growth, growth gain per level, per-stat cost and amount modifiers for each stat.

### `CharacterModifiersOther.tsx` (53 lines)
- **Purpose**: Other modifier inputs.
- **Props/Context**: `ActiveCharacterContext`.
- **Children**: Number TextField.
- **Key Logic**: Modifier input for `numSpecialAbilities`.

### `CurrencySection.tsx` (38 lines)
- **Purpose**: Currency display component (root-level version).
- **Props/Context**: Props: character data, currency callback.
- **Children**: Typography, icon.
- **Key Logic**: Displays credits and exchange values from `currencies.json`.

### `CurrencyModal.tsx` (118 lines)
- **Purpose**: Currency transaction modal (root-level version).
- **Props/Context**: Props: isOpen, transaction data, callbacks.
- **Children**: MUI Dialog with form.
- **Key Logic**: Add/Spend transactions. Currency type selection from `currencies.json`. Exchange rate calculation display.

### `InventoryList.tsx` (182 lines)
- **Purpose**: Basic item list (root-level version).
- **Props/Context**: Props: inventory data, callbacks.
- **Children**: Accordion items.
- **Key Logic**: Accordion expand for each item. Multi-delete mode. Weight tracking.

### `AddLearnedSkillModal.tsx` (99 lines)
- **Purpose**: Modal for adding a new learned skill.
- **Props/Context**: Props: open, callbacks.
- **Children**: MUI Dialog with TextField inputs.
- **Key Logic**: Form with name + description fields.

### `EditLearnedSkillModal.tsx` (112 lines)
- **Purpose**: Modal for editing an existing learned skill.
- **Props/Context**: Props: open, skill data, callbacks.
- **Children**: MUI Dialog with TextField inputs.
- **Key Logic**: Pre-filled form with name + description.

### `ConfirmDeleteSkillModal.tsx` (45 lines)
- **Purpose**: Confirmation dialog for skill deletion.
- **Props/Context**: Props: open, skill name, callbacks.
- **Children**: MUI Dialog.
- **Key Logic**: Simple confirm/cancel dialog.

---

## CharacterComponents/Inventory/

### `InventoryList.tsx` (615 lines)
- **Purpose**: Full inventory management with Gear/Creatures tabs.
- **Props/Context**: Props: character, inventory, creatures, expanded, selectedItems, multiDeleteMode, isModalOpen, itemsToDelete, + many callbacks.
- **Children**: `WeaponStatsEditor`, `ArmorStatsEditor`, `ShieldStatsEditor`, `CreaturesList`.
- **Key Logic**: Drag-and-drop reordering (mouse + touch, locks body scroll during drag). Item accordion with name, count, carrying/worn status. Charges with Use button. Expiry tracking (color-coded warnings: green > 5 days, yellow 2-5, red < 2). Equipment type toggles (weapon/armor/shield with large icon checkboxes). Delete confirmation modal.

### `CreaturesList.tsx` (284 lines)
- **Purpose**: Creature inventory management list.
- **Props/Context**: Props: creatures, expanded, selectedCreatures, multiDeleteMode, draggedCreature/setDraggedCreature, + callbacks.
- **Children**: Accordion items.
- **Key Logic**: Accordion expand per creature. Drag-and-drop reordering (mouse + touch). Multi-delete mode. Each creature has name, description, count fields. Delete confirmation modal.

### `CurrencySection.tsx` (40 lines)
- **Purpose**: Currency display (inventory-specific version).
- **Props/Context**: Props: character, onManageCurrency.
- **Children**: Typography, RiBankFill icon.
- **Key Logic**: Displays base currency (credits) and exchange values from `currencies.json`.

### `CurrencyModal.tsx` (118 lines)
- **Purpose**: Currency transaction modal (inventory-specific version).
- **Props/Context**: Props: isOpen, onClose, onConfirmTransaction, currencyAmount, transactionType, selectedCurrency, + setters.
- **Children**: MUI Dialog with form.
- **Key Logic**: Add/Spend currency transactions. Currency type selection. Exchange rate calculation display.

### `ChannelingStoneSection.tsx` (85 lines)
- **Purpose**: Stone selection dropdown (inventory-specific version).
- **Props/Context**: Props: character, onStoneChange.
- **Children**: Select dropdown, `ChannelingStoneIcon`.
- **Key Logic**: Level-gated availability (`character.level >= stone.minLevel`). Shows modifier info.

### `ArmorStatsEditor.tsx` (135 lines)
- **Purpose**: Armor stats editor for equipped armor items.
- **Props/Context**: Props: `armorStats?`, `onArmorStatsChange`.
- **Children**: MUI Autocomplete, TextFields, Select.
- **Key Logic**: Autocomplete search from `basicArmor.json` (Light/Medium/Heavy categories). Custom inputs for defense bonus, armor type, max existing defense (`*` for unlimited), description.

### `ShieldStatsEditor.tsx` (95 lines)
- **Purpose**: Shield stats editor for equipped shield items.
- **Props/Context**: Props: `shieldStats?`, `onShieldStatsChange`.
- **Children**: MUI Autocomplete, TextFields.
- **Key Logic**: Autocomplete search from `basicShields.json` (Light/Medium/Heavy). Custom inputs for defense bonus and description.

### `WeaponStatsEditor.tsx` (102 lines)
- **Purpose**: Weapon stats editor for equipped weapon items.
- **Props/Context**: Props: `weaponStats?`, `onWeaponStatsChange`.
- **Children**: MUI Autocomplete, TextFields.
- **Key Logic**: Autocomplete search from `basicWeapons.json` (Melee/Ranged). Custom inputs for hit modifier, damage string, description.

---

## CharacterComponents/SpecialCombatAbilities/

### `index.ts` (14 lines)
- **Purpose**: Barrel file for the SpecialCombatAbilities module.
- **Exports**: Default: `CharacterSpecialCombatAbilities`. Named: `AbilityList`, `AbilityCard`, `AbilityModal`, `OptionsList`, all `abilityUtils`.

### `Main.tsx` (584 lines)
- **Purpose**: Main special combat abilities accordion container.
- **Props/Context**: Props: character, setCharacter, actions, spentActions, setSpentActions, usedNonFreeAction, setUsedNonFreeAction.
- **Children**: `AbilityList`, `AbilityModal`, confirmation Dialogs.
- **Key Logic**: Requires channeling stone. Ability CRUD (create/edit/delete/use). Favored ability system (one ability can be "favored" with range options). Stone modifier affects stamina cost (Black stone: 50% reduction, others: flat reduction). Max abilities = `character.level + modifiers.numSpecialAbilities`. Combat integration: deducts stamina, spends actions, marks non-free action used. Drag-and-drop reorder.

### `AbilityCard.tsx` (660 lines)
- **Purpose**: Individual ability card component.
- **Props/Context**: Props: ability, isExpanded, availableActions, characterStamina, characterLevel, isDragging, isDragOver, + many callbacks and feature flags.
- **Children**: Icon buttons, Chips, stat displays.
- **Key Logic**: Two-row design. Row 1: drag handle, name (with category icon + movement range), favored star badge, Use/Edit/Delete buttons. Row 2: hit modifier, cost, category chips. Expanded section: description, favored UI, components list (color-coded by category), words, stats grid. Hit modifier formula: `(characterLevel - modifiedCost) * 3`.

### `AbilityList.tsx` (219 lines)
- **Purpose**: List wrapper for AbilityCard components.
- **Props/Context**: Props: abilities, availableActions, characterStamina, characterLevel, + callbacks, stoneModifier, feature flags.
- **Children**: `AbilityCard` components.
- **Key Logic**: Expansion state management. Drag-and-drop reordering (mouse + touch with body scroll lock). Keyboard navigation (ArrowUp/ArrowDown).

### `AbilityModal.tsx` (973 lines)
- **Purpose**: Modal for creating/editing abilities.
- **Props/Context**: Props: open, ability, onClose, onSave, isEditing, characterWords, hasFavoredAbilityFeature.
- **Children**: MUI Dialog with multi-section form.
- **Key Logic**: Sections: Basic Info (name, description), Words (chip selection), Primary Category (damage/effect/movement), Components (tabbed by category with subType grouping, checkbox selection, auto-selects zero-cost components on first category change, exclusive component handling), Favored Settings, Summary. Cost: primary=base, secondary=2×(min 1), tertiary=3×(min 2).

### `OptionsList.tsx` (97 lines)
- **Purpose**: Displays ability options with cost and modifier chips.
- **Props/Context**: Props: `optionIds: string[]`.
- **Children**: Chip displays.
- **Key Logic**: Uses `getAbilityOptionById` from abilityUtils. Shows cost, toHitModifier, damageModifier.

### `utils/abilityUtils.ts` (567 lines)
- **Purpose**: Core utility functions for the ability system.
- **Key Functions**:
  - `calculateMaxSpecialAbilities(level, modifiers)` — level + modifiers
  - `generateAbilitySummary(ability)` — text summary
  - `getCategoryClassification(primary, category)` — primary/secondary/tertiary
  - `calculateAbilityTotalCost(ability)` — with classification multipliers, min cost 1
  - `getHitModifier(level, cost)` — `(level - cost) * 3`
  - `createEmptyAbility()` — uses `uuidv4()`
  - `getRangeOptionsForCategory(category)` — movement range options
- **Data Sources**: `damageAbilities.json`, `effectAbilities.json`, `movementAbilities.json`.

### `utils/formatUtils.ts` (61 lines)
- **Purpose**: Formatting utilities for ability display.
- **Key Functions**: `formatToHit` (+/-value), `formatDamage` (base + modifier), `formatCost` (X stamina), `formatList` (comma-separated with "and"), `toPercentChance`.

---

## GameMasterComponents/ Directory

### `BestiarySubPage.tsx` (239 lines)
- **Purpose**: Two-panel bestiary layout (sidebar + detail/form).
- **Props/Context**: Uses `useCachedData` hook for monster loading (10min cache).
- **Children**: `MonsterSidebar`, `MonsterDetail`, `MonsterForm`.
- **Key Logic**: States: `selectedMonster`, `viewMode` ('detail'|'create'|'edit'). Handles monster select, create, edit, copy (saves copy to Drive), save, delete.

### `NotesSubPage.tsx` (573 lines)
- **Purpose**: Campaign session notes management.
- **Props/Context**: Uses `useCachedData` for campaigns (5min cache).
- **Children**: Campaign cards, session editor.
- **Key Logic**: Campaign CRUD with Google Drive persistence. Current session notes with 1s debounced save. End Session archives notes. Previous sessions in collapsible cards with edit mode. Delete campaign confirmation. Uses `campaignUtils` for logic.

### `PeopleSubPage.tsx` (1,326 lines)
- **Purpose**: NPC and GM Party management with two tabs: NPCs and Parties.
- **Props/Context**: Uses `useCachedData` (5min cache), `loadPeopleFromDrive`, uuid.
- **Children**: NPC cards, Party cards, NPC Dialog, Party Dialog, Member Dialog, View Member Dialog.
- **Key Logic**:
  - **NPCs tab**: CRUD operations, random NPC generation with location/gender selection, search and sort (alphabetical, country, lastCreated). NPC fields: name, species (8 options), location (5 cities), occupation, description, personality, appearance, notes, tags.
  - **Parties tab**: CRUD, member management (add/edit/delete members), member share-link validation (`linkedCharactersUtils`), view member details with stat refresh from shared Drive files. Member fields: characterName, playerName, species, level, role, notes, shareLink.
  - Debounced save (1s). Types: `NPC`, `Party`, `PeopleData`, `LOCATION_DATA`.

### `CombatSubPage.tsx` (213 lines)
- **Purpose**: Combat management coordinator (two-panel layout).
- **Props/Context**: `PartyContext` (for refreshing party data).
- **Children**: `InitiativeTracker`, `BatchMonsterSelectionDialog`, `PartyMemberSelectionDialog`, `ParticipantDetailView`.
- **Key Logic**: Left panel: initiative tracker. Right panel: participant detail view. Manages monster/member dialog open state. Participant selection (manual vs auto-focus on current turn). Refreshes party data on mount, visibility change, and focus.

### `MonsterDetail.tsx` (316 lines)
- **Purpose**: Monster detail display view.
- **Props/Context**: Props: `monster`, `onEdit?`, `onCopy?`, `onDelete?`.
- **Children**: Stat tables, Chip displays.
- **Key Logic**: Header (name, rank chip, threat level, size, type chips). Stats table (health, defense, actions, speed, rest check, attitude, movement types). Attacks table. Special abilities list. Immunities chips. Relations list. Source info. Edit/Copy/Delete buttons for user-created monsters.

### `MonsterForm.tsx` (1,078 lines)
- **Purpose**: Monster creation/editing form.
- **Props/Context**: Props: `monster?`, `onSave`, `onCancel`, `isEdit?`.
- **Children**: MUI Card sections with form inputs.
- **Key Logic**: Full form for all Monster fields. Save creates via `saveMonsterToDrive` or updates via `updateMonsterInDrive` (handles rename/move if name/rank changes). Random monster generation by rank with rank-specific generators (attempts to load from `data/generation/`, falls back to hardcoded generators for F/E/D ranks). Includes creature type pools, name patterns, stat ranges, attack/ability templates. Card sections: Basic Info (with threat level preview), Statistics, Types, Attacks, Special Abilities, Immunities, Relations.

### `MonsterSidebar.tsx` (231 lines)
- **Purpose**: Searchable monster list sidebar.
- **Props/Context**: Props: `monsters`, `selectedMonsterId`, `onMonsterSelect`, `onCreateMonster`.
- **Children**: Accordion groups.
- **Key Logic**: Grouped by rank (S→F) in expandable accordions. Shows "Custom" chip for user-created monsters. Search matches name, type, description. Footer with total count and Create Creature button.

### `MonsterSelectionDialog.tsx` (313 lines)
- **Purpose**: Dialog for selecting a single monster to add to initiative.
- **Props/Context**: Uses `useCachedData` (10min cache, `loadImmediately: false`).
- **Children**: Search bar, rank-grouped accordions, quantity input.
- **Key Logic**: Search and select one monster. Set quantity. Loads monster data on dialog open.

### `BatchMonsterSelectionDialog.tsx` (338 lines)
- **Purpose**: Dialog for selecting multiple monsters with quantities.
- **Props/Context**: Uses `useCachedData` (10min cache).
- **Children**: Checkbox list, quantity TextFields.
- **Key Logic**: Checkbox selection per monster. Quantity TextField for each selected. Rank filter dropdown. Shows selected count and total quantity in header chip.

### `PartyMemberSelectionDialog.tsx` (500 lines)
- **Purpose**: Dialog for adding party members to initiative.
- **Props/Context**: `PartyContext`, uses `useCachedData` for People data.
- **Children**: Character Member list, GM Party Member list.
- **Key Logic**: Two sources: Character Party Members (from PartyContext) and GM Party Members (from People data). Select All per section. GM party dropdown (defaults to most recently updated). Converts People members to `PartyMember` format including linked stats. Manual refresh button.

### `ParticipantDetailDialog.tsx` (434 lines)
- **Purpose**: Dialog version of participant detail view (older version).
- **Props/Context**: Props: `open`, `onClose`, `participant`, `onUpdateParticipant`.
- **Children**: Health controls, status effects list.
- **Key Logic**: Monster health management (damage/heal). Status effects with duration management (add/remove/reduce, -1 for permanent). Shows linked stats for characters (HP, ST, DEF, RGN, SPD, Level, XP).

### `ParticipantDetailView.tsx` (716 lines)
- **Purpose**: Inline participant detail view (newer version, used by CombatSubPage).
- **Props/Context**: Props: `participant`, `onUpdateParticipant`, `onClose`.
- **Children**: Health controls, status effects, bestiary section.
- **Key Logic**: Same features as dialog version plus: Refresh linked stats button (calls `fetchSharedStats`), Rest button for monsters (resets rest to base via `resetMonsterRest`, then advances turn via `window.initiativeTrackerNextTurn`), Bestiary Information section (loads full monster data from cache), Known Words section for linked characters.

---

## GameMasterComponents/InitiativeTracker/

### `InitiativeTracker.tsx` (593 lines)
- **Purpose**: Main combat initiative coordinator (refactored to use hooks).
- **Props/Context**: Uses `useInitiativeSession`, `useCombatTurns` hooks. Props: onAddCharacters, onAddMonsters, monstersToAdd?, membersToAdd?, + many callbacks.
- **Children**: `InitiativeList`, `RollInitiativeDialog`, `DelayTurnDialog`.
- **Key Logic**: Manages sort order. Handles external participant updates, batch monster addition (unique naming, rest value initialization), party member addition. Current turn change notification (calls `onCurrentTurnChange`). Auto-refresh of linked character stats every 30 seconds. Carousel and downed list generation. Participant CRUD (update, remove, toggle down, delay turn). Initiative rolling (d20/d100 with bonus, configurable for party/enemies). Exposes `window.initiativeTrackerNextTurn` for use by `ParticipantDetailView`.

### `combatEngine.ts` (435 lines)
- **Purpose**: Pure logic module for initiative tracking and turn management.
- **Key Functions**:
  - `sortByInitiative(participants)` — active before downed, then by initiative value
  - `getActiveParticipants(participants)` / `getDownedParticipants(participants)`
  - `getCarouselOrder(active, currentId, delayed)` — builds display order with current at position 0, respects delayed participants
  - `getCurrentParticipant(sorted)` / `getNextParticipant(sorted, currentId)`
  - `wouldCompleteRound(sorted, currentId)` — checks if next turn would complete the round
  - `handleParticipantDown(sorted, currentId)` — auto-advances turn
  - `handleDelayTurn(sorted, currentId, targetId, insertBefore)` — marks delayed with target info
  - `getUniqueParticipantName(name, existing)` — auto-numbering for duplicates
  - `resetDelayedParticipants(round)` — called at round start

### `useInitiativeSession.ts` (180 lines)
- **Purpose**: Hook for combat session state and Google Drive persistence.
- **Key Logic**: Load session on mount. Auto-save with 200ms debounce. Retry logic with exponential backoff (500ms, 2s, 5s, max 3 retries). Error notification after 3 failures.
- **Returns**: `session`, `isLoading`, `saveError`, `updateSession`, `createSession`, `deleteSession`, `retrySave`, `dismissError`.

### `useCombatTurns.ts` (210 lines)
- **Purpose**: Hook for turn advancement logic.
- **Key Functions**:
  - `nextTurn` — decrements status effect durations (removes at 0), increments monster rest (via `monsterUtils.incrementMonsterRest`), clears delay flags, gets next participant, checks round completion, resets delays at new round
  - `nextTurnWithoutRestIncrement` — same but skips rest increment (used after Rest button)

### `RollInitiativeDialog.tsx` (132 lines)
- **Purpose**: Dialog for initiative roll configuration.
- **Props/Context**: Props: `open`, `options`, `onOptionsChange`, `onRoll`, `onClose`.
- **Children**: MUI Dialog with checkboxes, select, number input.
- **Key Logic**: Options: roll for party (checkbox), roll for enemies (checkbox), dice type (d20/d100), initiative bonus (number).

### `ParticipantListItem.tsx` (268 lines)
- **Purpose**: Single participant row in the initiative list.
- **Props/Context**: Props: `participant`, `isCurrentTurn`, `onUpdate`, `onRemove`, `onToggleDown`, `onSelect`, `onDelayTurn?`.
- **Children**: ListItemButton with inline name edit, type/status Chips, initiative TextField, stat Chips.
- **Key Logic**: Inline name editing (click Edit → TextField, Enter to save, Esc to cancel). Type chip (PC/NPC). Status indicators: Down chip, Effects count chip (warning color if effect expiring), Delayed chip. Initiative number input. Monster stats: HP current/max, DEF, Rest. Character stats: HP, ST, DEF. Action buttons: Delay Turn (current turn only), Mark Down/Up, Remove.

### `DownedParticipantsSection.tsx` (80 lines)
- **Purpose**: Collapsible section showing downed participants.
- **Props/Context**: Props: `downedParticipants`, `onUpdate`, `onRemove`, `onToggleDown`, `onSelect`.
- **Children**: `ParticipantListItem` components.
- **Key Logic**: Collapsible section with header showing count. Renders `ParticipantListItem` for each downed participant. Hidden when empty.

### `DelayTurnDialog.tsx` (152 lines)
- **Purpose**: Dialog for selecting delay turn target.
- **Props/Context**: Props: `open`, `currentParticipant`, `otherParticipants`, `onClose`, `onDelay`.
- **Children**: MUI Dialog with RadioGroup and selectable list.
- **Key Logic**: Position selection (before/after target via RadioGroup). Target participant selection from scrollable list. Only delays for current round.

### `InitiativeList.tsx` (73 lines)
- **Purpose**: Renders the active participant carousel and downed section.
- **Props/Context**: Props: `carouselParticipants`, `downedParticipants`, `currentParticipantId`, `onParticipantUpdate/Remove/ToggleDown/Select`, `onDelayTurn?`.
- **Children**: `ParticipantListItem`, `DownedParticipantsSection`.
- **Key Logic**: Empty state message when no participants. Maps carousel participants to `ParticipantListItem` (only current turn gets `onDelayTurn`). Passes downed to `DownedParticipantsSection`.

---

## PartyComponents/ Directory

### `CreatePartyForm.tsx` (77 lines)
- **Purpose**: Form for creating a new party.
- **Props/Context**: Props: `onCreateParty: (name, description) => Promise<void>`.
- **Children**: MUI form with TextFields.
- **Key Logic**: Name (required) + description (optional). Validates name not empty. Submit state tracking.

### `JoinPartyForm.tsx` (81 lines)
- **Purpose**: Form for joining an existing party by ID.
- **Props/Context**: Props: `onJoinParty: (partyId) => Promise<void>`.
- **Children**: MUI form with TextField.
- **Key Logic**: Party ID input with validation (Google Drive ID format: 20+ alphanumeric/dash/underscore chars). Helper text explaining the ID.

### `MorePartyOptions.tsx` (330 lines)
- **Purpose**: Party settings, member list, and management actions.
- **Props/Context**: `PartyContext` (`updateParty`). Props: `party`, `isPartyCreator`, `onLeaveParty`, `onDeleteParty`.
- **Children**: Party ID display, member list, settings dialogs.
- **Key Logic**: Share Party ID section (masked by default, toggle visibility, copy to clipboard with fallback for older browsers). Members list with join time. Creator-only settings: Update Party Details dialog (name + description), Party Rank selector (F-S). Leave Party (all users) and Delete Party (creator only, double confirmation). Uses `date-fns` `formatDistanceToNow`.

### `PartyQuests.tsx` (516 lines)
- **Purpose**: Quest management for the party.
- **Props/Context**: `PartyContext` (`party`, `addPartyQuest`, `updatePartyQuest`, `partySaveInProgress`).
- **Children**: Quest form, quest list with accordions.
- **Key Logic**: Add quest form (title, rank F-S, reward, description). Inline status change (active/completed/failed), rank change, reward edit, notes TextField per quest. Filtering: hide completed, hide failed. Sorting: chronological, rank, alphabetical, status, reward (with asc/desc toggle). Responsive layout.

### `PartyLoot.tsx` (372 lines)
- **Purpose**: Party loot/item management and credits.
- **Props/Context**: `PartyContext` (`party`, `addPartyLoot`, `partySaveInProgress`, `updatePartyCredits`).
- **Children**: Credits section, loot cards, credits dialog.
- **Key Logic**: Party Credits section with Add/Spend buttons opening a dialog. Loot list as cards with name, quantity, description, holder info. Add loot form (name, description, quantity). Delete buttons (disabled during save).

### `PartyMembers.tsx` (141 lines)
- **Purpose**: Party member list with share ID section.
- **Props/Context**: Props: `party: Party`.
- **Children**: Party ID display, member list.
- **Key Logic**: Share Party ID section (masked by default, toggle visibility, copy to clipboard with fallback). Members list with join time. Uses `date-fns` `formatDistanceToNow`.

### `PartyNotes.tsx` (101 lines)
- **Purpose**: Shared party notes editor.
- **Props/Context**: `PartyContext` (`party`, `updatePartyNotes`, `partySaveInProgress`).
- **Children**: TextField, Save button.
- **Key Logic**: Textarea for notes. 2-second debounced auto-save. Manual save button. Dirty state tracking.

---

## contexts/ (inside components/)

### `AuthContextProvider.tsx` (442 lines)
- **Purpose**: Authentication context managing sign-in state and token lifecycle.
- **Provides**: `isSignedIn`, `setIsSignedIn`, `userEmail`, `setUserEmail`, `getCurrentUserEmail`, `refreshUserEmail`, `signOut`, `getValidAccessToken`, `refreshSession`, `isGapiReady`.
- **Key Logic**:
  - Initializes Google API on mount (loads `gapi.client`, sets Discovery Doc, sets stored token).
  - Checks for existing session on mount, refreshes if token expired.
  - Auto-refresh timer: checks every 60s, refreshes 5 minutes before expiry.
  - `refreshSession()`: Uses refresh token to get new access token via `refreshTokenApi`. Signs out if refresh fails.
  - `getValidAccessToken()`: Returns valid token, refreshing if needed (1 min buffer).
  - `refreshUserEmail()`: Fetches from Google userinfo API if not cached.
  - `signOut()`: Revokes tokens with Google, clears localStorage, clears gapi token, resets state.
  - Listens for `userProfileLoaded` custom event.

### `PartyContext.tsx` (671 lines)
- **Purpose**: Party state management and Google Drive operations.
- **Provides**: `party`, `isLoadingParty`, `error`, `createNewParty`, `joinExistingParty`, `leaveCurrentParty`, `deleteParty`, `addPartyQuest`, `updatePartyQuest`, `addPartyLoot`, `updatePartyNotes`, `refreshParty`, `partySaveInProgress`, `setIsPartyPageActive`, `updateParty`, `updatePartyCredits`.
- **Dependencies**: `ActiveCharacterContext`, `AuthContext`, `partyService`.
- **Key Logic**:
  - Loads party from `character.parties.activePartyId` when character changes.
  - Polling: refreshes party every 10s while party page is active (stops after 5 consecutive errors).
  - `createNewParty`: Creates via `partyService`, updates character's `parties` object, saves character.
  - `joinExistingParty`: Joins via `partyService`, updates character's `parties`, saves character.
  - `leaveCurrentParty`: Leaves via API (gracefully handles API failure), clears from character, saves.
  - `deleteParty`: Creator-only (checks email). Deletes via API, clears from character, saves.
  - `refreshParty`: Timeout at 8s, only updates state if data actually changed (JSON comparison).
  - All mutation ops (quest, loot, notes, credits, party details) use `partySaveInProgress` lock.
- **Custom Hook**: `useParty()` — throws if used outside `PartyProvider`.

### `UserPreferencesContext.tsx` (320 lines)
- **Purpose**: User preferences (theme, font size, sidebar position) with MUI theme integration.
- **Provides**: `preferences`, `setPreferences`, `preferencesFileId`, `setPreferencesFileId`, `resetPreferences`, `savePreferences`, `applyTheme`, `applyFontSize`, `applySidebarPosition`.
- **Dependencies**: `AuthContext` (`isSignedIn`, `isGapiReady`).
- **Key Logic**:
  - Sets `data-theme`, `data-font-size`, `data-sidebar-position` on `document.body`.
  - Creates MUI theme dynamically based on preferences (dark/light palette, font sizing, component overrides).
  - Wraps children in `<ThemeProvider>` + `<CssBaseline>`.
  - Loads preferences from Google Drive `WordSmith/misc/userPreferences` file on sign-in.
  - Deduplicates multiple preference files (uses most recent, deletes older copies).
  - `savePreferences`: Updates existing file or creates new one in misc folder. Checks for existing file to avoid duplicates.

### `ActiveCharacter.tsx` (components version, ~564 lines)
- **Purpose**: Active character state, auto-loading, auto-saving, and Drive persistence.
- **Provides**: `character`, `setCharacter` (wrapped in `safeSetCharacter`), `selectedFileId`, `setSelectedFileId`, `setCharacterToDefault`, `finishCreatingCharacter`, `isLoading`, `isCreatingNewCharacter`, `setIsCreatingNewCharacter`, `saveCharacter`, `isSaving`.
- **Dependencies**: `AuthContext` (`isSignedIn`, `isGapiReady`).
- **Key Logic**:
  - `safeSetCharacter`: Validates data, handles function updates, deep-copies with defaults fallback, preserves words array length, ensures parties object structure.
  - Auto-load on sign-in: Fetches files from Drive, loads first character file, or creates new if none found.
  - `wasJustLoadedRef`: Prevents auto-save during hydration (3s cooldown).
  - `skipNextAutoLoadRef`: Prevents re-loading after character creation.
  - `isCreatingFileRef`: Lock to prevent duplicate file creation.
  - `saveCharacter()`: Updates existing file or creates new one. Checks for duplicate file names. 30s safety timeout. Updates shared stats if sharing enabled.
  - Auto-save: Debounced (3s for existing, 5s for new). Skips if name/species missing or if just loaded.
  - `setCharacterToDefault()`: Resets to default character for new character creation flow.
  - `finishCreatingCharacter()`: Marks creation complete, sets skip-auto-load flag.

---

## contexts/ (top-level src/)

### `ActiveCharacter.tsx` (src/contexts version, ~65 lines)
- **Purpose**: Simplified version of ActiveCharacterContext (appears to be an older/alternate version).
- **Provides**: `character`, `setCharacter`, `selectedFileId`, `setSelectedFileId`, `setCharacterToDefault`.
- **Key Logic**: Simple state holder with default character values. No auto-load or auto-save logic. Default character has level 0, health 0, stamina 0 (differs from components version which has level 1, health 1, stamina 1).

### `CacheContext.tsx`
- **Purpose**: Not read (exists in `src/contexts/`). Likely related to the `useCachedData` hook caching system.

---

## styles/ Directory

### `GoogleButton.css`
- **Purpose**: Custom styling for Google login button. Single CSS file.

---

## Component Refactoring Notes

### Large Files (500+ lines)
| File | Lines | Suggestion |
|------|-------|------------|
| `PeopleSubPage.tsx` | 1,326 | Split NPC tab and Party tab into separate components |
| `MonsterForm.tsx` | 1,078 | Extract random generation, form sections into sub-components |
| `AbilityModal.tsx` | 973 | Extract each form section (Words, Components, Summary) |
| `ParticipantDetailView.tsx` | 716 | Extract bestiary section, status effects, linked stats |
| `SideBar.tsx` | 647 | Extract modifier accordion sections |
| `AbilityCard.tsx` | 660 | Extract expanded section into sub-component |
| `InventoryList.tsx` (Inventory/) | 615 | Extract drag-and-drop, item accordion, equipment editors |
| `InitiativeTracker.tsx` | 593 | Already uses hooks; further extract batch addition logic |
| `Main.tsx` (SpecialCombatAbilities) | 584 | Extract ability CRUD, cost calculation, combat integration |
| `SubPageCharacter.tsx` | 570 | Extract XP modal, radar chart, growth section |
| `NotesSubPage.tsx` | 573 | Extract campaign card, session editor |
| `PartyQuests.tsx` | 516 | Extract quest form, quest filters/sorting |

### Duplicate Components
| Component | Location 1 | Location 2 | Notes |
|-----------|-----------|-----------|-------|
| `CurrencySection` | `CharacterComponents/` | `CharacterComponents/Inventory/` | Nearly identical (~40 lines each) |
| `CurrencyModal` | `CharacterComponents/` | `CharacterComponents/Inventory/` | Identical (~118 lines each) |
| `ChannelingStoneSection` | `CharacterComponents/` | `CharacterComponents/Inventory/` | Similar but different prop patterns |
| `InventoryList` | `CharacterComponents/` | `CharacterComponents/Inventory/` | Root version is simpler (182 vs 615 lines) |
| `PartyMembers` share logic | `PartyComponents/PartyMembers.tsx` | `PartyComponents/MorePartyOptions.tsx` | Both have "Share Party ID" + member list |

### Context provider docs omitted
See [02-state-management.md](02-state-management.md) for full context provider documentation.
