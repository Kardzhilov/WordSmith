import React, { useState, useEffect, useContext } from 'react';
import { Box, Paper, CircularProgress, Typography } from '@mui/material';
import { monsterService, CombinedMonster } from '../../services/monsterService';
import { GoogleDriveMonster, saveMonsterToDrive, deleteMonsterFromDrive } from '../../logic/utils/monsterDriveUtils';
import { apiRequest } from '../../services/apiClient';
import { Monster } from '../../types/Monster';
import MonsterSidebar from './MonsterSidebar';
import MonsterDetail from './MonsterDetail';
import MonsterForm from './MonsterForm';
import useCachedData from '../../hooks/useCachedData';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { AuthContext } from '../contexts/AuthContextProvider';
import logger from '../../utils/logger';

type ViewMode = 'detail' | 'create' | 'edit';

const BestiarySubPage: React.FC = () => {
  const { user: nativeUser } = useContext(NativeAuthContext);
  const { isSignedIn } = useContext(AuthContext);
  const useApi = !!(nativeUser && !isSignedIn);

  const [selectedMonster, setSelectedMonster] = useState<CombinedMonster | null>(null);
  const [selectedMonsterId, setSelectedMonsterId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('detail');
  const [editingMonster, setEditingMonster] = useState<GoogleDriveMonster | null>(null);

  // Use cached data for monsters
  const {
    data: monsters,
    loading,
    error,
    refresh: refreshMonsters
  } = useCachedData(
    () => monsterService.loadAllMonsters(useApi),
    {
      cacheKey: useApi ? 'bestiary-monsters-api' : 'bestiary-monsters',
      cacheDuration: 10 * 60 * 1000, // 10 minutes
      loadImmediately: true
    }
  );

  // Auto-select first monster when monsters load
  useEffect(() => {
    if (monsters && monsters.length > 0 && !selectedMonster) {
      const firstMonster = monsters[0];
      const firstId = `${firstMonster._rank}-${firstMonster.name}`;
      setSelectedMonster(firstMonster);
      setSelectedMonsterId(firstId);
    }
  }, [monsters, selectedMonster]);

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
        weaknesses: monster.weaknesses || [],
        resistances: monster.resistances || [],
        relations: monster.relations,
        size: monster.size,
        type: monster.type,
        rank: monster.rank,
        attitude: monster.attitude
      };
      
      // Save the copy to Drive or API
      if (useApi) {
        await apiRequest('/monsters/custom', { method: 'POST', body: { name: monsterToCopy.name, rank: monsterToCopy.rank, data: monsterToCopy } });
      } else {
        await saveMonsterToDrive(monsterToCopy);
      }
      
      // Refresh cached data and select the new copy
      const updatedMonsters = await refreshMonsters();
      const copiedMonster = updatedMonsters?.find(m => m.name === copyName && m._rank === monster._rank);
      if (copiedMonster) {
        handleMonsterSelect(copiedMonster);
      }
    } catch (error) {
      logger.error('Failed to copy monster:', error);
    }
  };

  const handleSaveMonster = async (monster: Monster) => {
    try {
      // Refresh cached data and select the saved monster
      const updatedMonsters = await refreshMonsters();
      const savedMonster = updatedMonsters?.find(m => 
        m.name === monster.name && m._rank === monster.rank
      );
      
      if (savedMonster) {
        handleMonsterSelect(savedMonster);
      }
      
      setViewMode('detail');
      setEditingMonster(null);
    } catch (error) {
      logger.error('Error after saving monster:', error);
    }
  };

  const handleCancelForm = () => {
    setViewMode('detail');
    setEditingMonster(null);
    
    // If we were creating a new monster, select the first available monster
    if (!selectedMonster && monsters && monsters.length > 0) {
      const firstMonster = monsters[0];
      const firstId = `${firstMonster._rank}-${firstMonster.name}`;
      setSelectedMonster(firstMonster);
      setSelectedMonsterId(firstId);
    }
  };

  const handleDeleteMonster = async (monster: GoogleDriveMonster) => {
    try {
      if (useApi) {
        await apiRequest(`/monsters/custom/${monster._driveFileId}`, { method: 'DELETE' });
      } else {
        await deleteMonsterFromDrive(monster._driveFileId);
      }
      
      // Refresh cached data to remove the deleted one from the list
      await refreshMonsters();
      
      // Clear the selection if the deleted monster was selected
      if (selectedMonster && selectedMonster.name === monster.name && selectedMonster._rank === monster._rank) {
        setSelectedMonster(null);
        setSelectedMonsterId(null);
      }
    } catch (error) {
      logger.error('Failed to delete monster:', error);
    }
  };

  if (loading) {
    return (
      <Box 
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}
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
          monsters={monsters || []}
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
            useApi={useApi}
          />
        )}
      </Paper>
    </Box>
  );
};

export default BestiarySubPage;
