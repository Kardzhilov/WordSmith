import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  OutlinedInput,
  Card,
  CardContent,
  IconButton,
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Shuffle as ShuffleIcon
} from '@mui/icons-material';
import { Monster, Attack, getMonsterThreatLevel, DamageType, DAMAGE_TYPES } from '../../types/Monster';
import { saveMonsterToDrive, updateMonsterInDrive, renameMonsterFile, moveMonsterToRankFolder, GoogleDriveMonster } from '../../logic/utils/monsterDriveUtils';
import { apiRequest } from '../../services/apiClient';
import logger from '../../utils/logger';

/** Shape of rank generation parameter JSON files */
interface MinMax { min: number; max: number }
interface RankParams {
  health: MinMax;
  defense: MinMax;
  actions: MinMax;
  speed: MinMax;
  restCheck: MinMax;
  sizes: string[];
  movementTypes: string[][];
  types: string[][];
  attitudes: string[];
  attacks: {
    count: MinMax;
    templates: Attack[];
  };
  abilities: {
    count: MinMax;
    table?: string;
  };
  immunities: {
    count: MinMax;
    options: string[];
  };
  namePatterns: string[];
  creatureTypes: string[];
  descriptionTemplates: string[];
}

interface MonsterFormProps {
  monster?: Monster | GoogleDriveMonster | null;
  onSave: (monster: Monster) => void;
  onCancel: () => void;
  isEdit?: boolean;
  useApi?: boolean;
}

const MOVEMENT_TYPES = ["Land", "Fly", "Swim", "Burrow", "Climb", "Teleport", "Hover", "Levitate"];
const SIZES = ["Tiny", "Small", "Average", "Large", "Huge", "Colossal"];
const RANKS = ["F", "E", "D", "C", "B", "A", "S"];
const ATTITUDES = ["Friendly", "Neutral", "Wary", "Hostile", "Predatory"];

