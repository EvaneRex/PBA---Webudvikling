/*
  Warnings:

  - A unique constraint covering the columns `[contentId,url]` on the table `Source` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Source_contentId_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Source_contentId_url_key" ON "Source"("contentId", "url");
