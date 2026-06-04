import { Character } from '../../types/Character';
import { migrateCharacter } from '../characterMigration';


export const exportCharacter = (character: Character): void => {
  const { id: _id, ...exportData } = character;
  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${character.name || 'character'}.json`;
  document.body.appendChild(anchor);
  anchor.click();

  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};


export const importCharacter = (file: File): Promise<Character> => {
  return new Promise((resolve, reject) => {
    if (!file.name.endsWith('.json')) {
      reject(new Error('Please select a .json file.'));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string);
        const character = migrateCharacter(raw);

        if (!character.name || typeof character.name !== 'string') {
          reject(new Error('Invalid character file: missing "name" field.'));
          return;
        }
        if (!character.species || typeof character.species !== 'string') {
          reject(new Error('Invalid character file: missing "species" field.'));
          return;
        }

        character.id = undefined;

        resolve(character);
      } catch (_err) {
        reject(new Error('Failed to parse character file. Make sure it is valid JSON.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file.'));
    };

    reader.readAsText(file);
  });
};
