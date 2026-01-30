-- CreateTable
CREATE TABLE "SurveyInvite" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT,
    "tokenId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "disabledAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "SurveyInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SurveyInvite_code_key" ON "SurveyInvite"("code");

-- CreateIndex
CREATE INDEX "SurveyInvite_tokenId_idx" ON "SurveyInvite"("tokenId");

-- CreateIndex
CREATE INDEX "SurveyInvite_disabledAt_expiresAt_idx" ON "SurveyInvite"("disabledAt", "expiresAt");

-- AddForeignKey
ALTER TABLE "SurveyInvite" ADD CONSTRAINT "SurveyInvite_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "SurveyToken"("id") ON DELETE CASCADE ON UPDATE CASCADE;
