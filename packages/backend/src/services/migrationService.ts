import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import { sendMigrationCompleteEmail } from './emailService.js';

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
}

const DRIVE_API = 'https://www.googleapis.com';

async function driveFetch<T>(path: string, accessToken: string): Promise<T> {
  const res = await fetch(`${DRIVE_API}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Drive API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

async function listFiles(accessToken: string, query: string): Promise<DriveFile[]> {
  const url = `/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,parents)&pageSize=1000&spaces=drive`;
  const data = await driveFetch<{ files: DriveFile[] }>(url, accessToken);
  return data.files ?? [];
}

async function downloadJson<T>(fileId: string, accessToken: string): Promise<T> {
  const res = await fetch(`${DRIVE_API}/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Drive download ${res.status} for file ${fileId}`);
  const text = await res.text();
  return JSON.parse(text) as T;
}

async function findFolderId(accessToken: string, name: string, parent?: string): Promise<string | null> {
  const parentClause = parent ? ` and '${parent}' in parents` : '';
  const q = `mimeType='application/vnd.google-apps.folder' and name='${name.replace(/'/g, "\\'")}' and trashed=false${parentClause}`;
  const files = await listFiles(accessToken, q);
  return files[0]?.id ?? null;
}

interface MigrationResult {
  characters: number;
  monsters: number;
  parties: number;
  preferences: boolean;
  combat: boolean;
}

export async function runDriveMigration(userId: string, googleAccessToken: string): Promise<MigrationResult> {
  const job = await prisma.migrationJob.create({
    data: { userId, status: 'RUNNING', startedAt: new Date() },
  });

  const result: MigrationResult = {
    characters: 0, monsters: 0, parties: 0, preferences: false, combat: false,
  };

  try {
    const rootId = await findFolderId(googleAccessToken, 'WordSmith');
    if (!rootId) {
      throw new Error('No WordSmith folder in Drive');
    }

    // ---- Characters: top-level *.txt JSON in WordSmith/ ----
    const charFiles = await listFiles(
      googleAccessToken,
      `'${rootId}' in parents and mimeType!='application/vnd.google-apps.folder' and trashed=false`,
    );
    for (const f of charFiles) {
      try {
        const data = await downloadJson<Record<string, unknown>>(f.id, googleAccessToken);
        await upsertCharacter(userId, f.id, data);
        result.characters += 1;
      } catch (e) {
        logger.warn({ err: e, file: f.name }, 'Skipping character file');
      }
    }

    // ---- Preferences: WordSmith/misc/userPreferences.txt ----
    const miscFolder = await findFolderId(googleAccessToken, 'misc', rootId);
    if (miscFolder) {
      const prefsFiles = await listFiles(
        googleAccessToken,
        `'${miscFolder}' in parents and name='userPreferences.txt' and trashed=false`,
      );
      if (prefsFiles[0]) {
        try {
          const prefs = await downloadJson<Record<string, unknown>>(prefsFiles[0].id, googleAccessToken);
          await upsertPreferences(userId, prefs);
          result.preferences = true;
        } catch (e) {
          logger.warn({ err: e }, 'Skipping preferences');
        }
      }
    }

    // ---- Custom monsters: WordSmith/GameMaster/<rank>/*.json ----
    const gmFolder = await findFolderId(googleAccessToken, 'GameMaster', rootId);
    if (gmFolder) {
      const subfolders = await listFiles(
        googleAccessToken,
        `'${gmFolder}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      );
      for (const rankFolder of subfolders) {
        if (rankFolder.name === 'combat') continue;
        const monsterFiles = await listFiles(
          googleAccessToken,
          `'${rankFolder.id}' in parents and trashed=false`,
        );
        for (const mf of monsterFiles) {
          try {
            const data = await downloadJson<{ name?: string }>(mf.id, googleAccessToken);
            await upsertMonster(userId, mf.id, rankFolder.name, data);
            result.monsters += 1;
          } catch (e) {
            logger.warn({ err: e, file: mf.name }, 'Skipping monster');
          }
        }
      }

      // ---- Combat: WordSmith/GameMaster/combat/current-combat.txt ----
      const combatFolder = subfolders.find((s) => s.name === 'combat');
      if (combatFolder) {
        const cFiles = await listFiles(
          googleAccessToken,
          `'${combatFolder.id}' in parents and trashed=false`,
        );
        const combatFile = cFiles.find((c) => c.name.startsWith('current-combat'));
        if (combatFile) {
          try {
            const data = await downloadJson<Record<string, unknown>>(combatFile.id, googleAccessToken);
            await upsertCombat(userId, data);
            result.combat = true;
          } catch (e) {
            logger.warn({ err: e }, 'Skipping combat');
          }
        }
      }
    }

    // Parties are creator-owned and reference characters. Phase 1: skip
    // membership rebuild — only import parties whose Drive folder is owned by
    // this user, with empty membership. Members re-join via invite codes.
    const partyFolder = await findFolderId(googleAccessToken, 'party', rootId);
    if (partyFolder) {
      const partyDirs = await listFiles(
        googleAccessToken,
        `'${partyFolder}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      );
      for (const pd of partyDirs) {
        const dataFiles = await listFiles(
          googleAccessToken,
          `'${pd.id}' in parents and name='party-data.txt' and trashed=false`,
        );
        if (!dataFiles[0]) continue;
        try {
          const data = await downloadJson<Record<string, unknown>>(dataFiles[0].id, googleAccessToken);
          await upsertParty(userId, pd.id, data);
          result.parties += 1;
        } catch (e) {
          logger.warn({ err: e, party: pd.name }, 'Skipping party');
        }
      }
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { storageBackend: 'API', migratedAt: new Date() },
      }),
      prisma.migrationJob.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETE',
          finishedAt: new Date(),
          charactersImported: result.characters,
          monstersImported: result.monsters,
          partiesImported: result.parties,
          preferencesImported: result.preferences,
          combatImported: result.combat,
        },
      }),
    ]);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      sendMigrationCompleteEmail(user.email, user.displayName, {
        characters: result.characters,
        monsters: result.monsters,
        parties: result.parties,
      }).catch((e) => logger.warn({ err: e }, 'Migration confirmation email failed'));
    }

    return result;
  } catch (err) {
    await prisma.migrationJob.update({
      where: { id: job.id },
      data: {
        status: 'FAILED',
        finishedAt: new Date(),
        errorMessage: err instanceof Error ? err.message : String(err),
      },
    });
    throw err;
  }
}

