-- AlterTable
ALTER TABLE "TopicLifeStage" ADD COLUMN     "parentTopicId" TEXT;

-- CreateIndex
CREATE INDEX "TopicLifeStage_parentTopicId_idx" ON "TopicLifeStage"("parentTopicId");

-- AddForeignKey
ALTER TABLE "TopicLifeStage" ADD CONSTRAINT "TopicLifeStage_parentTopicId_fkey" FOREIGN KEY ("parentTopicId") REFERENCES "Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;
