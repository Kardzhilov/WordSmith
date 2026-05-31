import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  TextField,
  Paper,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useParty } from '../contexts/PartyContext';
import logger from '../../utils/logger';

const PartyLoot: React.FC = () => {
  const { party, addPartyLoot, partySaveInProgress, updatePartyCredits, deletePartyLoot } = useParty();
  const [showAddForm, setShowAddForm] = useState(false);
  const [lootName, setLootName] = useState('');
  const [lootDescription, setLootDescription] = useState('');
  const [lootQuantity, setLootQuantity] = useState(1);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  
  // Credits management
  const [openCreditsDialog, setOpenCreditsDialog] = useState(false);
  const [creditsAmount, setCreditsAmount] = useState<number>(0);
  const [isIncreasing, setIsIncreasing] = useState(true);
  
  // Reset form state
  const resetForm = () => {
    setLootName('');
    setLootDescription('');
    setLootQuantity(1);
    setLocalError(null);
  };
  
  // Handle form submission for adding new loot
  const handleAddLoot = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!lootName.trim()) {
      setLocalError('Loot name is required');
      return;
    }
    
    if (lootQuantity < 1) {
      setLocalError('Quantity must be at least 1');
      return;
    }
    
    try {
      await addPartyLoot(lootName.trim(), lootDescription.trim(), lootQuantity);
      resetForm();
      setShowAddForm(false);
    } catch (err) {
      logger.error('Error adding loot:', err);
      setLocalError('Failed to add loot. Please try again.');
    }
  };
  
  // Open increase credits dialog
  const handleOpenIncreaseCredits = () => {
    setCreditsAmount(0);
    setIsIncreasing(true);
    setOpenCreditsDialog(true);
  };
  
  // Open decrease credits dialog
  const handleOpenDecreaseCredits = () => {
    setCreditsAmount(0);
    setIsIncreasing(false);
    setOpenCreditsDialog(true);
  };
  
  // Close credits dialog
  const handleCloseCreditsDialog = () => {
    setOpenCreditsDialog(false);
  };
  
  // Submit credits change
  const handleSubmitCreditsChange = async () => {
    if (!party) return;
    
    try {
      const newCreditsTotal = isIncreasing 
        ? party.credits + creditsAmount 
        : Math.max(0, party.credits - creditsAmount);
      
      await updatePartyCredits(newCreditsTotal);
      setOpenCreditsDialog(false);
    } catch (err) {
      logger.error('Error updating credits:', err);
    }
  };
  
  if (!party) {
    return null;
  }
  
  return (
    <Box>

      {/* Credits Section */}
      <Paper 
        elevation={1} 
        sx={{ 
          p: { xs: 1.5, sm: 2 }, 
          mb: { xs: 2, sm: 4 },
          borderRadius: '4px'
        }}
      >
        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between', 
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: { xs: 1, sm: 0 }
        }}>
          <Typography 
            variant="h6"
            sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}
          >
            Party Credits: {party.credits || 0}
          </Typography>
          <Box sx={{ 
            display: 'flex',
            gap: 1,
            alignSelf: { xs: 'flex-start', sm: 'center' }
          }}>
            <Button
              variant="outlined"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleOpenIncreaseCredits}
              sx={{ 
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                py: 0.5
              }}
              size="small"
              disabled={partySaveInProgress}
            >
              Add
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<RemoveIcon />}
              onClick={handleOpenDecreaseCredits}
              sx={{ 
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                py: 0.5
              }}
              size="small"
              disabled={partySaveInProgress || !party.credits}
            >
              Spend
            </Button>
          </Box>
        </Box>
      </Paper>

      <Box sx={{ 
        display: 'flex', 
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between', 
        alignItems: { xs: 'flex-start', sm: 'center' }, 
        mb: { xs: 1.5, sm: 2 },
        gap: { xs: 1, sm: 0 }
      }}>
        <Typography variant="h6" sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
          Party Loot ({party.loot?.length || 0})
        </Typography>
        
        <Button 
          variant="outlined" 
          onClick={() => {
            setShowAddForm(!showAddForm);
            if (!showAddForm) {
              resetForm();
            }
          }}
          disabled={partySaveInProgress}
          size="small"
          sx={{ 
            alignSelf: { xs: 'flex-start', sm: 'auto' },
            py: { xs: 0.5, sm: 0.75 },
            fontSize: { xs: '0.8125rem', sm: '0.875rem' }
          }}
        >
          {showAddForm ? 'Cancel' : 'Add Loot'}
        </Button>
      </Box>
      
      <Divider sx={{ my: 3 }} />
      
      {showAddForm && (
        <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
          <form onSubmit={handleAddLoot} className="loot-form">
            <Typography variant="subtitle1">Add New Loot</Typography>
            
            {localError && (
              <Typography color="error" variant="body2">
                {localError}
              </Typography>
            )}
            
            <TextField
              label="Item Name"
              value={lootName}
              onChange={(e) => setLootName(e.target.value)}
              fullWidth
              required
              disabled={partySaveInProgress}
            />
            
            <TextField
              label="Item Description"
              value={lootDescription}
              onChange={(e) => setLootDescription(e.target.value)}
              fullWidth
              multiline
              rows={2}
              disabled={partySaveInProgress}
            />
            
            <TextField
              label="Quantity"
              type="number"
              value={lootQuantity}
              onChange={(e) => setLootQuantity(parseInt(e.target.value) || 1)}
              slotProps={{ htmlInput: { min: 1 } }}
              fullWidth
              required
              disabled={partySaveInProgress}
            />
            
            <Button 
              type="submit" 
              variant="contained" 
              color="primary"
              disabled={partySaveInProgress || !lootName.trim() || lootQuantity < 1}
            >
              Add Loot
            </Button>
          </form>
        </Paper>
      )}
      
      {!party.loot || party.loot.length === 0 ? (
        <Typography variant="body2" color="textSecondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
          No loot has been added yet. Click "Add Loot" to add items your party has acquired.
        </Typography>
      ) : (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 1, sm: 2 } }}>
          {party.loot.map((item) => (
            <Box sx={{ flex: "1 1 auto", minWidth: { xs: "100%", sm: "50%", md: "33.33%" } }} key={item.id}>
              <Card className="loot-list-item" sx={{ borderRadius: '4px' }}>
                <CardContent sx={{ p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
                  <Box className="loot-header" sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, fontWeight: 'medium' }}
                    >
                      {item.name}
                    </Typography>
                    <Typography 
                      variant="subtitle1" 
                      color="textSecondary"
                      sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
                    >
                      Qty: {item.quantity}
                    </Typography>
                  </Box>
                  
                  {item.description && (
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        mt: 1,
                        fontSize: { xs: '0.8125rem', sm: '0.875rem' }
                      }}
                    >
                      {item.description}
                    </Typography>
                  )}
                  
                  {item.holder && (
                    <Typography 
                      variant="body2" 
                      color="textSecondary" 
                      sx={{ 
                        mt: 1,
                        fontSize: { xs: '0.75rem', sm: '0.8125rem' }
                      }}
                    >
                      Held by: {item.holder}
                    </Typography>
                  )}
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end', p: 1 }}>
                  <IconButton
                    size="small"
                    aria-label={`Delete ${item.name}`}
                    disabled={partySaveInProgress}
                    onClick={() => setPendingDeleteId(item.id)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </CardActions>
              </Card>
            </Box>
          ))}
        </Box>
      )}
      
      {/* Credits Dialog */}
      <Dialog 
        open={openCreditsDialog} 
        onClose={handleCloseCreditsDialog}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' }, py: { xs: 1.5, sm: 2 } }}>
          {isIncreasing ? 'Add Credits' : 'Spend Credits'}
        </DialogTitle>
        <DialogContent sx={{ pt: { xs: 1, sm: 2 }, px: { xs: 2, sm: 3 } }}>
          <TextField
            autoFocus
            margin="dense"
            label={isIncreasing ? "Amount to Add" : "Amount to Spend"}
            type="number"
            fullWidth
            slotProps={{
              htmlInput: { min: 0 },
              inputLabel: { sx: { fontSize: '0.875rem' } },
              input: { sx: { fontSize: '0.9375rem' } }
            }}
            value={creditsAmount}
            onChange={(e) => setCreditsAmount(Math.max(0, parseInt(e.target.value) || 0))}
            size="small"
          />
          {!isIncreasing && party.credits < creditsAmount && (
            <Typography 
              color="error" 
              variant="body2" 
              sx={{ mt: 1, fontSize: '0.8125rem' }}
            >
              Warning: This will reduce credits to 0 (not enough credits to spend).
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 2, py: 1.5 }}>
          <Button onClick={handleCloseCreditsDialog} size="small">Cancel</Button>
          <Button 
            onClick={handleSubmitCreditsChange} 
            variant="contained" 
            color="primary"
            size="small"
          >
            {isIncreasing ? 'Add' : 'Spend'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={pendingDeleteId !== null}
        onClose={() => setPendingDeleteId(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete loot item?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            This will permanently remove the item from your party's loot. This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingDeleteId(null)} size="small">Cancel</Button>
          <Button
            onClick={async () => {
              const id = pendingDeleteId;
              setPendingDeleteId(null);
              if (!id) return;
              try {
                await deletePartyLoot(id);
              } catch (err) {
                logger.error('Error deleting loot:', err);
              }
            }}
            color="error"
            variant="contained"
            size="small"
            disabled={partySaveInProgress}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PartyLoot; 