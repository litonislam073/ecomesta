import { BlogIndexView } from '@/components/marketing/blog-views';
import { fetchPublishedBlogPosts } from '@/lib/marketing/blog-api';
import { buildMetadata } from '@/lib/marketing/seo';

export const dynamic = 'force-dynamic';

export const metadata = buildMetadata({
  path: '/blog',
  title: 'Ecomesta Blog — Guides for Selling Online in Bangladesh',
  description:
    'Practical guides for online stores in Bangladesh: website costs, delivery charges, Cash on Delivery vs online payments and moving from Facebook to your own store.',
});

export default async function BlogPage() {
  const posts = await fetchPublishedBlogPosts('en');
  return <BlogIndexView posts={posts} />;
}
