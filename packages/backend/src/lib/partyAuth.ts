import { ForbiddenError, NotFoundError } from './errors.js';
import { prisma } from './prisma.js';

/**
 * Single source of the encounter-management rule: a user may manage a party's encounters if
 * they are the party creator, an admin/gm member, or a GM observer.
 */
async function evaluateManagement(partyId: string, userId: string): Promise<{ found: boolean; managed: boolean }> {
  const party = await prisma.party.findFirst({
    where: { id: partyId },
    select: {
      createdById: true,
      members: { where: { character: { userId } }, select: { role: true } },
      gmObservers: { where: { userId }, select: { id: true } },
    },
  });
  if (!party) return { found: false, managed: false };
  const managed =
    party.createdById === userId ||
    party.members.some((member) => member.role === 'admin' || member.role === 'gm') ||
    party.gmObservers.length > 0;
  return { found: true, managed };
}

/** Non-throwing management check used on read paths. */
export async function isEncounterManager(partyId: string, userId: string): Promise<boolean> {
  return (await evaluateManagement(partyId, userId)).managed;
}

/**
 * Asserts the user may manage encounters for the given party. Shared by the party-scoped
 * saved-encounters route and the GM-owned encounters route (called once per referenced party).
 */
export async function assertEncounterManager(partyId: string, userId: string): Promise<void> {
  const { found, managed } = await evaluateManagement(partyId, userId);
  if (!found) throw new NotFoundError('Party not found');
  if (!managed) {
    throw new ForbiddenError('Only the party creator, an admin, or a GM observer can do that');
  }
}
