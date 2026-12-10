import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  MarketingBlogPostStatus,
  Prisma,
  type MarketingBlogPost as PrismaBlogPost,
} from '@prisma/client';
import type { Request } from 'express';
import type {
  MarketingBlogBlock,
  MarketingBlogPost,
  MarketingBlogRelatedLink,
} from '@ecomesta/types';
import { coerceBlogBlocks } from '@ecomesta/utils/marketing-content';
import {
  normalizePagination,
  pageMeta,
} from '../../common/utils/catalog.util';
import { AuditService } from '../audit/audit.service';
import { AuthorizationService } from '../authorization/authorization.service';
import { AiProviderError, OpenAiChatClient } from '../ai-support/openai.client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  BlogBlockDto,
  ListAdminBlogPostsQueryDto,
  UpdateMarketingBlogPostDto,
  UpsertMarketingBlogPostDto,
} from './dto/marketing-blog.dto';

function asRelated(value: unknown): MarketingBlogRelatedLink[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      return { href: String(row.href ?? ''), label: String(row.label ?? '') };
    })
    .filter((item) => item.href && item.label);
}

function asTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(String).map((tag) => tag.trim()).filter(Boolean).slice(0, 8);
}

function isoDate(value: Date | null | undefined): string | null {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

export function englishSourceHash(input: {
  title: string;
  description: string;
  intro: string;
  sections: unknown;
  related: unknown;
}): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        title: input.title,
        description: input.description,
        intro: input.intro,
        sections: input.sections,
        related: input.related,
      }),
    )
    .digest('hex');
}

