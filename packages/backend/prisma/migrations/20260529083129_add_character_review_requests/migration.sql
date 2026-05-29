-- CreateEnum
CREATE TYPE "ReviewItemType" AS ENUM ('SPECIAL_COMBAT_ABILITY', 'WORD_PRESET', 'LEARNED_SKILL');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'CHANGES_REQUESTED');

-- CreateTable
CREATE TABLE "CharacterReviewRequest" (
    "id" UUID NOT NULL,
    "characterId" UUID NOT NULL,
    "itemType" "ReviewItemType" NOT NULL,
    "itemKey" TEXT NOT NULL,
    "itemSnapshot" JSONB NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "playerNote" TEXT,
    "gmNote" TEXT,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CharacterReviewRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CharacterReviewRequest_characterId_idx" ON "CharacterReviewRequest"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "CharacterReviewRequest_characterId_itemType_itemKey_key" ON "CharacterReviewRequest"("characterId", "itemType", "itemKey");

-- AddForeignKey
ALTER TABLE "CharacterReviewRequest" ADD CONSTRAINT "CharacterReviewRequest_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterReviewRequest" ADD CONSTRAINT "CharacterReviewRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
