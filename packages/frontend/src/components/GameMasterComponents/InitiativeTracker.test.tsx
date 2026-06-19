import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionResponse } from '@wordsmith/shared';
import InitiativeTracker from './InitiativeTracker';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import type { CombatSession, StartCombatParticipant } from '../../types/Combat';
import type { CombinedMonster } from '../../services/monsterService';
import type { SharedStats } from '../../types/SharedStats';

const mocks = vi.hoisted(() => ({
  loadCombatSessionApi: vi.fn(),
  saveCombatSessionApi: vi.fn(),
  deleteCombatSessionApi: vi.fn(),
  createCombatSession: vi.fn(),
}));

vi.mock('../../services/combatService', () => ({
  loadCombatSessionApi: mocks.loadCombatSessionApi,
  saveCombatSessionApi: mocks.saveCombatSessionApi,
  deleteCombatSessionApi: mocks.deleteCombatSessionApi,
  createCombatSession: mocks.createCombatSession,
}));

const emptySession = (): CombatSession => ({
  id: 'session-1',
  round: 1,
  currentParticipantId: null,
  participants: [],
  isActive: true,
  createdAt: '2026-06-18T12:00:00.000Z',
  updatedAt: '2026-06-18T12:00:00.000Z',
});

const slime: CombinedMonster = {
  name: 'Training Slime',
  description: 'A simple gelatinous sparring partner.',
  health: 10,
  defense: 2,
  actions: 1,
  speed: 10,
  movement_types: ['Land'],
  attacks: [{ name: 'Slam', toHit: '+2', damage: '1d4', damageType: 'Normal', range: 'Melee', target: 'One', exertion: 1 }],
  restCheck: 5,
  immunities: [],
  weaknesses: [],
  resistances: [],
  size: 'Small',
  type: ['Ooze'],
  rank: 'F',
  attitude: 'Hostile',
  _sourceFile: 'training-slime.json',
  _rank: 'F',
};

const authValue = {
  user: { id: 'gm-1', email: 'gm@example.test', displayName: 'GM', emailVerified: true },
  isReady: true,
  signIn: vi.fn<() => Promise<SessionResponse>>(),
  signOut: vi.fn<() => Promise<void>>(),
  register: vi.fn<() => Promise<{ id: string; email: string; message: string }>>(),
  verifyEmail: vi.fn<() => Promise<void>>(),
  forgotPassword: vi.fn<() => Promise<void>>(),
  resetPassword: vi.fn<() => Promise<void>>(),
};

beforeEach(() => {
  mocks.loadCombatSessionApi.mockResolvedValue(null);
  mocks.saveCombatSessionApi.mockResolvedValue(undefined);
  mocks.deleteCombatSessionApi.mockResolvedValue(undefined);
  mocks.createCombatSession.mockImplementation(emptySession);
});

describe('InitiativeTracker encounter handoff', () => {
  it('creates a session and adds encounter monsters when none exists yet', async () => {
    const Harness = () => {
      const [monstersToAdd, setMonstersToAdd] = useState([{ monster: slime, quantity: 2 }]);
      return (
        <NativeAuthContext.Provider value={authValue}>
          <InitiativeTracker
            onAddCharacters={vi.fn()}
            onAddMonsters={vi.fn()}
            monstersToAdd={monstersToAdd}
            onMonstersAdded={() => setMonstersToAdd([])}
          />
        </NativeAuthContext.Provider>
      );
    };

    render(
      <Harness />,
    );

    expect(await screen.findByText('Training Slime')).toBeInTheDocument();
    expect(await screen.findByText('Training Slime #2')).toBeInTheDocument();
    expect(mocks.createCombatSession).toHaveBeenCalledTimes(1);
  });

  it('adds unified encounter combatants with team tags and renders a team legend', async () => {
    const ariStats: SharedStats = {
      version: '1.0',
      lastUpdated: '2026-06-18T12:00:00.000Z',
      characterId: 'char-1',
      characterName: 'Ari',
      species: 'Human',
      level: 2,
      xp: 0,
      stats: {
        health: { current: 12, max: 12 },
        stamina: { current: 5, max: 5 },
        defence: 2,
        regen: 0,
        speed: 30,
      },
      words: [],
    };
    const Harness = () => {
      const [payload, setPayload] = useState<StartCombatParticipant[]>([
        { kind: 'monster', team: 'enemies', teamLabel: 'Enemies', monster: slime, quantity: 1 },
        { kind: 'character', team: 'players', teamLabel: 'Players', characterId: 'char-1', name: 'Ari', linkedStats: ariStats },
      ]);
      return (
        <NativeAuthContext.Provider value={authValue}>
          <InitiativeTracker
            onAddCharacters={vi.fn()}
            onAddMonsters={vi.fn()}
            encounterCombatantsToAdd={payload}
            onEncounterCombatantsAdded={() => setPayload([])}
          />
        </NativeAuthContext.Provider>
      );
    };

    render(<Harness />);

    expect(await screen.findByText('Training Slime')).toBeInTheDocument();
    expect(await screen.findByText('Ari')).toBeInTheDocument();

    const legend = await screen.findByTestId('combat-team-legend');
    expect(within(legend).getByText(/Players \(1\)/)).toBeInTheDocument();
    expect(within(legend).getByText(/Enemies \(1\)/)).toBeInTheDocument();
  });
});