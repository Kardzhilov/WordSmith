import { Character } from '../../types/Character';
import { Party } from '../../types/Party';

interface PartyRef {
  id: string;
  name: string;
}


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
