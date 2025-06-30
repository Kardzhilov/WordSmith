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
  Grid,
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import { Monster, Attack, calculateThreatLevel } from '../../types/Monster';
import { saveMonsterToDrive, updateMonsterInDrive, renameMonsterFile, moveMonsterToRankFolder, GoogleDriveMonster } from '../../logic/utils/monsterDriveUtils';

interface MonsterFormProps {
  monster?: Monster | GoogleDriveMonster | null;
  onSave: (monster: Monster) => void;
  onCancel: () => void;
  isEdit?: boolean;
}

const MOVEMENT_TYPES = ["Land", "Fly", "Swim", "Burrow", "Climb", "Teleport", "Hover", "Levitate"];
const SIZES = ["Tiny", "Small", "Average", "Large", "Huge", "Colossal"];
const RANKS = ["F", "E", "D", "C", "B", "A", "S"];
const ATTITUDES = ["Friendly", "Neutral", "Wary", "Hostile", "Predatory"];

const MonsterForm: React.FC<MonsterFormProps> = ({ monster, onSave, onCancel, isEdit = false }) => {
  const [formData, setFormData] = useState<Monster>(() => {
    if (monster) {
      return {
        name: monster.name,
        description: monster.description,
        health: monster.health,
        defense: monster.defense,
        actions: monster.actions,
        speed: monster.speed,
        movement_types: monster.movement_types,
        attacks: monster.attacks || [],
        specialAbilities: monster.specialAbilities || [],
        restCheck: monster.restCheck,
        immunities: monster.immunities || [],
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

  const handleInputChange = (field: keyof Monster, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAttackChange = (index: number, field: keyof Attack, value: any) => {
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
        // Update existing monster
        const originalName = monster.name;
        const originalRank = monster.rank;
        const newName = formData.name;
        const newRank = formData.rank;
        
        // First update the monster content
        await updateMonsterInDrive(monster._driveFileId, formData);
        
        // Handle file operations if name or rank changed
        const nameChanged = originalName !== newName;
        const rankChanged = originalRank !== newRank;
        
        if (rankChanged) {
          // If rank changed, move to the appropriate folder
          await moveMonsterToRankFolder(monster._driveFileId, newRank);
        }
        
        if (nameChanged) {
          // If name changed, rename the file
          await renameMonsterFile(monster._driveFileId, newName);
        }
      } else {
        // Create new monster
        await saveMonsterToDrive(formData);
      }

      onSave(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save monster');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">
          {isEdit ? 'Edit Monster' : 'Create New Creature'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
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
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12} md={3}>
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
            </Grid>
            <Grid item xs={12} md={3}>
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
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
              />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Preview
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip label={`Rank ${formData.rank}`} color="primary" size="small" />
                  <Chip label={`Threat Level ${calculateThreatLevel(formData)}`} color="warning" size="small" />
                  <Chip label={formData.size} variant="outlined" size="small" />
                </Box>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Statistics</Typography>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}>
              <TextField
                fullWidth
                label="Health"
                type="number"
                value={formData.health}
                onChange={(e) => handleInputChange('health', parseInt(e.target.value) || 0)}
                inputProps={{ min: 1 }}
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField
                fullWidth
                label="Defense"
                type="number"
                value={formData.defense}
                onChange={(e) => handleInputChange('defense', parseInt(e.target.value) || 0)}
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField
                fullWidth
                label="Actions"
                type="number"
                value={formData.actions}
                onChange={(e) => handleInputChange('actions', parseInt(e.target.value) || 0)}
                inputProps={{ min: 1 }}
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField
                fullWidth
                label="Speed"
                type="number"
                value={formData.speed}
                onChange={(e) => handleInputChange('speed', parseInt(e.target.value) || 0)}
                inputProps={{ min: 1 }}
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField
                fullWidth
                label="Rest Check"
                type="number"
                value={formData.restCheck}
                onChange={(e) => handleInputChange('restCheck', parseInt(e.target.value) || 0)}
                inputProps={{ min: 1 }}
              />
            </Grid>
            <Grid item xs={6} md={3}>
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
            </Grid>
            <Grid item xs={12} md={6}>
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
            </Grid>
          </Grid>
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
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Name"
                      value={attack.name}
                      onChange={(e) => handleAttackChange(index, 'name', e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={6} md={2}>
                    <TextField
                      fullWidth
                      label="To Hit"
                      value={attack.toHit}
                      onChange={(e) => handleAttackChange(index, 'toHit', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={6} md={2}>
                    <TextField
                      fullWidth
                      label="Damage"
                      value={attack.damage}
                      onChange={(e) => handleAttackChange(index, 'damage', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={6} md={2}>
                    <TextField
                      fullWidth
                      label="Range"
                      value={attack.range}
                      onChange={(e) => handleAttackChange(index, 'range', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={6} md={2}>
                    <TextField
                      fullWidth
                      label="Exertion"
                      type="number"
                      value={attack.exertion}
                      onChange={(e) => handleAttackChange(index, 'exertion', parseInt(e.target.value) || 0)}
                      inputProps={{ min: 0 }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Target"
                      value={attack.target}
                      onChange={(e) => handleAttackChange(index, 'target', e.target.value)}
                    />
                  </Grid>
                </Grid>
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
              <Typography variant="body2" sx={{ flexGrow: 1, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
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
              <Typography variant="body2" sx={{ flexGrow: 1, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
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
