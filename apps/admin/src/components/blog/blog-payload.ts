import type { BlogFormState } from '@/components/blog/blog-form-fields';
import { normalizeSlug } from '@/lib/admin-utils';

export function payloadFromBlogForm(form: BlogFormState) {
  const slug = normalizeSlug(form.slug || form.title);
  const readingMinutes = Number.parseInt(form.readingMinutes, 10);
  const tags = form.tagsText
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 8);

  return {
    slug,
    category: form.category,
    readingMinutes: Number.isFinite(readingMinutes) ? readingMinutes : 8,
    title: form.title.trim(),
    description: form.description.trim(),
    intro: form.intro.trim(),
    authorName: form.authorName.trim() || 'Ecomesta Team',
    tags,
    blocks: form.blocks,
    related: form.related
      .map((item) => ({ href: item.href.trim(), label: item.label.trim() }))
      .filter((item) => item.href && item.label),
    coverImageUrl: form.coverImageUrl.trim() || null,
  };
}
