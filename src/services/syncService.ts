import { readFile, updateFile } from './driveService';
import type { DriveFile } from './driveService';
import {
    getSyncQueue,
    clearSyncQueueEntry,
    setCachedCharacter,
    setCachedPreferences,
    type SyncQueueEntry,
} from './offlineDatabase';
import type { Character } from '../types/Character';
import type { UserPreferences } from '../types/UserPreferences';
import logger from '../utils/logger';

export interface SyncConflict {
    queueEntry: SyncQueueEntry;
    driveData: Character | UserPreferences;
    localData: Character | UserPreferences;
    driveModifiedTime: string;
}

export type SyncResult = {
    synced: number;
    conflicts: SyncConflict[];
    errors: number;
};

/**
 * Grace period (ms) to avoid false conflicts caused by race conditions when
 * toggling between online/offline — the debounce may fire an online save just
 * before the offline save, making Drive only seconds newer than baseTimestamp.
 */
const CONFLICT_TOLERANCE_MS = 60_000;

/**
 * Retrieve the modifiedTime of a Drive file via the metadata endpoint.
 */
async function getFileModifiedTime(fileId: string): Promise<string | null> {
    try {
        const res = await window.gapi.client.drive.files.get({
            fileId,
            fields: 'modifiedTime',
        });
        return (res.result as unknown as DriveFile).modifiedTime ?? null;
    } catch {
        return null;
    }
}

/**
 * Process a single sync queue entry.
 *
 * - Reads the Drive file's modifiedTime.
 * - Compares it against the entry's `baseTimestamp`.
 * - If Drive is newer => conflict (will be shown to user).
 * - If no conflict => updates Drive and clears the queue entry.
 */
async function processEntry(entry: SyncQueueEntry): Promise<SyncConflict | null> {
    const { id, fileId, store, data, baseTimestamp } = entry;
    if (id === undefined) return null;

    try {
        // Get current Drive state
        const driveModifiedTime = await getFileModifiedTime(fileId);

        // Conflict: Drive file was modified well after our offline edit was based on
        if (driveModifiedTime && new Date(driveModifiedTime).getTime() > new Date(baseTimestamp).getTime() + CONFLICT_TOLERANCE_MS) {
            const driveData = await readFile<Character | UserPreferences>(fileId);
            if (driveData) {
                return {
                    queueEntry: entry,
                    driveData,
                    localData: data,
                    driveModifiedTime,
                };
            }
        }

        // No conflict — push our version to Drive
        const content = JSON.stringify(data);
        await updateFile(fileId, content);

        // Update IDB cache as clean
        if (store === 'characters') {
            const charData = data as Character;
            await setCachedCharacter(fileId, charData.name || 'unnamed_character', charData, false);
        } else if (store === 'preferences') {
            await setCachedPreferences(fileId, data as UserPreferences, false);
        }

        // Remove from queue
        await clearSyncQueueEntry(id);
        return null;
    } catch (error) {
        logger.error(`Sync failed for entry ${id} (${store}/${fileId}):`, error);
        throw error;
    }
}

/**
 * Process the entire sync queue in timestamp order.
 *
 * Returns a summary of how many entries were synced, how many conflicts were
 * detected (these are returned for the UI to present), and how many errored.
 */
export async function processSyncQueue(): Promise<SyncResult> {
    const queue = await getSyncQueue();
    const result: SyncResult = { synced: 0, conflicts: [], errors: 0 };

    for (const entry of queue) {
        try {
            const conflict = await processEntry(entry);
            if (conflict) {
                result.conflicts.push(conflict);
            } else {
                result.synced++;
            }
        } catch {
            result.errors++;
        }
    }

    return result;
}

/**
 * Resolve a conflict by keeping the local (offline) version.
 * Overwrites the Drive file and removes from queue.
 */
export async function resolveConflictKeepLocal(conflict: SyncConflict): Promise<void> {
    const { queueEntry } = conflict;
    const { id, fileId, store, data } = queueEntry;

    await updateFile(fileId, JSON.stringify(data));

    if (store === 'characters') {
        const charData = data as Character;
        await setCachedCharacter(fileId, charData.name || 'unnamed_character', charData, false);
    } else if (store === 'preferences') {
        await setCachedPreferences(fileId, data as UserPreferences, false);
    }

    if (id !== undefined) {
        await clearSyncQueueEntry(id);
    }
}

/**
 * Resolve a conflict by keeping the server (Drive) version.
 * Updates IDB with Drive data and removes from queue.
 */
export async function resolveConflictKeepServer(conflict: SyncConflict): Promise<void> {
    const { queueEntry, driveData } = conflict;
    const { id, fileId, store } = queueEntry;

    if (store === 'characters') {
        const charData = driveData as Character;
        await setCachedCharacter(fileId, charData.name || 'unnamed_character', charData, false);
    } else if (store === 'preferences') {
        await setCachedPreferences(fileId, driveData as UserPreferences, false);
    }

    if (id !== undefined) {
        await clearSyncQueueEntry(id);
    }
}
