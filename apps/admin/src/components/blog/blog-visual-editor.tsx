'use client';

import { useId, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import type { MarketingBlogBlock } from '@ecomesta/types';

type BlockType = MarketingBlogBlock['type'];
type EditorMode = 'visual' | 'text';

const fieldClass =
  'w-full resize-y border-0 bg-transparent p-0 text-[15px] leading-7 text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)]/55';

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

function ToolButton({
  label,
  onClick,
  title,
}: {
  label: string;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title ?? label}
      onClick={onClick}
      className="inline-flex h-8 items-center justify-center rounded-lg border border-transparent bg-white/80 px-2.5 text-[11px] font-semibold tracking-wide text-[var(--color-ink)] shadow-sm transition hover:border-[var(--color-border)] hover:bg-white hover:text-[var(--color-accent)]"
    >
      {label}
    </button>
  );
}

function BlockChrome({
  label,
  onUp,
  onDown,
  onRemove,
  canUp,
  canDown,
  children,
}: {
  label: string;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
  canUp: boolean;
  canDown: boolean;
  children: ReactNode;
}) {
  return (
    <div className="group relative rounded-2xl border border-transparent px-3 py-3 transition hover:border-[var(--color-border)] hover:bg-[color-mix(in_srgb,var(--color-accent)_4%,white)]">
      <div className="mb-2 flex items-center justify-between gap-2 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100">
        <span className="rounded-full bg-[color-mix(in_srgb,var(--color-accent)_12%,white)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--color-accent)]">
          {label}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs font-semibold text-[var(--color-muted)] enabled:hover:bg-white enabled:hover:text-[var(--color-ink)] disabled:opacity-30"
            onClick={onUp}
            disabled={!canUp}
            aria-label="Move up"
          >
            ↑
          </button>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs font-semibold text-[var(--color-muted)] enabled:hover:bg-white enabled:hover:text-[var(--color-ink)] disabled:opacity-30"
            onClick={onDown}
            disabled={!canDown}
            aria-label="Move down"
          >
            ↓
          </button>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs font-semibold text-[var(--color-danger)] hover:bg-white"
            onClick={onRemove}
            aria-label="Remove block"
          >
            Remove
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

export function BlogVisualEditor({
  blocks,
  setBlocks,
  mode,
  setMode,
}: {
  blocks: MarketingBlogBlock[];
  setBlocks: Dispatch<SetStateAction<MarketingBlogBlock[]>>;
  mode: EditorMode;
  setMode: (mode: EditorMode) => void;
}) {
  const insertId = useId();

  function updateAt(index: number, next: MarketingBlogBlock) {
    setBlocks((prev) => prev.map((block, i) => (i === index ? next : block)));
  }

  function insert(type: BlockType) {
    setBlocks((prev) => [...prev, emptyBlock(type)]);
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

  const textValue = JSON.stringify(blocks, null, 2);

  return (
    <div className="overflow-hidden rounded-[1.35rem] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_18px_50px_-28px_rgba(2,40,87,0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[linear-gradient(180deg,#fbfcfe_0%,#f4f7fb_100%)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <ToolButton label="Image" onClick={() => insert('image')} title="Add image" />
          <ToolButton label="YouTube" onClick={() => insert('youtube')} />
          <span className="hidden text-xs text-[var(--color-muted)] sm:inline">
            {blocks.length} block{blocks.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="inline-flex overflow-hidden rounded-full border border-[var(--color-border)] bg-white p-0.5 shadow-sm">
          {(['visual', 'text'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                mode === item
                  ? 'bg-[var(--color-ink)] text-white'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {mode === 'visual' ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--color-border)] bg-[#f8fafc] px-4 py-2.5">
            <label htmlFor={insertId} className="sr-only">
              Insert block
            </label>
            <select
              id={insertId}
              className="h-8 rounded-lg border border-[var(--color-border)] bg-white px-2.5 text-xs font-semibold text-[var(--color-ink)] shadow-sm"
              defaultValue=""
              onChange={(e) => {
                const value = e.target.value as BlockType | '';
                if (!value) return;
                insert(value);
                e.target.value = '';
              }}
            >
              <option value="">Insert block…</option>
              <option value="paragraph">Paragraph</option>
              <option value="heading">Heading</option>
              <option value="bullets">Bulleted list</option>
              <option value="numbered">Numbered list</option>
              <option value="quote">Quote</option>
              <option value="tip">Tip</option>
              <option value="flow">Steps</option>
              <option value="image">Image</option>
              <option value="youtube">YouTube</option>
            </select>
            <div className="mx-1 hidden h-5 w-px bg-[var(--color-border)] sm:block" />
            <ToolButton label="H2" onClick={() => insert('heading')} title="Heading" />
            <ToolButton label="List" onClick={() => insert('bullets')} />
            <ToolButton label="1–2–3" onClick={() => insert('numbered')} />
            <ToolButton label="Quote" onClick={() => insert('quote')} />
            <ToolButton label="Tip" onClick={() => insert('tip')} />
            <ToolButton label="Steps" onClick={() => insert('flow')} />
          </div>

          <div className="min-h-[460px] space-y-2 bg-[radial-gradient(circle_at_top,rgba(1,86,182,0.04),transparent_42%),linear-gradient(180deg,#ffffff_0%,#fbfcfe_100%)] px-4 py-6 sm:px-8">
            {blocks.length === 0 ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--color-border)] bg-white/70 px-6 text-center">
                <p className="font-display text-xl text-[var(--color-ink)]">Start the article</p>
                <p className="mt-2 max-w-sm text-sm text-[var(--color-muted)]">
                  Add a heading or paragraph from the toolbar. The page will read like a real blog
                  draft as you write.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <ToolButton label="Add heading" onClick={() => insert('heading')} />
                  <ToolButton label="Add paragraph" onClick={() => insert('paragraph')} />
                </div>
              </div>
            ) : null}

            {blocks.map((block, index) => (
              <BlockChrome
                key={`${block.type}-${index}`}
                label={
                  block.type === 'heading'
                    ? `Heading H${block.level}`
                    : block.type.replace(/^\w/, (c) => c.toUpperCase())
                }
                canUp={index > 0}
                canDown={index < blocks.length - 1}
                onUp={() => move(index, -1)}
                onDown={() => move(index, 1)}
                onRemove={() => setBlocks((prev) => prev.filter((_, i) => i !== index))}
              >
                {block.type === 'heading' ? (
                  <div className="space-y-2">
                    <select
                      className="rounded-lg border border-[var(--color-border)] bg-white px-2 py-1 text-xs font-semibold"
                      value={block.level}
                      onChange={(e) =>
                        updateAt(index, {
                          ...block,
                          level: Number(e.target.value) === 3 ? 3 : 2,
                        })
                      }
                    >
                      <option value={2}>Heading 2</option>
                      <option value={3}>Heading 3</option>
                    </select>
                    <input
                      className={`${fieldClass} font-display font-semibold tracking-tight ${
                        block.level === 3 ? 'text-xl' : 'text-[1.75rem]'
                      }`}
                      value={block.text}
                      placeholder="Section heading"
                      onChange={(e) => updateAt(index, { ...block, text: e.target.value })}
                    />
                  </div>
                ) : null}

                {block.type === 'paragraph' ? (
                  <textarea
                    className={`${fieldClass} min-h-[88px]`}
                    value={block.text}
                    placeholder="Write the next paragraph…"
                    onChange={(e) => updateAt(index, { ...block, text: e.target.value })}
                  />
                ) : null}

                {block.type === 'tip' ? (
                  <div className="rounded-2xl border border-[color-mix(in_srgb,var(--color-accent)_28%,white)] bg-[color-mix(in_srgb,var(--color-accent)_8%,white)] p-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">
                      Tip
                    </p>
                    <textarea
                      className={`${fieldClass} min-h-[72px]`}
                      value={block.text}
                      placeholder="A practical tip merchants can use today…"
                      onChange={(e) => updateAt(index, { ...block, text: e.target.value })}
                    />
                  </div>
                ) : null}

                {block.type === 'quote' ? (
                  <div className="border-l-[3px] border-[var(--color-accent)] pl-4">
                    <textarea
                      className={`${fieldClass} min-h-[72px] italic`}
                      value={block.text}
                      placeholder="Pull quote…"
                      onChange={(e) => updateAt(index, { ...block, text: e.target.value })}
                    />
                    <input
                      className={`${fieldClass} mt-2 text-sm text-[var(--color-muted)]`}
                      value={block.cite ?? ''}
                      placeholder="Attribution (optional)"
                      onChange={(e) =>
                        updateAt(index, { ...block, cite: e.target.value || undefined })
                      }
                    />
                  </div>
                ) : null}

                {block.type === 'bullets' || block.type === 'numbered' || block.type === 'flow' ? (
                  <textarea
                    className={`${fieldClass} min-h-[110px] text-[14px] leading-6`}
                    value={block.items.join('\n')}
                    placeholder="One item per line"
                    onChange={(e) =>
                      updateAt(index, {
                        ...block,
                        items: e.target.value.split('\n'),
                      })
                    }
                  />
                ) : null}

                {block.type === 'image' ? (
                  <div className="space-y-2 rounded-2xl border border-dashed border-[var(--color-border)] bg-white/80 p-4">
                    <input
                      className={`${fieldClass} text-sm`}
                      value={block.url}
                      placeholder="Image URL"
                      onChange={(e) => updateAt(index, { ...block, url: e.target.value })}
                    />
                    <input
                      className={`${fieldClass} text-sm`}
                      value={block.alt}
                      placeholder="Alt text"
                      onChange={(e) => updateAt(index, { ...block, alt: e.target.value })}
                    />
                    <input
                      className={`${fieldClass} text-sm text-[var(--color-muted)]`}
                      value={block.caption ?? ''}
                      placeholder="Caption (optional)"
                      onChange={(e) =>
                        updateAt(index, { ...block, caption: e.target.value || undefined })
                      }
                    />
                  </div>
                ) : null}

                {block.type === 'youtube' ? (
                  <input
                    className={`${fieldClass} rounded-2xl border border-dashed border-[var(--color-border)] bg-white/80 p-4 text-sm`}
                    value={block.url}
                    placeholder="YouTube URL"
                    onChange={(e) => updateAt(index, { ...block, url: e.target.value })}
                  />
                ) : null}
              </BlockChrome>
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-3 bg-[#07111f] p-4">
          <textarea
            className="min-h-[460px] w-full rounded-2xl border border-white/10 bg-[#0b1628] p-4 font-mono text-xs leading-5 text-[#d7e3f4] outline-none"
            value={textValue}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value) as MarketingBlogBlock[];
                if (Array.isArray(parsed)) setBlocks(parsed);
              } catch {
                // Ignore until JSON is valid.
              }
            }}
            spellCheck={false}
          />
          <p className="px-1 text-xs text-white/45">
            Text mode edits block JSON directly. Invalid JSON is ignored until it parses.
          </p>
        </div>
      )}
    </div>
  );
}
