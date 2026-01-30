/*
  Warnings:

  - A unique constraint covering the columns `[surveyId,itemCode]` on the table `SurveyItem` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "SurveyItem_itemCode_key";

-- AlterTable
ALTER TABLE "SurveySession" ADD COLUMN     "responseId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "SurveyItem_surveyId_itemCode_key" ON "SurveyItem"("surveyId", "itemCode");

-- AddForeignKey
ALTER TABLE "SurveySession" ADD CONSTRAINT "SurveySession_responseId_fkey" FOREIGN KEY ("responseId") REFERENCES "SurveyResponse"("id") ON DELETE SET NULL ON UPDATE CASCADE;
