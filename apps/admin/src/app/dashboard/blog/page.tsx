'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { MarketingBlogPost, OffsetPageMeta } from '@ecomesta/types';
import { Button } from '@ecomesta/ui';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { LoadingState } from '@/components/ui/loading-state';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { buildQuery, formatDate, humanApiError } from '@/lib/admin-utils';
import { api } from '@/lib/api-client';
import { useListRequest } from '@/lib/list-request';

const WEB_ORIGIN =
  process.env.NEXT_PUBLIC_WEB_URL?.replace(/\/$/, '') || 'https://ecomesta.com';

const panel =
  'overflow-hidden rounded-[1.25rem] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_16px_40px_-28px_rgba(2,40,87,0.28)]';

export default function AdminBlogPage() {
  const { pushToast } = useToast();
  const [items, setItems] = useState<MarketingBlogPost[]>([]);
  const [meta, setMeta] = useState<OffsetPageMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { begin } = useListRequest();
  const filtersActive = Boolean(query || status);

  const load = useCallback(async () => {
    const req = begin();
    setLoading(true);
    setError(null);
    setItems([]);
    setMeta(null);
    try {
      const params = buildQuery({
        page,
        limit: 20,
        search: query || undefined,
        status: status || undefined,
      });
      const result = await api.get<{
        success: true;
        data: { items: MarketingBlogPost[]; meta: OffsetPageMeta };
      }>(`/admin/blog-posts?${params}`);
      if (!req.isCurrent()) return;
      setItems(result.data.items);
      setMeta(result.data.meta);
    } catch (err) {
      if (!req.isCurrent()) return;
      setError(humanApiError(err, 'Failed to load blog posts'));
    } finally {
      if (req.isCurrent()) setLoading(false);
    }
  }, [begin, page, query, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setPublished(post: MarketingBlogPost, publish: boolean) {
    setBusyId(post.id);
    try {
      await api.post(
        `/admin/blog-posts/${post.id}/${publish ? 'publish' : 'unpublish'}`,
        {},
      );
      pushToast(publish ? 'Post published' : 'Post unpublished', 'success');
      await load();
    } catch (err) {
      pushToast(humanApiError(err, 'Could not update publish status'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">
            Content
          </p>
          <h1 className="mt-2 font-display text-3xl tracking-tight text-[var(--color-ink)] sm:text-4xl">
            Marketing blog
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--color-muted)]">
            Write in English. Bangla is auto-translated and cached when visitors open /bn/blog.
          </p>
        </div>
        <Link href="/dashboard/blog/new">
          <Button className="rounded-full px-5">New post</Button>
        </Link>
      </div>

      <form
        className={`${panel} flex flex-wrap items-center gap-2 p-3 sm:p-4`}
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          setPage(1);
          setQuery(search.trim());
        }}
      >
        <Input
          className="min-w-[220px] flex-1"
          placeholder="Search title or slug"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search blog posts"
        />
        <Select
          className="w-auto min-w-[140px]"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          aria-label="Status filter"
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </Select>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {loading ? <LoadingState label="Loading blog posts" /> : null}
      {!loading && error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <div className={`${panel} p-8`}>
          <EmptyState
            title={filtersActive ? 'No posts match your search' : 'No blog posts yet'}
            description={
              filtersActive
                ? 'Try another search or clear the status filter.'
                : 'Create a draft, then publish when it is ready.'
            }
          />
          {!filtersActive ? (
            <div className="mt-4 flex justify-center">
              <Link href="/dashboard/blog/new">
                <Button>Write the first post</Button>
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <div className={panel}>
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[var(--color-border)] bg-[linear-gradient(180deg,#fbfdff_0%,#f4f7fb_100%)] text-[11px] uppercase tracking-[0.12em] text-[var(--color-muted)]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Title</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Modified</th>
                <th className="px-5 py-3.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((post) => (
                <tr
                  key={post.id}
                  className="border-b border-[var(--color-border)]/80 transition last:border-0 hover:bg-[color-mix(in_srgb,var(--color-accent)_4%,white)]"
                >
                  <td className="px-5 py-4">
                    <Link
                      href={`/dashboard/blog/${post.id}`}
                      className="font-semibold text-[var(--color-ink)] transition hover:text-[var(--color-accent)]"
                    >
                      {post.title}
                    </Link>
                    <p className="mt-1 text-xs text-[var(--color-muted)]">/{post.slug}</p>
                  </td>
                  <td className="px-5 py-4">
                    <Badge tone={post.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                      {post.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-[var(--color-muted)]">{post.category}</td>
                  <td className="px-5 py-4 text-[var(--color-muted)]">
                    {formatDate(post.modifiedTime)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/dashboard/blog/${post.id}`}>
                        <Button variant="secondary">Edit</Button>
                      </Link>
                      {post.status === 'PUBLISHED' ? (
                        <>
                          <a
                            href={`${WEB_ORIGIN}/blog/${post.slug}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Button variant="secondary">Preview</Button>
                          </a>
                          <Button
                            variant="secondary"
                            disabled={busyId === post.id}
                            onClick={() => void setPublished(post, false)}
                          >
                            Unpublish
                          </Button>
                        </>
                      ) : (
                        <Button
                          disabled={busyId === post.id}
                          onClick={() => void setPublished(post, true)}
                        >
                          Publish
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {meta && meta.totalPages > 1 ? (
        <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
