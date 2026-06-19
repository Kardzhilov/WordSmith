-- Add SavedEncounter: reusable GM encounter templates scoped to an API-backed party.

-- CreateTable
CREATE TABLE "SavedEncounter" (
    "id" UUID NOT NULL,
    "gmUserId" UUID NOT NULL,
    "partyId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "participantTemplates" JSONB NOT NULL,
    "difficultySnapshot" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedEncounter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SavedEncounter_gmUserId_partyId_updatedAt_idx" ON "SavedEncounter"("gmUserId", "partyId", "updatedAt");

-- CreateIndex
CREATE INDEX "SavedEncounter_partyId_idx" ON "SavedEncounter"("partyId");

-- AddForeignKey
ALTER TABLE "SavedEncounter" ADD CONSTRAINT "SavedEncounter_gmUserId_fkey" FOREIGN KEY ("gmUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedEncounter" ADD CONSTRAINT "SavedEncounter_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE CASCADE ON UPDATE CASCADE;