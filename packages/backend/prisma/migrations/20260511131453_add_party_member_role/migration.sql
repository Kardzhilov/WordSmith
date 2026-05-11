-- Add role column to PartyMember
ALTER TABLE "PartyMember" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'standard';