// ---- Helpers ---------------------------------------------------------------

function asInt(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : fallback;
}
function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}
function asBool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
function asJson(v: unknown): unknown {
  return v ?? undefined;
}

async function upsertCharacter(userId: string, driveFileId: string, data: Record<string, unknown>) {
  const fields = {
    name: asStr(data.name, 'Unnamed'),
    species: asStr(data.species, 'Unknown'),
    level: asInt(data.level, 1),
    xp: asInt(data.xp),
    growth: asInt(data.growth),
    growthGain: asInt(data.growthGain),
    age: asInt(data.age),
    currentHealth: asInt(data.currentHealth),
    maxHealth: asInt(data.maxHealth),
    defense: asInt(data.defense),
    regenerationRate: asInt(data.regenerationRate),
    currentStamina: asInt(data.currentStamina),
    maxStamina: asInt(data.maxStamina),
    speed: asInt(data.speed),
    shield: asBool(data.shield),
    words: Array.isArray(data.words) ? (data.words as unknown[]).map(String) : [],
    wordsNum: asInt(data.wordsNum),
    favAbility: asBool(data.favAbility),
    interjections: asInt(data.interjections),
    credits: asInt(data.credits),
    schemaVersion: asInt(data.schemaVersion, 1),
    modifiers: asJson(data.modifiers) as never,
    notes: asJson(data.notes) as never,
    vitalityChecks: asJson(data.vitalityChecks) as never,
    learnedSkills: asJson(data.learnedSkills) as never,
    wordPresets: asJson(data.wordPresets) as never,
    proficientWeapons: asJson(data.proficientWeapons) as never,
    creatures: asJson(data.creatures) as never,
    inventory: asJson(data.inventory) as never,
    specialCombatAbilities: asJson(data.specialCombatAbilities) as never,
    sharingInfo: asJson(data.sharingInfo) as never,
  };
  await prisma.character.upsert({
    where: { driveFileId },
    create: { ...fields, driveFileId, userId },
    update: fields,
  });
}

async function upsertPreferences(userId: string, data: Record<string, unknown>) {
  const payload = {
    theme: typeof data.theme === 'string' ? data.theme : null,
    fontSize: typeof data.fontSize === 'string' ? data.fontSize : null,
    fontFamily: typeof data.fontFamily === 'string' ? data.fontFamily : null,
    menuStyle: typeof data.menuStyle === 'number' ? data.menuStyle : null,
    notificationsEnabled: asBool(data.notificationsEnabled, true),
    autoSave: asBool(data.autoSave, true),
    customThemeBase: typeof data.customThemeBase === 'string' ? data.customThemeBase : null,
    customPrimary: typeof data.customPrimary === 'string' ? data.customPrimary : null,
    customSecondary: typeof data.customSecondary === 'string' ? data.customSecondary : null,
    showPortrait: asBool(data.showPortrait, true),
    customSettings: asJson(data.customSettings) as never,
  };
  await prisma.userPreferences.upsert({
    where: { userId },
    create: { userId, ...payload },
    update: payload,
  });
}

async function upsertMonster(userId: string, driveFileId: string, rank: string, data: { name?: string }) {
  const name = asStr(data.name, `Monster ${driveFileId.slice(0, 6)}`);
  await prisma.customMonster.upsert({
    where: { driveFileId },
    create: { userId, driveFileId, name, rank, data: data as never },
    update: { name, rank, data: data as never },
  });
}

async function upsertCombat(userId: string, data: Record<string, unknown>) {
  const payload = {
    round: asInt(data.round, 1),
    currentParticipantId: typeof data.currentParticipantId === 'string' ? data.currentParticipantId : null,
    isActive: asBool(data.isActive, true),
    participants: (Array.isArray(data.participants) ? data.participants : []) as never,
  };
  await prisma.combatSession.upsert({
    where: { userId },
    create: { userId, ...payload },
    update: payload,
  });
}

async function upsertParty(userId: string, driveFolderId: string, data: Record<string, unknown>) {
  const name = asStr(data.name, 'Imported Party');
  const description = typeof data.description === 'string' ? data.description : null;
  const rank = typeof data.rank === 'string' ? data.rank : null;
  const credits = asInt(data.credits);

  await prisma.party.upsert({
    where: { driveFolderId },
    create: {
      driveFolderId,
      createdById: userId,
      name,
      description,
      rank,
      credits,
      inviteCode: driveFolderId.slice(-9).toUpperCase(),
    },
    update: { name, description, rank, credits },
  });
}
