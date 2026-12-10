'use client';

import {
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from 'react';
import Link from 'next/link';
import { Button } from '@ecomesta/ui';
import {
  BLOG_CATEGORY_OPTIONS,
  type BlogFormState,
} from '@/components/blog/blog-form-fields';
import { BlogVisualEditor } from '@/components/blog/blog-visual-editor';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { normalizeSlug } from '@/lib/admin-utils';

const panel =
  'overflow-hidden rounded-[1.25rem] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_16px_40px_-28px_rgba(2,40,87,0.28)]';

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)]/70 py-2.5 text-sm last:border-0">
      <span className="text-[var(--color-muted)]">{label}</span>
      <span className="max-w-[58%] truncate text-right font-semibold text-[var(--color-ink)]">
        {value}
      </span>
    </div>
  );
}

function SideSection({
  title,
  open,
  onToggle,
  children,
  badge,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  badge?: string;
}) {
  return (
    <section className={panel}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[var(--color-ink)]">{title}</span>
          {badge ? (
            <span className="rounded-full bg-[color-mix(in_srgb,var(--color-accent)_12%,white)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-accent)]">
              {badge}
            </span>
          ) : null}
        </span>
        <span
          className={`grid h-7 w-7 place-items-center rounded-full border border-[var(--color-border)] text-sm text-[var(--color-muted)] transition ${
            open ? 'rotate-45 bg-[var(--color-ink)] text-white' : 'bg-white'
          }`}
        >
          +
        </span>
      </button>
      {open ? <div className="space-y-3 border-t border-[var(--color-border)] px-4 py-4">{children}</div> : null}
    </section>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--color-muted)]">{children}</span>;
}

