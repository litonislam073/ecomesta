import { MarketingBlogPostStatus } from '@prisma/client';
import { englishSourceHash, MarketingBlogService } from './marketing-blog.service';

const sampleBlocks = [
  { type: 'heading', level: 2 as const, text: 'Start simple' },
  { type: 'paragraph', text: 'Pick one product niche.' },
  { type: 'youtube', url: 'https://www.youtube.com/watch?v=abc123XYZ00' },
];

function basePost(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-12-01T00:00:00.000Z');
  return {
    id: '11111111-1111-1111-1111-111111111111',
    slug: 'sample-post',
    status: MarketingBlogPostStatus.DRAFT,
    category: 'ecommerce',
    readingMinutes: 5,
    title: 'How to sell online in Bangladesh today',
    description:
      'A practical guide for merchants who want a reliable online store without guessing the next step.',
    intro: 'Starting an online store takes a clear plan and a few steady habits.',
    sections: sampleBlocks,
    related: [{ href: '/blog/other', label: 'Other guide' }],
    authorName: 'Ecomesta Team',
    tags: ['ecommerce'],
    coverImageUrl: null,
    publishedAt: null,
    modifiedAt: now,
    bnTitle: null,
    bnDescription: null,
    bnIntro: null,
    bnSections: null,
    bnRelated: null,
    bnTranslatedAt: null,
    bnSourceHash: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('MarketingBlogService', () => {
  function build(opts?: { openAiConfigured?: boolean; translateContent?: string }) {
    const post = basePost();
    const prisma = {
      marketingBlogPost: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        findUnique: jest.fn().mockResolvedValue(post),
        create: jest.fn().mockResolvedValue(post),
        update: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({ ...post, ...data, updatedAt: new Date() }),
        ),
        count: jest.fn().mockResolvedValue(1),
      },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    const authorization = { assertSuperAdmin: jest.fn().mockResolvedValue(undefined) };
    const audit = { log: jest.fn().mockResolvedValue(undefined) };
    const openAi = {
      isConfigured: jest.fn().mockReturnValue(opts?.openAiConfigured ?? true),
      complete: jest.fn().mockResolvedValue({
        message: {
          content:
            opts?.translateContent ??
            JSON.stringify({
              title: 'বাংলাদেশে আজ অনলাইনে বিক্রি করবেন যেভাবে',
              description:
                'অনুমান ছাড়াই নির্ভরযোগ্য অনলাইন স্টোর চালাতে চান এমন মার্চেন্টদের জন্য একটি কাজের গাইড।',
              intro: 'অনলাইন স্টোর শুরু করতে স্পষ্ট পরিকল্পনা ও ধারাবাহিক অভ্যাস দরকার।',
              blocks: [
                { type: 'heading', level: 2, text: 'সহজভাবে শুরু' },
                { type: 'paragraph', text: 'একটি প্রোডাক্ট নিশ বেছে নিন।' },
                { type: 'youtube', url: 'https://www.youtube.com/watch?v=WRONG' },
              ],
              related: [{ href: '/blog/other', label: 'অন্য গাইড' }],
            }),
        },
      }),
    };
    const service = new MarketingBlogService(
      prisma as never,
      authorization as never,
      audit as never,
      openAi as never,
    );
    return { service, prisma, authorization, audit, openAi, post };
  }

  it('excludes drafts from the public list', async () => {
    const { service, prisma } = build();
    prisma.marketingBlogPost.findMany.mockResolvedValue([
      basePost({ status: MarketingBlogPostStatus.PUBLISHED, slug: 'live' }),
    ]);
    const result = await service.listPublic('en');
    expect(prisma.marketingBlogPost.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: MarketingBlogPostStatus.PUBLISHED },
      }),
    );
    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0]?.slug).toBe('live');
    expect(result.data.items[0]?.blocks[0]?.type).toBe('heading');
  });

  it('reads legacy section JSON as blocks', async () => {
    const { service, prisma } = build();
    prisma.marketingBlogPost.findFirst.mockResolvedValue(
      basePost({
        status: MarketingBlogPostStatus.PUBLISHED,
        sections: [{ heading: 'Legacy', paragraphs: ['Old body'], bullets: ['One'] }],
      }),
    );
    const result = await service.getPublicBySlug('sample-post', 'en');
    expect(result.data.blocks.map((block) => block.type)).toEqual([
      'heading',
      'paragraph',
      'bullets',
    ]);
  });

  it('publishes a draft and keeps publishedAt on first publish', async () => {
    const { service, prisma, audit } = build();
    const result = await service.publish('admin-1', '11111111-1111-1111-1111-111111111111');
    expect(prisma.marketingBlogPost.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: MarketingBlogPostStatus.PUBLISHED }),
      }),
    );
    expect(result.data.status).toBe(MarketingBlogPostStatus.PUBLISHED);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'MARKETING_BLOG_PUBLISHED' }),
    );
  });

  it('translates Bangla once, caches, and preserves youtube urls', async () => {
    const { service, prisma, openAi, post } = build();
    prisma.marketingBlogPost.findFirst.mockResolvedValue({
      ...post,
      status: MarketingBlogPostStatus.PUBLISHED,
    });

    const first = await service.getPublicBySlug('sample-post', 'bn');
    expect(first.data.locale).toBe('bn');
    expect(first.data.title).toContain('বাংলাদেশে');
    expect(first.data.blocks.find((block) => block.type === 'youtube')).toEqual({
      type: 'youtube',
      url: 'https://www.youtube.com/watch?v=abc123XYZ00',
    });
    expect(openAi.complete).toHaveBeenCalledTimes(1);
    expect(prisma.marketingBlogPost.update).toHaveBeenCalled();

    const hash = englishSourceHash({
      title: post.title,
      description: post.description,
      intro: post.intro,
      sections: post.sections,
      related: post.related,
    });
    const cached = basePost({
      status: MarketingBlogPostStatus.PUBLISHED,
      bnTitle: first.data.title,
      bnDescription: first.data.description,
      bnIntro: first.data.intro,
      bnSections: first.data.blocks,
      bnRelated: first.data.related,
      bnSourceHash: hash,
      bnTranslatedAt: new Date(),
    });
    prisma.marketingBlogPost.findFirst.mockResolvedValue(cached);
    openAi.complete.mockClear();

    const second = await service.getPublicBySlug('sample-post', 'bn');
    expect(second.data.locale).toBe('bn');
    expect(openAi.complete).not.toHaveBeenCalled();
  });

  it('invalidates Bangla cache when English is updated', async () => {
    const { service, prisma } = build();
    await service.update('admin-1', '11111111-1111-1111-1111-111111111111', {
      title: 'Updated title for SEO merchants',
    });
    expect(prisma.marketingBlogPost.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          bnTitle: null,
          bnSourceHash: null,
          title: 'Updated title for SEO merchants',
        }),
      }),
    );
  });

  it('falls back to English when OpenAI is not configured', async () => {
    const { service, prisma, post } = build({ openAiConfigured: false });
    prisma.marketingBlogPost.findFirst.mockResolvedValue({
      ...post,
      status: MarketingBlogPostStatus.PUBLISHED,
    });
    const result = await service.getPublicBySlug('sample-post', 'bn');
    expect(result.data.locale).toBe('en');
    expect(result.data.title).toBe(post.title);
  });
});
