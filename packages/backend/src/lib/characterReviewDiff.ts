import type { Prisma, PrismaClient, ReviewItemType } from '@prisma/client';

type Tx = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>;

interface ItemWithId {
  id?: string;
  [k: string]: unknown;
}

function isRecordArray(v: unknown): v is ItemWithId[] {
  return Array.isArray(v) && v.every(x => x !== null && typeof x === 'object');
}

function indexById(items: ItemWithId[]): Map<string, ItemWithId> {
  const map = new Map<string, ItemWithId>();
  for (const it of items) {
    if (typeof it.id === 'string' && it.id.length > 0) map.set(it.id, it);
  }
  return map;
}

function stableStringify(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  const obj = v as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
}

function equalDeep(a: unknown, b: unknown): boolean {
  return stableStringify(a) === stableStringify(b);
}

interface DiffField {
  field: 'specialCombatAbilities' | 'wordPresets' | 'learnedSkills';
  type: ReviewItemType;
}

const FIELDS: DiffField[] = [
  { field: 'specialCombatAbilities', type: 'SPECIAL_COMBAT_ABILITY' },
  { field: 'wordPresets', type: 'WORD_PRESET' },
  { field: 'learnedSkills', type: 'LEARNED_SKILL' },
];

export interface ReviewNoteInput {
  itemType: ReviewItemType;
  itemKey: string;
  note: string;
}

/**
 * Compare previous and next character snapshots and upsert PENDING review
 * requests for any new or modified Special Combat Ability / Word Preset /
 * Learned Skill, and delete review requests for removed items.
 *
 * Items without a stable `id` are skipped.
 */
export async function syncCharacterReviewRequests(
  tx: Tx,
  characterId: string,
  previous: Record<string, unknown>,
  next: Record<string, unknown>,
  reviewNotes: ReviewNoteInput[] = [],
): Promise<void> {
  const notesByKey = new Map<string, string>();
  for (const n of reviewNotes) {
    notesByKey.set(`${n.itemType}:${n.itemKey}`, n.note);
  }

  for (const { field, type } of FIELDS) {
    const prevRaw = previous[field];
    const nextRaw = next[field];
    // If caller did not send this field on update, treat as unchanged.
    if (nextRaw === undefined) continue;

    const prevArr = isRecordArray(prevRaw) ? prevRaw : [];
    const nextArr = isRecordArray(nextRaw) ? nextRaw : [];
    const prevMap = indexById(prevArr);
    const nextMap = indexById(nextArr);

    // Deleted items → clear their review rows.
    const removedKeys: string[] = [];
    for (const key of prevMap.keys()) {
      if (!nextMap.has(key)) removedKeys.push(key);
    }
    if (removedKeys.length > 0) {
      await tx.characterReviewRequest.deleteMany({
        where: { characterId, itemType: type, itemKey: { in: removedKeys } },
      });
    }

    // New or modified items → upsert PENDING.
    for (const [key, nextItem] of nextMap) {
      const prevItem = prevMap.get(key);
      const isNew = !prevItem;
      const isModified = !isNew && !equalDeep(prevItem, nextItem);
      if (!isNew && !isModified) continue;

      const playerNote = notesByKey.get(`${type}:${key}`) ?? null;

      await tx.characterReviewRequest.upsert({
        where: {
          characterId_itemType_itemKey: { characterId, itemType: type, itemKey: key },
        },
        create: {
          characterId,
          itemType: type,
          itemKey: key,
          itemSnapshot: nextItem as unknown as Prisma.InputJsonValue,
          status: 'PENDING',
          playerNote,
        },
        update: {
          itemSnapshot: nextItem as unknown as Prisma.InputJsonValue,
          status: 'PENDING',
          playerNote,
          gmNote: null,
          reviewedById: null,
          reviewedAt: null,
        },
      });
    }
  }

  // Allow "request review" without data change: any reviewNote that matches an
  // existing item but didn't get processed above should still upsert/update.
  for (const note of reviewNotes) {
    if (!notesByKey.has(`${note.itemType}:${note.itemKey}`)) continue;
    const field = FIELDS.find(f => f.type === note.itemType);
    if (!field) continue;
    const nextRaw = next[field.field];
    const nextArr = isRecordArray(nextRaw) ? nextRaw : [];
    const item = nextArr.find(x => typeof x.id === 'string' && x.id === note.itemKey);
    if (!item) continue;
    // Was it already handled (new/modified)? If yes, skip.
    const prevRaw = previous[field.field];
    const prevArr = isRecordArray(prevRaw) ? prevRaw : [];
    const prevItem = prevArr.find(x => typeof x.id === 'string' && x.id === note.itemKey);
    const alreadyHandled = !prevItem || !equalDeep(prevItem, item);
    if (alreadyHandled) continue;

    await tx.characterReviewRequest.upsert({
      where: {
        characterId_itemType_itemKey: { characterId, itemType: note.itemType, itemKey: note.itemKey },
      },
      create: {
        characterId,
        itemType: note.itemType,
        itemKey: note.itemKey,
        itemSnapshot: item as unknown as Prisma.InputJsonValue,
        status: 'PENDING',
        playerNote: note.note,
      },
      update: {
        itemSnapshot: item as unknown as Prisma.InputJsonValue,
        status: 'PENDING',
        playerNote: note.note,
        gmNote: null,
        reviewedById: null,
        reviewedAt: null,
      },
    });
  }
}
