

import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { CombatSession } from '../../../types/Combat';
import * as combatService from '../../../services/combatService';
import { NativeAuthContext } from '../../contexts/NativeAuthContext';
import logger from '../../../utils/logger';

interface UseInitiativeSessionReturn {
  session: CombatSession | null;
  isLoading: boolean;
  saveError: string | null;
  updateSession: (updater: (prev: CombatSession) => CombatSession) => void;
  createSession: () => void;
  deleteSession: () => Promise<void>;
  retrySave: () => void;
  dismissError: () => void;
}

export function useInitiativeSession(): UseInitiativeSessionReturn {
  const { user: nativeUser } = useContext(NativeAuthContext);

  const [session, setSession] = useState<CombatSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveFailureCountRef = useRef(0);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const loadSession = async () => {
      setIsLoading(true);
      try {
        const savedSession = await combatService.loadCombatSessionApi();
        if (savedSession) {
          setSession(savedSession);
        }
      } catch (error) {
        logger.error('Failed to load combat session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (nativeUser) {
      loadSession();
    } else {
      setSession(null);
      setIsLoading(false);
    }
  }, [nativeUser]);

  useEffect(() => {
    if (!session || session.participants.length === 0) {
      return;
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await combatService.saveCombatSessionApi(session);

        saveFailureCountRef.current = 0;
        setSaveError(null);

        if (retryTimeoutRef.current) {
          clearTimeout(retryTimeoutRef.current);
        }
      } catch (error) {
        logger.error('Failed to save combat session:', error);
        saveFailureCountRef.current += 1;

        if (saveFailureCountRef.current <= 3) {
          const delays = [500, 2000, 5000]; // 0.5s, 2s, 5s
          const delay = delays[saveFailureCountRef.current - 1];

          logger.debug(`Save retry ${saveFailureCountRef.current}/3 in ${delay}ms`);

          retryTimeoutRef.current = setTimeout(async () => {
            try {
              await combatService.saveCombatSessionApi(session);
              saveFailureCountRef.current = 0;
              setSaveError(null);
            } catch (retryError) {
              logger.error(`Retry ${saveFailureCountRef.current} failed:`, retryError);

              if (saveFailureCountRef.current >= 3) {
                setSaveError('Combat session could not be saved. Check your connection.');
              }
            }
          }, delay);
        } else {
          setSaveError('Combat session could not be saved. Check your connection.');
        }
      }
    }, 200);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [session]);
  const updateSession = useCallback((updater: (prev: CombatSession) => CombatSession) => {
    setSession(prev => {
      if (!prev) return prev;
      return updater(prev);
    });
  }, []);

  const createSession = useCallback(() => {
    const newSession = combatService.createCombatSession();
    setSession(newSession);
    saveFailureCountRef.current = 0;
    setSaveError(null);
  }, []);

  const deleteSession = useCallback(async () => {
    if (session) {
      try {
        await combatService.deleteCombatSessionApi();
      } catch (error) {
        logger.error('Failed to delete combat session:', error);
      }
    }
    setSession(null);
    saveFailureCountRef.current = 0;
    setSaveError(null);
  }, [session]);

  const retrySave = useCallback(async () => {
    if (!session) return;

    setSaveError(null);
    saveFailureCountRef.current = 0;

    try {
      await combatService.saveCombatSessionApi(session);
    } catch (error) {
      logger.error('Manual retry failed:', error);
      setSaveError('Combat session could not be saved. Check your connection.');
    }
  }, [session]);

  const dismissError = useCallback(() => {
    setSaveError(null);
  }, []);

  return {
    session,
    isLoading,
    saveError,
    updateSession,
    createSession,
    deleteSession,
    retrySave,
    dismissError
  };
}