export function BlogPostWorkspace({
  heading,
  form,
  setForm,
  statusLabel,
  busy,
  error,
  onSaveDraft,
  onPublish,
  onUnpublish,
  previewHref,
  backHref = '/dashboard/blog',
}: {
  heading: string;
  form: BlogFormState;
  setForm: Dispatch<SetStateAction<BlogFormState>>;
  statusLabel: 'Draft' | 'Published';
  busy: boolean;
  error: string | null;
  onSaveDraft: (event: FormEvent) => void;
  onPublish?: () => void;
  onUnpublish?: () => void;
  previewHref?: string | null;
  backHref?: string;
}) {
  const [mode, setMode] = useState<'visual' | 'text'>('visual');
  const [docOpen, setDocOpen] = useState(true);
  const [seoOpen, setSeoOpen] = useState(true);
  const [relatedOpen, setRelatedOpen] = useState(false);

  const categoryName =
    BLOG_CATEGORY_OPTIONS.find((item) => item.slug === form.category)?.name ?? form.category;

  return (
    <form onSubmit={onSaveDraft} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-muted)] transition hover:text-[var(--color-accent)]"
          >
            <span aria-hidden>←</span> All posts
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl tracking-tight text-[var(--color-ink)] sm:text-4xl">
              {heading}
            </h1>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                statusLabel === 'Published'
                  ? 'bg-[color-mix(in_srgb,#0f6b5c_14%,white)] text-[#0f6b5c]'
                  : 'bg-[#eef2f7] text-[var(--color-muted)]'
              }`}
            >
              {statusLabel}
            </span>
          </div>
          <p className="mt-2 max-w-xl text-sm text-[var(--color-muted)]">
            Write in English. Bangla is generated automatically when someone opens the BN page.
          </p>
        </div>
        {previewHref ? (
          <a
            href={previewHref}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-[var(--color-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--color-ink)] shadow-sm transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            View on site ↗
          </a>
        ) : null}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className={`${panel} p-4 sm:p-5`}>
            <label className="block space-y-2">
              <FieldLabel>Title</FieldLabel>
              <input
                value={form.title}
                maxLength={70}
                placeholder="Give the post a clear, searchable title"
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title,
                    slug: prev.slug ? prev.slug : normalizeSlug(title),
                  }));
                }}
                className="w-full rounded-2xl border border-[var(--color-border)] bg-[linear-gradient(180deg,#ffffff_0%,#f7fafc_100%)] px-4 py-3.5 font-display text-2xl tracking-tight text-[var(--color-ink)] outline-none transition placeholder:font-sans placeholder:text-[15px] placeholder:font-medium placeholder:text-[var(--color-muted)]/55 focus:border-[var(--color-accent)] focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-accent)_16%,transparent)]"
                required
              />
            </label>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[var(--color-muted)]">
              <span>SEO title length</span>
              <span
                className={
                  form.title.length > 70
                    ? 'font-semibold text-[var(--color-danger)]'
                    : form.title.length >= 40
                      ? 'font-semibold text-[var(--color-accent)]'
                      : ''
                }
              >
                {form.title.length}/70
              </span>
            </div>
          </div>

          <BlogVisualEditor
            blocks={form.blocks}
            setBlocks={(next) =>
              setForm((prev) => ({
                ...prev,
                blocks: typeof next === 'function' ? next(prev.blocks) : next,
              }))
            }
            mode={mode}
            setMode={setMode}
          />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-5 xl:self-start">
          <section className={panel}>
            <div className="border-b border-[var(--color-border)] bg-[linear-gradient(180deg,#fbfdff_0%,#f4f7fb_100%)] px-4 py-3.5">
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">Publish</h2>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                Save anytime. Publish when the article is ready.
              </p>
            </div>
            <div className="px-4 py-2">
              <MetaRow label="Status" value={statusLabel} />
              <MetaRow label="Visibility" value="Public" />
              <MetaRow label="Category" value={categoryName} />
              <MetaRow label="Author" value={form.authorName || 'Ecomesta Team'} />
            </div>
            {error ? (
              <p className="mx-4 mb-3 rounded-xl bg-[color-mix(in_srgb,var(--color-danger)_8%,white)] px-3 py-2 text-sm text-[var(--color-danger)]" role="alert">
                {error}
              </p>
            ) : null}
            <div className="flex flex-col gap-2 border-t border-[var(--color-border)] px-4 py-4">
              <Button type="submit" variant="secondary" disabled={busy} className="w-full justify-center">
                {busy ? 'Saving…' : 'Save draft'}
              </Button>
              {statusLabel === 'Published' ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy || !onUnpublish}
                  onClick={() => onUnpublish?.()}
                  className="w-full justify-center"
                >
                  Unpublish
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={busy || !onPublish}
                  onClick={() => onPublish?.()}
                  className="w-full justify-center"
                >
                  Publish
                </Button>
              )}
            </div>
          </section>

          <SideSection title="Document" open={docOpen} onToggle={() => setDocOpen((v) => !v)}>
            <label className="block space-y-1.5">
              <FieldLabel>Slug</FieldLabel>
              <Input
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
              />
            </label>
            <label className="block space-y-1.5">
              <FieldLabel>Category</FieldLabel>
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
              <FieldLabel>Author</FieldLabel>
              <Input
                value={form.authorName}
                onChange={(e) => setForm((prev) => ({ ...prev, authorName: e.target.value }))}
              />
            </label>
            <label className="block space-y-1.5">
              <FieldLabel>Tags</FieldLabel>
              <Input
                value={form.tagsText}
                placeholder="COD, shipping, Bangladesh"
                onChange={(e) => setForm((prev) => ({ ...prev, tagsText: e.target.value }))}
              />
            </label>
            <label className="block space-y-1.5">
              <FieldLabel>Reading minutes</FieldLabel>
              <Input
                type="number"
                min={1}
                max={60}
                value={form.readingMinutes}
                onChange={(e) => setForm((prev) => ({ ...prev, readingMinutes: e.target.value }))}
              />
            </label>
            <label className="block space-y-1.5">
              <FieldLabel>Cover image URL</FieldLabel>
              <Input
                value={form.coverImageUrl}
                placeholder="https://…"
                onChange={(e) => setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
              />
            </label>
          </SideSection>

          <SideSection
            title="SEO & intro"
            open={seoOpen}
            onToggle={() => setSeoOpen((v) => !v)}
            badge={form.description.length >= 50 ? 'Ready' : 'Needed'}
          >
            <label className="block space-y-1.5">
              <FieldLabel>Meta description · {form.description.length}/170</FieldLabel>
              <textarea
                className="min-h-24 w-full rounded-xl border border-[var(--color-border)] bg-white px-3 py-2 text-sm leading-6 text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)]"
                maxLength={170}
                value={form.description}
                placeholder="One sentence that earns the click in search results."
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </label>
            <label className="block space-y-1.5">
              <FieldLabel>Intro</FieldLabel>
              <textarea
                className="min-h-32 w-full rounded-xl border border-[var(--color-border)] bg-white px-3 py-2 text-sm leading-6 text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)]"
                value={form.intro}
                placeholder="The opening that appears under the hero."
                onChange={(e) => setForm((prev) => ({ ...prev, intro: e.target.value }))}
              />
            </label>
          </SideSection>

          <SideSection
            title="Related links"
            open={relatedOpen}
            onToggle={() => setRelatedOpen((v) => !v)}
            badge={String(form.related.length)}
          >
            {form.related.map((item, index) => (
              <div
                key={index}
                className="space-y-2 rounded-2xl border border-[var(--color-border)] bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-3"
              >
                <Input
                  placeholder="/blog/slug"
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
                  className="text-xs font-semibold text-[var(--color-danger)]"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      related: prev.related.filter((_, i) => i !== index),
                    }))
                  }
                >
                  Remove link
                </button>
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-center"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  related: [...prev.related, { href: '', label: '' }],
                }))
              }
            >
              Add related link
            </Button>
          </SideSection>
        </aside>
      </div>
    </form>
  );
}
