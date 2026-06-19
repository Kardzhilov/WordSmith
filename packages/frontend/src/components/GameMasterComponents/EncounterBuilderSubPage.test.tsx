import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateGmEncounterRequest, GmEncounter } from '@wordsmith/shared';
import EncounterBuilderSubPage from './EncounterBuilderSubPage';
import type { CombinedMonster } from '../../services/monsterService';
import type { EncounterSimulationInputs } from '../../services/encounterSimulationInputService';

const mocks = vi.hoisted(() => ({
  loadAllMonsters: vi.fn(),
  listGmEncounters: vi.fn(),
  createGmEncounter: vi.fn(),
  deleteGmEncounter: vi.fn(),
  loadSimulationInputsForCombatants: vi.fn(),
  runEncounterSimulation: vi.fn(),
}));

vi.mock('../../services/monsterService', () => ({
  monsterService: { loadAllMonsters: mocks.loadAllMonsters },
}));

vi.mock('../../services/gmEncounterService', () => ({
  listGmEncounters: mocks.listGmEncounters,
  createGmEncounter: mocks.createGmEncounter,
  getGmEncounter: vi.fn(),
  updateGmEncounter: vi.fn(),
  deleteGmEncounter: mocks.deleteGmEncounter,
}));

vi.mock('../../services/encounterSimulationInputService', () => ({
  loadSimulationInputsForCombatants: mocks.loadSimulationInputsForCombatants,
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
    refreshParty: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('../../hooks/useCachedData', () => ({
  useCachedData: () => ({
    data: {
      npcs: [],
      parties: [
        {
          id: 'party-2',
          name: 'Raider Crew',
          updatedAt: '2026-06-18T12:00:00.000Z',
          members: [
            { id: 'pm-1', characterId: 'char-9', characterName: 'Rin', species: 'Human', level: 3, playerName: 'Sam' },
          ],
        },
      ],
    },
    loading: false,
    refresh: vi.fn().mockResolvedValue(undefined),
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

const savedEncounter: GmEncounter = {
  id: 'encounter-1',
  gmUserId: 'gm-1',
  partyId: null,
  name: 'Slime Drill',
  description: null,
  teams: [
    { id: 'players', label: 'Players' },
    { id: 'enemies', label: 'Enemies', isHostileToAll: true },
  ],
  participantTemplates: [{ kind: 'staticMonster', rank: 'F', name: 'Training Slime', quantity: 2, sourceFile: 'training-slime.json', team: 'enemies' }],
  difficultySnapshot: { version: 1, label: 'Manageable', totalThreat: 20, partySize: 2, averagePartyLevel: 3 },
  createdAt: '2026-06-18T12:00:00.000Z',
  updatedAt: '2026-06-18T12:00:00.000Z',
};

const simulationInputs: EncounterSimulationInputs = {
  partyProfiles: [],
  fallbackPartyMembers: [],
  enemyRoster: [{ monster: slime, quantity: 1, team: 'enemies' }],
  capabilityGaps: [],
};

beforeEach(() => {
  mocks.loadAllMonsters.mockResolvedValue([slime]);
  mocks.listGmEncounters.mockResolvedValue([]);
  mocks.deleteGmEncounter.mockResolvedValue(undefined);
  mocks.createGmEncounter.mockImplementation(async (body: CreateGmEncounterRequest) => ({
    ...savedEncounter,
    name: body.name,
    teams: body.teams,
    participantTemplates: body.participantTemplates,
    difficultySnapshot: body.difficultySnapshot ?? null,
  }));
  mocks.loadSimulationInputsForCombatants.mockResolvedValue(simulationInputs);
  mocks.runEncounterSimulation.mockReturnValue({
    cancel: vi.fn(),
    result: Promise.resolve({
      cancelled: false,
      summary: { trials: 250, teamWinRates: [{ teamId: 'party', winRate: 0.7 }, { teamId: 'enemy', winRate: 0.2 }], drawRate: 0.1, averageRounds: 3.4 },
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

    const rosterRow = await screen.findByTestId('encounter-combatant-row-training-slime');
    expect(rosterRow).toHaveTextContent('Training Slime');
    expect(rosterRow).toHaveTextContent('1');

    await user.click(within(rosterRow).getByRole('button', { name: /increase training slime quantity/i }));
    expect(rosterRow).toHaveTextContent('2');
    expect(screen.getByText(/total threat/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/encounter name/i));
    await user.type(screen.getByLabelText(/encounter name/i), 'Slime Drill');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => expect(mocks.createGmEncounter).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Slime Drill',
      teams: expect.any(Array),
      participantTemplates: [expect.objectContaining({ kind: 'staticMonster', name: 'Training Slime', quantity: 2, team: 'enemies' })],
    })));
  });

  it('runs a simulation and renders Party and Enemy result tabs', async () => {
    const user = userEvent.setup();

    render(<EncounterBuilderSubPage />);

    await screen.findByRole('heading', { name: /encounter builder/i });
    await user.click(await screen.findByRole('button', { name: /add training slime/i }));
    await user.click(screen.getByRole('button', { name: /run simulation/i }));

    await waitFor(() => expect(mocks.loadSimulationInputsForCombatants).toHaveBeenCalled());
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

  it('adds a party member, creates a team, reassigns the member, and saves with team tags', async () => {
    const user = userEvent.setup();

    render(<EncounterBuilderSubPage />);

    await screen.findByRole('heading', { name: /encounter builder/i });

    await user.click(screen.getByRole('tab', { name: /party members/i }));
    await user.click(await screen.findByRole('button', { name: /^add ari$/i }));
    const ariRow = await screen.findByTestId('encounter-combatant-row-ari');
    expect(ariRow).toHaveTextContent('Ari');

    await user.type(screen.getByLabelText(/new team/i), 'Raiders');
    await user.click(screen.getByRole('button', { name: /add team/i }));
    expect(await screen.findByText('Raiders')).toBeInTheDocument();

    await user.click(within(ariRow).getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Raiders' }));

    await user.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => expect(mocks.createGmEncounter).toHaveBeenCalledWith(expect.objectContaining({
      teams: expect.arrayContaining([expect.objectContaining({ id: 'team-a', label: 'Raiders' })]),
      participantTemplates: [expect.objectContaining({ kind: 'partyCharacter', characterId: 'char-1', team: 'team-a' })],
    })));
  });

  it('adds a character from another party via the member picker dialog', async () => {
    const user = userEvent.setup();

    render(<EncounterBuilderSubPage />);

    await screen.findByRole('heading', { name: /encounter builder/i });
    await user.click(screen.getByRole('tab', { name: /party members/i }));
    await user.click(screen.getByRole('button', { name: /add from other parties/i }));

    await user.click(await screen.findByText('Rin'));
    await user.click(screen.getByRole('button', { name: /add member/i }));

    expect(await screen.findByTestId('encounter-combatant-row-rin')).toBeInTheDocument();
  });

  it('collapses the saved section and deletes a saved encounter', async () => {
    mocks.listGmEncounters.mockResolvedValue([savedEncounter]);
    const user = userEvent.setup();

    render(<EncounterBuilderSubPage />);

    await screen.findByRole('heading', { name: /encounter builder/i });
    expect(await screen.findByRole('button', { name: /^slime drill$/i })).toBeInTheDocument();

    // Collapsing hides the saved list.
    await user.click(screen.getByRole('button', { name: /collapse saved encounters/i }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /^slime drill$/i })).not.toBeInTheDocument());

    // Expanding shows it again.
    await user.click(screen.getByRole('button', { name: /expand saved encounters/i }));
    await user.click(await screen.findByRole('button', { name: /delete slime drill/i }));

    await waitFor(() => expect(mocks.deleteGmEncounter).toHaveBeenCalledWith('encounter-1'));
    await waitFor(() => expect(screen.queryByRole('button', { name: /^slime drill$/i })).not.toBeInTheDocument());
  });
});