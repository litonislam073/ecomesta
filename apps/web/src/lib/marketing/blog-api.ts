import type { MarketingBlogPost } from '@ecomesta/types';
import { coerceBlogBlocks, sectionsToBlocks } from '@ecomesta/utils/marketing-content';
import type { BlogPost } from '@/lib/marketing/content';
import { PublicApiError, publicGet } from '@/lib/public-api';

type Locale = 'en' | 'bn';

function toBlogPost(post: MarketingBlogPost): BlogPost {
  const blocks =
    post.blocks?.length
      ? post.blocks
      : post.sections?.length
        ? sectionsToBlocks(post.sections)
        : coerceBlogBlocks(post.blocks ?? []);
  return {
    slug: post.slug,
    title: post.title,
    description: post.description,
    category: post.category,
    publishedTime: post.publishedTime ?? post.modifiedTime,
    modifiedTime: post.modifiedTime,
    readingMinutes: post.readingMinutes,
    intro: post.intro,
    sections: post.sections ?? [],
    blocks,
    related: post.related,
    authorName: post.authorName,
    tags: post.tags,
    coverImageUrl: post.coverImageUrl,
  };
}

/** Fetch published posts for the marketing blog index / detail. */
export async function fetchPublishedBlogPosts(locale: Locale = 'en'): Promise<BlogPost[]> {
  try {
    const result = await publicGet<{
      success: true;
      data: { items: MarketingBlogPost[] };
    }>(`/public/blog-posts?locale=${locale}`, { fresh: true });
    return result.data.items.map(toBlogPost);
  } catch (err) {
    if (err instanceof PublicApiError) {
      console.error(`[blog-api] list failed: ${err.message}`);
    }
    return [];
  }
}

export async function fetchPublishedBlogPost(
  slug: string,
  locale: Locale = 'en',
): Promise<BlogPost | null> {
  try {
    const result = await publicGet<{ success: true; data: MarketingBlogPost }>(
      `/public/blog-posts/${encodeURIComponent(slug)}?locale=${locale}`,
      { fresh: true },
    );
    return toBlogPost(result.data);
  } catch (err) {
    if (err instanceof PublicApiError && err.status === 404) return null;
    if (err instanceof PublicApiError) {
      console.error(`[blog-api] get ${slug} failed: ${err.message}`);
    }
    return null;
  }
}

/** Slugs + lastmod for sitemap (English source). */
export async function fetchPublishedBlogSitemapEntries(): Promise<
  Array<{ slug: string; modifiedTime: string }>
> {
  try {
    const result = await publicGet<{
      success: true;
      data: { items: MarketingBlogPost[] };
    }>('/public/blog-posts?locale=en', { fresh: true });
    return result.data.items.map((post) => ({
      slug: post.slug,
      modifiedTime: post.modifiedTime,
    }));
  } catch {
    return [];
  }
}
