import React, { useState } from 'react';
import {
  Box,
  TextField,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  InputAdornment,
  Chip,
  Button
} from '@mui/material';
import {
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  Add as AddIcon
} from '@mui/icons-material';
import { CombinedMonster } from '../../services/monsterService';

interface MonsterSidebarProps {
  monsters: CombinedMonster[];
  selectedMonsterId: string | null;
  onMonsterSelect: (monster: CombinedMonster) => void;
  onCreateMonster: () => void;
}

const MonsterSidebar: React.FC<MonsterSidebarProps> = ({
  monsters,
  selectedMonsterId,
  onMonsterSelect,
  onCreateMonster
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRanks, setExpandedRanks] = useState<string[]>(['F', 'E', 'D']);

  // Filter monsters based on search term
  const filteredMonsters = monsters.filter(monster =>
    monster.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    monster.type.some(type => type.toLowerCase().includes(searchTerm.toLowerCase())) ||
    monster.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group filtered monsters by rank
  const monstersByRank: Record<string, CombinedMonster[]> = {};
  filteredMonsters.forEach(monster => {
    if (!monstersByRank[monster._rank]) {
      monstersByRank[monster._rank] = [];
    }
    monstersByRank[monster._rank].push(monster);
  });

  const handleAccordionChange = (rank: string) => (
    _event: React.SyntheticEvent,
    isExpanded: boolean
  ) => {
    setExpandedRanks(prev => 
      isExpanded 
        ? [...prev, rank]
        : prev.filter(r => r !== rank)
    );
  };

  const ranks = ['S', 'A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Search Bar */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search monsters..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              )
            }
          }}
        />
      </Box>

      {/* Monster List */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        {searchTerm ? (
          // Show flat filtered results when searching
          <List dense>
            {filteredMonsters.length === 0 ? (
              <ListItem>
                <ListItemText 
                  primary="No monsters found" 
                  secondary="Try adjusting your search terms"
                />
              </ListItem>
            ) : (
              filteredMonsters.map((monster) => (
                <ListItem key={`${monster._rank}-${monster.name}`} disablePadding>
                  <ListItemButton
                    selected={selectedMonsterId === `${monster._rank}-${monster.name}`}
                    onClick={() => onMonsterSelect(monster)}
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <span>{monster.name}</span>
                          <Chip 
                            label={monster._rank} 
                            size="small" 
                            variant="outlined"
                            sx={{ minWidth: 'auto', height: 20 }}
                          />
                          {'_isUserCreated' in monster && monster._isUserCreated && (
                            <Chip 
                              label="Custom" 
                              size="small" 
                              color="secondary"
                              sx={{ minWidth: 'auto', height: 20 }}
                            />
                          )}
                        </Box>
                      }
                      secondary={monster.type.join(', ')}
                    />
                  </ListItemButton>
                </ListItem>
              ))
            )}
          </List>
        ) : (
          // Show grouped by rank when not searching
          ranks.map(rank => {
            const rankMonsters = monstersByRank[rank] || [];
            if (rankMonsters.length === 0) return null;

            return (
              <Accordion
                key={rank}
                expanded={expandedRanks.includes(rank)}
                onChange={handleAccordionChange(rank)}
                disableGutters
                elevation={0}
                sx={{
                  '&:before': { display: 'none' },
                  borderBottom: 1,
                  borderColor: 'divider'
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                  sx={{ 
                    minHeight: 48,
                    '&.Mui-expanded': { minHeight: 48 },
                    '& .MuiAccordionSummary-content': { mr: 1 }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, mr: 1 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                      Rank {rank}
                    </Typography>
                    <Chip
                      label={rankMonsters.length}
                      size="small"
                      color="primary"
                      sx={{ ml: 'auto', height: 20, minWidth: 28 }}
                    />
                  </Box>
                </AccordionSummary>
                <AccordionDetails sx={{ p: 0 }}>
                  <List dense>
                    {rankMonsters.map((monster) => (
                      <ListItem key={`${monster._rank}-${monster.name}`} disablePadding>
                        <ListItemButton
                          selected={selectedMonsterId === `${monster._rank}-${monster.name}`}
                          onClick={() => onMonsterSelect(monster)}
                          sx={{ pl: 4 }}
                        >
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <span>{monster.name}</span>
                                {'_isUserCreated' in monster && monster._isUserCreated && (
                                  <Chip 
                                    label="Custom" 
                                    size="small" 
                                    color="secondary"
                                    sx={{ minWidth: 'auto', height: 20 }}
                                  />
                                )}
                              </Box>
                            }
                            secondary={monster.type.join(', ')}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>
            );
          })
        )}
      </Box>

      {/* Footer with total count and Create button */}
      <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ p: 1, textAlign: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            {filteredMonsters.length} monster{filteredMonsters.length !== 1 ? 's' : ''} 
            {searchTerm && ` matching "${searchTerm}"`}
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          <Button
            fullWidth
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onCreateMonster}
            sx={{ mb: 1 }}
          >
            Create Creature
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default MonsterSidebar;
