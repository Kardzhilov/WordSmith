import { Item } from './Item';

export interface Creature {
    name: string; // The name of the creature
    description?: string; // An optional description of the creature
    count?: number; // Optional count of the creature
    rarity?: string; // Optional rarity level, e.g., "common", "rare", etc.
    graphic?: string; // An optional link to a graphic for the creature
    ageWhenObtained?: number; // The age of the character when this creature was obtained
    inventory?: Item[]; // Optional inventory that the creature carries
}
