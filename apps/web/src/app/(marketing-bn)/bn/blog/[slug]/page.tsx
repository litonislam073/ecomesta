import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogPostView, blogPostPath } from '@/components/marketing/blog-views';
import { fetchPublishedBlogPost } from '@/lib/marketing/blog-api';
import { blogShareImagePath } from '@/lib/marketing/blog-covers';
import { buildMetadata } from '@/lib/marketing/seo';

export const dynamic = 'force-dynamic';

type Params = { params: { slug: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await fetchPublishedBlogPost(params.slug, 'bn');
  if (!post) {
    return {};
  }
  return buildMetadata({
    path: blogPostPath(post.slug, 'bn'),
    locale: 'bn',
    title: post.title,
    description: post.description,
    type: 'article',
    publishedTime: post.publishedTime,
    modifiedTime: post.modifiedTime,
    image: blogShareImagePath(post.slug),
  });
}

export default async function BanglaBlogPostPage({ params }: Params) {
  const post = await fetchPublishedBlogPost(params.slug, 'bn');
  if (!post) {
    notFound();
  }
  return <BlogPostView post={post} locale="bn" />;
}
