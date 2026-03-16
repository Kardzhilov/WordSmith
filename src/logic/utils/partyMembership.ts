import { Character } from '../../types/Character';
import { Party } from '../../types/Party';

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

/**
 * Sync the current character's member entry in the party with their latest data.
 * Updates name (and any other fields that may drift) if they differ.
 *
 * Pure function — returns a new Party and a `changed` flag without mutating the input.
 */
export const syncMemberInParty = (
  party: Party,
  character: Character,
): { party: Party; changed: boolean } => {
  if (!character.id) {
    return { party, changed: false };
  }

  const memberIndex = party.members.findIndex(m => m.id === character.id);
  if (memberIndex === -1) {
    return { party, changed: false };
  }

  const member = party.members[memberIndex];
  const nameChanged = member.name !== character.name;
  const speciesChanged = member.species !== character.species;
  const levelChanged = member.level !== character.level;

  if (!nameChanged && !speciesChanged && !levelChanged) {
    return { party, changed: false };
  }

  const updatedMembers = [...party.members];
  updatedMembers[memberIndex] = {
    ...member,
    name: character.name,
    species: character.species,
    level: character.level,
  };

  return {
    party: {
      ...party,
      members: updatedMembers,
      updatedAt: new Date().toISOString(),
    },
    changed: true,
  };
};
