-- CreateEnum
CREATE TYPE "ArticleBodyFormat" AS ENUM ('LEGACY', 'MANUAL');

-- AlterTable
ALTER TABLE "Content" ADD COLUMN     "bodyFormat" "ArticleBodyFormat" NOT NULL DEFAULT 'LEGACY';
