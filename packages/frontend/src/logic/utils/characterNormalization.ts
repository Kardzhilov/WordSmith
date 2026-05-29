import { Character } from '../../types/Character';

/**
 * Normalize a raw or partial Character object into a well-formed Character.
 *
 * This is a pure function — it never mutates its inputs and has no side effects.
 * Use it after loading a character from storage or before committing to state.
 *
 * @param newData      The incoming character data (full load or partial update).
 * @param defaults     The default character template.
 * @param currentChar  The current character state (used for partial merges).
 */
export const normalizeCharacter = (
  newData: Character,
  defaults: Character,
  currentChar?: Character,
): Character => {
  const isFullLoad = Boolean(newData.id && newData.species);

  const base = isFullLoad
    ? { ...defaults, ...newData }
    : { ...defaults, ...(currentChar ?? {}), ...newData };

  // Deep copy to avoid shared references
  const char: Character = JSON.parse(JSON.stringify(base));

  // Words array
  if (newData.words && Array.isArray(newData.words)) {
    char.words = [...newData.words];
  } else if (!char.words || !Array.isArray(char.words)) {
    char.words = ['', '', ''];
    char.wordsNum = 3;
  }

  const wordsNum = char.wordsNum || 3;
  while (char.words.length < wordsNum) {
    char.words.push('');
  }

  // Required string fields
  if (char.species === undefined) char.species = '';
  if (char.name === undefined) char.name = '';

  // Parties
  if (newData.parties) {
    char.parties = JSON.parse(JSON.stringify(newData.parties));
    if (!Array.isArray(char.parties!.joinedParties)) {
      char.parties!.joinedParties = [];
    }
  } else if (!char.parties) {
    char.parties = { joinedParties: [] };
  }

  // Backfill stable ids on items that require GM review tracking.
  // Browsers expose crypto.randomUUID(); fall back to a Math.random-based id
  // for very old runtimes (tests / jsdom mocks).
  const newId = (): string =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  if (Array.isArray(char.wordPresets)) {
    char.wordPresets = char.wordPresets.map(p =>
      p && typeof p === 'object' && (!p.id || typeof p.id !== 'string') ? { ...p, id: newId() } : p,
    );
  }
  if (Array.isArray(char.learnedSkills)) {
    char.learnedSkills = char.learnedSkills.map(s =>
      s && typeof s === 'object' && (!s.id || typeof s.id !== 'string') ? { ...s, id: newId() } : s,
    );
  }
  if (Array.isArray(char.specialCombatAbilities)) {
    char.specialCombatAbilities = char.specialCombatAbilities.map(a =>
      a && typeof a === 'object' && (!a.id || typeof a.id !== 'string') ? { ...a, id: newId() } : a,
    );
  }

  return char;
};
