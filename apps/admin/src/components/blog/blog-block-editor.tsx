'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { MarketingBlogBlock } from '@ecomesta/types';
import { Button } from '@ecomesta/ui';

const textareaClass =
  'w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:opacity-60';

const inputClass =
  'w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:opacity-60';

type BlockType = MarketingBlogBlock['type'];

function emptyBlock(type: BlockType): MarketingBlogBlock {
  switch (type) {
    case 'paragraph':
      return { type: 'paragraph', text: '' };
    case 'heading':
      return { type: 'heading', level: 2, text: '' };
    case 'bullets':
      return { type: 'bullets', items: [''] };
    case 'numbered':
      return { type: 'numbered', items: [''] };
    case 'quote':
      return { type: 'quote', text: '' };
    case 'tip':
      return { type: 'tip', text: '' };
    case 'image':
      return { type: 'image', url: '', alt: '' };
    case 'youtube':
      return { type: 'youtube', url: '' };
    case 'flow':
      return { type: 'flow', items: [''] };
    default:
      return { type: 'paragraph', text: '' };
  }
}

const ADD_OPTIONS: Array<{ type: BlockType; label: string }> = [
  { type: 'paragraph', label: 'Paragraph' },
  { type: 'heading', label: 'Heading' },
  { type: 'bullets', label: 'Bullets' },
  { type: 'numbered', label: 'Numbered' },
  { type: 'quote', label: 'Quote' },
  { type: 'tip', label: 'Tip' },
  { type: 'image', label: 'Image' },
  { type: 'youtube', label: 'YouTube' },
  { type: 'flow', label: 'Steps' },
];

function blockLabel(block: MarketingBlogBlock): string {
  switch (block.type) {
    case 'heading':
      return `Heading H${block.level}`;
    case 'paragraph':
      return 'Paragraph';
    case 'bullets':
      return 'Bullets';
    case 'numbered':
      return 'Numbered list';
    case 'quote':
      return 'Quote';
    case 'tip':
      return 'Tip';
    case 'image':
      return 'Image';
    case 'youtube':
      return 'YouTube';
    case 'flow':
      return 'Steps';
    default:
      return 'Block';
  }
}

export function BlogBlockEditor({
  blocks,
  setBlocks,
}: {
  blocks: MarketingBlogBlock[];
  setBlocks: Dispatch<SetStateAction<MarketingBlogBlock[]>>;
}) {
  function updateAt(index: number, next: MarketingBlogBlock) {
    setBlocks((prev) => prev.map((block, i) => (i === index ? next : block)));
  }

  function move(index: number, delta: number) {
    setBlocks((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item!);
      return copy;
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Body blocks</h3>
        <div className="flex flex-wrap gap-1.5">
          {ADD_OPTIONS.map((option) => (
            <Button
              key={option.type}
              type="button"
              variant="secondary"
              onClick={() => setBlocks((prev) => [...prev, emptyBlock(option.type)])}
            >
              + {option.label}
            </Button>
          ))}
        </div>
      </div>

      {blocks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--color-border)] p-4 text-sm text-[var(--color-muted)]">
          Add at least one block to build the article body.
        </p>
      ) : null}

      {blocks.map((block, index) => (
        <div
          key={`${block.type}-${index}`}
          className="space-y-3 rounded-lg border border-[var(--color-border)] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              {blockLabel(block)}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" variant="secondary" disabled={index === 0} onClick={() => move(index, -1)}>
                Up
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={index === blocks.length - 1}
                onClick={() => move(index, 1)}
              >
                Down
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== index))}
              >
                Remove
              </Button>
            </div>
          </div>

          {block.type === 'heading' ? (
            <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Level</span>
                <select
                  className={inputClass}
                  value={block.level}
                  onChange={(e) =>
                    updateAt(index, {
                      ...block,
                      level: Number(e.target.value) === 3 ? 3 : 2,
                    })
                  }
                >
                  <option value={2}>H2</option>
                  <option value={3}>H3</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Text</span>
                <input
                  className={inputClass}
                  value={block.text}
                  onChange={(e) => updateAt(index, { ...block, text: e.target.value })}
                  required
                />
              </label>
            </div>
          ) : null}

          {block.type === 'paragraph' || block.type === 'tip' || block.type === 'quote' ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Text</span>
              <textarea
                className={textareaClass}
                rows={block.type === 'paragraph' ? 4 : 3}
                value={block.text}
                onChange={(e) => updateAt(index, { ...block, text: e.target.value })}
                required
              />
            </label>
          ) : null}

          {block.type === 'quote' ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Cite (optional)</span>
              <input
                className={inputClass}
                value={block.cite ?? ''}
                onChange={(e) =>
                  updateAt(index, {
                    ...block,
                    cite: e.target.value || undefined,
                  })
                }
              />
            </label>
          ) : null}

          {block.type === 'bullets' || block.type === 'numbered' || block.type === 'flow' ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Items (one per line)</span>
              <textarea
                className={textareaClass}
                rows={4}
                value={block.items.join('\n')}
                onChange={(e) =>
                  updateAt(index, {
                    ...block,
                    items: e.target.value.split('\n'),
                  })
                }
              />
            </label>
          ) : null}

          {block.type === 'image' ? (
            <div className="grid gap-3">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Image URL</span>
                <input
                  className={inputClass}
                  value={block.url}
                  onChange={(e) => updateAt(index, { ...block, url: e.target.value })}
                  placeholder="https://…"
                  required
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Alt text</span>
                <input
                  className={inputClass}
                  value={block.alt}
                  onChange={(e) => updateAt(index, { ...block, alt: e.target.value })}
                  required
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Caption (optional)</span>
                <input
                  className={inputClass}
                  value={block.caption ?? ''}
                  onChange={(e) =>
                    updateAt(index, {
                      ...block,
                      caption: e.target.value || undefined,
                    })
                  }
                />
              </label>
            </div>
          ) : null}

          {block.type === 'youtube' ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">YouTube URL</span>
              <input
                className={inputClass}
                value={block.url}
                onChange={(e) => updateAt(index, { ...block, url: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=…"
                required
              />
            </label>
          ) : null}
        </div>
      ))}
    </div>
  );
}
