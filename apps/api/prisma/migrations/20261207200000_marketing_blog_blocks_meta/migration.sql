-- AlterTable
ALTER TABLE "marketing_blog_posts" ADD COLUMN "author_name" VARCHAR(120) NOT NULL DEFAULT 'Ecomesta Team';
ALTER TABLE "marketing_blog_posts" ADD COLUMN "tags" JSONB NOT NULL DEFAULT '[]';
