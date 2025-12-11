/**
 * DownedParticipantsSection Component
 * 
 * Collapsible section showing all downed participants
 * Displayed at the bottom of the initiative list
 */

import React, { useState } from 'react';
import { Box, Typography, IconButton, Collapse, Divider } from '@mui/material';
import { ExpandMore as ExpandIcon, ExpandLess as CollapseIcon } from '@mui/icons-material';
import { InitiativeEntry } from '../../../types/Combat';
import { ParticipantListItem } from './ParticipantListItem';

interface DownedParticipantsSectionProps {
  downedParticipants: InitiativeEntry[];
  onUpdate: (participantId: string, updates: Partial<InitiativeEntry>) => void;
  onRemove: (participantId: string) => void;
  onToggleDown: (participantId: string) => void;
  onSelect: (participant: InitiativeEntry) => void;
}

export const DownedParticipantsSection: React.FC<DownedParticipantsSectionProps> = ({
  downedParticipants,
  onUpdate,
  onRemove,
  onToggleDown,
  onSelect
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  
  if (downedParticipants.length === 0) {
    return null;
  }
  
  return (
    <Box sx={{ mt: 2 }}>
      <Divider />
      
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 2,
          backgroundColor: 'action.hover',
          cursor: 'pointer'
        }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <Typography variant="subtitle2" color="text.secondary">
          Downed ({downedParticipants.length})
        </Typography>
        <IconButton size="small">
          {isExpanded ? <CollapseIcon /> : <ExpandIcon />}
        </IconButton>
      </Box>
      
      {/* Downed Participants List */}
      <Collapse in={isExpanded}>
        <Box>
          {downedParticipants.map((participant, index) => (
            <React.Fragment key={participant.id}>
              <ParticipantListItem
                participant={participant}
                isCurrentTurn={false}
                onUpdate={(updates) => onUpdate(participant.id, updates)}
                onRemove={() => onRemove(participant.id)}
                onToggleDown={() => onToggleDown(participant.id)}
                onSelect={() => onSelect(participant)}
              />
              {index < downedParticipants.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
};
