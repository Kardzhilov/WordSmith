import { Character } from '../../types/Character';
import { migrateCharacter } from '../characterMigration';

/**
 * Serialize a character to a downloadable JSON blob and trigger a browser download.
 */
export const exportCharacter = (character: Character): void => {
  // Strip the Drive file ID to avoid confusion when importing elsewhere
  const { id: _id, ...exportData } = character;
  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${character.name || 'character'}.json`;
  document.body.appendChild(anchor);
  anchor.click();

  // Cleanup
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

/**
 * Read and validate a character JSON file selected by the user.
 *
 * Runs schema migration so older exports remain compatible.
 * Returns the validated Character or throws with a user-friendly message.
 */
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

        // Basic shape validation
        if (!character.name || typeof character.name !== 'string') {
          reject(new Error('Invalid character file: missing "name" field.'));
          return;
        }
        if (!character.species || typeof character.species !== 'string') {
          reject(new Error('Invalid character file: missing "species" field.'));
          return;
        }

        // Ensure the imported character gets a fresh ID (will be assigned on save)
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
