-- AlterTable
ALTER TABLE "SavedEncounter" ADD COLUMN     "teams" JSONB NOT NULL DEFAULT '[]',
ALTER COLUMN "partyId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "SavedEncounter_gmUserId_updatedAt_idx" ON "SavedEncounter"("gmUserId", "updatedAt");
