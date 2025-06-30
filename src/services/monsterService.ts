import { Monster } from '../types/Monster';

// Import all monster JSON files
const monsterFiles = import.meta.glob('../data/monsters/**/*.json', { eager: true }) as Record<string, { default: any }>;

export interface MonsterWithSource extends Monster {
  _sourceFile: string;
  _rank: string;
}

class MonsterService {
  private monsters: MonsterWithSource[] = [];
  private loaded = false;

  async loadMonsters(): Promise<MonsterWithSource[]> {
    if (this.loaded) {
      return this.monsters;
    }

    this.monsters = [];

    // Process all imported monster files
    for (const [filePath, module] of Object.entries(monsterFiles)) {
      try {
        const monster = module.default as Monster;
        
        // Extract rank from file path (e.g., '../data/monsters/F/chicken.json' -> 'F')
        const pathParts = filePath.split('/');
        const fileName = pathParts[pathParts.length - 1];
        const folderName = pathParts[pathParts.length - 2];
        
        // Determine rank - either from folder name or from monster data
        let rank = monster.rank;
        if (['S', 'A', 'B', 'C', 'D', 'E', 'F'].includes(folderName)) {
          rank = folderName as "F" | "E" | "D" | "C" | "B" | "A" | "S";
        }

        const monsterWithSource: MonsterWithSource = {
          ...monster,
          _sourceFile: fileName,
          _rank: rank
        };

        this.monsters.push(monsterWithSource);
      } catch (error) {
        console.error(`Error loading monster from ${filePath}:`, error);
      }
    }

    // Sort monsters by rank (S to F) then alphabetically
    const rankOrder = { 'S': 0, 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };
    this.monsters.sort((a, b) => {
      const rankComparison = (rankOrder[a._rank as keyof typeof rankOrder] || 999) - 
                            (rankOrder[b._rank as keyof typeof rankOrder] || 999);
      if (rankComparison !== 0) return rankComparison;
      return a.name.localeCompare(b.name);
    });

    this.loaded = true;
    return this.monsters;
  }

  getFilteredMonsters(searchTerm: string = ''): MonsterWithSource[] {
    if (!searchTerm) return this.monsters;
    
    const term = searchTerm.toLowerCase();
    return this.monsters.filter(monster => 
      monster.name.toLowerCase().includes(term) ||
      monster.type.some(type => type.toLowerCase().includes(term)) ||
      monster.description.toLowerCase().includes(term)
    );
  }

  getMonstersByRank(): Record<string, MonsterWithSource[]> {
    const byRank: Record<string, MonsterWithSource[]> = {};
    
    for (const monster of this.monsters) {
      if (!byRank[monster._rank]) {
        byRank[monster._rank] = [];
      }
      byRank[monster._rank].push(monster);
    }
    
    return byRank;
  }
}

export const monsterService = new MonsterService();
