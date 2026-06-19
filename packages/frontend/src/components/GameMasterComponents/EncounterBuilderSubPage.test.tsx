import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateSavedEncounterRequest, SavedEncounter } from '@wordsmith/shared';
import EncounterBuilderSubPage from './EncounterBuilderSubPage';
import type { CombinedMonster } from '../../services/monsterService';
import type { EncounterSimulationInputs } from '../../services/encounterSimulationInputService';

const mocks = vi.hoisted(() => ({
  loadAllMonsters: vi.fn(),
  listSavedEncounters: vi.fn(),
  createSavedEncounter: vi.fn(),
  loadEncounterSimulationInputs: vi.fn(),
  runEncounterSimulation: vi.fn(),
}));

vi.mock('../../services/monsterService', () => ({
  monsterService: { loadAllMonsters: mocks.loadAllMonsters },
}));

vi.mock('../../services/savedEncounterService', () => ({
  listSavedEncounters: mocks.listSavedEncounters,
  createSavedEncounter: mocks.createSavedEncounter,
  updateSavedEncounter: vi.fn(),
  deleteSavedEncounter: vi.fn(),
}));

vi.mock('../../services/encounterSimulationInputService', () => ({
  loadEncounterSimulationInputs: mocks.loadEncounterSimulationInputs,
}));

vi.mock('../../services/encounterSimulationWorkerPool', () => ({
  runEncounterSimulation: mocks.runEncounterSimulation,
}));

vi.mock('../contexts/PartyContext', () => ({
  useParty: () => ({
    party: {
      id: 'party-1',
      name: 'Lantern Company',
      description: '',
      rank: 'F',
      credits: 0,
      createdBy: 'gm-1',
      createdAt: '2026-06-18T12:00:00.000Z',
      updatedAt: '2026-06-18T12:00:00.000Z',
      members: [
        { id: 'char-1', name: 'Ari', level: 2, joinedAt: '2026-06-18T12:00:00.000Z' },
        { id: 'char-2', name: 'Bo', level: 4, joinedAt: '2026-06-18T12:00:00.000Z' },
      ],
      quests: [],
      loot: [],
      notes: '',
      questsCompleted: 0,
      rankProgress: 0,
    },
    isLoadingParty: false,
  }),
}));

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

const savedEncounter: SavedEncounter = {
  id: 'encounter-1',
  gmUserId: 'gm-1',
  partyId: 'party-1',
  name: 'Slime Drill',
  description: null,
  participantTemplates: [{ kind: 'staticMonster', rank: 'F', name: 'Training Slime', quantity: 2, sourceFile: 'training-slime.json' }],
  difficultySnapshot: { version: 1, label: 'Manageable', totalThreat: 20, partySize: 2, averagePartyLevel: 3 },
  createdAt: '2026-06-18T12:00:00.000Z',
  updatedAt: '2026-06-18T12:00:00.000Z',
};

const simulationInputs: EncounterSimulationInputs = {
  partyProfiles: [],
  fallbackPartyMembers: [],
  enemyRoster: [{ monster: slime, quantity: 1 }],
  capabilityGaps: [],
};

beforeEach(() => {
  mocks.loadAllMonsters.mockResolvedValue([slime]);
  mocks.listSavedEncounters.mockResolvedValue([]);
  mocks.createSavedEncounter.mockImplementation(async (_partyId: string, body: CreateSavedEncounterRequest) => ({
    ...savedEncounter,
    name: body.name,
    participantTemplates: body.participantTemplates,
    difficultySnapshot: body.difficultySnapshot ?? null,
  }));
  mocks.loadEncounterSimulationInputs.mockResolvedValue(simulationInputs);
  mocks.runEncounterSimulation.mockReturnValue({
    cancel: vi.fn(),
    result: Promise.resolve({
      cancelled: false,
      summary: { trials: 250, partyWinRate: 0.7, enemyWinRate: 0.2, drawRate: 0.1, averageRounds: 3.4 },
      performance: { elapsedMs: 1250, trialsPerSecond: 200, workerCount: 2, completedBatches: 10, totalBatches: 10, cancelled: false, partial: false },
      participants: [
        { id: 'ari', name: 'Ari', team: 'party', survivalRate: 0.8, averageDeathRound: 4, averageRemainingHealth: 12, averageDamageDealt: 20, averageDamageTaken: 8, averageRestCount: 1 },
        { id: 'slime', name: 'Training Slime', team: 'enemy', survivalRate: 0.2, averageDeathRound: 3, averageRemainingHealth: 2, averageDamageDealt: 8, averageDamageTaken: 20, averageRestCount: 0 },
      ],
      casualtyDistribution: { party: { 0: 7, 1: 3 }, enemy: { 0: 2, 1: 8 } },
    }),
  });
});

describe('EncounterBuilderSubPage', () => {
  it('adds monsters to the draft, updates quantity, and saves the encounter', async () => {
    const user = userEvent.setup();

    render(<EncounterBuilderSubPage />);

    await screen.findByRole('heading', { name: /encounter builder/i });
    await user.click(await screen.findByRole('button', { name: /add training slime/i }));

    const rosterRow = await screen.findByTestId('encounter-roster-row-training-slime');
    expect(rosterRow).toHaveTextContent('Training Slime');
    expect(rosterRow).toHaveTextContent('1');

    await user.click(within(rosterRow).getByRole('button', { name: /increase training slime quantity/i }));
    expect(rosterRow).toHaveTextContent('2');
    expect(screen.getByText(/total threat/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/encounter name/i));
    await user.type(screen.getByLabelText(/encounter name/i), 'Slime Drill');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => expect(mocks.createSavedEncounter).toHaveBeenCalledWith('party-1', expect.objectContaining({
      name: 'Slime Drill',
      participantTemplates: [expect.objectContaining({ kind: 'staticMonster', name: 'Training Slime', quantity: 2 })],
    })));
  });

  it('runs a simulation and renders Party and Enemy result tabs', async () => {
    const user = userEvent.setup();

    render(<EncounterBuilderSubPage />);

    await screen.findByRole('heading', { name: /encounter builder/i });
    await user.click(await screen.findByRole('button', { name: /add training slime/i }));
    await user.click(screen.getByRole('button', { name: /run simulation/i }));

    await waitFor(() => expect(mocks.loadEncounterSimulationInputs).toHaveBeenCalled());
    expect(await screen.findByText(/party win rate: 70%/i)).toBeInTheDocument();
    expect(mocks.runEncounterSimulation).toHaveBeenCalledWith(expect.objectContaining({
      request: expect.not.objectContaining({ batchSize: expect.any(Number) }),
    }));
    expect(screen.getByText(/250 trials in 1.3s/i)).toBeInTheDocument();
    expect(screen.getByText(/200 trials\/sec/i)).toBeInTheDocument();
    expect(screen.getByText(/2 workers/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/simulation iterations/i)).toHaveValue(250);
    expect(screen.getByRole('progressbar', { name: /simulation progress/i })).toBeInTheDocument();
    expect(screen.getByText(/survival chart/i)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^party$/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^enemy$/i })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: /simulation party results/i })).getByText(/ari/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /^enemy$/i }));
    expect(within(screen.getByRole('list', { name: /simulation enemy results/i })).getByText(/training slime/i)).toBeInTheDocument();
  });
});