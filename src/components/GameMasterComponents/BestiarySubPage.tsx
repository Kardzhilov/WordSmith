import React, { useState, useEffect } from 'react';
import { Box, Paper, CircularProgress, Typography } from '@mui/material';
import { monsterService, MonsterWithSource } from '../../services/monsterService';
import MonsterSidebar from './MonsterSidebar';
import MonsterDetail from './MonsterDetail';

const BestiarySubPage: React.FC = () => {
  const [monsters, setMonsters] = useState<MonsterWithSource[]>([]);
  const [selectedMonster, setSelectedMonster] = useState<MonsterWithSource | null>(null);
  const [selectedMonsterId, setSelectedMonsterId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const loadedMonsters = await monsterService.loadMonsters();
        setMonsters(loadedMonsters);
        
        // Auto-select the first monster if available
        if (loadedMonsters.length > 0) {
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

    loadData();
  }, []);

  const handleMonsterSelect = (monster: MonsterWithSource) => {
    const monsterId = `${monster._rank}-${monster.name}`;
    setSelectedMonster(monster);
    setSelectedMonsterId(monsterId);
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
        <MonsterDetail monster={selectedMonster} />
      </Paper>
    </Box>
  );
};

export default BestiarySubPage;
