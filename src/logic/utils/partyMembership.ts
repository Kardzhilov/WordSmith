import { Character } from '../../types/Character';

interface PartyRef {
  id: string;
  name: string;
}

/**
 * Add a party to a character's membership list and set it as the active party.
 * Pure function — returns a new Character without mutating the input.
 */
export const addPartyToCharacter = (
  character: Character,
  party: PartyRef,
): Character => {
  const now = new Date().toISOString();
  const updated = { ...character };

  if (!updated.parties) {
    updated.parties = {
      activePartyId: party.id,
      joinedParties: [{ id: party.id, name: party.name, joinedAt: now }],
    };
  } else {
    updated.parties = { ...updated.parties };
    updated.parties.activePartyId = party.id;

    if (!updated.parties.joinedParties) {
      updated.parties.joinedParties = [];
    } else {
      updated.parties.joinedParties = [...updated.parties.joinedParties];
    }

    if (!updated.parties.joinedParties.find(p => p.id === party.id)) {
      updated.parties.joinedParties.push({
        id: party.id,
        name: party.name,
        joinedAt: now,
      });
    }
  }

  return updated;
};

/**
 * Remove a party from a character's membership list.
 * If the removed party was active, clears the active party.
 * Pure function — returns a new Character without mutating the input.
 */
export const removePartyFromCharacter = (
  character: Character,
  partyId: string,
): Character => {
  const updated = { ...character };

  if (updated.parties) {
    updated.parties = { ...updated.parties };

    if (updated.parties.activePartyId === partyId) {
      updated.parties.activePartyId = undefined;
    }

    if (updated.parties.joinedParties) {
      updated.parties.joinedParties = updated.parties.joinedParties.filter(
        p => p.id !== partyId,
      );
    }
  }

  return updated;
};
