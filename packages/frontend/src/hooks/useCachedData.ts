import { useState, useEffect, useCallback } from 'react';
import { useCache } from '../contexts/CacheContext';
import logger from '../utils/logger';

interface CachedDataState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  isStale: boolean;
}

interface UseCachedDataOptions {
  cacheKey: string;
  cacheDuration?: number; // in milliseconds
  loadImmediately?: boolean;
}

export function useCachedData<T>(
  loadFunction: () => Promise<T>,
  options: UseCachedDataOptions
): CachedDataState<T> & {
  refresh: () => Promise<T | null>;
  invalidate: () => void;
} {
  const { cacheKey, cacheDuration = 5 * 60 * 1000, loadImmediately = true } = options;
  const { getCache, setCache, invalidateCache, updateFromBackground } = useCache();

  const [state, setState] = useState<CachedDataState<T>>({
    data: null,
    loading: false,
    error: null,
    isStale: false
  });

  // Check cache on mount
  useEffect(() => {
    const cachedEntry = getCache<T>(cacheKey);
    
    if (cachedEntry) {
      // Use cached data immediately
      setState({
        data: cachedEntry.data,
        loading: false,
        error: null,
        isStale: cachedEntry.isStale
      });

      // If data is stale, load fresh data in the background
      if (cachedEntry.isStale) {
        loadFreshData(true);
      }
    } else if (loadImmediately) {
      // No cached data, load fresh data
      loadFreshData(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Initialization effect; loadFreshData/getCache are defined after this hook and adding them would cause redundant re-initialization
  }, [cacheKey]);

  const loadFreshData = useCallback(async (isBackgroundLoad = false): Promise<T | null> => {
    if (!isBackgroundLoad) {
      setState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const freshData = await loadFunction();
      
      // Update cache
      setCache(cacheKey, freshData, cacheDuration);
      
      if (isBackgroundLoad) {
        // Background update - just update the cache and mark as not stale
        updateFromBackground(cacheKey, freshData);
        setState(prev => ({ ...prev, data: freshData, isStale: false }));
      } else {
        // Normal load - update state fully
        setState({
          data: freshData,
          loading: false,
          error: null,
          isStale: false
        });
      }
      return freshData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load data';
      
      if (!isBackgroundLoad) {
        setState(prev => ({ ...prev, loading: false, error: errorMessage }));
      } else {
        // For background loads, don't show errors unless there's no cached data
        const cachedEntry = getCache<T>(cacheKey);
        if (!cachedEntry) {
          setState(prev => ({ ...prev, error: errorMessage }));
        }
      }
      logger.error(`Error loading data for ${cacheKey}:`, error);
      return null;
    }
  }, [cacheKey, cacheDuration, loadFunction, setCache, updateFromBackground, getCache]);

  const refresh = useCallback(async (): Promise<T | null> => {
    return await loadFreshData(false);
  }, [loadFreshData]);

  const invalidate = useCallback(() => {
    invalidateCache(cacheKey);
    setState({
      data: null,
      loading: false,
      error: null,
      isStale: false
    });
  }, [cacheKey, invalidateCache]);

  return {
    ...state,
    refresh,
    invalidate
  };
}

export default useCachedData;
