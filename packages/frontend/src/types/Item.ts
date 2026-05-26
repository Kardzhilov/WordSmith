export interface Item {
    name: string; // The name of the item
    carrying: boolean; // Whether the item is being carried
    graphic?: string; // An optional link to a graphic for the item?
    description?: string; // An optional description of the item
    count?: number; // Optional count of the item
    rarity?: string; // Optional rarity level, e.g., "common", "rare", etc.
    weight?: number; // Optional weight of the item
    ageWhenObtained?: number; // The age of the character when this item was obtained
    charges?: number; // Optional charges for the item
    maxCharges?: number; // Maximum charges for the item
    expiryDays?: number; // Days until the item expires (for food, etc.)
    worn?: boolean; // Whether the item is currently worn/equipped
    isWeapon?: boolean; // Whether this item is a weapon
    weaponStats?: {
        hit: number;
        damage: string;
        description?: string;
    };
    isArmor?: boolean; // Whether this item is armor
    armorStats?: {
        defense: number;
        maxExistingDefense: number | "*"; // "*" means unlimited, number means cap
        type: "light" | "medium" | "heavy";
        description?: string;
    };
    isShield?: boolean; // Whether this item is a shield
    shieldStats?: {
        defense: number;
        description?: string;
    };
    isChannelingStone?: boolean; // Whether this item is a channeling stone
    channelingStoneColor?: string; // The color of the channeling stone (matches channelingStones.json)
    isChannelingStoneDust?: boolean; // Whether this item is channeling stone dust
    channelingStoneDustColor?: string; // The color of the channeling stone dust
}