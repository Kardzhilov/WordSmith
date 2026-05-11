/**
 * useInitiativeSession Hook
 * 
 * Manages combat session state and Google Drive persistence:
 * - Loading session from Drive on mount
 * - Auto-saving with debounce and retry logic
 * - Error handling and notifications
 * - Session creation and deletion
 */

import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { CombatSession } from '../../../types/Combat';
import * as combatService from '../../../services/combatService';
import { NativeAuthContext } from '../../contexts/NativeAuthContext';
import { AuthContext } from '../../contexts/AuthContextProvider';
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
  const { isSignedIn } = useContext(AuthContext);
  const useApi = !!(nativeUser && !isSignedIn);

  const [session, setSession] = useState<CombatSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveFailureCountRef = useRef(0);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Load session on mount
  useEffect(() => {
    const loadSession = async () => {
      setIsLoading(true);
      try {
        const savedSession = useApi
          ? await combatService.loadCombatSessionApi()
          : await combatService.loadCombatSession();
        if (savedSession) {
          setSession(savedSession);
        }
      } catch (error) {
        logger.error('Failed to load combat session:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSession();
  }, [useApi]);
  
  // Save session with debounce and retry logic
  useEffect(() => {
    if (!session || session.participants.length === 0) {
      return;
    }
    
    // Clear any pending save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    // Debounce save by 200ms
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await (useApi ? combatService.saveCombatSessionApi(session) : combatService.saveCombatSession(session));
        
        // Reset failure count on successful save
        saveFailureCountRef.current = 0;
        setSaveError(null);
        
        // Clear any pending retry
        if (retryTimeoutRef.current) {
          clearTimeout(retryTimeoutRef.current);
        }
      } catch (error) {
        logger.error('Failed to save combat session:', error);
        saveFailureCountRef.current += 1;
        
        // Retry logic with exponential backoff
        if (saveFailureCountRef.current <= 3) {
          const delays = [500, 2000, 5000]; // 0.5s, 2s, 5s
          const delay = delays[saveFailureCountRef.current - 1];
          
          logger.debug(`Save retry ${saveFailureCountRef.current}/3 in ${delay}ms`);
          
          retryTimeoutRef.current = setTimeout(async () => {
            try {
              await (useApi ? combatService.saveCombatSessionApi(session) : combatService.saveCombatSession(session));
              saveFailureCountRef.current = 0;
              setSaveError(null);
            } catch (retryError) {
              logger.error(`Retry ${saveFailureCountRef.current} failed:`, retryError);
              
              // After 3 failures, show error notification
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
  }, [session, useApi]);
  const updateSession = useCallback((updater: (prev: CombatSession) => CombatSession) => {
    setSession(prev => {
      if (!prev) return prev;
      return updater(prev);
    });
  }, []);
  
  // Create new session
  const createSession = useCallback(() => {
    const newSession = combatService.createCombatSession();
    setSession(newSession);
    saveFailureCountRef.current = 0;
    setSaveError(null);
  }, []);
  
  // Delete session
  const deleteSession = useCallback(async () => {
    if (session) {
      try {
        await (useApi ? combatService.deleteCombatSessionApi() : combatService.deleteCombatSession());
      } catch (error) {
        logger.error('Failed to delete combat session:', error);
      }
    }
    setSession(null);
    saveFailureCountRef.current = 0;
    setSaveError(null);
  }, [session, useApi]);

  // Manual retry save
  const retrySave = useCallback(async () => {
    if (!session) return;
    
    setSaveError(null);
    saveFailureCountRef.current = 0;
    
    try {
      await (useApi ? combatService.saveCombatSessionApi(session) : combatService.saveCombatSession(session));
    } catch (error) {
      logger.error('Manual retry failed:', error);
      setSaveError('Combat session could not be saved. Check your connection.');
    }
  }, [session, useApi]);
  
  // Dismiss error notification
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
