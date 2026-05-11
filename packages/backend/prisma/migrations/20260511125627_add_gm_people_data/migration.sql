-- CreateTable
CREATE TABLE "GmPeopleData" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{"npcs":[],"parties":[]}',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GmPeopleData_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GmPeopleData_userId_key" ON "GmPeopleData"("userId");

-- AddForeignKey
ALTER TABLE "GmPeopleData" ADD CONSTRAINT "GmPeopleData_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
