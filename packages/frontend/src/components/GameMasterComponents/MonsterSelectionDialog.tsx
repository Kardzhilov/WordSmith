import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  InputAdornment,
  Chip,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  Add as AddIcon
} from '@mui/icons-material';
import { monsterService, CombinedMonster } from '../../services/monsterService';
import { useCachedData } from '../../hooks/useCachedData';
import logger from '../../utils/logger';

interface MonsterSelectionDialogProps {
  open: boolean;
  onClose: () => void;
  onAddMonster: (monster: CombinedMonster, quantity: number) => void;
}

const MonsterSelectionDialog: React.FC<MonsterSelectionDialogProps> = ({
  open,
  onClose,
  onAddMonster
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRanks, setExpandedRanks] = useState<string[]>(['F', 'E', 'D']);
  const [selectedMonster, setSelectedMonster] = useState<CombinedMonster | null>(null);
  const [quantityInput, setQuantityInput] = useState('1');

  // Helper function to parse quantity with fallback to 1
  const getValidQuantity = (): number => {
    const parsed = parseInt(quantityInput, 10);
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  };

  // Use cached monster data with background refresh
  const {
    data: monsters,
    loading,
    error,
    refresh: refreshMonsters
  } = useCachedData<CombinedMonster[]>(
    () => monsterService.loadAllMonsters(),
    {
      cacheKey: 'monsters',
      cacheDuration: 10 * 60 * 1000, // 10 minutes cache
      loadImmediately: false // Only load when actually needed
    }
  );

  // Load monsters only when dialog opens, but avoid infinite loops
  useEffect(() => {
    if (open && !monsters && !loading) {
      logger.debug('Loading monsters for dialog...');
      refreshMonsters();
    }
  }, [open, monsters, loading, refreshMonsters]);

  // Filter monsters based on search term
  const filteredMonsters = (monsters || []).filter(monster =>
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

  const handleMonsterSelect = (monster: CombinedMonster) => {
    setSelectedMonster(monster);
  };

  const handleAddMonster = () => {
    if (selectedMonster) {
      const quantity = getValidQuantity();
      onAddMonster(selectedMonster, quantity);
      setSelectedMonster(null);
      setQuantityInput('1');
      onClose();
    }
  };

  const handleClose = () => {
    setSelectedMonster(null);
    setQuantityInput('1');
    setSearchTerm('');
    onClose();
  };

  const ranks = ['S', 'A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      sx={{ '& .MuiDialog-paper': { height: '80vh' } }}
    >
      <DialogTitle>Add Monsters to Initiative</DialogTitle>
      
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 2 }}>
        {/* Search Bar */}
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

        {/* Loading/Error States */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {error && (
          <Alert severity="error">{error}</Alert>
        )}

        {/* Monster List */}
        {!loading && !error && (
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
                        selected={selectedMonster?.name === monster.name && selectedMonster?._rank === monster._rank}
                        onClick={() => handleMonsterSelect(monster)}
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
                          secondary={`${monster.type.join(', ')} • HP: ${monster.health} • DEF: ${monster.defense}`}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))
                )}
              </List>
            ) : (
              // Show grouped by rank when not searching
              ranks.map(rank => {
                const rankMonsters = monstersByRank[rank];
                if (!rankMonsters || rankMonsters.length === 0) return null;

                return (
                  <Accordion 
                    key={rank}
                    expanded={expandedRanks.includes(rank)}
                    onChange={handleAccordionChange(rank)}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                        Rank {rank} ({rankMonsters.length})
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ p: 0 }}>
                      <List dense>
                        {rankMonsters.map((monster) => (
                          <ListItem key={`${monster._rank}-${monster.name}`} disablePadding>
                            <ListItemButton
                              selected={selectedMonster?.name === monster.name && selectedMonster?._rank === monster._rank}
                              onClick={() => handleMonsterSelect(monster)}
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
                                secondary={`${monster.type.join(', ')} • HP: ${monster.health} • DEF: ${monster.defense}`}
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
        )}

        {/* Selected Monster Details */}
        {selectedMonster && (
          <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Selected: {selectedMonster.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {selectedMonster.description}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
              <Chip label={`Rank ${selectedMonster._rank}`} size="small" />
              <Chip label={`HP: ${selectedMonster.health}`} size="small" variant="outlined" />
              <Chip label={`DEF: ${selectedMonster.defense}`} size="small" variant="outlined" />
              <Chip label={`Speed: ${selectedMonster.speed}`} size="small" variant="outlined" />
            </Box>
            <TextField
              size="small"
              label="Quantity"
              value={quantityInput}
              onChange={(e) => setQuantityInput(e.target.value)}
              sx={{ minWidth: 120 }}
              type="text"
              slotProps={{
                htmlInput: {
                  inputMode: 'numeric',
                  pattern: '[0-9]*'
                }
              }}
              helperText="Enter a number (defaults to 1)"
            />
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button 
          onClick={handleAddMonster}
          variant="contained"
          disabled={!selectedMonster}
          startIcon={<AddIcon />}
        >
          Add {getValidQuantity() > 1 ? `${getValidQuantity()} ` : ''}{selectedMonster?.name || 'Monster'}{getValidQuantity() > 1 ? 's' : ''}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MonsterSelectionDialog;
