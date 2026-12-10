'use client';

import type { Dispatch, SetStateAction } from 'react';
import type {
  MarketingBlogBlock,
  MarketingBlogRelatedLink,
} from '@ecomesta/types';
import { coerceBlogBlocks } from '@ecomesta/utils/marketing-content';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { BlogBlockEditor } from '@/components/blog/blog-block-editor';

const textareaClass =
  'w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:opacity-60';

export const BLOG_CATEGORY_OPTIONS = [
  { slug: 'ecommerce', name: 'Ecommerce' },
  { slug: 'online-selling', name: 'Online Selling' },
  { slug: 'ecommerce-marketing', name: 'Ecommerce Marketing' },
  { slug: 'product-management', name: 'Product Management' },
  { slug: 'inventory', name: 'Inventory' },
  { slug: 'payments', name: 'Payments' },
  { slug: 'shipping', name: 'Shipping' },
  { slug: 'bangladesh-ecommerce', name: 'Bangladesh Ecommerce' },
  { slug: 'store-growth', name: 'Store Growth' },
] as const;

export type BlogFormState = {
  slug: string;
  category: string;
  readingMinutes: string;
  title: string;
  description: string;
  intro: string;
  authorName: string;
  tagsText: string;
  coverImageUrl: string;
  blocks: MarketingBlogBlock[];
  related: MarketingBlogRelatedLink[];
};

export function emptyBlogForm(): BlogFormState {
  return {
    slug: '',
    category: 'ecommerce',
    readingMinutes: '8',
    title: '',
    description: '',
    intro: '',
    authorName: 'Ecomesta Team',
    tagsText: '',
    coverImageUrl: '',
    blocks: [{ type: 'paragraph', text: '' }],
    related: [],
  };
}

export function blogFormFromPost(post: {
  slug: string;
  category: string;
  readingMinutes: number;
  title: string;
  description: string;
  intro: string;
  authorName?: string;
  tags?: string[];
  coverImageUrl: string | null;
  blocks?: MarketingBlogBlock[];
  sections?: unknown;
  related: MarketingBlogRelatedLink[];
}): BlogFormState {
  const blocks =
    post.blocks?.length
      ? post.blocks
      : coerceBlogBlocks(post.sections ?? post.blocks ?? []);
  return {
    slug: post.slug,
    category: post.category,
    readingMinutes: String(post.readingMinutes),
    title: post.title,
    description: post.description,
    intro: post.intro,
    authorName: post.authorName || 'Ecomesta Team',
    tagsText: (post.tags ?? []).join(', '),
    coverImageUrl: post.coverImageUrl ?? '',
    blocks: blocks.length ? blocks : [{ type: 'paragraph', text: '' }],
    related: post.related.map((item) => ({ ...item })),
  };
}

export function BlogFormFields({
  form,
  setForm,
}: {
  form: BlogFormState;
  setForm: Dispatch<SetStateAction<BlogFormState>>;
}) {
  return (
    <div className="space-y-5">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Title (SEO ≤70)</span>
        <Input
          value={form.title}
          maxLength={70}
          onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
          required
        />
        <span className="text-xs text-[var(--color-muted)]">{form.title.length}/70</span>
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Slug</span>
        <Input
          value={form.slug}
          onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
          required
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Category</span>
          <Select
            value={form.category}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
          >
            {BLOG_CATEGORY_OPTIONS.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Reading minutes</span>
          <Input
            type="number"
            min={1}
            max={60}
            value={form.readingMinutes}
            onChange={(e) => setForm((prev) => ({ ...prev, readingMinutes: e.target.value }))}
            required
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Author</span>
          <Input
            value={form.authorName}
            onChange={(e) => setForm((prev) => ({ ...prev, authorName: e.target.value }))}
            required
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Tags (comma-separated)</span>
          <Input
            value={form.tagsText}
            placeholder="COD, shipping, Bangladesh"
            onChange={(e) => setForm((prev) => ({ ...prev, tagsText: e.target.value }))}
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Description (50–170)</span>
        <textarea
          className={textareaClass}
          value={form.description}
          maxLength={170}
          rows={3}
          onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          required
        />
        <span className="text-xs text-[var(--color-muted)]">{form.description.length}/170</span>
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Intro</span>
        <textarea
          className={textareaClass}
          value={form.intro}
          rows={5}
          onChange={(e) => setForm((prev) => ({ ...prev, intro: e.target.value }))}
          required
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Cover image URL (optional)</span>
        <Input
          value={form.coverImageUrl}
          placeholder="https://… or leave blank for SVG fallback"
          onChange={(e) => setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
        />
      </label>

      <BlogBlockEditor
        blocks={form.blocks}
        setBlocks={(next) =>
          setForm((prev) => ({
            ...prev,
            blocks: typeof next === 'function' ? next(prev.blocks) : next,
          }))
        }
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Related links</h3>
          <button
            type="button"
            className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                related: [...prev.related, { href: '', label: '' }],
              }))
            }
          >
            Add link
          </button>
        </div>
        {form.related.map((item, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <Input
              placeholder="/blog/slug or /features/…"
              value={item.href}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  related: prev.related.map((row, i) =>
                    i === index ? { ...row, href: e.target.value } : row,
                  ),
                }))
              }
            />
            <Input
              placeholder="Label"
              value={item.label}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  related: prev.related.map((row, i) =>
                    i === index ? { ...row, label: e.target.value } : row,
                  ),
                }))
              }
            />
            <button
              type="button"
              className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  related: prev.related.filter((_, i) => i !== index),
                }))
              }
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
