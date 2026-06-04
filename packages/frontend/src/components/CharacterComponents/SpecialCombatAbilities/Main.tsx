import React, { useState } from 'react';
import { Box, Typography, Button, Accordion, AccordionSummary, AccordionDetails, Alert, Tooltip, Paper, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from '@mui/material';
import { FaExpandAlt, FaInfoCircle, FaGem, FaStar } from 'react-icons/fa';
import { Character } from '../../../types/Character';
import AbilityList from './AbilityList';
import AbilityModal from './AbilityModal';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import {
  calculateMaxSpecialAbilities,
  createEmptyAbility,
  getRangeOptionsForCategory,
  getCategoriesWithSelectedComponents,
  calculateAbilityTotalCost
} from './utils/abilityUtils';
import channelingStones from '../../../data/channelingStones.json';
import damageAbilities from '../../../data/combat/specialAbility/damageAbilities.json';
import effectAbilities from '../../../data/combat/specialAbility/effectAbilities.json';
import movementAbilities from '../../../data/combat/specialAbility/movementAbilities.json';
import ChannelingStoneIcon from '../ChannelingStoneIcon';
import logger from '../../../utils/logger';

interface CharacterSpecialCombatAbilitiesProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
  actions: number;
  spentActions: number;
  setSpentActions: React.Dispatch<React.SetStateAction<number>>;
  usedNonFreeAction: boolean;
  setUsedNonFreeAction: React.Dispatch<React.SetStateAction<boolean>>;
}

