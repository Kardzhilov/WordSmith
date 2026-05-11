import { Character } from "../../types/Character";
import { handleApiRequest } from "./apiRequestHandler";
import { migrateCharacter } from '../characterMigration';
import logger from '../../utils/logger';

export const loadCharacterFromFile = async (fileId: string, setCharacter: (character: Character) => void) => {
    return handleApiRequest(async () => {
        try {
            // Fetch file content
            const fileContentResponse = await window.gapi.client.request({
                path: `/drive/v3/files/${fileId}`,
                params: {
                    alt: "media",
                },
            });
            
            // Parse the JSON
            try {
                const rawData = JSON.parse(fileContentResponse.body);
                const characterData = migrateCharacter(rawData);
                logger.debug("Character data parsed:", characterData);
                
                // Ensure the character has an ID set
                if (!characterData.id) {
                    characterData.id = fileId;
                }
                
                // Ensure the words array is properly structured
                if (!characterData.words || !Array.isArray(characterData.words)) {
                    logger.debug("Character had no words array, creating default");
                    characterData.words = ["", "", ""];
                    characterData.wordsNum = 3;
                }
                
                // Make a fresh copy of the words array to avoid reference issues
                characterData.words = [...characterData.words];
                
                // Ensure the array has at least 3 elements
                while (characterData.words.length < (characterData.wordsNum || 3)) {
                    characterData.words.push("");
                }
                
                logger.debug("Character words after processing:", characterData.words);
                
                // Send the character data to the caller
                setCharacter(characterData);
            } catch (parseError) {
                logger.error("Error parsing character JSON:", parseError);
                logger.debug("Invalid JSON content:", fileContentResponse.body);
                // Return a default character if we can't parse the JSON
                setCharacter({
                    id: fileId,
                    name: 'Error Loading Character',
                    species: '',
                    level: 1,
                    xp: 0,
                    words: ["", "", ""],
                    wordsNum: 3
                } as Character);
            }
        } catch (error) {
            logger.error("Error fetching file content:", error);
            // Notify the caller of the error
            setCharacter({
                id: fileId,
                name: 'Error Loading Character',
                species: '',
                level: 1,
                xp: 0,
                words: ["", "", ""],
                wordsNum: 3
            } as Character);
        }
    });
};

export const handleFileSelect = async (fileId: string, setCharacter: (character: Character) => void) => {
    return loadCharacterFromFile(fileId, setCharacter);
};
