import { createHash } from 'node:crypto';
import {
  MarketingBlogPostStatus,
  Prisma,
  type PrismaClient,
} from '@prisma/client';
import {
  BLOG_POSTS,
  BLOG_POSTS_BN,
  sectionsToBlocks,
} from '@ecomesta/utils/marketing-content';

function sourceHash(post: {
  title: string;
  description: string;
  intro: string;
  sections: unknown;
  related: unknown;
}): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        title: post.title,
        description: post.description,
        intro: post.intro,
        sections: post.sections,
        related: post.related,
      }),
    )
    .digest('hex');
}

/** Upserts static EN blog posts (and BN cache when present) as PUBLISHED blocks. */
export async function seedMarketingBlogPosts(prisma: PrismaClient): Promise<number> {
  const bnBySlug = new Map(BLOG_POSTS_BN.map((post) => [post.slug, post]));
  let count = 0;
  for (const post of BLOG_POSTS) {
    const bn = bnBySlug.get(post.slug);
    const blocks = sectionsToBlocks(post.sections);
    const bnBlocks = bn ? sectionsToBlocks(bn.sections) : null;
    const saved = await prisma.marketingBlogPost.upsert({
      where: { slug: post.slug },
      update: {
        status: MarketingBlogPostStatus.PUBLISHED,
        category: post.category,
        readingMinutes: post.readingMinutes,
        title: post.title,
        description: post.description,
        intro: post.intro,
        sections: blocks as unknown as Prisma.InputJsonValue,
        related: post.related as unknown as Prisma.InputJsonValue,
        authorName: 'Ecomesta Team',
        tags: [post.category] as unknown as Prisma.InputJsonValue,
        publishedAt: new Date(`${post.publishedTime}T00:00:00.000Z`),
        modifiedAt: new Date(`${post.modifiedTime}T00:00:00.000Z`),
      },
      create: {
        slug: post.slug,
        status: MarketingBlogPostStatus.PUBLISHED,
        category: post.category,
        readingMinutes: post.readingMinutes,
        title: post.title,
        description: post.description,
        intro: post.intro,
        sections: blocks as unknown as Prisma.InputJsonValue,
        related: post.related as unknown as Prisma.InputJsonValue,
        authorName: 'Ecomesta Team',
        tags: [post.category] as unknown as Prisma.InputJsonValue,
        publishedAt: new Date(`${post.publishedTime}T00:00:00.000Z`),
        modifiedAt: new Date(`${post.modifiedTime}T00:00:00.000Z`),
      },
    });

    const hash = sourceHash({
      title: saved.title,
      description: saved.description,
      intro: saved.intro,
      sections: saved.sections,
      related: saved.related,
    });

    if (bn && bnBlocks) {
      await prisma.marketingBlogPost.update({
        where: { id: saved.id },
        data: {
          bnTitle: bn.title,
          bnDescription: bn.description,
          bnIntro: bn.intro,
          bnSections: bnBlocks as unknown as Prisma.InputJsonValue,
          bnRelated: bn.related as unknown as Prisma.InputJsonValue,
          bnTranslatedAt: new Date(),
          bnSourceHash: hash,
        },
      });
    }
    count += 1;
  }
  return count;
}
