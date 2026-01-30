/*
  Warnings:

  - Made the column `ownerId` on table `Survey` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "Survey" DROP CONSTRAINT "Survey_ownerId_fkey";

-- AlterTable
ALTER TABLE "Survey" ALTER COLUMN "ownerId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Survey" ADD CONSTRAINT "Survey_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
