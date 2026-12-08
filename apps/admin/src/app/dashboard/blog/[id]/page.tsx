'use client';

import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { MarketingBlogPost } from '@ecomesta/types';
import {
  blogFormFromPost,
  emptyBlogForm,
  type BlogFormState,
} from '@/components/blog/blog-form-fields';
import { payloadFromBlogForm } from '@/components/blog/blog-payload';
import { BlogPostWorkspace } from '@/components/blog/blog-post-workspace';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { useToast } from '@/components/ui/toast';
import { humanApiError } from '@/lib/admin-utils';
import { api } from '@/lib/api-client';

const WEB_ORIGIN =
  process.env.NEXT_PUBLIC_WEB_URL?.replace(/\/$/, '') || 'https://ecomesta.com';

export default function EditBlogPostPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { pushToast } = useToast();

  const [post, setPost] = useState<MarketingBlogPost | null>(null);
  const [form, setForm] = useState<BlogFormState>(emptyBlogForm());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const result = await api.get<{ success: true; data: MarketingBlogPost }>(
        `/admin/blog-posts/${id}`,
      );
      setPost(result.data);
      setForm(blogFormFromPost(result.data));
    } catch (err) {
      setError(humanApiError(err, 'Failed to load blog post'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveDraft(event: FormEvent) {
    event.preventDefault();
    if (!id) return;
    setFormError(null);
    const body = payloadFromBlogForm(form);
    if (body.title.length < 10 || body.title.length > 70) {
      setFormError('Title must be 10–70 characters.');
      return;
    }
    if (body.description.length < 50 || body.description.length > 170) {
      setFormError('Description must be 50–170 characters. Open SEO & intro in the sidebar.');
      return;
    }
    if (body.slug.length < 2) {
      setFormError('Slug must be at least 2 characters.');
      return;
    }
    if (!body.blocks.length) {
      setFormError('Add at least one body block.');
      return;
    }
    if (body.intro.trim().length < 20) {
      setFormError('Intro must be at least 20 characters. Open SEO & intro in the sidebar.');
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/admin/blog-posts/${id}`, body);
      pushToast('Post saved (Bangla cache cleared)', 'success');
      await load();
    } catch (err) {
      const message = humanApiError(err, 'Could not save the post');
      setFormError(message);
      pushToast(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(publish: boolean) {
    if (!id) return;
    setBusy(true);
    try {
      // Persist latest edits before publish so the live site is current.
      if (publish) {
        const body = payloadFromBlogForm(form);
        await api.patch(`/admin/blog-posts/${id}`, body);
      }
      await api.post(`/admin/blog-posts/${id}/${publish ? 'publish' : 'unpublish'}`, {});
      pushToast(publish ? 'Post published' : 'Post unpublished', 'success');
      await load();
    } catch (err) {
      pushToast(humanApiError(err, 'Could not update publish status'), 'error');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl">
        <LoadingState label="Loading post" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl">
        <ErrorState message={error} onRetry={() => void load()} />
      </div>
    );
  }

  if (!post) return null;

  return (
    <div className="mx-auto max-w-7xl">
      <BlogPostWorkspace
        heading={post.status === 'PUBLISHED' ? 'Edit Post' : 'Add New Post'}
        form={form}
        setForm={setForm}
        statusLabel={post.status === 'PUBLISHED' ? 'Published' : 'Draft'}
        busy={busy}
        error={formError}
        onSaveDraft={saveDraft}
        onPublish={() => void togglePublish(true)}
        onUnpublish={() => void togglePublish(false)}
        previewHref={
          post.status === 'PUBLISHED' ? `${WEB_ORIGIN}/blog/${post.slug}` : null
        }
      />
    </div>
  );
}