const CharacterSpecialCombatAbilities: React.FC<CharacterSpecialCombatAbilitiesProps> = ({
  character,
  setCharacter,
  actions,
  spentActions,
  setSpentActions,
  usedNonFreeAction,
  setUsedNonFreeAction
}) => {
  void usedNonFreeAction;

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentAbility, setCurrentAbility] = useState<Partial<SpecialCombatAbility> | null>(null);
  const [abilityToDelete, setAbilityToDelete] = useState<SpecialCombatAbility | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorModalOpen, setErrorModalOpen] = useState<boolean>(false);
  const [favoredDialogOpen, setFavoredDialogOpen] = useState(false);
  const [pendingFavoredAbilityId, setPendingFavoredAbilityId] = useState<string | null>(null);
  const [currentFavoredAbility, setCurrentFavoredAbility] = useState<SpecialCombatAbility | null>(null);
  const [newFavoredAbility, setNewFavoredAbility] = useState<SpecialCombatAbility | null>(null);

  const hasChannelingStone = character.channelingStone && character.channelingStone !== 'None';

  const hasFavoredAbilityFeature = character.favAbility === true;

  const getStoneModifier = () => {
    if (!hasChannelingStone) return 0;
    const stone = channelingStones.stones.find(s => s.color === character.channelingStone);
    return stone ? stone.modifier : 0;
  };

  const applyStoneModifier = (cost: number) => {
    if (!hasChannelingStone) return cost;

    const stone = channelingStones.stones.find(s => s.color === character.channelingStone);
    if (!stone) return cost;

    if (stone.color === 'Black') {
      return Math.ceil(cost / 2);
    }

    return Math.max(1, cost - stone.modifier);
  };

  const maxSpecialAbilities = calculateMaxSpecialAbilities(character);

  logger.debug('Character level:', character.level);
  logger.debug('Special abilities modifier:', character.modifiers?.numSpecialAbilities || 0);
  logger.debug('Max special abilities:', maxSpecialAbilities);

  const createAbility = () => {
    if (!hasChannelingStone) return;

    const currentAbilities = character.specialCombatAbilities?.length || 0;
    if (currentAbilities >= maxSpecialAbilities) {
      setErrorMessage(`You cannot create more than ${maxSpecialAbilities} special abilities (Level + Modifiers).`);
      setErrorModalOpen(true);
      return;
    }

    setModalOpen(true);
    setIsEditing(false);
    setCurrentAbility(createEmptyAbility());
  };

  const editAbility = (ability: SpecialCombatAbility) => {
    if (!hasChannelingStone) return;
    setModalOpen(true);
    setIsEditing(true);
    setCurrentAbility(ability);
  };

  const setFavoredAbility = (abilityId: string, isFavored: boolean) => {
    if (!hasChannelingStone || !hasFavoredAbilityFeature) return;

    const abilities = character.specialCombatAbilities || [];

    const ability = abilities.find(a => a.id === abilityId);
    if (!ability) return;

    if (isFavored) {
      const currentFavored = abilities.find(a => a.isFavoredAbility);

      if (currentFavored && currentFavored.id !== abilityId) {
        setCurrentFavoredAbility(currentFavored);
        setNewFavoredAbility(ability);
        setPendingFavoredAbilityId(abilityId);
        setFavoredDialogOpen(true);
        return;
      }

      applyFavoredAbilityChange(abilityId);
    } else {
      const updatedAbilities = abilities.map(a =>
        a.id === abilityId
          ? { ...a, isFavoredAbility: false, favoredRanges: [], selectedFavoredRange: '' }
          : a
      );

      setCharacter({
        ...character,
        specialCombatAbilities: updatedAbilities
      });
    }
  };

  const applyFavoredAbilityChange = (abilityId: string) => {
    const abilities = character.specialCombatAbilities || [];

    const ability = abilities.find(a => a.id === abilityId);
    if (!ability) return;

    const favoredRanges = getRangeOptionsForCategory(ability.primaryCategory ?? null);

    const updatedAbilities = abilities.map(a => ({
      ...a,
      isFavoredAbility: a.id === abilityId,
      ...(a.id === abilityId && {
        favoredRanges,
        selectedFavoredRange: favoredRanges.length > 0 ? favoredRanges[0] : ''
      })
    }));

    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });
  };

  const confirmFavoredChange = () => {
    if (pendingFavoredAbilityId) {
      applyFavoredAbilityChange(pendingFavoredAbilityId);
    }

    setFavoredDialogOpen(false);
    setPendingFavoredAbilityId(null);
    setCurrentFavoredAbility(null);
    setNewFavoredAbility(null);
  };

  const cancelFavoredChange = () => {
    setFavoredDialogOpen(false);
    setPendingFavoredAbilityId(null);
    setCurrentFavoredAbility(null);
    setNewFavoredAbility(null);
  };

  const updateFavoredRange = (abilityId: string, range: string) => {
    if (!hasChannelingStone || !hasFavoredAbilityFeature) return;

    const abilities = character.specialCombatAbilities || [];
    const abilityToUpdate = abilities.find(a => a.id === abilityId && a.isFavoredAbility);

    if (!abilityToUpdate || !abilityToUpdate.primaryCategory) return;

    const nameMatch = range.match(/(.*?)(?:\s+\(Cost:|\s+\()/);
    const rangeName = nameMatch ? nameMatch[1].trim() : range;

    const allComponents = {
      damage: damageAbilities.options,
      effect: effectAbilities.options,
      movement: movementAbilities.options
    };

    const categoryComponents = allComponents[abilityToUpdate.primaryCategory];

    let newRangeComponentId = '';

    Object.entries(categoryComponents).forEach(([id, component]) => {
      if (component.subType === 'range' && component.name === rangeName) {
        newRangeComponentId = id;
      }
    });

    if (!newRangeComponentId) return;

    let updatedComponentIds = [...(abilityToUpdate.componentIds || [])];

    updatedComponentIds = updatedComponentIds.filter(id => {
      const component = (categoryComponents as Record<string, { subType: string }>)[id];
      return !(component && component.subType === 'range');
    });

    updatedComponentIds.push(newRangeComponentId);

    const selectedCategories = getCategoriesWithSelectedComponents(updatedComponentIds);
    const totalCost = calculateAbilityTotalCost(
      updatedComponentIds,
      abilityToUpdate.primaryCategory,
      selectedCategories
    );

    const updatedAbilities = abilities.map(a =>
      a.id === abilityId && a.isFavoredAbility
        ? {
            ...a,
            selectedFavoredRange: range,
            componentIds: updatedComponentIds,
            totalCost
          }
        : a
    );

    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });
  };

  const saveAbility = (ability: SpecialCombatAbility) => {
    if (!hasChannelingStone) return;
    const abilities = character.specialCombatAbilities || [];

    if (!isEditing) {
      const currentAbilities = abilities.length;
      if (currentAbilities >= maxSpecialAbilities) {
        setErrorMessage(`You cannot have more than ${maxSpecialAbilities} special abilities (Level + Modifiers).`);
        setErrorModalOpen(true);
        return;
      }
    }

    if (ability.isFavoredAbility) {
      const updatedAbilities = abilities.map(a =>
        a.id === ability.id ? ability : { ...a, isFavoredAbility: false, favoredRanges: [], selectedFavoredRange: '' }
      );

      setCharacter({
        ...character,
        specialCombatAbilities: isEditing
          ? updatedAbilities
          : [...updatedAbilities, ability]
      });
    } else {
      const updatedAbilities = isEditing
        ? abilities.map(a => a.id === ability.id ? ability : a)
        : [...abilities, ability];

      setCharacter({
        ...character,
        specialCombatAbilities: updatedAbilities
      });
    }

    setModalOpen(false);
  };

  const handleDeleteAbility = (ability: SpecialCombatAbility) => {
    setAbilityToDelete(ability);
    setDeleteModalOpen(true);
  };

  const confirmDeleteAbility = () => {
    if (!abilityToDelete) return;

    const updatedAbilities = character.specialCombatAbilities?.filter(a => a.id !== abilityToDelete.id) || [];
    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });

    setDeleteModalOpen(false);
    setAbilityToDelete(null);
  };

  const handleUseAbility = (ability: SpecialCombatAbility) => {
    if (spentActions >= actions) {
      setErrorMessage("You don't have any actions left for this turn.");
      setErrorModalOpen(true);
      return;
    }

    if (character.currentStamina < ability.totalCost) {
      setErrorMessage("You don't have enough stamina to use this ability.");
      setErrorModalOpen(true);
      return;
    }

    const modifiedCost = applyStoneModifier(ability.totalCost);

    setCharacter({
      ...character,
      currentStamina: Math.max(0, character.currentStamina - modifiedCost)
    });

    setSpentActions(prev => prev + 1);

    setUsedNonFreeAction(true);
  };

  const reorderAbilities = (sourceIndex: number, destinationIndex: number) => {
    if (!hasChannelingStone) return;
    const abilities = [...(character.specialCombatAbilities || [])];
    const [removed] = abilities.splice(sourceIndex, 1);
    abilities.splice(destinationIndex, 0, removed);

    setCharacter({
      ...character,
      specialCombatAbilities: abilities
    });
  };

  const abilitiesCount = character.specialCombatAbilities?.length || 0;

  const availableActions = actions - spentActions;

  return (
    <Accordion disabled={!hasChannelingStone}>
      <AccordionSummary expandIcon={<FaExpandAlt />}>
        <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {character.channelingStone && character.channelingStone !== 'None' ? (
            <ChannelingStoneIcon stoneColor={character.channelingStone} size={24} />
          ) : (
            <FaGem />
          )}
          Special Combat Abilities
          {!hasChannelingStone && (
            <Tooltip title="A channeling stone is required to use special combat abilities. Select one in the Inventory tab.">
              <Box component="span" sx={{ display: 'inline-flex', ml: 1 }}>
                <FaInfoCircle />
              </Box>
            </Tooltip>
          )}
          {hasFavoredAbilityFeature && (
            <Tooltip title="You can select one special ability as your Favored Ability">
              <Box component="span" sx={{ display: 'inline-flex', ml: 1, color: 'warning.main' }}>
                <FaStar />
              </Box>
            </Tooltip>
          )}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        {!hasChannelingStone ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            You need a channeling stone to create and use special combat abilities. Visit the Inventory tab to select one.
          </Alert>
        ) : (
          <>
            <Box sx={{ mb: 2 }}>
              {character.channelingStone && (
                <Typography variant="body2" sx={{ mb: 2, fontStyle: 'italic' }}>
                  Your {character.channelingStone} channeling stone reduces ability stamina costs by {character.channelingStone === 'Black' ? '50%' : `${getStoneModifier()} points`}.
                </Typography>
              )}

              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Button
                  variant="contained"
                  size="small"
                  onClick={createAbility}
                  disabled={abilitiesCount >= maxSpecialAbilities || !hasChannelingStone}
                  sx={{
                    textTransform: 'uppercase',
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    backgroundColor: 'primary.main'
                  }}
                >
                  Add Ability ({abilitiesCount}/{maxSpecialAbilities})
                </Button>
              </Box>

              <AbilityList
                abilities={character.specialCombatAbilities || []}
                character={character}
                onReviewsUpdated={reviews => setCharacter({ ...character, reviewRequests: reviews })}
                onEditAbility={editAbility}
                onDeleteAbility={handleDeleteAbility}
                onUseAbility={handleUseAbility}
                onReorderAbilities={reorderAbilities}
                availableActions={availableActions}
                characterStamina={character.currentStamina}
                characterLevel={character.level || 1}
                stoneModifier={getStoneModifier()}
                hasChannelingStone={hasChannelingStone}
                hasFavoredAbilityFeature={hasFavoredAbilityFeature}
                onSetFavoredAbility={setFavoredAbility}
                onUpdateFavoredRange={updateFavoredRange}
              />


              {hasFavoredAbilityFeature && (
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.5,
                    mt: 2,
                    mb: 0,
                    bgcolor: 'rgba(255, 215, 0, 0.1)',
                    border: '1px solid',
                    borderColor: 'warning.light',
                    borderRadius: 1
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <FaStar color="#f9a825" />
                    <Typography variant="body2">
                      You can select one special ability as your <strong>Favored Ability</strong>.
                      A favored ability allows you to choose from different ranges for its primary category.
                    </Typography>
                  </Box>
                </Paper>
              )}
            </Box>
          </>
        )}
      </AccordionDetails>


      <AbilityModal
        open={modalOpen}
        ability={currentAbility}
        onClose={() => setModalOpen(false)}
        onSave={saveAbility}
        isEditing={isEditing}
        characterWords={character.words || []}
        hasFavoredAbilityFeature={hasFavoredAbilityFeature}
      />


      <Dialog
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogTitle id="alert-dialog-title">{"Confirm Ability Deletion"}</DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            Are you sure you want to delete this ability?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)} color="primary">
            Cancel
          </Button>
          <Button onClick={confirmDeleteAbility} color="primary" autoFocus>
            Delete
          </Button>
        </DialogActions>
      </Dialog>


      <Dialog
        open={favoredDialogOpen}
        onClose={cancelFavoredChange}
        aria-labelledby="favored-dialog-title"
      >
        <DialogTitle id="favored-dialog-title">
          Change Favored Ability
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to change your favored ability from
            <strong> {currentFavoredAbility?.name} </strong>
            to
            <strong> {newFavoredAbility?.name}</strong>?

            You can only have one favored ability at a time.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelFavoredChange} color="primary">
            Cancel
          </Button>
          <Button onClick={confirmFavoredChange} color="primary" autoFocus>
            Confirm
          </Button>
        </DialogActions>
      </Dialog>


      <Dialog
        open={errorModalOpen}
        onClose={() => setErrorModalOpen(false)}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogTitle id="alert-dialog-title">{"Ability Error"}</DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            {errorMessage}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setErrorModalOpen(false)} color="primary" autoFocus>
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </Accordion>
  );
};

export default CharacterSpecialCombatAbilities;