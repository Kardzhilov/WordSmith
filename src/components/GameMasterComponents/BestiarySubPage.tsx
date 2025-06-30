import React, { useState, useEffect } from 'react';
import { Box, Paper, CircularProgress, Typography } from '@mui/material';
import { monsterService, CombinedMonster } from '../../services/monsterService';
import { GoogleDriveMonster, saveMonsterToDrive, deleteMonsterFromDrive } from '../../logic/utils/monsterDriveUtils';
import { Monster } from '../../types/Monster';
import MonsterSidebar from './MonsterSidebar';
import MonsterDetail from './MonsterDetail';
import MonsterForm from './MonsterForm';

type ViewMode = 'detail' | 'create' | 'edit';

const BestiarySubPage: React.FC = () => {
  const [monsters, setMonsters] = useState<CombinedMonster[]>([]);
  const [selectedMonster, setSelectedMonster] = useState<CombinedMonster | null>(null);
  const [selectedMonsterId, setSelectedMonsterId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('detail');
  const [editingMonster, setEditingMonster] = useState<GoogleDriveMonster | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const loadedMonsters = await monsterService.loadAllMonsters();
      setMonsters(loadedMonsters);
      
      // Auto-select the first monster if available and no monster is currently selected
      if (loadedMonsters.length > 0 && !selectedMonster) {
        const firstMonster = loadedMonsters[0];
        const firstId = `${firstMonster._rank}-${firstMonster.name}`;
        setSelectedMonster(firstMonster);
        setSelectedMonsterId(firstId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load monsters');
      console.error('Error loading monsters:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMonsterSelect = (monster: CombinedMonster) => {
    const monsterId = `${monster._rank}-${monster.name}`;
    setSelectedMonster(monster);
    setSelectedMonsterId(monsterId);
    setViewMode('detail');
    setEditingMonster(null);
  };

  const handleCreateMonster = () => {
    setViewMode('create');
    setEditingMonster(null);
    setSelectedMonster(null);
    setSelectedMonsterId(null);
  };

  const handleEditMonster = (monster: GoogleDriveMonster) => {
    setEditingMonster(monster);
    setViewMode('edit');
  };

  const handleCopyMonster = async (monster: CombinedMonster) => {
    try {
      const copyName = `${monster.name} - Copy`;
      
      // Create a new monster object from the source monster
      const monsterToCopy: Monster = {
        name: copyName,
        description: monster.description,
        health: monster.health,
        defense: monster.defense,
        actions: monster.actions,
        speed: monster.speed,
        movement_types: monster.movement_types,
        attacks: monster.attacks,
        specialAbilities: monster.specialAbilities,
        restCheck: monster.restCheck,
        immunities: monster.immunities,
        relations: monster.relations,
        size: monster.size,
        type: monster.type,
        rank: monster.rank,
        attitude: monster.attitude
      };
      
      // Save the copy to Google Drive
      await saveMonsterToDrive(monsterToCopy);
      
      // Reload the monsters to show the new copy
      await loadData();
      
      // Select the new copy
      const copiedMonster = monsters.find(m => m.name === copyName && m._rank === monster._rank);
      if (copiedMonster) {
        handleMonsterSelect(copiedMonster);
      }
    } catch (error) {
      console.error('Failed to copy monster:', error);
      setError(error instanceof Error ? error.message : 'Failed to copy monster');
    }
  };

  const handleSaveMonster = async (monster: Monster) => {
    try {
      // Reload the monsters to include the new/updated monster
      await loadData();
      
      // Find and select the saved monster
      const savedMonster = monsters.find(m => 
        m.name === monster.name && m._rank === monster.rank
      );
      
      if (savedMonster) {
        handleMonsterSelect(savedMonster);
      }
      
      setViewMode('detail');
      setEditingMonster(null);
    } catch (error) {
      console.error('Error after saving monster:', error);
    }
  };

  const handleCancelForm = () => {
    setViewMode('detail');
    setEditingMonster(null);
    
    // If we were creating a new monster, select the first available monster
    if (!selectedMonster && monsters.length > 0) {
      const firstMonster = monsters[0];
      const firstId = `${firstMonster._rank}-${firstMonster.name}`;
      setSelectedMonster(firstMonster);
      setSelectedMonsterId(firstId);
    }
  };

  const handleDeleteMonster = async (monster: GoogleDriveMonster) => {
    try {
      // Delete the monster from Google Drive
      await deleteMonsterFromDrive(monster._driveFileId);
      
      // Reload the monsters to remove the deleted one from the list
      await loadData();
      
      // Clear the selection if the deleted monster was selected
      if (selectedMonster && selectedMonster.name === monster.name && selectedMonster._rank === monster._rank) {
        setSelectedMonster(null);
        setSelectedMonsterId(null);
      }
    } catch (error) {
      console.error('Failed to delete monster:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete monster');
    }
  };

  if (loading) {
    return (
      <Box 
        display="flex" 
        alignItems="center" 
        justifyContent="center" 
        height="400px"
      >
        <CircularProgress />
        <Typography variant="body1" sx={{ ml: 2 }}>
          Loading bestiary...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="error" gutterBottom>
          Error Loading Bestiary
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {error}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: 'calc(100vh - 200px)', display: 'flex' }}>
      {/* Sidebar */}
      <Paper 
        elevation={1} 
        sx={{ 
          width: 320, 
          height: '100%',
          borderRadius: '8px 0 0 8px',
          borderRight: 1,
          borderColor: 'divider'
        }}
      >
        <MonsterSidebar
          monsters={monsters}
          selectedMonsterId={selectedMonsterId}
          onMonsterSelect={handleMonsterSelect}
          onCreateMonster={handleCreateMonster}
        />
      </Paper>

      {/* Main Content */}
      <Paper 
        elevation={1} 
        sx={{ 
          flex: 1, 
          height: '100%',
          borderRadius: '0 8px 8px 0',
          borderLeft: 0
        }}
      >
        {viewMode === 'detail' ? (
          <MonsterDetail 
            monster={selectedMonster} 
            onEdit={handleEditMonster}
            onCopy={handleCopyMonster}
            onDelete={handleDeleteMonster}
          />
        ) : (
          <MonsterForm
            monster={viewMode === 'edit' ? editingMonster : null}
            onSave={handleSaveMonster}
            onCancel={handleCancelForm}
            isEdit={viewMode === 'edit'}
          />
        )}
      </Paper>
    </Box>
  );
};

export default BestiarySubPage;
