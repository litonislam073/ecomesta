import type { MarketingBlogBlock, MarketingBlogSection } from '@ecomesta/types';
import type { ContentSection } from './types.js';

/** Convert legacy section objects into ordered blocks. */
export function sectionsToBlocks(
  sections: Array<MarketingBlogSection | ContentSection>,
): MarketingBlogBlock[] {
  const blocks: MarketingBlogBlock[] = [];
  for (const section of sections) {
    const heading = section.heading?.trim();
    if (heading) {
      blocks.push({ type: 'heading', level: 2, text: heading });
    }
    for (const paragraph of section.paragraphs ?? []) {
      const text = paragraph.trim();
      if (text) blocks.push({ type: 'paragraph', text });
    }
    if (section.bullets?.length) {
      const items = section.bullets.map((item) => item.trim()).filter(Boolean);
      if (items.length) blocks.push({ type: 'bullets', items });
    }
    if (section.flow?.length) {
      const items = section.flow.map((item) => item.trim()).filter(Boolean);
      if (items.length) blocks.push({ type: 'flow', items });
    }
  }
  return blocks;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isLegacySection(value: unknown): value is MarketingBlogSection {
  return isRecord(value) && typeof value.heading === 'string' && !('type' in value);
}

function isBlock(value: unknown): value is MarketingBlogBlock {
  if (!isRecord(value) || typeof value.type !== 'string') return false;
  return [
    'paragraph',
    'heading',
    'bullets',
    'numbered',
    'quote',
    'tip',
    'image',
    'youtube',
    'flow',
  ].includes(value.type);
}

/** Accept either legacy sections or already-migrated blocks. */
export function coerceBlogBlocks(value: unknown): MarketingBlogBlock[] {
  if (!Array.isArray(value) || value.length === 0) return [];
  if (value.every(isLegacySection)) {
    return sectionsToBlocks(value as MarketingBlogSection[]);
  }
  const blocks: MarketingBlogBlock[] = [];
  for (const entry of value) {
    if (!isBlock(entry)) continue;
    const row = entry as Record<string, unknown>;
    switch (row.type) {
      case 'paragraph':
      case 'tip': {
        const text = String(row.text ?? '').trim();
        if (text) blocks.push({ type: row.type, text });
        break;
      }
      case 'heading': {
        const text = String(row.text ?? '').trim();
        const level = row.level === 3 ? 3 : 2;
        if (text) blocks.push({ type: 'heading', level, text });
        break;
      }
      case 'bullets':
      case 'numbered':
      case 'flow': {
        const items = Array.isArray(row.items)
          ? row.items.map(String).map((item) => item.trim()).filter(Boolean)
          : [];
        if (items.length) blocks.push({ type: row.type, items });
        break;
      }
      case 'quote': {
        const text = String(row.text ?? '').trim();
        const cite = String(row.cite ?? '').trim();
        if (text) blocks.push(cite ? { type: 'quote', text, cite } : { type: 'quote', text });
        break;
      }
      case 'image': {
        const url = String(row.url ?? '').trim();
        const alt = String(row.alt ?? '').trim();
        const caption = String(row.caption ?? '').trim();
        if (url && alt) {
          blocks.push(caption ? { type: 'image', url, alt, caption } : { type: 'image', url, alt });
        }
        break;
      }
      case 'youtube': {
        const url = String(row.url ?? '').trim();
        if (url) blocks.push({ type: 'youtube', url });
        break;
      }
      default:
        break;
    }
  }
  return blocks;
}

/** Flatten blocks to plain text for AI knowledge / search. */
export function flattenBlogBlocks(blocks: MarketingBlogBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph':
        case 'heading':
        case 'tip':
          return block.text;
        case 'quote':
          return block.cite ? `${block.text} — ${block.cite}` : block.text;
        case 'bullets':
        case 'numbered':
        case 'flow':
          return block.items.map((item, index) =>
            block.type === 'bullets' ? `- ${item}` : `${index + 1}. ${item}`,
          ).join('\n');
        case 'image':
          return [block.alt, block.caption].filter(Boolean).join(' — ');
        case 'youtube':
          return '';
        default:
          return '';
      }
    })
    .filter((part) => part.trim().length > 0)
    .join('\n');
}
