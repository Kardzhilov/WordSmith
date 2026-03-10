import { useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../components/contexts/AuthContextProvider';
import { useCache } from '../contexts/CacheContext';
import { monsterService } from '../services/monsterService';
import { loadCampaignsFromDrive } from '../logic/utils/campaignUtils';
import { loadPeopleFromDrive } from '../logic/utils/peopleUtils';
import { ensureGameMasterFolderExists } from '../logic/utils/driveFolderUtils';
import logger from '../utils/logger';

/** Cache keys used by GM subpages — must match what useCachedData consumers use. */
const CACHE_KEYS = {
  bestiary: 'bestiary-monsters',
  campaigns: 'campaigns',
  people: 'people-data',
} as const;

/** Cache durations matching each subpage's own cacheDuration setting. */
const CACHE_DURATIONS = {
  bestiary: 10 * 60 * 1000,
  campaigns: 5 * 60 * 1000,
  people: 5 * 60 * 1000,
} as const;

/**
 * Background-prefetches data that other pages will need, so navigating
 * to GM pages or character sub-pages feels instant.
 *
 * Intentionally excludes Party data — the user wants that fetched fresh
 * each time the Party page is visited.
 *
 * Runs once per session after the user is signed in and the Google API
 * client is ready. Waits a short period to let the primary character
 * load complete first.
 */
export function usePrefetchData(): void {
  const { isSignedIn, isGapiReady } = useContext(AuthContext);
  const { getCache, setCache } = useCache();
  const hasPrefetched = useRef(false);

  useEffect(() => {
    if (!isSignedIn || !isGapiReady || hasPrefetched.current) return;

    hasPrefetched.current = true;

    // Let the character data load first, then prefetch the rest.
    const timer = setTimeout(async () => {
      logger.debug('[Prefetch] Starting background data prefetch…');

      // 1. Ensure the GameMaster folder tree exists (avoids the
      //    "Setting up your Game Master workspace…" spinner later).
      try {
        await ensureGameMasterFolderExists();
      } catch (e) {
        logger.warn('[Prefetch] GM folder setup failed:', e);
      }

      // 2. Bestiary (static + Drive monsters)
      if (!getCache(CACHE_KEYS.bestiary)) {
        try {
          const monsters = await monsterService.loadAllMonsters();
          setCache(CACHE_KEYS.bestiary, monsters, CACHE_DURATIONS.bestiary);
          logger.debug('[Prefetch] Bestiary cached');
        } catch (e) {
          logger.warn('[Prefetch] Bestiary prefetch failed:', e);
        }
      }

      // 3. Campaigns / Notes
      if (!getCache(CACHE_KEYS.campaigns)) {
        try {
          const campaigns = await loadCampaignsFromDrive();
          setCache(CACHE_KEYS.campaigns, campaigns, CACHE_DURATIONS.campaigns);
          logger.debug('[Prefetch] Campaigns cached');
        } catch (e) {
          logger.warn('[Prefetch] Campaigns prefetch failed:', e);
        }
      }

      // 4. People / NPCs
      if (!getCache(CACHE_KEYS.people)) {
        try {
          const people = await loadPeopleFromDrive();
          setCache(CACHE_KEYS.people, people, CACHE_DURATIONS.people);
          logger.debug('[Prefetch] People cached');
        } catch (e) {
          logger.warn('[Prefetch] People prefetch failed:', e);
        }
      }

      logger.debug('[Prefetch] Background prefetch complete');
    }, 2000);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hasPrefetched ref guards single execution; getCache/setCache are ref-backed and stable
  }, [isSignedIn, isGapiReady]);
}
