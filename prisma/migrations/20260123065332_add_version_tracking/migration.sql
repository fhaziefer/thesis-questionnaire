-- AlterTable
ALTER TABLE "Survey" ADD COLUMN     "configHash" TEXT;

-- AlterTable
ALTER TABLE "SurveyResponse" ADD COLUMN     "configHash" TEXT,
ADD COLUMN     "surveyVersion" INTEGER;
