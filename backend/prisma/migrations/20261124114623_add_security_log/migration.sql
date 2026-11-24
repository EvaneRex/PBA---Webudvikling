-- DropIndex
DROP INDEX "SecurityLog_action_idx";

-- DropIndex
DROP INDEX "SecurityLog_status_idx";

-- AlterTable
ALTER TABLE "SecurityLog" ADD COLUMN     "severity" TEXT NOT NULL DEFAULT 'INFO';

-- CreateIndex
CREATE INDEX "SecurityLog_severity_idx" ON "SecurityLog"("severity");
