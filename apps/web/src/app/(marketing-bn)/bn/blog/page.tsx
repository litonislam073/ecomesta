import { BlogIndexView } from '@/components/marketing/blog-views';
import { fetchPublishedBlogPosts } from '@/lib/marketing/blog-api';
import { buildMetadata } from '@/lib/marketing/seo';

export const dynamic = 'force-dynamic';

export const metadata = buildMetadata({
  path: '/bn/blog',
  locale: 'bn',
  title: 'Ecomesta ব্লগ — বাংলাদেশে অনলাইনে বিক্রির গাইড',
  description:
    'বাংলাদেশে অনলাইন স্টোর চালানোর কাজের গাইড: ওয়েবসাইটের খরচ, ডেলিভারি চার্জ, ক্যাশ অন ডেলিভারি ও অনলাইন পেমেন্ট, ফেসবুক থেকে নিজের স্টোরে যাওয়া আর আরও অনেক কিছু।',
});

export default async function BanglaBlogPage() {
  const posts = await fetchPublishedBlogPosts('bn');
  return <BlogIndexView posts={posts} locale="bn" />;
}
