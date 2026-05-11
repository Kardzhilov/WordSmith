import { Monster } from '../types/Monster';
import { GoogleDriveMonster, loadMonstersFromDrive } from '../logic/utils/monsterDriveUtils';
import { apiRequest } from './apiClient';
import logger from '../utils/logger';

// Import all monster JSON files
const monsterFiles = import.meta.glob('../data/monsters/**/*.json', { eager: true }) as Record<string, { default: Monster }>;

export interface MonsterWithSource extends Monster {
  _sourceFile: string;
  _rank: string;
}

export type CombinedMonster = MonsterWithSource | GoogleDriveMonster;

class MonsterService {
  private staticMonsters: MonsterWithSource[] = [];
  private loaded = false;

  async loadMonsters(): Promise<MonsterWithSource[]> {
    if (this.loaded) {
      return this.staticMonsters;
    }

    this.staticMonsters = [];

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

        this.staticMonsters.push(monsterWithSource);
      } catch (error) {
        logger.error(`Error loading monster from ${filePath}:`, error);
      }
    }

    // Sort monsters by rank (S to F) then alphabetically
    const rankOrder = { 'S': 0, 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };
    this.staticMonsters.sort((a, b) => {
      const rankComparison = (rankOrder[a._rank as keyof typeof rankOrder] || 999) - 
                            (rankOrder[b._rank as keyof typeof rankOrder] || 999);
      if (rankComparison !== 0) return rankComparison;
      return a.name.localeCompare(b.name);
    });

    this.loaded = true;
    return this.staticMonsters;
  }

  async loadAllMonsters(useApi = false): Promise<CombinedMonster[]> {
    try {
      // Load static monsters
      const staticMonsters = await this.loadMonsters();
      
      // Load user-created monsters: from API for native users, Drive for Google users
      let driveMonsters: GoogleDriveMonster[] = [];
      try {
        if (useApi) {
          const apiMonsters = await apiRequest<Array<{ id: string; name: string; rank: string; data: unknown }>>('/monsters/custom');
          driveMonsters = (apiMonsters ?? []).map(m => ({
            ...(m.data as Monster),
            name: m.name,
            rank: m.rank as Monster['rank'],
            _sourceFile: `${m.name}.json`,
            _rank: m.rank,
            _driveFileId: m.id,
            _isUserCreated: true as const,
          }));
        } else {
          driveMonsters = await loadMonstersFromDrive();
        }
      } catch (error) {
        logger.warn('Failed to load custom monsters:', error);
      }
      
      // Combine and sort all monsters
      const allMonsters: CombinedMonster[] = [...staticMonsters, ...driveMonsters];
      const rankOrder = { 'S': 0, 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };
      
      allMonsters.sort((a, b) => {
        const rankComparison = (rankOrder[a._rank as keyof typeof rankOrder] || 999) - 
                              (rankOrder[b._rank as keyof typeof rankOrder] || 999);
        if (rankComparison !== 0) return rankComparison;
        return a.name.localeCompare(b.name);
      });
      
      return allMonsters;
    } catch (error) {
      logger.error('Error loading all monsters:', error);
      // Fall back to just static monsters
      return this.loadMonsters();
    }
  }

  getFilteredMonsters(searchTerm: string = ''): MonsterWithSource[] {
    if (!searchTerm) return this.staticMonsters;
    
    const term = searchTerm.toLowerCase();
    return this.staticMonsters.filter(monster => 
      monster.name.toLowerCase().includes(term) ||
      monster.type.some(type => type.toLowerCase().includes(term)) ||
      monster.description.toLowerCase().includes(term)
    );
  }

  getMonstersByRank(): Record<string, MonsterWithSource[]> {
    const byRank: Record<string, MonsterWithSource[]> = {};
    
    for (const monster of this.staticMonsters) {
      if (!byRank[monster._rank]) {
        byRank[monster._rank] = [];
      }
      byRank[monster._rank].push(monster);
    }
    
    return byRank;
  }
}

export const monsterService = new MonsterService();
