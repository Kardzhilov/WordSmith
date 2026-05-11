-- CreateTable
CREATE TABLE "PartyGmObserver" (
    "id" UUID NOT NULL,
    "partyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartyGmObserver_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PartyGmObserver_userId_idx" ON "PartyGmObserver"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PartyGmObserver_partyId_userId_key" ON "PartyGmObserver"("partyId", "userId");

-- AddForeignKey
ALTER TABLE "PartyGmObserver" ADD CONSTRAINT "PartyGmObserver_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartyGmObserver" ADD CONSTRAINT "PartyGmObserver_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
