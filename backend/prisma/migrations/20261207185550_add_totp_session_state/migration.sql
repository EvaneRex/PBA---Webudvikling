-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "mfaVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "pendingTotpSecretEncrypted" TEXT;
