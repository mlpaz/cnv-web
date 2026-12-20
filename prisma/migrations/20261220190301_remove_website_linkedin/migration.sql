/*
  Warnings:

  - You are about to drop the column `linkedin` on the `facilitator_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `website` on the `facilitator_profiles` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "facilitator_profiles" DROP COLUMN "linkedin",
DROP COLUMN "website";
