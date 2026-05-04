/**
 * BatchMonsterSelectionDialog Component
 * 
 * Allows selecting multiple monsters at once with quantities for each
 * Replaces the one-at-a-time monster selection flow
 */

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
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  InputAdornment,
  Chip,
  Alert,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import {
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  Add as AddIcon
} from '@mui/icons-material';
import { monsterService, CombinedMonster } from '../../services/monsterService';
import { useCachedData } from '../../hooks/useCachedData';

interface MonsterSelection {
  monster: CombinedMonster;
  quantity: number;
}

interface BatchMonsterSelectionDialogProps {
  open: boolean;
  onClose: () => void;
  onAddMonsters: (selections: MonsterSelection[]) => void;
}

const RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];

const BatchMonsterSelectionDialog: React.FC<BatchMonsterSelectionDialogProps> = ({
  open,
  onClose,
  onAddMonsters
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [rankFilter, setRankFilter] = useState<string>('all');
  const [expandedRanks, setExpandedRanks] = useState<string[]>(['F', 'E', 'D']);
  const [selections, setSelections] = useState<Map<string, MonsterSelection>>(new Map());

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
      loadImmediately: false
    }
  );

  // Load monsters when dialog opens
  useEffect(() => {
    if (open && !monsters && !loading) {
      refreshMonsters();
    }
  }, [open, monsters, loading, refreshMonsters]);

  // Reset selections when dialog closes
  useEffect(() => {
    if (!open) {
      setSelections(new Map());
      setSearchTerm('');
    }
  }, [open]);

  // Filter monsters
  const filteredMonsters = (monsters || []).filter(monster => {
    const matchesSearch = 
      monster.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      monster.type.some(type => type.toLowerCase().includes(searchTerm.toLowerCase())) ||
      monster.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRank = rankFilter === 'all' || monster._rank === rankFilter;
    
    return matchesSearch && matchesRank;
  });

  // Group by rank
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

  const handleToggleMonster = (monster: CombinedMonster) => {
    const key = `${monster._rank}-${monster.name}`;
    const newSelections = new Map(selections);
    
    if (newSelections.has(key)) {
      newSelections.delete(key);
    } else {
      newSelections.set(key, { monster, quantity: 1 });
    }
    
    setSelections(newSelections);
  };

  const handleQuantityChange = (monster: CombinedMonster, quantity: string) => {
    const key = `${monster._rank}-${monster.name}`;
    const parsed = parseInt(quantity, 10);
    
    if (parsed > 0) {
      const newSelections = new Map(selections);
      const existing = newSelections.get(key);
      if (existing) {
        newSelections.set(key, { ...existing, quantity: parsed });
        setSelections(newSelections);
      }
    }
  };

  const handleAddSelected = () => {
    const selectedArray = Array.from(selections.values());
    if (selectedArray.length > 0) {
      onAddMonsters(selectedArray);
      onClose();
    }
  };

  const isMonsterSelected = (monster: CombinedMonster): boolean => {
    const key = `${monster._rank}-${monster.name}`;
    return selections.has(key);
  };

  const getMonsterQuantity = (monster: CombinedMonster): number => {
    const key = `${monster._rank}-${monster.name}`;
    return selections.get(key)?.quantity || 1;
  };

  const selectedCount = selections.size;
  const totalQuantity = Array.from(selections.values()).reduce(
    (sum, sel) => sum + sel.quantity,
    0
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">Add Monsters to Combat</Typography>
          {selectedCount > 0 && (
            <Chip
              label={`${selectedCount} selected (${totalQuantity} total)`}
              color="primary"
              size="small"
            />
          )}
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Search and Filter */}
        <Box sx={{ mb: 2, display: 'flex', gap: 2 }}>
          <TextField
            fullWidth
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
            size="small"
          />
          
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Rank</InputLabel>
            <Select
              value={rankFilter}
              label="Rank"
              onChange={(e) => setRankFilter(e.target.value)}
            >
              <MenuItem value="all">All Ranks</MenuItem>
              {RANKS.map(rank => (
                <MenuItem key={rank} value={rank}>Rank {rank}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Loading State */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {/* Error State */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Failed to load monsters. Please try again.
          </Alert>
        )}

        {/* Monster List */}
        {!loading && !error && (
          <Box sx={{ maxHeight: 500, overflow: 'auto' }}>
            {RANKS.filter(rank => monstersByRank[rank] && monstersByRank[rank].length > 0).map(rank => (
              <Accordion
                key={rank}
                expanded={expandedRanks.includes(rank)}
                onChange={handleAccordionChange(rank)}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                    Rank {rank} ({monstersByRank[rank].length})
                  </Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ p: 0 }}>
                  <List dense>
                    {monstersByRank[rank].map((monster) => {
                      const selected = isMonsterSelected(monster);
                      const quantity = getMonsterQuantity(monster);
                      
                      return (
                        <ListItem
                          key={`${monster._rank}-${monster.name}`}
                          sx={{
                            borderBottom: 1,
                            borderColor: 'divider',
                            bgcolor: selected ? 'action.selected' : 'transparent'
                          }}
                        >
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={selected}
                                onChange={() => handleToggleMonster(monster)}
                              />
                            }
                            label={
                              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
                                <Box sx={{ flex: 1 }}>
                                  <Typography variant="body1" sx={{ fontWeight: selected ? 'bold' : 'normal' }}>
                                    {monster.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {monster.type.join(', ')} | HP: {monster.health} | DEF: {monster.defense}
                                  </Typography>
                                </Box>
                              </Box>
                            }
                            sx={{ flex: 1, mr: 0 }}
                          />
                          
                          {selected && (
                            <TextField
                              type="number"
                              size="small"
                              value={quantity}
                              onChange={(e) => handleQuantityChange(monster, e.target.value)}
                              slotProps={{ htmlInput: { min: 1, max: 99 } }}
                              sx={{ width: 80 }}
                              label="Qty"
                              onClick={(e) => e.stopPropagation()}
                            />
                          )}
                        </ListItem>
                      );
                    })}
                  </List>
                </AccordionDetails>
              </Accordion>
            ))}

            {filteredMonsters.length === 0 && !loading && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">
                  No monsters found matching your search
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddSelected}
          disabled={selectedCount === 0}
        >
          Add {selectedCount > 0 ? `${totalQuantity}` : ''} Monster{totalQuantity !== 1 ? 's' : ''}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BatchMonsterSelectionDialog;
