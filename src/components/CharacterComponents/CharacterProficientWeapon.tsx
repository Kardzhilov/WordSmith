import React, { useState } from 'react';
import { Box, Accordion, AccordionSummary, AccordionDetails, Button, Typography, Modal, TextField, IconButton, Autocomplete } from '@mui/material';
import { FaExpandAlt, FaTrash } from 'react-icons/fa';
import basicWeapons from '../../data/combat/basicWeapons.json';
import { Character } from '../../types/Character';
import { Weapon } from '../../types/Weapon';

interface CharacterProficientWeaponProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    handleStandardAction: (actionName: string) => void;
}

const CharacterProficientWeapon = ({ character, setCharacter, handleStandardAction }: CharacterProficientWeaponProps) => {
    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [selectedWeapon, setSelectedWeapon] = useState<Weapon | null>(null);
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [customWeapon, setCustomWeapon] = useState<Weapon>({ name: '', hit: 0, damage: '' });

    const handleSelectWeapon = () => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            proficientWeapons: [...(prevCharacter.proficientWeapons || []), selectedWeapon as Weapon]
        }));
        setModalOpen(false);
    };

    const handleAddCustomWeapon = () => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            proficientWeapons: [...(prevCharacter.proficientWeapons || []), customWeapon]
        }));
        setModalOpen(false);
    };

    const handleRemoveWeapon = (weapon: Weapon) => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            proficientWeapons: prevCharacter.proficientWeapons?.filter(w => w.name !== weapon.name) || []
        }));
    };

    const handleOpenModal = () => {
        setSearchTerm('');
        setCustomWeapon({ name: '', hit: 0, damage: '' });
        setModalOpen(true);
    };

    const weaponOptions = basicWeapons.Melee.concat(basicWeapons.Ranged).map(weapon => ({
        label: `${basicWeapons.Melee.includes(weapon) ? 'Melee: ' : 'Ranged: '}${weapon.name} (Hit: ${weapon.hit}, Damage: ${weapon.damage})`,
        value: weapon.name
    }));

    const filteredWeaponOptions = weaponOptions.filter(option =>
        option.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleHitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseInt(e.target.value);
        setCustomWeapon({ ...customWeapon, hit: isNaN(value) ? 0 : value });
    };

    return (
        <Box sx={{ flex: '1 1 calc(50% - 16px)', boxSizing: 'border-box' }}>
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    <Typography>Manage Proficient Weapons</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Button variant="contained" onClick={handleOpenModal} sx={{ mb: 2 }}>
                        Add Proficient Weapon
                    </Button>
                    {character.proficientWeapons && character.proficientWeapons.length > 0 && (
                        character.proficientWeapons.map(weapon => (
                            <Box key={weapon.name} display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                                <Typography>{weapon.name}</Typography>
                                <IconButton onClick={() => handleRemoveWeapon(weapon)}>
                                    <FaTrash />
                                </IconButton>
                            </Box>
                        ))
                    )}
                </AccordionDetails>
            </Accordion>
            <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
                <Box sx={{ p: 4, backgroundColor: 'white', margin: 'auto', width: '50%' }}>
                    <Accordion>
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Typography>Select Basic Weapon</Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Autocomplete
                                options={filteredWeaponOptions}
                                getOptionLabel={(option) => option.label}
                                onChange={(event, newValue) => {
                                    const weapon = basicWeapons.Melee.concat(basicWeapons.Ranged).find(w => w.name === newValue?.value);
                                    setSelectedWeapon(weapon || null);
                                }}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="Weapon"
                                        fullWidth
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                            <Button variant="contained" onClick={handleSelectWeapon} sx={{ mt: 2 }}>
                                Select
                            </Button>
                        </AccordionDetails>
                    </Accordion>
                    <Accordion>
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Typography>Add Custom Weapon</Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <TextField
                                label="Name"
                                value={customWeapon.name}
                                onChange={(e) => setCustomWeapon({ ...customWeapon, name: e.target.value })}
                                fullWidth
                                sx={{ mb: 2 }}
                            />
                            <TextField
                                label="Description"
                                value={customWeapon.description}
                                onChange={(e) => setCustomWeapon({ ...customWeapon, description: e.target.value })}
                                fullWidth
                                sx={{ mb: 2 }}
                            />
                            <TextField
                                label="Hit Modifier"
                                type="number"
                                value={customWeapon.hit}
                                onChange={handleHitChange}
                                fullWidth
                                sx={{ mb: 2 }}
                            />
                            <TextField
                                label="Damage"
                                value={customWeapon.damage}
                                onChange={(e) => setCustomWeapon({ ...customWeapon, damage: e.target.value })}
                                fullWidth
                                sx={{ mb: 2 }}
                            />
                            <Button variant="contained" onClick={handleAddCustomWeapon} sx={{ mt: 2 }}>
                                Add Custom Weapon
                            </Button>
                        </AccordionDetails>
                    </Accordion>
                </Box>
            </Modal>
        </Box>
    );
};

export default CharacterProficientWeapon;
