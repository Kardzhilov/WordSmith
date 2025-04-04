import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  TextField,
  List,
  ListItem,
  Paper,
  Card,
  CardContent,
  CardActions,
  Grid,
  IconButton
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useParty } from '../contexts/PartyContext';

const PartyLoot: React.FC = () => {
  const { party, addPartyLoot, partySaveInProgress } = useParty();
  const [showAddForm, setShowAddForm] = useState(false);
  const [lootName, setLootName] = useState('');
  const [lootDescription, setLootDescription] = useState('');
  const [lootQuantity, setLootQuantity] = useState(1);
  const [localError, setLocalError] = useState<string | null>(null);
  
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
      console.error('Error adding loot:', err);
      setLocalError('Failed to add loot. Please try again.');
    }
  };
  
  if (!party) {
    return null;
  }
  
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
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
        >
          {showAddForm ? 'Cancel' : 'Add Loot'}
        </Button>
      </Box>
      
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
              inputProps={{ min: 1 }}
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
        <Typography variant="body2" color="textSecondary">
          No loot has been added yet. Click "Add Loot" to add items your party has acquired.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {party.loot.map((item) => (
            <Grid item xs={12} sm={6} md={4} key={item.id}>
              <Card className="loot-list-item">
                <CardContent>
                  <Box className="loot-header">
                    <Typography variant="h6">{item.name}</Typography>
                    <Typography variant="subtitle1" color="textSecondary">
                      Qty: {item.quantity}
                    </Typography>
                  </Box>
                  
                  {item.description && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {item.description}
                    </Typography>
                  )}
                  
                  {item.holder && (
                    <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                      Held by: {item.holder}
                    </Typography>
                  )}
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end' }}>
                  <IconButton size="small" aria-label="delete" disabled={partySaveInProgress}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default PartyLoot; 