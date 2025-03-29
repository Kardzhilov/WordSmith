import React, { useState } from 'react';
import { TextField, Paper, Modal, Box, Button } from '@mui/material';
import { FaTree } from 'react-icons/fa';
import { TbChartRadar } from 'react-icons/tb';
import CharacterStats from './CharacterStats';
import CharacterWords from './CharacterWords';
import IncreaseStatsSection from './IncreaseStatsSection';
import RadarChart from '../RadarChart';
import { Character } from '../../types/Character';

interface SubPageCharacterProps {
    character: Character;
    finalStats: any;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const SubPageCharacter: React.FC<SubPageCharacterProps> = ({
    character,
    finalStats,
    handleChange,
    setCharacter
}) => {
    const [showIncreaseStats, setShowIncreaseStats] = useState<boolean>(false);
    const [showRadarChart, setShowRadarChart] = useState<boolean>(false);

    const handleWordChange = (index: number, value: string) => {
        setCharacter(prevCharacter => {
            const updatedWords = [...prevCharacter.words];
            updatedWords[index] = value;
            return {
                ...prevCharacter,
                words: updatedWords
            };
        });
    };

    return (
        <>
            <div>
                <TextField
                    type="number"
                    label="XP"
                    name="xp"
                    value={character.xp}
                    onChange={handleChange}
                    variant="standard"
                    placeholder="XP"
                />
            </div>

            <div className="table-centered">
                <CharacterStats character={character} finalStats={finalStats} setCharacter={setCharacter} />
                <CharacterWords character={character} handleWordChange={handleWordChange} />
            </div>
            <Modal
                open={showRadarChart}
                onClose={() => setShowRadarChart(false)}
            >
                <Box sx={{ width: 700, margin: 'auto', mt: '10%', p: 2, backgroundColor: 'white', borderRadius: 8 }}>
                    <RadarChart character={{ ...character, ...finalStats }} />
                </Box>
            </Modal>

            <div className="flex-container">
                <Button 
                    variant="contained" 
                    onClick={() => setShowIncreaseStats(!showIncreaseStats)} 
                    startIcon={<FaTree />}
                    sx={{
                        backgroundColor: character.growth !== 0 ? 'success.main' : 'default',
                        '&:hover': {
                            backgroundColor: character.growth !== 0 ? 'info.dark' : 'default',
                        }
                    }}
                >
                    {character.growth !== 0 ? `Current Growth (${character.growth})` : 'Increase Stats'}
                </Button>
                <Button variant="contained" onClick={() => setShowRadarChart(true)} startIcon={<TbChartRadar />}>
                    Radar Chart
                </Button>
            </div>

            {showIncreaseStats && <IncreaseStatsSection character={character} setCharacter={setCharacter} />}
        </>
    );
};

export default SubPageCharacter;