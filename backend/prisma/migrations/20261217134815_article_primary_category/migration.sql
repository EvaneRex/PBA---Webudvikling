-- AlterTable
ALTER TABLE "Content" ADD COLUMN     "primaryCategoryId" TEXT;

-- CreateIndex
CREATE INDEX "Content_primaryCategoryId_idx" ON "Content"("primaryCategoryId");

-- AddForeignKey
ALTER TABLE "Content" ADD CONSTRAINT "Content_primaryCategoryId_fkey" FOREIGN KEY ("primaryCategoryId") REFERENCES "Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;
