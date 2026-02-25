import React, { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { Party, Quest } from '../../types/Party';
import * as partyService from '../../services/partyService';
import { ActiveCharacterContext } from './ActiveCharacter';
import { AuthContext } from './AuthContextProvider';

// Define the shape of the context
interface PartyContextType {
  party: Party | null;
  isLoadingParty: boolean;
  error: string | null;
  createNewParty: (name: string, description: string) => Promise<void>;
  joinExistingParty: (partyId: string) => Promise<void>;
  leaveCurrentParty: () => Promise<void>;
  deleteParty: () => Promise<void>;
  addPartyQuest: (title: string, description: string, rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S', reward: string) => Promise<void>;
  updatePartyQuest: (questId: string, updates: Partial<Quest>) => Promise<void>;
  addPartyLoot: (name: string, description: string, quantity: number) => Promise<void>;
  updatePartyNotes: (notes: string) => Promise<void>;
  refreshParty: (forcePartyId?: string) => Promise<Party | undefined>;
  partySaveInProgress: boolean;
  setIsPartyPageActive: (isActive: boolean) => void;
  updateParty: (updates: { name?: string; description?: string; rank?: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' }) => Promise<void>;
  updatePartyCredits: (credits: number) => Promise<void>;
}

// Create the context with a default value
const PartyContext = createContext<PartyContextType | undefined>(undefined);

// Party provider component
export const PartyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [party, setParty] = useState<Party | null>(null);
  const [isLoadingParty, setIsLoadingParty] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [partySaveInProgress, setPartySaveInProgress] = useState<boolean>(false);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);
  const [isPartyPageActive, setIsPartyPageActive] = useState<boolean>(false);
  // Keep track of the previous character ID to detect character changes
  const prevCharacterIdRef = useRef<string | undefined>(undefined);
  
  const { character, setCharacter, saveCharacter } = useContext(ActiveCharacterContext);
  const { isSignedIn, userEmail, getCurrentUserEmail, refreshUserEmail } = useContext(AuthContext);
  
  // Effect to load party when character changes or on initial load
  useEffect(() => {
    // If no character or not signed in, clear party state
    if (!isSignedIn || !character) {
      if (party !== null) {
        console.log('Clearing party state - no character or not signed in');
        setParty(null);
        setError(null);
      }
      return;
    }
    
    // Check if we've switched to a different character
    const currentCharacterId = character.id;
    const characterChanged = prevCharacterIdRef.current !== currentCharacterId;
    
    if (characterChanged) {
      console.log(`Character changed from ${prevCharacterIdRef.current} to ${currentCharacterId}`);
    }
    
    // Update the previous character ID ref
    prevCharacterIdRef.current = currentCharacterId;
    
    // If character has an active party, load it
    if (character.parties && character.parties.activePartyId) {
      const activePartyId = character.parties.activePartyId;
      loadParty(activePartyId);
    } else {
      // Character has no party - clear party state if we switched characters or
      // if we somehow have party data for a character without a party association
      if (characterChanged && party !== null) {
        console.log('Clearing party state - switched to character without party');
        setParty(null);
        setError(null);
      } else if (party !== null) {
        // This case shouldn't happen often, but handle it anyway
        console.log('Character has no active party but party state exists - clearing');
        setParty(null);
      } else {
        console.log('Character has no active party - ready for party creation/joining');
      }
    }
    // We intentionally omit party from the dependency array to avoid potential re-render loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character?.id, character?.parties?.activePartyId, isSignedIn]);
  
  // Set up polling to check for party updates
  useEffect(() => {
    // Clear any existing interval
    if (pollInterval) {
      clearInterval(pollInterval);
      setPollInterval(null);
    }
    
    if (!party || !isSignedIn || !isPartyPageActive) {
      return;
    }
    
    console.log('Starting party polling as party page is active');
    
    // Keep track of consecutive errors
    let errorCount = 0;
    const MAX_ERRORS = 5; // Stop polling after 5 consecutive errors
    
    const interval = setInterval(async () => {
      try {
        await refreshParty();
        // Reset error count on success
        errorCount = 0;
      } catch (err) {
        errorCount++;
        console.warn(`Party refresh error (${errorCount}/${MAX_ERRORS}):`, err);
        if (errorCount >= MAX_ERRORS) {
          console.error(`Stopping party polling after ${MAX_ERRORS} consecutive errors`);
          clearInterval(interval);
          setPollInterval(null);
        }
      }
    }, 10000); // Check every 10 seconds
    
    setPollInterval(interval);
    
    return () => {
      clearInterval(interval);
      setPollInterval(null);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- party/pollInterval/refreshParty excluded to avoid infinite polling restart loops
  }, [party?.id, isSignedIn, isPartyPageActive]);
  
  // Load party data by ID
  const loadParty = async (partyId: string) => {
    try {
      console.log('Loading party with ID:', partyId);
      setIsLoadingParty(true);
      setError(null);
      
      const partyData = await partyService.getPartyData(partyId);
      console.log('Loaded party data:', partyData);
      console.log('Party members count:', partyData.members?.length || 0);
      console.log('Party members:', partyData.members);
      setParty(partyData);
    } catch (err) {
      console.error('Error loading party:', err);
      setError('Failed to load party data. Check your connection and try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Create a new party
  const createNewParty = async (name: string, description: string) => {
    try {
      if (!character || !isSignedIn) {
        throw new Error('You must be signed in with an active character to create a party.');
      }
      
      setIsLoadingParty(true);
      setError(null);
      
      // Get email - first try direct methods, then refresh if necessary
      let email = userEmail || getCurrentUserEmail();
      
      // If still no email, try refreshing authentication
      if (!email) {
        console.log('Attempting to refresh auth to get email for party creation');
        email = await refreshUserEmail();
      }
      
      if (!email) {
        throw new Error('Unable to get user email. Please try signing out and signing in again.');
      }
      
      console.log(`Creating party as ${email}`);
      
      // Create the party using the email
      const newParty = await partyService.createParty(name, description, character, email);
      setParty(newParty);
      
      // Update the character's parties
      const now = new Date().toISOString();
      const updatedCharacter = { ...character };
      
      if (!updatedCharacter.parties) {
        updatedCharacter.parties = {
          activePartyId: newParty.id,
          joinedParties: [
            {
              id: newParty.id,
              name: newParty.name,
              joinedAt: now,
            },
          ],
        };
      } else {
        updatedCharacter.parties.activePartyId = newParty.id;
        
        if (!updatedCharacter.parties.joinedParties) {
          updatedCharacter.parties.joinedParties = [];
        }
        
        // Add to joined parties if not already present
        if (!updatedCharacter.parties.joinedParties.find(p => p.id === newParty.id)) {
          updatedCharacter.parties.joinedParties.push({
            id: newParty.id,
            name: newParty.name,
            joinedAt: now,
          });
        }
      }
      
      setCharacter(updatedCharacter);
      
      // Save the character to preserve the party membership
      try {
        console.log('Saving character to persist party membership after creating party');
        await saveCharacter();
      } catch (saveErr) {
        console.error('Error saving character after creating party:', saveErr);
        // Don't throw here - we've already created the party, just notify the user
        setError('Created party but failed to save character. Your party membership might not persist after logout.');
      }
    } catch (err) {
      console.error('Error creating party:', err);
      setError(err instanceof Error ? err.message : 'Failed to create party. Please try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Join an existing party
  const joinExistingParty = async (partyId: string) => {
    try {
      if (!character || !isSignedIn) {
        throw new Error('You must be signed in with an active character to join a party.');
      }
      
      setIsLoadingParty(true);
      setError(null);
      
      // Get email - first try direct methods, then refresh if necessary
      let email = userEmail || getCurrentUserEmail();
      
      // If still no email, try refreshing authentication
      if (!email) {
        console.log('Attempting to refresh auth to get email for joining party');
        email = await refreshUserEmail();
      }
      
      if (!email) {
        throw new Error('Unable to get user email. Please try signing out and signing in again.');
      }
      
      console.log(`Joining party ${partyId} as ${email}`);
      
      // Join the party with the character
      const joinedParty = await partyService.joinParty(partyId, character);
      setParty(joinedParty);
      
      // Update the character's parties
      const now = new Date().toISOString();
      const updatedCharacter = { ...character };
      
      if (!updatedCharacter.parties) {
        updatedCharacter.parties = {
          activePartyId: joinedParty.id,
          joinedParties: [
            {
              id: joinedParty.id,
              name: joinedParty.name,
              joinedAt: now,
            },
          ],
        };
      } else {
        updatedCharacter.parties.activePartyId = joinedParty.id;
        
        if (!updatedCharacter.parties.joinedParties) {
          updatedCharacter.parties.joinedParties = [];
        }
        
        // Add to joined parties if not already present
        if (!updatedCharacter.parties.joinedParties.find(p => p.id === joinedParty.id)) {
          updatedCharacter.parties.joinedParties.push({
            id: joinedParty.id,
            name: joinedParty.name,
            joinedAt: now,
          });
        }
      }
      
      setCharacter(updatedCharacter);
      
      // Save the character to preserve the party membership
      try {
        console.log('Saving character to persist party membership after joining party');
        await saveCharacter();
      } catch (saveErr) {
        console.error('Error saving character after joining party:', saveErr);
        // Don't throw here - we've already joined the party, just notify the user
        setError('Joined party but failed to save character. Your party membership might not persist after logout.');
      }
    } catch (err) {
      console.error('Error joining party:', err);
      setError(err instanceof Error ? err.message : 'Failed to join party. Check the party ID and try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Leave the current party
  const leaveCurrentParty = async () => {
    try {
      if (!character || !party || !isSignedIn) {
        throw new Error('You must be signed in with an active character in a party to leave.');
      }
      
      // Check for invalid party ID
      if (!party.id || party.id === 'undefined') {
        console.error('Invalid party ID detected:', party.id);
        
        // Handle the case of invalid party ID gracefully
        const updatedCharacter = { ...character };
        
        if (updatedCharacter.parties) {
          // Remove the invalid party ID from the character
          updatedCharacter.parties.activePartyId = undefined;
          
          // Remove from joined parties if it exists
          if (updatedCharacter.parties.joinedParties) {
            updatedCharacter.parties.joinedParties = updatedCharacter.parties.joinedParties.filter(
              p => p.id !== party.id
            );
          }
        }
        
        setCharacter(updatedCharacter);
        setParty(null);
        
        // Save the character to persist the removal
        try {
          console.log('Saving character to persist removal of invalid party');
          await saveCharacter();
        } catch (saveErr) {
          console.error('Error saving character after removing invalid party:', saveErr);
        }
        
        return;
      }
      
      setIsLoadingParty(true);
      setError(null);
      
      try {
        // Leave the party
        await partyService.leaveParty(party.id, character);
      } catch (leaveError) {
        console.error('Error from leave party API:', leaveError);
        // Continue with removing from local state even if API fails
      }
      
      // Update the character's parties
      const updatedCharacter = { ...character };
      
      if (updatedCharacter.parties) {
        // Remove from active party if it's the current one
        if (updatedCharacter.parties.activePartyId === party.id) {
          updatedCharacter.parties.activePartyId = undefined;
        }
        
        // Remove from joined parties
        if (updatedCharacter.parties.joinedParties) {
          updatedCharacter.parties.joinedParties = updatedCharacter.parties.joinedParties.filter(
            p => p.id !== party.id
          );
        }
      }
      
      setCharacter(updatedCharacter);
      setParty(null);
      
      // Save the character to persist the party removal
      try {
        console.log('Saving character to persist party removal after leaving party');
        await saveCharacter();
      } catch (saveErr) {
        console.error('Error saving character after leaving party:', saveErr);
        // Don't throw here - we've already left the party, just notify the user
        setError('Left party but failed to save character. Your party status might not update correctly after logout.');
      }
    } catch (err) {
      console.error('Error leaving party:', err);
      setError('Failed to leave party. Please try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Delete the current party (only allowed for the creator)
  const deleteParty = async () => {
    try {
      if (!character || !party || !isSignedIn) {
        throw new Error('You must be signed in with an active character in a party to delete it.');
      }
      
      // Get user email for verification
      const userEmail = getCurrentUserEmail();
      
      if (!userEmail) {
        throw new Error('Unable to verify party creator. Please try signing out and signing in again.');
      }
      
      // Check if this user is the creator of the party
      if (party.createdBy !== userEmail) {
        throw new Error('Only the party creator can delete the party.');
      }
      
      setIsLoadingParty(true);
      setError(null);
      
      // Delete the party
      await partyService.deleteParty(party.id);
      
      // Update the character's parties
      const updatedCharacter = { ...character };
      
      if (updatedCharacter.parties) {
        // Remove from active party if it's the current one
        if (updatedCharacter.parties.activePartyId === party.id) {
          updatedCharacter.parties.activePartyId = undefined;
        }
        
        // Remove from joined parties
        if (updatedCharacter.parties.joinedParties) {
          updatedCharacter.parties.joinedParties = updatedCharacter.parties.joinedParties.filter(
            p => p.id !== party.id
          );
        }
      }
      
      setCharacter(updatedCharacter);
      setParty(null);
      
      // Save the character to persist the change
      try {
        console.log('Saving character after deleting party');
        await saveCharacter();
      } catch (saveErr) {
        console.error('Error saving character after deleting party:', saveErr);
      }
    } catch (err) {
      console.error('Error deleting party:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete party. Please try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Refresh party data
  const refreshParty = async (forcePartyId?: string) => {
    if (partySaveInProgress) {
      console.log('RefreshParty skipped - save in progress', { partySaveInProgress });
      return;
    }

    // Check if character has a party to refresh
    const activePartyId = character?.parties?.activePartyId;
    console.log('RefreshParty debug:', {
      hasCharacter: !!character,
      characterId: character?.id,
      hasParties: !!character?.parties,
      activePartyId: activePartyId,
      hasExistingParty: !!party,
      existingPartyId: party?.id,
      forcePartyId: forcePartyId
    });

    // Use forced party ID, existing party ID, or character's active party ID
    const partyIdToRefresh = forcePartyId || party?.id || activePartyId;
    if (!partyIdToRefresh) {
      console.log('RefreshParty skipped - no party ID available (activePartyId:', activePartyId, ', partyId:', party?.id, ', forcePartyId:', forcePartyId, ')');
      return;
    }
    
    try {
      console.log('Refreshing party data for party:', partyIdToRefresh);
      // Use a timeout to prevent hanging forever
      const refreshPromise = partyService.getPartyData(partyIdToRefresh);
      const refreshedParty = await Promise.race([
        refreshPromise,
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Party refresh timed out')), 8000)
        )
      ]) as Party;
      
      console.log('Refreshed party data:', refreshedParty);
      console.log('Party members count:', refreshedParty.members?.length || 0);
      
      // Only update if there are actual changes or if we didn't have party data before
      if (!party || JSON.stringify(refreshedParty) !== JSON.stringify(party)) {
        console.log('Party data changed or newly loaded, updating...');
        setParty(refreshedParty);
      } else {
        console.log('Party data unchanged');
      }
      
      return refreshedParty;
    } catch (err) {
      console.error('Error refreshing party data:', err);
      // Don't set an error here to avoid constant error notifications during background polling
      
      // Re-throw so the polling error handler can count errors
      throw err;
    }
  };
  
  // Add a quest to the party
  const addPartyQuest = async (title: string, description: string, rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S', reward: string) => {
    if (!party) {
      return;
    }
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      
      const updatedParty = await partyService.addQuest(party.id, title, description, rank, reward);
      setParty(updatedParty);
    } catch (err) {
      console.error('Error adding quest:', err);
      setError('Failed to add quest. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update a quest
  const updatePartyQuest = async (questId: string, updates: Partial<Quest>) => {
    if (!party) {
      return;
    }
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      
      const updatedParty = await partyService.updateQuest(party.id, questId, updates);
      setParty(updatedParty);
    } catch (err) {
      console.error('Error updating quest:', err);
      setError('Failed to update quest. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Add loot to the party
  const addPartyLoot = async (name: string, description: string, quantity: number) => {
    if (!party) {
      return;
    }
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      
      const updatedParty = await partyService.addLoot(party.id, name, description, quantity);
      setParty(updatedParty);
    } catch (err) {
      console.error('Error adding loot:', err);
      setError('Failed to add loot. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update party notes
  const updatePartyNotes = async (notes: string) => {
    if (!party) {
      return;
    }
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      
      const updatedParty = await partyService.updatePartyNotes(party.id, notes);
      setParty(updatedParty);
    } catch (err) {
      console.error('Error updating party notes:', err);
      setError('Failed to update party notes. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update party
  const updateParty = async (updates: { name?: string; description?: string; rank?: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' }) => {
    if (!party) {
      return;
    }
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      
      const updatedParty = await partyService.updateParty(party.id, updates);
      setParty(updatedParty);
    } catch (err) {
      console.error('Error updating party:', err);
      setError('Failed to update party. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update party credits
  const updatePartyCredits = async (credits: number) => {
    if (!party) {
      return;
    }
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      
      const updatedParty = await partyService.updatePartyCredits(party.id, credits);
      setParty(updatedParty);
    } catch (err) {
      console.error('Error updating party credits:', err);
      setError('Failed to update party credits. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  return (
    <PartyContext.Provider
      value={{
        party,
        isLoadingParty,
        error,
        createNewParty,
        joinExistingParty,
        leaveCurrentParty,
        deleteParty,
        addPartyQuest,
        updatePartyQuest,
        addPartyLoot,
        updatePartyNotes,
        refreshParty,
        partySaveInProgress,
        setIsPartyPageActive,
        updateParty,
        updatePartyCredits,
      }}
    >
      {children}
    </PartyContext.Provider>
  );
};

// Hook to use the party context
// eslint-disable-next-line react-refresh/only-export-components
export const useParty = () => {
  const context = useContext(PartyContext);
  if (context === undefined) {
    throw new Error('useParty must be used within a PartyProvider');
  }
  return context;
}; 