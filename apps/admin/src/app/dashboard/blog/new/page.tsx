'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import type { MarketingBlogPost } from '@ecomesta/types';
import {
  emptyBlogForm,
  type BlogFormState,
} from '@/components/blog/blog-form-fields';
import { payloadFromBlogForm } from '@/components/blog/blog-payload';
import { BlogPostWorkspace } from '@/components/blog/blog-post-workspace';
import { useToast } from '@/components/ui/toast';
import { humanApiError } from '@/lib/admin-utils';
import { api } from '@/lib/api-client';

export default function NewBlogPostPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [form, setForm] = useState<BlogFormState>(emptyBlogForm());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveDraft(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const body = payloadFromBlogForm(form);
    if (body.title.length < 10 || body.title.length > 70) {
      setError('Title must be 10–70 characters.');
      return;
    }
    if (body.description.length < 50 || body.description.length > 170) {
      setError('Description must be 50–170 characters. Open SEO & intro in the sidebar.');
      return;
    }
    if (body.slug.length < 2) {
      setError('Slug must be at least 2 characters.');
      return;
    }
    if (!body.blocks.length) {
      setError('Add at least one body block.');
      return;
    }
    if (body.intro.trim().length < 20) {
      setError('Intro must be at least 20 characters. Open SEO & intro in the sidebar.');
      return;
    }
    setBusy(true);
    try {
      const result = await api.post<{ success: true; data: MarketingBlogPost }>(
        '/admin/blog-posts',
        body,
      );
      pushToast('Draft created', 'success');
      router.push(`/dashboard/blog/${result.data.id}`);
    } catch (err) {
      const message = humanApiError(err, 'Could not create the post');
      setError(message);
      pushToast(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <BlogPostWorkspace
        heading="Add New Post"
        form={form}
        setForm={setForm}
        statusLabel="Draft"
        busy={busy}
        error={error}
        onSaveDraft={saveDraft}
        onPublish={() => {
          setError('Save the draft first, then publish from the edit screen.');
        }}
      />
    </div>
  );
}
