-- CreateEnum
CREATE TYPE "MarketingBlogPostStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateTable
CREATE TABLE "marketing_blog_posts" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "status" "MarketingBlogPostStatus" NOT NULL DEFAULT 'DRAFT',
    "category" VARCHAR(64) NOT NULL,
    "reading_minutes" INTEGER NOT NULL DEFAULT 5,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(320) NOT NULL,
    "intro" TEXT NOT NULL,
    "sections" JSONB NOT NULL,
    "related" JSONB NOT NULL DEFAULT '[]',
    "cover_image_url" VARCHAR(500),
    "published_at" DATE,
    "modified_at" DATE NOT NULL DEFAULT CURRENT_DATE,
    "bn_title" VARCHAR(160),
    "bn_description" VARCHAR(320),
    "bn_intro" TEXT,
    "bn_sections" JSONB,
    "bn_related" JSONB,
    "bn_translated_at" TIMESTAMP(3),
    "bn_source_hash" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_blog_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "marketing_blog_posts_slug_key" ON "marketing_blog_posts"("slug");

-- CreateIndex
CREATE INDEX "marketing_blog_posts_status_published_at_idx" ON "marketing_blog_posts"("status", "published_at");

-- CreateIndex
CREATE INDEX "marketing_blog_posts_category_idx" ON "marketing_blog_posts"("category");
