import { Monster } from '../types/Monster';
import { apiRequest } from './apiClient';
import logger from '../utils/logger';

const monsterFiles = import.meta.glob('../data/monsters/**/*.json', { eager: true }) as Record<string, { default: Monster }>;

export interface MonsterWithSource extends Monster {
  _sourceFile: string;
  _rank: string;
}

export interface CustomMonster extends Monster {
  _sourceFile: string;
  _rank: string;
  _customMonsterId: string;
  _isUserCreated: true;
}

export type CombinedMonster = MonsterWithSource | CustomMonster;

class MonsterService {
  private staticMonsters: MonsterWithSource[] = [];
  private loaded = false;

  async loadMonsters(): Promise<MonsterWithSource[]> {
    if (this.loaded) {
      return this.staticMonsters;
    }

    this.staticMonsters = [];

    for (const [filePath, module] of Object.entries(monsterFiles)) {
      try {
        const monster = module.default as Monster;

        const pathParts = filePath.split('/');
        const fileName = pathParts[pathParts.length - 1];
        const folderName = pathParts[pathParts.length - 2];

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

  async loadAllMonsters(_useApi = true): Promise<CombinedMonster[]> {
    try {
      const staticMonsters = await this.loadMonsters();

      let customMonsters: CustomMonster[] = [];
      try {
        const apiMonsters = await apiRequest<Array<{ id: string; name: string; rank: string; data: unknown }>>('/monsters/custom');
        customMonsters = (apiMonsters ?? []).map(m => ({
          ...(m.data as Monster),
          name: m.name,
          rank: m.rank as Monster['rank'],
          _sourceFile: `${m.name}.json`,
          _rank: m.rank,
          _customMonsterId: m.id,
          _isUserCreated: true as const,
        }));
      } catch (error) {
        logger.warn('Failed to load custom monsters:', error);
      }

      const allMonsters: CombinedMonster[] = [...staticMonsters, ...customMonsters];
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
