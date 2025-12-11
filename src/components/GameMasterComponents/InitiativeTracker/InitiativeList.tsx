/**
 * InitiativeList Component
 * 
 * Renders the carousel of active participants and downed section
 */

import React from 'react';
import { Box, List, Typography, Divider } from '@mui/material';
import { InitiativeEntry } from '../../../types/Combat';
import { ParticipantListItem } from './ParticipantListItem';
import { DownedParticipantsSection } from './DownedParticipantsSection';

interface InitiativeListProps {
  carouselParticipants: InitiativeEntry[];
  downedParticipants: InitiativeEntry[];
  currentParticipantId: string | null;
  onParticipantUpdate: (participantId: string, updates: Partial<InitiativeEntry>) => void;
  onParticipantRemove: (participantId: string) => void;
  onParticipantToggleDown: (participantId: string) => void;
  onParticipantSelect: (participant: InitiativeEntry) => void;
  onDelayTurn?: () => void; // Optional callback for delay turn
}

export const InitiativeList: React.FC<InitiativeListProps> = ({
  carouselParticipants,
  downedParticipants,
  currentParticipantId,
  onParticipantUpdate,
  onParticipantRemove,
  onParticipantToggleDown,
  onParticipantSelect,
  onDelayTurn
}) => {
  if (carouselParticipants.length === 0 && downedParticipants.length === 0) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No participants added yet. Use the buttons above to add party members or monsters.
        </Typography>
      </Box>
    );
  }
  
  return (
    <List sx={{ flex: 1, overflow: 'auto', p: 0 }}>
      {/* Active Participants (Carousel) */}
      {carouselParticipants.map((participant, index) => (
        <React.Fragment key={participant.id}>
          <ParticipantListItem
            participant={participant}
            isCurrentTurn={participant.id === currentParticipantId}
            onUpdate={(updates) => onParticipantUpdate(participant.id, updates)}
            onRemove={() => onParticipantRemove(participant.id)}
            onToggleDown={() => onParticipantToggleDown(participant.id)}
            onSelect={() => onParticipantSelect(participant)}
            onDelayTurn={participant.id === currentParticipantId ? onDelayTurn : undefined}
          />
          {index < carouselParticipants.length - 1 && <Divider />}
        </React.Fragment>
      ))}
      
      {/* Downed Participants Section */}
      <DownedParticipantsSection
        downedParticipants={downedParticipants}
        onUpdate={onParticipantUpdate}
        onRemove={onParticipantRemove}
        onToggleDown={onParticipantToggleDown}
        onSelect={onParticipantSelect}
      />
    </List>
  );
};