function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class MarketingBlogService {
  private readonly logger = new Logger(MarketingBlogService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
    private readonly audit: AuditService,
    private readonly openAi: OpenAiChatClient,
  ) {}

  toDto(
    post: PrismaBlogPost,
    locale: 'en' | 'bn' = 'en',
    translated = false,
  ): MarketingBlogPost {
    const useBn =
      locale === 'bn' &&
      Boolean(post.bnTitle && post.bnDescription && post.bnIntro && post.bnSections);
    const blocks = coerceBlogBlocks(useBn ? post.bnSections : post.sections);
    return {
      id: post.id,
      slug: post.slug,
      status: post.status,
      category: post.category,
      readingMinutes: post.readingMinutes,
      title: useBn ? (post.bnTitle as string) : post.title,
      description: useBn ? (post.bnDescription as string) : post.description,
      intro: useBn ? (post.bnIntro as string) : post.intro,
      blocks,
      related: asRelated(useBn && post.bnRelated ? post.bnRelated : post.related),
      authorName: post.authorName || 'Ecomesta Team',
      tags: asTags(post.tags),
      coverImageUrl: post.coverImageUrl,
      publishedTime: isoDate(post.publishedAt),
      modifiedTime:
        isoDate(post.modifiedAt) ?? isoDate(post.updatedAt) ?? new Date().toISOString().slice(0, 10),
      locale: useBn ? 'bn' : 'en',
      translated: useBn ? translated || Boolean(post.bnTranslatedAt) : false,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
    };
  }

  async listAdmin(actingUserId: string, query: ListAdminBlogPostsQueryDto) {
    await this.authorization.assertSuperAdmin(actingUserId);
    const { page, limit, skip } = normalizePagination(query);
    const where: Prisma.MarketingBlogPostWhereInput = {};
    if (query.status) where.status = query.status;
    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }
    const [items, total] = await this.prisma.$transaction([
      this.prisma.marketingBlogPost.findMany({
        where,
        orderBy: [{ modifiedAt: 'desc' }, { updatedAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.marketingBlogPost.count({ where }),
    ]);
    return {
      success: true as const,
      data: {
        items: items.map((item) => this.toDto(item)),
        meta: pageMeta(total, page, limit),
      },
    };
  }

  async getAdmin(actingUserId: string, id: string) {
    await this.authorization.assertSuperAdmin(actingUserId);
    const post = await this.requirePost(id);
    return { success: true as const, data: this.toDto(post) };
  }

  async create(actingUserId: string, dto: UpsertMarketingBlogPostDto, req?: Request) {
    await this.authorization.assertSuperAdmin(actingUserId);
    const slug = normalizeSlug(dto.slug);
    if (!slug) throw new BadRequestException('slug is required');
    const blocks = this.normalizeBlocks(dto.blocks);
    const related = this.normalizeRelated(dto.related ?? []);
    const tags = this.normalizeTags(dto.tags ?? []);
    try {
      const post = await this.prisma.marketingBlogPost.create({
        data: {
          slug,
          category: dto.category,
          readingMinutes: dto.readingMinutes,
          title: dto.title.trim(),
          description: dto.description.trim(),
          intro: dto.intro.trim(),
          sections: blocks as unknown as Prisma.InputJsonValue,
          related: related as unknown as Prisma.InputJsonValue,
          authorName: (dto.authorName?.trim() || 'Ecomesta Team').slice(0, 120),
          tags: tags as unknown as Prisma.InputJsonValue,
          coverImageUrl: dto.coverImageUrl?.trim() || null,
          modifiedAt: new Date(),
          status: MarketingBlogPostStatus.DRAFT,
        },
      });
      await this.audit.log({
        userId: actingUserId,
        action: 'MARKETING_BLOG_CREATED',
        entityType: 'MarketingBlogPost',
        entityId: post.id,
        metadata: { slug: post.slug },
        req,
      });
      return { success: true as const, data: this.toDto(post) };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('A post with this slug already exists');
      }
      throw err;
    }
  }

  async update(
    actingUserId: string,
    id: string,
    dto: UpdateMarketingBlogPostDto,
    req?: Request,
  ) {
    await this.authorization.assertSuperAdmin(actingUserId);
    const existing = await this.requirePost(id);
    const data: Prisma.MarketingBlogPostUpdateInput = {
      modifiedAt: new Date(),
      bnTitle: null,
      bnDescription: null,
      bnIntro: null,
      bnSections: Prisma.DbNull,
      bnRelated: Prisma.DbNull,
      bnTranslatedAt: null,
      bnSourceHash: null,
    };
    if (dto.slug !== undefined) {
      const slug = normalizeSlug(dto.slug);
      if (!slug) throw new BadRequestException('slug is required');
      data.slug = slug;
    }
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.readingMinutes !== undefined) data.readingMinutes = dto.readingMinutes;
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.intro !== undefined) data.intro = dto.intro.trim();
    if (dto.blocks !== undefined) {
      data.sections = this.normalizeBlocks(dto.blocks) as unknown as Prisma.InputJsonValue;
    }
    if (dto.related !== undefined) {
      data.related = this.normalizeRelated(dto.related) as unknown as Prisma.InputJsonValue;
    }
    if (dto.authorName !== undefined) {
      data.authorName = (dto.authorName.trim() || 'Ecomesta Team').slice(0, 120);
    }
    if (dto.tags !== undefined) {
      data.tags = this.normalizeTags(dto.tags) as unknown as Prisma.InputJsonValue;
    }
    if (dto.coverImageUrl !== undefined) {
      data.coverImageUrl = dto.coverImageUrl?.trim() || null;
    }
    try {
      const post = await this.prisma.marketingBlogPost.update({ where: { id: existing.id }, data });
      await this.audit.log({
        userId: actingUserId,
        action: 'MARKETING_BLOG_UPDATED',
        entityType: 'MarketingBlogPost',
        entityId: post.id,
        metadata: { slug: post.slug },
        req,
      });
      return { success: true as const, data: this.toDto(post) };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('A post with this slug already exists');
      }
      throw err;
    }
  }

  async publish(actingUserId: string, id: string, req?: Request) {
    await this.authorization.assertSuperAdmin(actingUserId);
    const existing = await this.requirePost(id);
    const today = new Date();
    const post = await this.prisma.marketingBlogPost.update({
      where: { id: existing.id },
      data: {
        status: MarketingBlogPostStatus.PUBLISHED,
        publishedAt: existing.publishedAt ?? today,
        modifiedAt: today,
      },
    });
    await this.audit.log({
      userId: actingUserId,
      action: 'MARKETING_BLOG_PUBLISHED',
      entityType: 'MarketingBlogPost',
      entityId: post.id,
      metadata: { slug: post.slug },
      req,
    });
    return { success: true as const, data: this.toDto(post) };
  }

  async unpublish(actingUserId: string, id: string, req?: Request) {
    await this.authorization.assertSuperAdmin(actingUserId);
    const existing = await this.requirePost(id);
    const post = await this.prisma.marketingBlogPost.update({
      where: { id: existing.id },
      data: {
        status: MarketingBlogPostStatus.DRAFT,
        modifiedAt: new Date(),
      },
    });
    await this.audit.log({
      userId: actingUserId,
      action: 'MARKETING_BLOG_UNPUBLISHED',
      entityType: 'MarketingBlogPost',
      entityId: post.id,
      metadata: { slug: post.slug },
      req,
    });
    return { success: true as const, data: this.toDto(post) };
  }

  async listPublic(locale: 'en' | 'bn' = 'en') {
    const items = await this.prisma.marketingBlogPost.findMany({
      where: { status: MarketingBlogPostStatus.PUBLISHED },
      orderBy: [{ publishedAt: 'desc' }, { modifiedAt: 'desc' }],
    });
    const mapped: MarketingBlogPost[] = [];
    for (const item of items) {
      mapped.push(await this.withLocale(item, locale));
    }
    return { success: true as const, data: { items: mapped } };
  }

  async getPublicBySlug(slug: string, locale: 'en' | 'bn' = 'en') {
    const post = await this.prisma.marketingBlogPost.findFirst({
      where: { slug: slug.trim().toLowerCase(), status: MarketingBlogPostStatus.PUBLISHED },
    });
    if (!post) throw new NotFoundException('Blog post not found');
    return { success: true as const, data: await this.withLocale(post, locale) };
  }

  async listPublishedEnglish() {
    return this.prisma.marketingBlogPost.findMany({
      where: { status: MarketingBlogPostStatus.PUBLISHED },
      orderBy: [{ publishedAt: 'desc' }, { modifiedAt: 'desc' }],
    });
  }

  private async withLocale(post: PrismaBlogPost, locale: 'en' | 'bn'): Promise<MarketingBlogPost> {
    if (locale !== 'bn') return this.toDto(post, 'en');
    const hash = englishSourceHash({
      title: post.title,
      description: post.description,
      intro: post.intro,
      sections: post.sections,
      related: post.related,
    });
    const cacheFresh =
      post.bnSourceHash === hash &&
      post.bnTitle &&
      post.bnDescription &&
      post.bnIntro &&
      post.bnSections;
    if (cacheFresh) return this.toDto(post, 'bn', true);

    const translated = await this.translateToBangla(post);
    if (!translated) return this.toDto(post, 'en');

    const updated = await this.prisma.marketingBlogPost.update({
      where: { id: post.id },
      data: {
        bnTitle: translated.title,
        bnDescription: translated.description,
        bnIntro: translated.intro,
        bnSections: translated.blocks as unknown as Prisma.InputJsonValue,
        bnRelated: translated.related as unknown as Prisma.InputJsonValue,
        bnTranslatedAt: new Date(),
        bnSourceHash: hash,
      },
    });
    return this.toDto(updated, 'bn', true);
  }

  private async translateToBangla(post: PrismaBlogPost): Promise<{
    title: string;
    description: string;
    intro: string;
    blocks: MarketingBlogBlock[];
    related: MarketingBlogRelatedLink[];
  } | null> {
    if (!this.openAi.isConfigured()) {
      this.logger.warn('OPENAI_API_KEY missing; serving English for Bangla blog request');
      return null;
    }
    const payload = {
      title: post.title,
      description: post.description,
      intro: post.intro,
      blocks: coerceBlogBlocks(post.sections),
      related: asRelated(post.related),
    };
    try {
      const result = await this.openAi.complete(
        {
          messages: [
            {
              role: 'system',
              content:
                'You translate Ecomesta marketing blog posts from English to Bangla (bn-BD). Return ONLY valid JSON with keys title, description, intro, blocks, related. Keep each block type/level/url unchanged. Translate text, items, caption, cite, alt. Keep related.href unchanged; translate related.label. Do not add commentary.',
            },
            { role: 'user', content: JSON.stringify(payload) },
          ],
          maxOutputTokens: 4500,
        },
        Date.now() + 45_000,
      );
      const raw = result.message.content?.trim();
      if (!raw) return null;
      const jsonStart = raw.indexOf('{');
      const jsonEnd = raw.lastIndexOf('}');
      if (jsonStart < 0 || jsonEnd <= jsonStart) return null;
      const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as Record<string, unknown>;
      const title = String(parsed.title ?? '').trim();
      const description = String(parsed.description ?? '').trim();
      const intro = String(parsed.intro ?? '').trim();
      if (!title || !description || !intro) return null;
      const blocks = this.mergeTranslatedBlocks(payload.blocks, coerceBlogBlocks(parsed.blocks));
      return {
        title: title.slice(0, 160),
        description: description.slice(0, 320),
        intro,
        blocks,
        related: asRelated(parsed.related).map((item, index) => ({
          href: payload.related[index]?.href ?? item.href,
          label: item.label || payload.related[index]?.label || item.href,
        })),
      };
    } catch (err) {
      const kind = err instanceof AiProviderError ? err.kind : 'unknown';
      this.logger.warn(`Bangla blog translation failed (${kind}); serving English`);
      return null;
    }
  }

  /** Preserve EN urls/types/levels when the model drifts. */
  private mergeTranslatedBlocks(
    source: MarketingBlogBlock[],
    translated: MarketingBlogBlock[],
  ): MarketingBlogBlock[] {
    return source.map((block, index) => {
      const next = translated[index];
      if (!next || next.type !== block.type) return block;
      switch (block.type) {
        case 'paragraph':
        case 'tip':
          return { type: block.type, text: next.type === block.type ? next.text || block.text : block.text };
        case 'heading':
          return {
            type: 'heading',
            level: block.level,
            text: next.type === 'heading' ? next.text || block.text : block.text,
          };
        case 'bullets':
        case 'numbered':
        case 'flow':
          return {
            type: block.type,
            items:
              next.type === block.type && next.items.length ? next.items : block.items,
          };
        case 'quote':
          return {
            type: 'quote',
            text: next.type === 'quote' ? next.text || block.text : block.text,
            ...(block.cite || (next.type === 'quote' && next.cite)
              ? { cite: next.type === 'quote' ? next.cite || block.cite : block.cite }
              : {}),
          };
        case 'image':
          return {
            type: 'image',
            url: block.url,
            alt: next.type === 'image' ? next.alt || block.alt : block.alt,
            ...(block.caption || (next.type === 'image' && next.caption)
              ? { caption: next.type === 'image' ? next.caption || block.caption : block.caption }
              : {}),
          };
        case 'youtube':
          return { type: 'youtube', url: block.url };
        default:
          return block;
      }
    });
  }

  private normalizeBlocks(blocks: BlogBlockDto[]): MarketingBlogBlock[] {
    const normalized = coerceBlogBlocks(blocks);
    if (!normalized.length) {
      throw new BadRequestException('At least one content block is required');
    }
    return normalized;
  }

  private normalizeRelated(related: MarketingBlogRelatedLink[]): MarketingBlogRelatedLink[] {
    return related
      .map((item) => ({ href: item.href.trim(), label: item.label.trim() }))
      .filter((item) => item.href && item.label);
  }

  private normalizeTags(tags: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of tags) {
      const tag = raw.trim().replace(/\s+/g, ' ');
      if (!tag) continue;
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(tag.slice(0, 40));
      if (out.length >= 8) break;
    }
    return out;
  }

  private async requirePost(id: string) {
    const post = await this.prisma.marketingBlogPost.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Blog post not found');
    return post;
  }
}
