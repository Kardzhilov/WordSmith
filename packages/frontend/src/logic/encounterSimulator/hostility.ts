/**
 * Team hostility resolution for the encounter simulator.
 *
 * Under the confirmed pure free-for-all model, any two distinct teams are mutually
 * hostile and same-team members are allied. Kept string-pure so the simulator does not
 * depend on the shared `EncounterTeam` shape for a plain id comparison.
 */
export function areHostile(aTeamId: string, bTeamId: string): boolean {
  return aTeamId !== bTeamId;
}

/** Number of unique team ids in the list. */
export function countDistinctTeams(teamIds: string[]): number {
  return new Set(teamIds).size;
}
