import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Character } from '../types/Character';
import type { UserPreferences } from '../types/UserPreferences';

interface CachedCharacter {
    fileId: string;
    fileName: string;
    data: Character;
    lastModified: string;
    dirty: boolean;
}

interface CachedPreferences {
    fileId: string;
    data: UserPreferences;
    lastModified: string;
    dirty: boolean;
}

export interface SyncQueueEntry {
    id?: number;
    type: 'update' | 'create';
    store: 'characters' | 'preferences';
    fileId: string;
    data: Character | UserPreferences;
    timestamp: string;
    /** ISO timestamp of the server version this edit was based on */
    baseTimestamp: string;
}

interface WordSmithDB extends DBSchema {
    characters: {
        key: string;
        value: CachedCharacter;
    };
    preferences: {
        key: string;
        value: CachedPreferences;
    };
    syncQueue: {
        key: number;
        value: SyncQueueEntry;
        indexes: { 'by-timestamp': string };
    };
}

const DB_NAME = 'wordsmith-offline';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<WordSmithDB>> | null = null;

function getDB(): Promise<IDBPDatabase<WordSmithDB>> {
    if (!dbPromise) {
        dbPromise = openDB<WordSmithDB>(DB_NAME, DB_VERSION, {
            upgrade(db: IDBPDatabase<WordSmithDB>) {
                if (!db.objectStoreNames.contains('characters')) {
                    db.createObjectStore('characters', { keyPath: 'fileId' });
                }
                if (!db.objectStoreNames.contains('preferences')) {
                    db.createObjectStore('preferences', { keyPath: 'fileId' });
                }
                if (!db.objectStoreNames.contains('syncQueue')) {
                    const store = db.createObjectStore('syncQueue', {
                        keyPath: 'id',
                        autoIncrement: true,
                    });
                    store.createIndex('by-timestamp', 'timestamp');
                }
            },
        });
    }
    return dbPromise!;
}

// ── Characters ──

export async function getCachedCharacter(fileId: string): Promise<CachedCharacter | undefined> {
    const db = await getDB();
    return db.get('characters', fileId);
}

export async function setCachedCharacter(
    fileId: string,
    fileName: string,
    data: Character,
    dirty = false,
): Promise<void> {
    const db = await getDB();
    await db.put('characters', {
        fileId,
        fileName,
        data,
        lastModified: new Date().toISOString(),
        dirty,
    });
}

export async function getAllCachedCharacters(): Promise<CachedCharacter[]> {
    const db = await getDB();
    return db.getAll('characters');
}

export async function deleteCachedCharacter(fileId: string): Promise<void> {
    const db = await getDB();
    await db.delete('characters', fileId);
}

// ── Preferences ──

const PREFS_KEY = 'current';

export async function getCachedPreferences(): Promise<CachedPreferences | undefined> {
    const db = await getDB();
    return db.get('preferences', PREFS_KEY);
}

export async function setCachedPreferences(
    fileId: string,
    data: UserPreferences,
    dirty = false,
): Promise<void> {
    const db = await getDB();
    await db.put('preferences', {
        fileId,
        data,
        lastModified: new Date().toISOString(),
        dirty,
    });
}

// ── Sync Queue ──

export async function addToSyncQueue(entry: Omit<SyncQueueEntry, 'id'>): Promise<void> {
    const db = await getDB();
    await db.add('syncQueue', entry as SyncQueueEntry);
}

export async function getSyncQueue(): Promise<SyncQueueEntry[]> {
    const db = await getDB();
    return db.getAllFromIndex('syncQueue', 'by-timestamp');
}

export async function clearSyncQueueEntry(id: number): Promise<void> {
    const db = await getDB();
    await db.delete('syncQueue', id);
}

export async function getSyncQueueCount(): Promise<number> {
    const db = await getDB();
    return db.count('syncQueue');
}
