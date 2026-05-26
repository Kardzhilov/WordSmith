import { apiRequest } from '../../services/apiClient';
import type { SharedStats } from '../../types/SharedStats';

export interface ShareLinkValidationResult {
  valid: boolean;
  fileId?: string;
  error?: string;
}

export const extractFileIdFromLink = (link: string): string | null => {
  const raw = (link || '').trim();
  if (!raw) return null;

  const idLike = /^[A-Za-z0-9_-]{8,}$/;
  if (idLike.test(raw)) return raw;

  const match = raw.match(/\/d\/([A-Za-z0-9_-]{8,})|[?&]id=([A-Za-z0-9_-]{8,})/);
  return match?.[1] || match?.[2] || null;
};

export const validateShareLink = async (link: string): Promise<ShareLinkValidationResult> => {
  const fileId = extractFileIdFromLink(link);
  if (!fileId) {
    return { valid: false, error: 'Invalid share link format. Paste a valid link or token.' };
  }
  return { valid: true, fileId };
};

export const fetchSharedStats = async (shareFileId: string): Promise<SharedStats> => {
  const response = await apiRequest<{
    version?: string;
    lastUpdated?: string;
    characterId?: string;
    characterName?: string;
    species?: string;
    level?: number;
    xp?: number;
    stats?: {
      health?: { current?: number; max?: number };
      stamina?: { current?: number; max?: number };
      defence?: number;
      regen?: number;
      speed?: number;
    };
    words?: string[];
  }>(`/gm/shared-stats/${encodeURIComponent(shareFileId)}`);

  if (!response) {
    throw new Error('Shared stats not found.');
  }

  return {
    version: response.version ?? '1.0',
    lastUpdated: response.lastUpdated ?? new Date().toISOString(),
    characterId: response.characterId ?? shareFileId,
    characterName: response.characterName ?? 'Unknown Character',
    species: response.species ?? 'Unknown',
    level: response.level ?? 1,
    xp: response.xp ?? 0,
    stats: {
      health: {
        current: response.stats?.health?.current ?? 0,
        max: response.stats?.health?.max ?? 0,
      },
      stamina: {
        current: response.stats?.stamina?.current ?? 0,
        max: response.stats?.stamina?.max ?? 0,
      },
      defence: response.stats?.defence ?? 0,
      regen: response.stats?.regen ?? 0,
      speed: response.stats?.speed ?? 0,
    },
    words: response.words ?? [],
  };
};
