import type { EncounterSimulationCapabilityGap, GmCharacterProfile } from '@wordsmith/shared';
import type { EncounterSimulationInputs } from '../../services/encounterSimulationInputService';
import type { PartyMember } from '../../types/Party';
import type { DamageType } from '../../types/Monster';
import type { CustomMonster } from '../../services/monsterService';
import { actionsForStamina } from '../combat/actionCount';
import type { SimulationParticipant, SimulatorCapabilityGap } from './types';
import { mapCharacterAbilities, mapMonsterActions } from './abilitySupport';

const isDamageType = (value: unknown): value is DamageType => (
  typeof value === 'string' && ['Normal', 'Magic', 'Fire', 'Ice', 'Lightning', 'Poison', 'Holy', 'Dark', 'Earth', 'Mental'].includes(value)
);

function normalizeProfile(profile: GmCharacterProfile, team: string): { participant: SimulationParticipant; gaps: SimulatorCapabilityGap[] } {
  const { actions, capabilityGaps } = mapCharacterAbilities(profile);
  const maxHealth = profile.maxHealth ?? profile.currentHealth ?? 1;
  const maxStamina = profile.maxStamina ?? profile.currentStamina ?? 0;
  return {
    participant: {
      id: `party-${profile.id}`,
      name: profile.name,
      team,
      source: { kind: 'characterProfile', characterId: profile.id },
      level: profile.level,
      maxHealth,
      currentHealth: profile.currentHealth ?? maxHealth,
      maxStamina,
      currentStamina: profile.currentStamina ?? maxStamina,
      defense: profile.defense ?? 0,
      regenerationRate: profile.regenerationRate ?? 0,
      speed: profile.speed ?? 0,
      actionsPerTurn: actionsForStamina(maxStamina),
      immunities: [],
      weaknesses: [],
      resistances: [],
      actions,
    },
    gaps: capabilityGaps,
  };
}

function normalizeFallback(member: PartyMember, team: string): { participant?: SimulationParticipant; gaps: SimulatorCapabilityGap[] } {
  if (!member.linkedStats) return { gaps: [] };
  const { stats } = member.linkedStats;
  return {
    participant: {
      id: `party-${member.id}`,
      name: member.name,
      team,
      source: { kind: 'linkedStatsFallback', characterId: member.id },
      level: member.linkedStats.level,
      maxHealth: stats.health.max,
      currentHealth: stats.health.current,
      maxStamina: stats.stamina.max,
      currentStamina: stats.stamina.current,
      defense: stats.defence,
      regenerationRate: stats.regen,
      speed: stats.speed,
      actionsPerTurn: actionsForStamina(stats.stamina.max),
      immunities: [],
      weaknesses: [],
      resistances: [],
      actions: [{ kind: 'basicFallback', name: 'Basic fallback attack', damageFormula: '1d4', damageType: 'Normal', staminaCost: 2 }],
    },
    gaps: [
      {
        code: 'linkedStatsFallbackUsed',
        severity: 'warning',
        participantId: member.id,
        participantName: member.name,
        message: `${member.name} is using linked stats fallback; abilities and inventory are unavailable.`,
      },
    ],
  };
}

function normalizeMonsterInstance(monster: EncounterSimulationInputs['enemyRoster'][number]['monster'], index: number, team: string): SimulationParticipant {
  const slug = monster.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const customMonsterId = '_customMonsterId' in monster ? (monster as CustomMonster)._customMonsterId : undefined;
  const participantId = `enemy-${slug}-${index}`;
  const { actions } = mapMonsterActions(monster, participantId);
  return {
    id: participantId,
    name: index === 1 ? monster.name : `${monster.name} #${index}`,
    team,
    source: { kind: 'monster', name: monster.name, rank: monster._rank, sourceFile: monster._sourceFile, customMonsterId },
    maxHealth: monster.health,
    currentHealth: monster.health,
    maxStamina: Math.max(0, monster.actions * 10),
    currentStamina: Math.max(0, monster.actions * 10),
    defense: monster.defense,
    regenerationRate: 0,
    speed: monster.speed,
    actionsPerTurn: monster.actions,
    restCheck: monster.restCheck,
    immunities: monster.immunities.filter(isDamageType),
    weaknesses: monster.weaknesses ?? [],
    resistances: monster.resistances ?? [],
    actions,
  };
}

export function normalizeParticipants(inputs: EncounterSimulationInputs): {
  participants: SimulationParticipant[];
  capabilityGaps: Array<EncounterSimulationCapabilityGap | SimulatorCapabilityGap>;
} {
  const participants: SimulationParticipant[] = [];
  const capabilityGaps: Array<EncounterSimulationCapabilityGap | SimulatorCapabilityGap> = [...inputs.capabilityGaps];

  for (const entry of inputs.partyProfiles) {
    const normalized = normalizeProfile(entry.profile, entry.team);
    participants.push(normalized.participant);
    capabilityGaps.push(...normalized.gaps);
  }

  for (const entry of inputs.fallbackPartyMembers) {
    const normalized = normalizeFallback(entry.member, entry.team);
    if (normalized.participant) participants.push(normalized.participant);
    capabilityGaps.push(...normalized.gaps);
  }

  for (const item of inputs.enemyRoster) {
    for (let index = 1; index <= item.quantity; index += 1) {
      participants.push(normalizeMonsterInstance(item.monster, index, item.team));
    }
    for (let index = 1; index <= item.quantity; index += 1) {
      const slug = item.monster.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      capabilityGaps.push(...mapMonsterActions(item.monster, `enemy-${slug}-${index}`).capabilityGaps);
    }
  }

  return { participants, capabilityGaps };
}