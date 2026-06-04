import { Character } from '../../types/Character';


export const normalizeCharacter = (
  newData: Character,
  defaults: Character,
  currentChar?: Character,
): Character => {
  const isFullLoad = Boolean(newData.id && newData.species);

  const base = isFullLoad
    ? { ...defaults, ...newData }
    : { ...defaults, ...(currentChar ?? {}), ...newData };

  const char: Character = JSON.parse(JSON.stringify(base));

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

  if (char.species === undefined) char.species = '';
  if (char.name === undefined) char.name = '';

  if (newData.parties) {
    char.parties = JSON.parse(JSON.stringify(newData.parties));
    if (!Array.isArray(char.parties!.joinedParties)) {
      char.parties!.joinedParties = [];
    }
  } else if (!char.parties) {
    char.parties = { joinedParties: [] };
  }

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
