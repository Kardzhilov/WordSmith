export interface Item {
    name: string; // The name of the item
    carrying: boolean; // Whether the item is being carried
    graphic?: string; // An optional link to a graphic for the item?
    description?: string; // An optional description of the item
    count?: number; // Optional count of the item
    rarity?: string; // Optional rarity level, e.g., "common", "rare", etc.
    weight?: number; // Optional weight of the item
}