const MonsterForm: React.FC<MonsterFormProps> = ({ monster, onSave, onCancel, isEdit = false, useApi = false }) => {
  const [formData, setFormData] = useState<Monster>(() => {
    // Normalize movement types — expand "All Movement Types" and filter invalid values
    const normalizeMovement = (types: string[]): Monster["movement_types"] => {
      if (types.includes("All Movement Types")) {
        return [...MOVEMENT_TYPES] as Monster["movement_types"];
      }
      return types.filter(m => (MOVEMENT_TYPES as readonly string[]).includes(m)) as Monster["movement_types"];
    };

    if (monster) {
      return {
        name: monster.name,
        description: monster.description,
        health: monster.health,
        defense: monster.defense,
        actions: monster.actions,
        speed: monster.speed,
        movement_types: normalizeMovement(monster.movement_types),
        attacks: monster.attacks || [],
        specialAbilities: monster.specialAbilities || [],
        restCheck: monster.restCheck,
        immunities: monster.immunities || [],
        weaknesses: monster.weaknesses || [],
        resistances: monster.resistances || [],
        relations: monster.relations || [],
        size: monster.size,
        type: monster.type || [],
        rank: monster.rank,
        attitude: monster.attitude
      };
    } else {
      return {
        name: '',
        description: '',
        health: 1,
        defense: 0,
        actions: 1,
        speed: 1,
        movement_types: ["Land"],
        attacks: [],
        specialAbilities: [],
        restCheck: 5,
        immunities: [],
        weaknesses: [],
        resistances: [],
        relations: [],
        size: "Average",
        type: [],
        rank: "F",
        attitude: "Neutral"
      };
    }
  });

  const [loading, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newType, setNewType] = useState('');
  const [newImmunity, setNewImmunity] = useState('');
  const [newSpecialAbility, setNewSpecialAbility] = useState('');
  const [newRelation, setNewRelation] = useState('');

  const handleInputChange = (field: keyof Monster, value: Monster[keyof Monster]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAttackChange = (index: number, field: keyof Attack, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      attacks: prev.attacks.map((attack, i) => 
        i === index ? { ...attack, [field]: value } : attack
      )
    }));
  };

  const addAttack = () => {
    setFormData(prev => ({
      ...prev,
      attacks: [...prev.attacks, {
        name: '',
        toHit: '',
        damage: '',
        damageType: 'Normal' as DamageType,
        effect: '',
        range: '',
        target: '',
        exertion: 0
      }]
    }));
  };

  const removeAttack = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attacks: prev.attacks.filter((_, i) => i !== index)
    }));
  };

  const addArrayItem = (field: 'type' | 'immunities' | 'specialAbilities' | 'relations', value: string) => {
    if (value.trim()) {
      setFormData(prev => ({
        ...prev,
        [field]: [...(prev[field] as string[]), value.trim()]
      }));
      
      // Clear the input
      if (field === 'type') setNewType('');
      else if (field === 'immunities') setNewImmunity('');
      else if (field === 'specialAbilities') setNewSpecialAbility('');
      else if (field === 'relations') setNewRelation('');
    }
  };

  const removeArrayItem = (field: 'type' | 'immunities' | 'specialAbilities' | 'relations', index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setError('Monster name is required');
      return;
    }

    if (formData.attacks.some(attack => !attack.name.trim())) {
      setError('All attacks must have a name');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (isEdit && monster && '_driveFileId' in monster) {
        if (useApi) {
          await apiRequest(`/monsters/custom/${monster._driveFileId}`, {
            method: 'PUT',
            body: { name: formData.name, rank: formData.rank, data: formData },
          });
        } else {
          // Update existing monster
          const originalName = monster.name;
          const originalRank = monster.rank;
          const newName = formData.name;
          const newRank = formData.rank;
          await updateMonsterInDrive(monster._driveFileId, formData);
          const nameChanged = originalName !== newName;
          const rankChanged = originalRank !== newRank;
          if (rankChanged) await moveMonsterToRankFolder(monster._driveFileId, newRank);
          if (nameChanged) await renameMonsterFile(monster._driveFileId, newName);
        }
      } else {
        if (useApi) {
          await apiRequest('/monsters/custom', {
            method: 'POST',
            body: { name: formData.name, rank: formData.rank, data: formData },
          });
        } else {
          // Create new monster
          await saveMonsterToDrive(formData);
        }
      }

      onSave(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save monster');
    } finally {
      setSaving(false);
    }
  };

  // Generation utility functions
  const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  
  const getRandomElement = <T,>(array: readonly T[]): T => array[Math.floor(Math.random() * array.length)];
  
  const getRandomElements = <T,>(array: T[], count: number): T[] => {
    const shuffled = [...array].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  };

  // Generate random monster based on rank
  const generateMonster = async () => {
    try {
      const currentRank = formData.rank;
      
      const generateByRank = async (rank: string) => {
        try {
          // Try to load rank-specific parameters
          const rankParams = await import(`../../data/generation/rank${rank}.json`);
          return await generateFromParams(rankParams.default);
        } catch (_error) {
          logger.warn(`Could not load parameters for rank ${rank}, using F-rank as fallback`);
          return generateFRankMonster();
        }
      };

      const generateFromParams = async (params: RankParams) => {
        const health = getRandomInt(params.health.min, params.health.max);
        const defense = getRandomInt(params.defense.min, params.defense.max);
        const actions = getRandomInt(params.actions.min, params.actions.max);
        const speed = getRandomInt(params.speed.min, params.speed.max);
        const restCheck = getRandomInt(params.restCheck.min, params.restCheck.max);

        const size = getRandomElement(params.sizes);
        const movementTypes = getRandomElement(params.movementTypes);
        const types = getRandomElement(params.types);
        const attitude = getRandomElement(params.attitudes);

        // Generate attacks
        const attackCount = getRandomInt(params.attacks.count.min, params.attacks.count.max);
        const attacks = [];
        for (let i = 0; i < attackCount; i++) {
          const template = getRandomElement(params.attacks.templates);
          attacks.push({
            name: template.name,
            toHit: template.toHit,
            damage: template.damage,
            range: template.range,
            target: template.target,
            exertion: template.exertion
          });
        }

        // Generate abilities
        let abilities: string[] = [];
        if (params.abilities?.table) {
          try {
            const abilitiesData = await import(`../../data/generation/${params.abilities.table}.json`);
            const abilityCount = getRandomInt(params.abilities.count.min, params.abilities.count.max);
            abilities = getRandomElements(abilitiesData.default as string[], abilityCount);
          } catch (_error) {
            logger.warn(`Could not load abilities table: ${params.abilities.table}`);
          }
        }

        // Generate immunities
        const immunityCount = getRandomInt(params.immunities.count.min, params.immunities.count.max);
        const immunities = getRandomElements(params.immunities.options, immunityCount);

        // Generate name
        const namePattern = getRandomElement(params.namePatterns);
        const creatureType = getRandomElement(params.creatureTypes);
        const name = namePattern.replace('{creature}', creatureType);

        // Generate description
        const descTemplate = getRandomElement(params.descriptionTemplates);
        const description = descTemplate.replace('{type}', types.join(' '));

        // Generate weaknesses and resistances based on rank
        const allDamageTypes: DamageType[] = ["Magic", "Fire", "Ice", "Lightning", "Poison", "Holy", "Dark", "Earth", "Mental"];
        const weaknessCount = getRandomInt(0, Math.min(3, Math.ceil(allDamageTypes.length / 3)));
        const resistanceCount = getRandomInt(0, Math.min(2, Math.ceil(allDamageTypes.length / 4)));
        const shuffledTypes = [...allDamageTypes].sort(() => 0.5 - Math.random());
        const weaknesses = shuffledTypes.slice(0, weaknessCount);
        const resistances = shuffledTypes.slice(weaknessCount, weaknessCount + resistanceCount);

        return {
          name,
          size,
          types,
          attitude,
          health,
          defense,
          actions,
          speed,
          restCheck,
          movementTypes,
          attacks,
          abilities,
          immunities,
          weaknesses,
          resistances,
          description
        };
      };

      const generateFRankMonster = () => {
        const health = getRandomInt(5, 15);
        const defense = getRandomInt(8, 12);
        const actions = getRandomInt(1, 2);
        const speed = getRandomInt(2, 6);
        const restCheck = getRandomInt(10, 14);

        const sizes = ["Tiny", "Small"] as const;
        const size = getRandomElement(sizes);

        const movementOptions = [
          ["Land"],
          ["Land", "Fly"],
          ["Land", "Swim"],
          ["Swim"],
          ["Land", "Climb"]
        ] as const;
        const movement_types = getRandomElement(movementOptions);

        const typeOptions = [
          ["Beast"],
          ["Beast", "Farm Animal"],
          ["Elemental"],
          ["Fey"],
          ["Humanoid"],
          ["Plant"]
        ];
        const type = getRandomElement(typeOptions);

        const attitudeOptions = ["Friendly", "Neutral", "Wary"] as const;
        const attitude = getRandomElement(attitudeOptions);

        const attackTemplates = [
          { name: "Bite", toHit: "1d20+2", damage: "1d4+1", range: "Melee", target: "Single", exertion: 1 },
          { name: "Claw", toHit: "1d20+1", damage: "1d3+1", range: "Melee", target: "Single", exertion: 1 },
          { name: "Peck", toHit: "1d20+1", damage: "1d2+1", range: "Melee", target: "Single", exertion: 1 },
          { name: "Tackle", toHit: "1d20+0", damage: "1d4", range: "Melee", target: "Single", exertion: 2 }
        ];
        const attackCount = getRandomInt(1, 2);
        const attacks = getRandomElements(attackTemplates, attackCount);

        const abilityOptions = [
          "Keen Senses: +2 bonus to perception rolls",
          "Fleet Footed: +1 to speed",
          "Hardy: +2 to health",
          "Nimble: +1 to defense",
          "Alert: Cannot be surprised",
          "Camouflage: +3 to hiding rolls",
          "Pack Tactics: +1 to hit when ally is adjacent to target"
        ];
        const abilityCount = getRandomInt(0, 1);
        const specialAbilities = abilityCount > 0 ? getRandomElements(abilityOptions, abilityCount) : [];

        const immunityOptions = ["Fear", "Charm", "Sleep", "Cold", "Fire"];
        const immunityCount = getRandomInt(0, 1);
        const immunities = immunityCount > 0 ? getRandomElements(immunityOptions, immunityCount) : [];

        const creatureTypes = ["Sprite", "Wisp", "Critter", "Beetle", "Mouse", "Rat", "Frog", "Fish", "Bird", "Rabbit"];
        const namePatterns = ["Lesser {creature}", "Young {creature}", "Small {creature}", "Tiny {creature}", "{creature} Hatchling"];
        
        const creatureType = getRandomElement(creatureTypes);
        const namePattern = getRandomElement(namePatterns);
        const name = namePattern.replace('{creature}', creatureType);

        const descriptionTemplates = [
          "A small and harmless {type} that poses little threat to adventurers.",
          "This tiny {type} is more curious than dangerous.",
          "A common {type} found in peaceful areas.",
          "A gentle {type} that prefers to avoid conflict."
        ];
        const descriptionTemplate = getRandomElement(descriptionTemplates);
        const description = descriptionTemplate.replace('{type}', type.join('/').toLowerCase());

        return {
          name,
          description,
          health,
          defense,
          actions,
          speed,
          movement_types: [...movement_types] as Monster["movement_types"],
          attacks,
          specialAbilities,
          restCheck,
          immunities,
          weaknesses: [],
          resistances: [],
          relations: [],
          size: size as Monster["size"],
          type,
          attitude: attitude as Monster["attitude"],
          rank: currentRank
        };
      };

      // @ts-expect-error - E-rank generator is defined for future use
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const generateERankMonster = () => {
        const health = getRandomInt(12, 25);
        const defense = getRandomInt(10, 14);
        const actions = getRandomInt(2, 3);
        const speed = getRandomInt(3, 8);
        const restCheck = getRandomInt(12, 16);

        const sizes = ["Small", "Average"] as const;
        const size = getRandomElement(sizes);

        const movementOptions = [
          ["Land"],
          ["Land", "Fly"],
          ["Land", "Swim"],
          ["Land", "Burrow"],
          ["Land", "Climb"],
          ["Fly"]
        ] as const;
        const movement_types = getRandomElement(movementOptions);

        const typeOptions = [
          ["Beast"],
          ["Beast", "Predator"],
          ["Elemental"],
          ["Fey"],
          ["Humanoid"],
          ["Undead"],
          ["Monstrosity"]
        ];
        const type = getRandomElement(typeOptions);

        const attitudeOptions = ["Neutral", "Wary", "Hostile"] as const;
        const attitude = getRandomElement(attitudeOptions);

        const attackTemplates = [
          { name: "Bite", toHit: "1d20+3", damage: "1d6+2", range: "Melee", target: "Single", exertion: 2 },
          { name: "Claw", toHit: "1d20+2", damage: "1d4+2", range: "Melee", target: "Single", exertion: 1 },
          { name: "Slam", toHit: "1d20+1", damage: "1d8+1", range: "Melee", target: "Single", exertion: 3 },
          { name: "Stinger", toHit: "1d20+3", damage: "1d4+1", range: "Melee", target: "Single", exertion: 2 }
        ];
        const attackCount = getRandomInt(1, 3);
        const attacks = getRandomElements(attackTemplates, attackCount);

        const abilityOptions = [
          "Keen Senses: +2 bonus to perception rolls",
          "Fleet Footed: +1 to speed",
          "Hardy: +2 to health",
          "Nimble: +1 to defense",
          "Alert: Cannot be surprised",
          "Camouflage: +3 to hiding rolls",
          "Pack Tactics: +1 to hit when ally is adjacent to target",
          "Poisonous: Attacks inflict poison (2 damage per turn for 3 turns)",
          "Regeneration: Recover 2 health at start of turn",
          "Elemental Resistance: Reduce elemental damage by 2"
        ];
        const abilityCount = getRandomInt(1, 2);
        const specialAbilities = getRandomElements(abilityOptions, abilityCount);

        const immunityOptions = ["Fear", "Charm", "Sleep", "Cold", "Fire", "Poison", "Disease"];
        const immunityCount = getRandomInt(0, 2);
        const immunities = immunityCount > 0 ? getRandomElements(immunityOptions, immunityCount) : [];

        const creatureTypes = ["Wolf", "Bear", "Eagle", "Serpent", "Spider", "Boar", "Hawk", "Badger", "Panther", "Scorpion"];
        const namePatterns = ["{creature}", "Wild {creature}", "Feral {creature}", "Common {creature}", "Forest {creature}"];
        
        const creatureType = getRandomElement(creatureTypes);
        const namePattern = getRandomElement(namePatterns);
        const name = namePattern.replace('{creature}', creatureType);

        const descriptionTemplates = [
          "A dangerous {type} that actively hunts prey.",
          "This aggressive {type} poses a real threat to inexperienced adventurers.",
          "A territorial {type} that defends its domain fiercely.",
          "An intelligent {type} that uses cunning tactics in combat."
        ];
        const descriptionTemplate = getRandomElement(descriptionTemplates);
        const description = descriptionTemplate.replace('{type}', type.join('/').toLowerCase());

        return {
          name,
          description,
          health,
          defense,
          actions,
          speed,
          movement_types: [...movement_types] as Monster["movement_types"],
          attacks,
          specialAbilities,
          restCheck,
          immunities,
          weaknesses: [],
          resistances: [],
          relations: [],
          size: size as Monster["size"],
          type,
          attitude: attitude as Monster["attitude"],
          rank: currentRank
        };
      };

      // @ts-expect-error - D-rank generator is defined for future use
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const generateDRankMonster = () => {
        const health = getRandomInt(20, 40);
        const defense = getRandomInt(12, 18);
        const actions = getRandomInt(2, 4);
        const speed = getRandomInt(4, 10);
        const restCheck = getRandomInt(14, 18);

        const sizes = ["Average", "Large"] as const;
        const size = getRandomElement(sizes);

        const movementOptions = [
          ["Land"],
          ["Land", "Fly"],
          ["Land", "Swim"],
          ["Land", "Burrow"],
          ["Land", "Climb"],
          ["Fly"],
          ["Swim"]
        ] as const;
        const movement_types = getRandomElement(movementOptions);

        const typeOptions = [
          ["Beast", "Predator"],
          ["Elemental"],
          ["Fey"],
          ["Humanoid"],
          ["Undead"],
          ["Monstrosity"],
          ["Dragon"],
          ["Fiend"]
        ];
        const type = getRandomElement(typeOptions);

        const attitudeOptions = ["Wary", "Hostile", "Predatory"] as const;
        const attitude = getRandomElement(attitudeOptions);

        const attackTemplates = [
          { name: "Bite", toHit: "1d20+4", damage: "1d8+3", range: "Melee", target: "Single", exertion: 2 },
          { name: "Claw", toHit: "1d20+3", damage: "1d6+3", range: "Melee", target: "Single", exertion: 2 },
          { name: "Slam", toHit: "1d20+2", damage: "1d10+2", range: "Melee", target: "Single", exertion: 3 },
          { name: "Breath Weapon", toHit: "Auto", damage: "2d6", range: "15ft Cone", target: "Area", exertion: 4 },
          { name: "Tail Sweep", toHit: "1d20+1", damage: "1d8+2", range: "Melee", target: "Adjacent", exertion: 3 }
        ];
        const attackCount = getRandomInt(2, 4);
        const attacks = getRandomElements(attackTemplates, attackCount);

        const abilityOptions = [
          "Keen Senses: +3 bonus to perception rolls",
          "Fleet Footed: +2 to speed",
          "Hardy: +5 to health",
          "Nimble: +2 to defense",
          "Alert: Cannot be surprised",
          "Camouflage: +5 to hiding rolls",
          "Pack Tactics: +2 to hit when ally is adjacent to target",
          "Poisonous: Attacks inflict strong poison (3 damage per turn for 4 turns)",
          "Regeneration: Recover 3 health at start of turn",
          "Elemental Resistance: Reduce elemental damage by 3",
          "Frightening Presence: Enemies within 10ft must make fear save",
          "Multiattack: Can make two attacks in one action"
        ];
        const abilityCount = getRandomInt(2, 3);
        const specialAbilities = getRandomElements(abilityOptions, abilityCount);

        const immunityOptions = ["Fear", "Charm", "Sleep", "Cold", "Fire", "Poison", "Disease", "Lightning", "Necrotic", "Psychic"];
        const immunityCount = getRandomInt(1, 3);
        const immunities = getRandomElements(immunityOptions, immunityCount);

        const creatureTypes = ["Drake", "Wyvern", "Owlbear", "Griffon", "Manticore", "Chimera", "Hydra", "Basilisk", "Cockatrice", "Bulette"];
        const namePatterns = ["{creature}", "Greater {creature}", "Elder {creature}", "Alpha {creature}", "Ancient {creature}"];
        
        const creatureType = getRandomElement(creatureTypes);
        const namePattern = getRandomElement(namePatterns);
        const name = namePattern.replace('{creature}', creatureType);

        const descriptionTemplates = [
          "A formidable {type} that poses a serious threat to even experienced adventurers.",
          "This powerful {type} dominates its territory with ruthless efficiency.",
          "A legendary {type} spoken of in hushed whispers by locals.",
          "An apex predator among {type}s, feared by all who encounter it."
        ];
        const descriptionTemplate = getRandomElement(descriptionTemplates);
        const description = descriptionTemplate.replace('{type}', type.join('/').toLowerCase());

        return {
          name,
          description,
          health,
          defense,
          actions,
          speed,
          movement_types: [...movement_types] as Monster["movement_types"],
          attacks,
          specialAbilities,
          restCheck,
          immunities,
          weaknesses: [],
          resistances: [],
          relations: [],
          size: size as Monster["size"],
          type,
          attitude: attitude as Monster["attitude"],
          rank: currentRank
        };
      };

      // Generate based on rank
      const generatedData = await generateByRank(currentRank);

      // Update form data with proper type mapping
      const data = generatedData as Record<string, unknown>;

      setFormData(prev => {
        // Normalize movement types — expand "All Movement Types" and filter invalid values
        const rawMovement = (data.movementTypes || data.movement_types || prev.movement_types) as string[];
        const normalizedMovement = rawMovement.includes("All Movement Types")
          ? [...MOVEMENT_TYPES] as Monster["movement_types"]
          : rawMovement.filter(m => (MOVEMENT_TYPES as readonly string[]).includes(m)) as Monster["movement_types"];

        return {
        ...prev,
        name: (data.name as string) || prev.name,
        description: (data.description as string) || prev.description,
        health: (data.health as number) || prev.health,
        defense: (data.defense as number) || prev.defense,
        actions: (data.actions as number) || prev.actions,
        speed: (data.speed as number) || prev.speed,
        movement_types: normalizedMovement,
        attacks: data.attacks ? (data.attacks as Array<Record<string, unknown>>).map((attack) => ({
          name: attack.name as string,
          toHit: attack.toHit as string,
          damage: (attack.damage as string) || '',
          damageType: (attack.damageType as DamageType) || 'Normal',
          effect: (attack.effect as string) || '',
          range: attack.range as string,
          target: attack.target as string,
          exertion: attack.exertion as number
        })) : prev.attacks,
        specialAbilities: (data.abilities || data.specialAbilities || prev.specialAbilities) as string[],
        restCheck: (data.restCheck as number) || prev.restCheck,
        immunities: (data.immunities || prev.immunities) as string[],
        weaknesses: (data.weaknesses || prev.weaknesses) as DamageType[],
        resistances: (data.resistances || prev.resistances) as DamageType[],
        size: (data.size || prev.size) as Monster["size"],
        type: (data.types || data.type || prev.type) as string[],
        attitude: (data.attitude || prev.attitude) as Monster["attitude"]
        };
      });

      setError(null);
    } catch (error) {
      logger.error('Failed to generate monster:', error);
      setError('Failed to generate monster. Please try again.');
    }
  };

  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">
          {isEdit ? 'Edit Creature' : 'Create New Creature'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ShuffleIcon />}
            onClick={generateMonster}
            disabled={loading}
            sx={{ mr: 1 }}
          >
            Generate
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<CancelIcon />}
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Basic Information */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Basic Information</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', md: '50%' } }}>
              <TextField
                fullWidth
                label="Name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', md: '25%' } }}>
              <FormControl fullWidth>
                <InputLabel>Rank</InputLabel>
                <Select
                  value={formData.rank}
                  label="Rank"
                  onChange={(e) => handleInputChange('rank', e.target.value)}
                >
                  {RANKS.map(rank => (
                    <MenuItem key={rank} value={rank}>{rank}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', md: '25%' } }}>
              <FormControl fullWidth>
                <InputLabel>Size</InputLabel>
                <Select
                  value={formData.size}
                  label="Size"
                  onChange={(e) => handleInputChange('size', e.target.value)}
                >
                  {SIZES.map(size => (
                    <MenuItem key={size} value={size}>{size}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: '100%' }}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
              />
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: '100%' }}>
              <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Preview
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip label={`Rank ${formData.rank}`} color="primary" size="small" />
                  <Chip label={`Threat Level ${getMonsterThreatLevel(formData)}`} color="warning" size="small" />
                  <Chip label={formData.size} variant="outlined" size="small" />
                </Box>
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Statistics</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", md: "25%" } }}>
              <TextField
                fullWidth
                label="Health"
                type="number"
                value={formData.health}
                onChange={(e) => handleInputChange('health', parseInt(e.target.value) || 0)}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Box>
            <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", md: "25%" } }}>
              <TextField
                fullWidth
                label="Defense"
                type="number"
                value={formData.defense}
                onChange={(e) => handleInputChange('defense', parseInt(e.target.value) || 0)}
                slotProps={{ htmlInput: { min: 0 } }}
              />
            </Box>
            <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", md: "25%" } }}>
              <TextField
                fullWidth
                label="Actions"
                type="number"
                value={formData.actions}
                onChange={(e) => handleInputChange('actions', parseInt(e.target.value) || 0)}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Box>
            <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", md: "25%" } }}>
              <TextField
                fullWidth
                label="Speed"
                type="number"
                value={formData.speed}
                onChange={(e) => handleInputChange('speed', parseInt(e.target.value) || 0)}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Box>
            <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", md: "25%" } }}>
              <TextField
                fullWidth
                label="Rest Check"
                type="number"
                value={formData.restCheck}
                onChange={(e) => handleInputChange('restCheck', parseInt(e.target.value) || 0)}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Box>
            <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", md: "25%" } }}>
              <FormControl fullWidth>
                <InputLabel>Attitude</InputLabel>
                <Select
                  value={formData.attitude}
                  label="Attitude"
                  onChange={(e) => handleInputChange('attitude', e.target.value)}
                >
                  {ATTITUDES.map(attitude => (
                    <MenuItem key={attitude} value={attitude}>{attitude}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", md: "50%" } }}>
              <FormControl fullWidth>
                <InputLabel>Movement Types</InputLabel>
                <Select
                  multiple
                  value={formData.movement_types}
                  input={<OutlinedInput label="Movement Types" />}
                  onChange={(e) => handleInputChange('movement_types', e.target.value)}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {MOVEMENT_TYPES.map((type) => (
                    <MenuItem key={type} value={type}>{type}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Types */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Types</Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
            <TextField
              label="Add Type"
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addArrayItem('type', newType)}
              size="small"
            />
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addArrayItem('type', newType)}
              disabled={!newType.trim()}
            >
              Add
            </Button>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {formData.type.map((type, index) => (
              <Chip
                key={index}
                label={type}
                onDelete={() => removeArrayItem('type', index)}
                deleteIcon={<DeleteIcon />}
              />
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Attacks */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6">Attacks</Typography>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={addAttack}
            >
              Add Attack
            </Button>
          </Box>
          {formData.attacks.map((attack, index) => (
            <Card key={index} variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="subtitle1">Attack {index + 1}</Typography>
                  <IconButton
                    color="error"
                    onClick={() => removeAttack(index)}
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                  <Box sx={{ flex: "1 1 33.33%", minWidth: { xs: "100%", md: "33.33%" } }}>
                    <TextField
                      fullWidth
                      label="Name"
                      value={attack.name}
                      onChange={(e) => handleAttackChange(index, 'name', e.target.value)}
                      required
                    />
                  </Box>
                  <Box sx={{ flex: "1 1 16.67%", minWidth: { xs: "50%", md: "16.67%" } }}>
                    <TextField
                      fullWidth
                      label="To Hit"
                      value={attack.toHit}
                      onChange={(e) => handleAttackChange(index, 'toHit', e.target.value)}
                    />
                  </Box>
                  <Box sx={{ flex: "1 1 16.67%", minWidth: { xs: "50%", md: "16.67%" } }}>
                    <TextField
                      fullWidth
                      label="Damage"
                      value={attack.damage}
                      onChange={(e) => handleAttackChange(index, 'damage', e.target.value)}
                    />
                  </Box>
                  <Box sx={{ flex: "1 1 16.67%", minWidth: { xs: "50%", md: "16.67%" } }}>
                    <TextField
                      fullWidth
                      label="Range"
                      value={attack.range}
                      onChange={(e) => handleAttackChange(index, 'range', e.target.value)}
                    />
                  </Box>
                  <Box sx={{ flex: "1 1 16.67%", minWidth: { xs: "50%", md: "16.67%" } }}>
                    <TextField
                      fullWidth
                      label="Exertion"
                      type="number"
                      value={attack.exertion}
                      onChange={(e) => handleAttackChange(index, 'exertion', parseInt(e.target.value) || 0)}
                      slotProps={{ htmlInput: { min: 0 } }}
                    />
                  </Box>
                  <Box sx={{ width: "100%" }}>
                    <TextField
                      fullWidth
                      label="Target"
                      value={attack.target}
                      onChange={(e) => handleAttackChange(index, 'target', e.target.value)}
                    />
                  </Box>
                  <Box sx={{ flex: "1 1 25%", minWidth: { xs: "100%", md: "25%" } }}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Damage Type</InputLabel>
                      <Select
                        value={attack.damageType || 'Normal'}
                        label="Damage Type"
                        onChange={(e) => handleAttackChange(index, 'damageType', e.target.value)}
                      >
                        {DAMAGE_TYPES.map(dt => (
                          <MenuItem key={dt} value={dt}>{dt}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                  <Box sx={{ flex: "1 1 75%", minWidth: { xs: "100%", md: "75%" } }}>
                    <TextField
                      fullWidth
                      label="Effect (optional)"
                      value={attack.effect || ''}
                      onChange={(e) => handleAttackChange(index, 'effect', e.target.value)}
                      placeholder="e.g., Puts target to sleep for 2 rounds"
                      size="small"
                    />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      {/* Special Abilities */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Special Abilities</Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
            <TextField
              label="Add Special Ability"
              value={newSpecialAbility}
              onChange={(e) => setNewSpecialAbility(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addArrayItem('specialAbilities', newSpecialAbility)}
              size="small"
              multiline
              maxRows={3}
              sx={{ flexGrow: 1 }}
            />
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addArrayItem('specialAbilities', newSpecialAbility)}
              disabled={!newSpecialAbility.trim()}
            >
              Add
            </Button>
          </Box>
          {(formData.specialAbilities || []).map((ability, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'start', gap: 1, mb: 1 }}>
              <Typography variant="body2" sx={{ flexGrow: 1, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                {ability}
              </Typography>
              <IconButton
                size="small"
                color="error"
                onClick={() => removeArrayItem('specialAbilities', index)}
              >
                <DeleteIcon />
              </IconButton>
            </Box>
          ))}
        </CardContent>
      </Card>

      {/* Immunities */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Immunities</Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
            <TextField
              label="Add Immunity"
              value={newImmunity}
              onChange={(e) => setNewImmunity(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addArrayItem('immunities', newImmunity)}
              size="small"
            />
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addArrayItem('immunities', newImmunity)}
              disabled={!newImmunity.trim()}
            >
              Add
            </Button>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {formData.immunities.map((immunity, index) => (
              <Chip
                key={index}
                label={immunity}
                onDelete={() => removeArrayItem('immunities', index)}
                deleteIcon={<DeleteIcon />}
                color="error"
                variant="outlined"
              />
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Weaknesses */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Weaknesses</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Damage types this creature is weak to (2× damage)
          </Typography>
          <FormControl fullWidth>
            <InputLabel>Weaknesses</InputLabel>
            <Select
              multiple
              value={formData.weaknesses || []}
              input={<OutlinedInput label="Weaknesses" />}
              onChange={(e) => handleInputChange('weaknesses', e.target.value)}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {(selected as DamageType[]).map((value) => (
                    <Chip key={value} label={value} size="small" color="error" />
                  ))}
                </Box>
              )}
            >
              {DAMAGE_TYPES.filter(dt => dt !== 'Normal').map((type) => (
                <MenuItem key={type} value={type}>{type}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </CardContent>
      </Card>

      {/* Resistances */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Resistances</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Damage types this creature is resistant to (½ damage)
          </Typography>
          <FormControl fullWidth>
            <InputLabel>Resistances</InputLabel>
            <Select
              multiple
              value={formData.resistances || []}
              input={<OutlinedInput label="Resistances" />}
              onChange={(e) => handleInputChange('resistances', e.target.value)}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {(selected as DamageType[]).map((value) => (
                    <Chip key={value} label={value} size="small" color="info" />
                  ))}
                </Box>
              )}
            >
              {DAMAGE_TYPES.filter(dt => dt !== 'Normal').map((type) => (
                <MenuItem key={type} value={type}>{type}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </CardContent>
      </Card>

      {/* Relations */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Relations</Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
            <TextField
              label="Add Relation"
              value={newRelation}
              onChange={(e) => setNewRelation(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addArrayItem('relations', newRelation)}
              size="small"
              multiline
              maxRows={3}
              sx={{ flexGrow: 1 }}
            />
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addArrayItem('relations', newRelation)}
              disabled={!newRelation.trim()}
            >
              Add
            </Button>
          </Box>
          {(formData.relations || []).map((relation, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'start', gap: 1, mb: 1 }}>
              <Typography variant="body2" sx={{ flexGrow: 1, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                {relation}
              </Typography>
              <IconButton
                size="small"
                color="error"
                onClick={() => removeArrayItem('relations', index)}
              >
                <DeleteIcon />
              </IconButton>
            </Box>
          ))}
        </CardContent>
      </Card>
    </Box>
  );
};

export default MonsterForm;
