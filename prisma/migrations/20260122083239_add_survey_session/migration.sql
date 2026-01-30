-- CreateTable
CREATE TABLE "SurveySession" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SurveySession_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SurveySession" ADD CONSTRAINT "SurveySession_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "SurveyToken"("id") ON DELETE CASCADE ON UPDATE CASCADE;
