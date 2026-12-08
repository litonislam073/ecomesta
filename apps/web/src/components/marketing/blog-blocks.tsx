import type { MarketingBlogBlock } from '@ecomesta/types';
import { Flow } from '@/components/marketing/blocks';
import { CheckList } from '@/components/marketing/ui';

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function blogHeadingId(text: string, index: number): string {
  const base = slugifyHeading(text) || `section-${index + 1}`;
  return `h-${base}`;
}

export function youtubeEmbedSrc(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        return `https://www.youtube.com${parsed.pathname}`;
      }
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function BlogTableOfContents({
  blocks,
  label,
}: {
  blocks: MarketingBlogBlock[];
  label: string;
}) {
  const headings = blocks
    .map((block, index) =>
      block.type === 'heading'
        ? { id: blogHeadingId(block.text, index), text: block.text, level: block.level }
        : null,
    )
    .filter(Boolean) as Array<{ id: string; text: string; level: 2 | 3 }>;

  if (headings.length < 2) return null;

  return (
    <nav
      aria-labelledby="blog-toc"
      className="rounded-xl border border-[var(--color-border)] bg-white p-5"
    >
      <h2 id="blog-toc" className="text-sm font-semibold uppercase tracking-[0.08em] text-[var(--color-muted)]">
        {label}
      </h2>
      <ol className="mt-3 space-y-2">
        {headings.map((item) => (
          <li key={item.id} className={item.level === 3 ? 'pl-4' : undefined}>
            <a href={`#${item.id}`} className="text-sm font-medium text-[var(--color-accent)] hover:underline">
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function BlogBlocks({ blocks }: { blocks: MarketingBlogBlock[] }) {
  return (
    <div className="space-y-8">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const id = blogHeadingId(block.text, index);
            if (block.level === 3) {
              return (
                <h3 key={`${id}-${index}`} id={id} className="font-display text-xl tracking-tight scroll-mt-24">
                  {block.text}
                </h3>
              );
            }
            return (
              <h2 key={`${id}-${index}`} id={id} className="font-display text-2xl tracking-tight scroll-mt-24">
                {block.text}
              </h2>
            );
          }
          case 'paragraph':
            return (
              <p key={`p-${index}`} className="text-lg leading-relaxed text-[var(--color-muted)]">
                {block.text}
              </p>
            );
          case 'bullets':
            return <CheckList key={`b-${index}`} items={block.items} />;
          case 'numbered':
            return (
              <ol key={`n-${index}`} className="list-decimal space-y-2 pl-5 text-lg leading-relaxed text-[var(--color-muted)]">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            );
          case 'quote':
            return (
              <blockquote
                key={`q-${index}`}
                className="border-l-4 border-[var(--color-accent)] pl-5 text-xl italic leading-relaxed text-[var(--color-ink)]"
              >
                <p>{block.text}</p>
                {block.cite ? (
                  <cite className="mt-3 block text-sm not-italic text-[var(--color-muted)]">— {block.cite}</cite>
                ) : null}
              </blockquote>
            );
          case 'tip':
            return (
              <aside
                key={`t-${index}`}
                className="rounded-xl border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-accent)_8%,white)] p-5 text-base leading-relaxed text-[var(--color-ink)]"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-accent)]">Tip</p>
                <p className="mt-2">{block.text}</p>
              </aside>
            );
          case 'image':
            return (
              <figure key={`img-${index}`} className="space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={block.url}
                  alt={block.alt}
                  className="w-full rounded-2xl border border-[var(--color-border)] object-cover"
                />
                {block.caption ? (
                  <figcaption className="text-center text-sm text-[var(--color-muted)]">{block.caption}</figcaption>
                ) : null}
              </figure>
            );
          case 'youtube': {
            const embed = youtubeEmbedSrc(block.url);
            if (!embed) return null;
            return (
              <div key={`yt-${index}`} className="aspect-video overflow-hidden rounded-2xl border border-[var(--color-border)]">
                <iframe
                  src={embed}
                  title="YouTube video"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            );
          }
          case 'flow':
            return (
              <div key={`f-${index}`}>
                <Flow steps={block.items} label={`Steps ${index + 1}`} />
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
