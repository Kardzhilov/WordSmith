import { SharedStats } from './SharedStats';

// Basic party member information
export interface PartyMember {
    id: string;          // Character ID (Drive file ID)
    name: string;        // Character name
    species?: string;    // Character species (synced on load)
    level?: number;      // Character level (synced on load)
    owner?: string;      // User email (optional for privacy)
    joinedAt: string;    // ISO date string
    role?: string;       // Member role: 'standard' | 'admin' | 'gm'
    // Optional linked stats from GM's People/Parties
    linkedStats?: SharedStats | null;   // Cached stats from player's shared file
    shareFileId?: string; // File ID for refreshing stats
    lastFetched?: string; // ISO timestamp of last stats fetch
}

// Quest entry for the party
export interface Quest {
    id: string;          // Unique identifier
    title: string;       // Quest name
    description: string; // Quest description
    status: 'active' | 'completed' | 'failed'; // Quest status
    rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S'; // Quest rank
    reward: string;      // Quest reward
    notes: string;       // Additional notes
    points: number;      // Quest points awarded on completion (default 1)
    createdAt: string;   // ISO date string
    updatedAt: string;   // ISO date string
}

// Loot item for the party
export interface PartyLoot {
    id: string;          // Unique identifier
    name: string;        // Item name
    description: string; // Item description
    quantity: number;    // Item quantity
    holder?: string;     // Character ID of who's holding the item
    createdAt: string;   // ISO date string
}

// Main party interface
export interface Party {
    schemaVersion?: number; // Schema version for migration support
    id: string;          // Party ID (folder ID in Google Drive)
    name: string;        // Party name
    description: string; // Party description
    rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S'; // Party rank
    credits: number;     // Party currency/credits
    createdBy: string;   // User email
    createdAt: string;   // ISO date string
    updatedAt: string;   // ISO date string
    members: PartyMember[]; // Party members (with characters)
    gmObservers?: GmObserver[]; // GM observers (no character needed)
    quests: Quest[];     // Party quests
    loot: PartyLoot[];   // Party loot
    notes: string;       // Miscellaneous notes
    questsCompleted: number;  // Quests completed in current rank period (resets on rank-up)
    rankProgress: number;     // Progress toward next rank trial (0–10)
    inviteCode?: string;      // Invite code for API-backed parties (native users)
}

// GM observer — a user who joined the party as observer (no character in party)
export interface GmObserver {
    id: string;          // Observer record ID
    userId: string;      // User ID
    displayName: string; // User's display name
    joinedAt: string;    // ISO date string
}

// Update to the Character type to track parties
export interface CharacterParties {
    activePartyId?: string;    // Currently selected party
    joinedParties: {           // All parties this character has joined
        id: string;            // Party ID (folder ID)
        name: string;          // Party name
        joinedAt: string;      // ISO date string
    }[];
} 