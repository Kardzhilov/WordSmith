/**
 * Centralized timing and threshold constants used across the application.
 *
 * Keeping these in one place makes them easy to discover, tune, and test.
 */

// ── Auto-save ──────────────────────────────────────────────
/** Debounce delay before auto-saving an existing character (ms). */
export const AUTO_SAVE_DEBOUNCE_MS = 3000;

/** Debounce delay before auto-saving a brand-new character (ms). */
export const NEW_CHARACTER_SAVE_DEBOUNCE_MS = 5000;

/** Safety timeout to reset a stuck save operation (ms). */
export const SAVE_TIMEOUT_MS = 30000;

/** Delay after character load before allowing auto-save (ms). */
export const JUST_LOADED_RESET_DELAY_MS = 3000;

/** Wait time when file creation is already in progress (ms). */
export const FILE_CREATION_LOCK_WAIT_MS = 2000;

// ── Party polling ──────────────────────────────────────────
/** Interval between party data refreshes while the party page is active (ms). */
export const PARTY_POLL_INTERVAL_MS = 10000;

/** Maximum consecutive party-refresh failures before polling stops. */
export const PARTY_MAX_POLL_ERRORS = 5;

/** Timeout for a single party refresh call (ms). */
export const PARTY_REFRESH_TIMEOUT_MS = 8000;

// ── Folder lock ────────────────────────────────────────────
/** A Drive-folder creation lock older than this is considered stale (ms). */
export const FOLDER_LOCK_STALE_THRESHOLD_MS = 30000;

/** Delay before retrying when an active folder lock is detected (ms). */
export const FOLDER_LOCK_RETRY_DELAY_MS = 1000;

// ── Auth / token refresh ───────────────────────────────────
/** How often the auth provider checks whether a token needs refreshing (ms). */
export const TOKEN_REFRESH_CHECK_INTERVAL_MS = 60000;

/** Proactive refresh buffer — refresh if token expires within this window (s). */
export const TOKEN_REFRESH_BUFFER_S = 300;

/** Token expiry buffer for on-demand access-token retrieval (s). */
export const TOKEN_EXPIRY_BUFFER_S = 60;

/** Delay before auto-refreshing user email after sign-in (ms). */
export const EMAIL_REFRESH_DELAY_MS = 1000;

// ── Initiative Tracker ─────────────────────────────────────
/** Interval for refreshing linked character stats during active combat (ms). */
export const LINKED_STATS_REFRESH_INTERVAL_MS = 30000;
