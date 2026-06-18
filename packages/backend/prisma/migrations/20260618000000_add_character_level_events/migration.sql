-- Add CharacterLevelEvent: per-character append-only audit log of XP/level-stat/word-slot changes.
-- See AI_Notes/planning/20260618-level-up-history-timeline.md.

-- CreateTable
CREATE TABLE "CharacterLevelEvent" (
    "id" UUID NOT NULL,
    "characterId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "beforeSnapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CharacterLevelEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CharacterLevelEvent_characterId_sequence_key" ON "CharacterLevelEvent"("characterId", "sequence");

-- CreateIndex
CREATE INDEX "CharacterLevelEvent_characterId_createdAt_idx" ON "CharacterLevelEvent"("characterId", "createdAt");

-- AddForeignKey
ALTER TABLE "CharacterLevelEvent" ADD CONSTRAINT "CharacterLevelEvent_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
