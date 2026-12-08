/*
  Warnings:

  - You are about to drop the column `mfaVerifiedAt` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the column `pendingTotpSecretEncrypted` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the column `totpEnabledAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `totpSecretEncrypted` on the `User` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Session" DROP COLUMN "mfaVerifiedAt",
DROP COLUMN "pendingTotpSecretEncrypted";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "totpEnabledAt",
DROP COLUMN "totpSecretEncrypted";
