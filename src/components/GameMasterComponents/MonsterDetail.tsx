import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper,
  Chip,
  Divider,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions
} from '@mui/material';
import {
  Edit as EditIcon,
  ContentCopy as CopyIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { MonsterWithSource } from '../../services/monsterService';
import { GoogleDriveMonster } from '../../logic/utils/monsterDriveUtils';
import { getMonsterThreatLevel } from '../../types/Monster';

interface MonsterDetailProps {
  monster: MonsterWithSource | GoogleDriveMonster | null;
  onEdit?: (monster: GoogleDriveMonster) => void;
  onCopy?: (monster: MonsterWithSource | GoogleDriveMonster) => Promise<void>;
  onDelete?: (monster: GoogleDriveMonster) => void;
}

const MonsterDetail: React.FC<MonsterDetailProps> = ({ monster, onEdit, onCopy, onDelete }) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isCopying, setIsCopying] = useState(false);

  if (!monster) {
    return (
      <Box 
        display="flex" 
        alignItems="center" 
        justifyContent="center" 
        height="100%"
        sx={{ color: 'text.secondary' }}
      >
        <Typography variant="h6">
          Select a monster from the sidebar to view details
        </Typography>
      </Box>
    );
  }

  const threatLevel = getMonsterThreatLevel(monster);
  const isUserCreated = '_isUserCreated' in monster && monster._isUserCreated;

  const handleEdit = () => {
    if (isUserCreated && onEdit) {
      onEdit(monster as GoogleDriveMonster);
    }
  };

  const handleCopy = async () => {
    if (onCopy) {
      setIsCopying(true);
      try {
        await onCopy(monster);
      } finally {
        setIsCopying(false);
      }
    }
  };

  const handleDeleteClick = () => {
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (isUserCreated && onDelete) {
      onDelete(monster as GoogleDriveMonster);
    }
    setDeleteDialogOpen(false);
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
  };

  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h4" component="h1">
            {monster.name}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {isUserCreated && (
              <>
                <Button
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={handleEdit}
                  size="small"
                >
                  Edit
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={handleDeleteClick}
                  size="small"
                >
                  Delete
                </Button>
              </>
            )}
            <Button
              variant="outlined"
              startIcon={<CopyIcon />}
              onClick={handleCopy}
              disabled={isCopying}
              size="small"
            >
              {isCopying ? 'Copying...' : 'Copy'}
            </Button>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Chip label={`Rank ${monster._rank}`} color="primary" size="small" />
          <Chip label={`Threat Level ${threatLevel}`} color="warning" size="small" />
          <Chip label={monster.size} variant="outlined" size="small" />
          {monster.type.map((type, index) => (
            <Chip key={index} label={type} variant="outlined" size="small" />
          ))}
        </Box>
        <Typography variant="body1" sx={{ mb: 2 }}>
          {monster.description}
        </Typography>
      </Box>

      {/* Basic Stats */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Statistics</Typography>
          <TableContainer>
            <Table size="small">
              <TableBody>
                <TableRow>
                  <TableCell><strong>Health</strong></TableCell>
                  <TableCell>{monster.health}</TableCell>
                  <TableCell><strong>Defense</strong></TableCell>
                  <TableCell>{monster.defense}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell><strong>Actions</strong></TableCell>
                  <TableCell>{monster.actions}</TableCell>
                  <TableCell><strong>Speed</strong></TableCell>
                  <TableCell>{monster.speed}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell><strong>Rest Check</strong></TableCell>
                  <TableCell>{monster.restCheck}</TableCell>
                  <TableCell><strong>Attitude</strong></TableCell>
                  <TableCell>{monster.attitude}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
          {monster.movement_types && monster.movement_types.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>Movement Types</Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                {monster.movement_types.map((type, index) => (
                  <Chip key={index} label={type} size="small" variant="outlined" />
                ))}
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Attacks */}
      {monster.attacks && monster.attacks.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Attacks</Typography>
            {monster.attacks.map((attack, index) => (
              <Box key={index} sx={{ mb: index < monster.attacks.length - 1 ? 2 : 0 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {attack.name}
                </Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>To Hit</TableCell>
                        <TableCell>Damage</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell>Range</TableCell>
                        <TableCell>Target</TableCell>
                        <TableCell>Exertion</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell>{attack.toHit}</TableCell>
                        <TableCell>{attack.damage || <em>—</em>}</TableCell>
                        <TableCell>
                          {attack.damageType && attack.damageType !== 'Normal' ? (
                            <Chip label={attack.damageType} size="small" color="warning" />
                          ) : (
                            'Normal'
                          )}
                        </TableCell>
                        <TableCell>{attack.range}</TableCell>
                        <TableCell>{attack.target}</TableCell>
                        <TableCell>{attack.exertion}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
                {attack.effect && (
                  <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                    <strong>Effect:</strong> {attack.effect}
                  </Typography>
                )}
                {index < monster.attacks.length - 1 && <Divider sx={{ mt: 2 }} />}
              </Box>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Special Abilities */}
      {monster.specialAbilities && monster.specialAbilities.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Special Abilities</Typography>
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              {monster.specialAbilities.map((ability, index) => (
                <Typography key={index} component="li" variant="body2" sx={{ mb: 0.5 }}>
                  {ability.includes(':') ? (
                    <>
                      <strong>{ability.split(':')[0]}:</strong>
                      {ability.split(':').slice(1).join(':').trim()}
                    </>
                  ) : (
                    ability
                  )}
                </Typography>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Immunities */}
      {monster.immunities && monster.immunities.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Immunities</Typography>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {monster.immunities.map((immunity, index) => (
                <Chip key={index} label={immunity} size="small" color="error" variant="outlined" />
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Weaknesses */}
      {monster.weaknesses && monster.weaknesses.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Weaknesses</Typography>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {monster.weaknesses.map((weakness, index) => (
                <Chip key={index} label={weakness} size="small" color="error" />
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Resistances */}
      {monster.resistances && monster.resistances.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Resistances</Typography>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {monster.resistances.map((resistance, index) => (
                <Chip key={index} label={resistance} size="small" color="info" />
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Relations */}
      {monster.relations && monster.relations.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Relations</Typography>
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              {monster.relations.map((relation, index) => (
                <Typography key={index} component="li" variant="body2" sx={{ mb: 0.5 }}>
                  {relation}
                </Typography>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Source Info */}
      <Box sx={{ mt: 4, pt: 2, borderTop: 1, borderColor: 'divider' }}>
        <Typography variant="caption" color="text.secondary">
          Source: {monster._sourceFile}
        </Typography>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">
          Delete Monster
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete "{monster.name}"? This action cannot be undone.
            The monster will be permanently removed from your Google Drive.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MonsterDetail;
