-- AlterTable
ALTER TABLE "Favorite" ADD COLUMN     "categoryId" TEXT;

-- CreateTable
CREATE TABLE "FavoriteTopic" (
    "userId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FavoriteTopic_pkey" PRIMARY KEY ("userId","topicId","categoryId")
);

-- CreateIndex
CREATE INDEX "FavoriteTopic_topicId_idx" ON "FavoriteTopic"("topicId");

-- CreateIndex
CREATE INDEX "FavoriteTopic_categoryId_idx" ON "FavoriteTopic"("categoryId");

-- CreateIndex
CREATE INDEX "Favorite_categoryId_idx" ON "Favorite"("categoryId");

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FavoriteTopic" ADD CONSTRAINT "FavoriteTopic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FavoriteTopic" ADD CONSTRAINT "FavoriteTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FavoriteTopic" ADD CONSTRAINT "FavoriteTopic_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;
