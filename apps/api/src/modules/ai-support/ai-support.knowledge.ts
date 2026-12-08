import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { MarketingBlogPostStatus } from '@prisma/client';
import {
  ALL_FAQS,
  BLOG_POSTS,
  FEATURE_PAGES,
  PAYMENT_PAGES,
  SHIPPING_PAGES,
  SOLUTION_PAGES,
  blogPosts,
  coerceBlogBlocks,
  contentPath,
  faqGroups,
  flattenBlogBlocks,
  pagesForHub,
  sectionsToBlocks,
  type ContentPage,
  type ContentSection,
} from '@ecomesta/utils/marketing-content';
import { BILLING_CYCLES, PAYMENT_GRACE_DAYS } from '@ecomesta/utils';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_PLANS } from '../billing/plan-defaults';

/** One retrievable piece of Ecomesta knowledge. */
export interface KnowledgeChunk {
  id: string;
  title: string;
  /** Public page the visitor can open for more detail. */
  path: string;
  text: string;
}

/**
 * Facts the website pages do not state (or state per page) but the platform
 * enforces in code. Kept short and derived from the same constants the API uses.
 */
function platformFacts(): KnowledgeChunk[] {
  const cycles = BILLING_CYCLES.map((cycle) =>
    cycle.discountPercent > 0 ? `${cycle.label} (${cycle.discountPercent}% off)` : cycle.label,
  ).join(', ');
  return [
    {
      id: 'fact-trial-billing',
      title: 'Signing up, free trial, billing periods and payment due dates',
      path: '/pricing',
      text: [
        'A new merchant creates an account, enters the store name and web address, chooses a plan and billing period, and in the last step of sign-up either pays for it with bKash, Nagad, Rocket or Upay or — when the chosen plan has a free trial — starts the free trial.',
        'Which plans have a free trial, and for how many days (for example 7 or 30), is set by Ecomesta and shown on the pricing page and at sign-up. A trial store goes live right away; the merchant can pay any time during the trial from Plan & billing and the paid period starts when the trial ends. Each person gets one free trial, for their first store.',
        'With a paid sign-up the store is created right away but stays offline for customers until the Ecomesta team confirms the payment, usually within a few hours; meanwhile the merchant can already add products. If the payment cannot be confirmed, the merchant can pay again from Plan & billing.',
        `Billing periods: ${cycles}.`,
        `When a free trial or a paid period ends, payment is due with a ${PAYMENT_GRACE_DAYS}-day grace period; the store keeps working during the grace period. If payment is not made by then, the store is paused until payment is completed. Products, orders and settings are kept.`,
        'A plan change or upgrade takes effect once the payment for the new plan is confirmed.',
      ].join(' '),
    },
    {
      id: 'fact-subscription-payment',
      title: 'How merchants pay for their Ecomesta plan',
      path: '/pricing',
      text: 'Merchants pay their Ecomesta subscription from Plan & billing in the merchant dashboard by sending the plan price with bKash, Nagad, Rocket or Upay (Send Money) to the Ecomesta number shown there, then entering their own number and the transaction ID. The Ecomesta team checks each payment manually, usually within a few hours, and emails the merchant when the plan is active. This is only for paying Ecomesta itself — it is not a bKash or Nagad integration for a merchant’s customers. When Ecomesta runs an offer, the merchant can enter its coupon code on the payment step ("Have a coupon code?") at sign-up or in Plan & billing; the lower amount is shown before paying, and that is the amount to send. A coupon may be limited to some plans, billing periods or dates, and usually works once per business.',
    },
    {
      id: 'fact-plan-features',
      title: 'What each plan includes',
      path: '/pricing',
      text: `${DEFAULT_PLANS.map((plan) => `${plan.name}: ${plan.features.join(', ')}.`).join(' ')} Courier booking with Steadfast, Pathao, RedX, Paperfly and eCourier is available on every plan. Live prices come from the pricing tool.`,
    },
    {
      id: 'fact-store-checkout',
      title: 'How shoppers check out and track orders',
      path: '/features/online-store',
      text: 'Shoppers check out as guests without an account. They enter their name, a phone number (required) and optionally an email, then choose their district and thana/upazila and write their full address. Payment options a store can offer: Cash on Delivery, bank transfer or other offline payment, SSLCommerz (Growth and Business plans) and Stripe (Business plan). Customers track an order with the order reference and the phone number or email used at checkout.',
    },
  ];
}

function sectionText(section: ContentSection): string {
  return [
    ...(section.paragraphs ?? []),
    ...(section.bullets ?? []).map((item) => `- ${item}`),
    ...(section.flow ?? []).map((step, index) => `${index + 1}. ${step}`),
  ].join('\n');
}

function pageChunks(page: ContentPage, idPrefix = ''): KnowledgeChunk[] {
  const path = contentPath(page);
  const prefix = idPrefix ? `${idPrefix}-` : '';
  const chunks: KnowledgeChunk[] = [
    {
      id: `${prefix}${page.hub}-${page.slug}`,
      title: page.name,
      path,
      text: [page.h1, page.intro, ...page.highlights.map((item) => `- ${item}`)].join('\n'),
    },
    ...page.sections.map((section, index) => ({
      id: `${prefix}${page.hub}-${page.slug}-${index}`,
      title: `${page.name}: ${section.heading}`,
      path,
      text: sectionText(section),
    })),
  ];
  for (const [index, faq] of (page.faqs ?? []).entries()) {
    chunks.push({
      id: `${prefix}${page.hub}-${page.slug}-faq-${index}`,
      title: faq.question,
      path,
      text: faq.answer,
    });
  }
  return chunks;
}

/** Multi-word Bangla / Banglish intents → English retrieval terms. */
const PHRASE_EXPANSIONS: { match: RegExp; expand: string }[] = [
  { match: /স্টোর\s*খুল|দোকান\s*খুল|সাইন\s*আপ|অ্যাকাউন্ট\s*খুল|dokan\s*khul|store\s*khul/i, expand: 'sign up store trial register' },
  { match: /ডোমেইন\s*যুক্ত|কাস্টম\s*ডোমেইন|নিজের\s*ডোমেইন|domain\s*jugto|custom\s*domain/i, expand: 'custom domain DNS connect' },
  { match: /প্ল্যান\s*দাম|কত\s*টাকা|দাম\s*কত|plan\s*er\s*dam|dam\s*koto/i, expand: 'pricing plan price' },
  { match: /পেমেন্ট\s*নিশ্চিত|ট্রানজেকশন|payment\s*confirm|transaction/i, expand: 'subscription payment Plan billing' },
  { match: /কুরিয়ার|পার্সেল\s*বুক|courier|parcel\s*book/i, expand: 'courier Steadfast Pathao shipping' },
  { match: /থিম\s*কাস্টম|থিম\s*এডিট|theme\s*custom|theme\s*edit/i, expand: 'theme editor customize' },
  { match: /ল্যান্ডিং\s*পেজ|landing\s*page/i, expand: 'landing pages Marketing' },
  { match: /ফ্রি\s*ট্রায়াল|free\s*trial|ট্রায়াল/i, expand: 'free trial sign up' },
  { match: /অর্ডার\s*ট্র্যাক|track\s*order|ট্র্যাকিং/i, expand: 'track order phone reference' },
];

function expandQuery(query: string): string {
  const extras: string[] = [];
  for (const { match, expand } of PHRASE_EXPANSIONS) {
    if (match.test(query)) extras.push(expand);
  }
  return extras.length ? `${query} ${extras.join(' ')}` : query;
}

/** Bangla / Banglish words mapped to the English terms the content uses. */
const SYNONYMS: Record<string, string[]> = {
  pricing: ['price', 'pricing', 'plan', 'plans', 'cost', 'starter', 'growth', 'business'],
  dam: ['price', 'pricing', 'plan'],
  daam: ['price', 'pricing', 'plan'],
  koto: ['price', 'pricing'],
  taka: ['price', 'pricing', 'bdt'],
  দাম: ['price', 'pricing', 'plan'],
  মূল্য: ['price', 'pricing'],
  টাকা: ['price', 'pricing', 'bdt'],
  প্ল্যান: ['plan', 'pricing'],
  free: ['trial', 'free'],
  ফ্রি: ['trial', 'free'],
  dokan: ['store', 'online'],
  দোকান: ['store', 'online'],
  স্টোর: ['store'],
  shop: ['store'],
  ডোমেইন: ['domain'],
  প্রোডাক্ট: ['product', 'products'],
  পণ্য: ['product', 'products'],
  ডেলিভারি: ['delivery', 'shipping'],
  courier: ['courier', 'shipping', 'delivery'],
  কুরিয়ার: ['courier', 'shipping'],
  delivery: ['delivery', 'shipping'],
  পেমেন্ট: ['payment', 'payments'],
  bkash: ['bkash', 'payment', 'sslcommerz'],
  বিকাশ: ['bkash', 'payment', 'sslcommerz'],
  nagad: ['nagad', 'payment', 'sslcommerz'],
  নগদ: ['nagad', 'payment', 'sslcommerz'],
  অর্ডার: ['order', 'orders'],
  track: ['tracking', 'track', 'order'],
  ট্র্যাক: ['tracking', 'track', 'order'],
  কুপন: ['coupon', 'coupons', 'discount'],
  discount: ['coupon', 'discount'],
  ছাড়: ['coupon', 'discount'],
  design: ['theme', 'themes', 'design'],
  ডিজাইন: ['theme', 'design'],
  stock: ['inventory', 'stock'],
  স্টক: ['inventory', 'stock'],
  কাস্টমার: ['customer', 'customers'],
  ক্রেতা: ['customer', 'customers'],
  cod: ['cash', 'delivery', 'cod'],
  steadfast: ['steadfast', 'courier', 'parcel'],
  স্টেডফাস্ট: ['steadfast', 'courier'],
  pathao: ['courier', 'pathao'],
  redx: ['courier', 'redx'],
  parcel: ['parcel', 'courier', 'steadfast'],
  pixel: ['pixel', 'facebook', 'tracking'],
  পিক্সেল: ['pixel', 'facebook', 'tracking'],
  facebook: ['facebook', 'pixel'],
  fb: ['facebook', 'pixel'],
  ফেসবুক: ['facebook', 'pixel'],
  analytics: ['analytics', 'google', 'tracking'],
  ga4: ['analytics', 'google', 'measurement'],
  gtm: ['tag', 'manager', 'google', 'container'],
  console: ['search', 'console', 'verification'],
  tracking: ['tracking', 'pixel', 'analytics'],
  theme: ['theme', 'themes', 'editor', 'customize'],
  thim: ['theme', 'themes'],
  থিম: ['theme', 'themes', 'editor'],
  shopease: ['shopease', 'premium', 'theme'],
  premium: ['premium', 'shopease', 'theme'],
  customize: ['customize', 'theme', 'editor'],
  section: ['sections', 'homepage', 'theme'],
  image: ['image', 'images', 'upload', 'gallery'],
  chobi: ['image', 'images', 'upload'],
  ছবি: ['image', 'images', 'upload'],
  photo: ['image', 'images', 'upload'],
  gallery: ['gallery', 'image', 'upload'],
  category: ['category', 'categories'],
  ক্যাটাগরি: ['category', 'categories'],
  landing: ['landing', 'pages'],
  trial: ['trial', 'free', 'sign'],
  খুলব: ['sign', 'store', 'create'],
  খুলতে: ['sign', 'store', 'create'],
  যুক্ত: ['connect', 'domain', 'add'],
  কিভাবে: ['how'],
  কীভাবে: ['how'],
  সাইন: ['sign', 'register'],
  অ্যাকাউন্ট: ['account', 'sign'],
  বিলিং: ['billing', 'payment', 'plan'],
  সাবস্ক্রিপশন: ['subscription', 'plan', 'billing'],
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'to', 'of', 'and', 'or', 'in', 'on', 'for', 'with', 'my', 'i', 'can', 'do', 'does',
  'how', 'what', 'it', 'be', 'you', 'your', 'me', 'we', 'ki', 'ami', 'amar', 'kivabe', 'korte', 'parbo', 'ache', 'er',
]);

function terms(text: string): string[] {
  const words = expandQuery(text).toLowerCase().match(/[a-z0-9]+|[ঀ-৿]+/g) ?? [];
  const expanded: string[] = [];
  for (const word of words) {
    if (STOP_WORDS.has(word)) continue;
    expanded.push(word);
    for (const synonym of SYNONYMS[word] ?? []) expanded.push(synonym);
  }
  return expanded;
}

function blogChunksFromPosts(
  posts: Array<{
    slug: string;
    title: string;
    blocks: ReturnType<typeof coerceBlogBlocks>;
  }>,
  idPrefix = 'blog',
): KnowledgeChunk[] {
  return posts.flatMap((post) => {
    const chunks: KnowledgeChunk[] = [];
    let currentTitle = post.title;
    let currentParts: string[] = [post.title];
    let partIndex = 0;

    const flush = () => {
      const text = currentParts.join('\n').trim();
      if (!text) return;
      chunks.push({
        id: `${idPrefix}-${post.slug}-${partIndex}`,
        title: currentTitle,
        path: `/blog/${post.slug}`,
        text,
      });
      partIndex += 1;
      currentParts = [];
    };

    for (const block of post.blocks) {
      if (block.type === 'heading') {
        flush();
        currentTitle = `${post.title}: ${block.text}`;
        currentParts = [block.text];
        continue;
      }
      const piece = flattenBlogBlocks([block]);
      if (piece) currentParts.push(piece);
    }
    flush();
    return chunks;
  });
}

/** Retrieval over the public website content plus the platform facts. */
@Injectable()
export class AiSupportKnowledge implements OnModuleInit {
  private readonly logger = new Logger(AiSupportKnowledge.name);
  chunks: KnowledgeChunk[];
  private index: { chunk: KnowledgeChunk; title: string; body: string }[];

  constructor(private readonly prisma?: PrismaService) {
    this.chunks = this.buildChunks(
      BLOG_POSTS.map((post) => ({
        slug: post.slug,
        title: post.title,
        blocks: sectionsToBlocks(post.sections),
      })),
      blogPosts('bn').map((post) => ({
        slug: post.slug,
        title: post.title,
        blocks: sectionsToBlocks(post.sections),
      })),
    );
    this.index = this.buildIndex(this.chunks);
  }

  async onModuleInit() {
    if (!this.prisma) return;
    try {
      const published = await this.prisma.marketingBlogPost.findMany({
        where: { status: MarketingBlogPostStatus.PUBLISHED },
        orderBy: [{ publishedAt: 'desc' }, { modifiedAt: 'desc' }],
      });
      if (!published.length) return;
      const enPosts = published.map((post) => ({
        slug: post.slug,
        title: post.title,
        blocks: coerceBlogBlocks(post.sections),
      }));
      const bnPosts = published
        .filter((post) => post.bnTitle && post.bnSections)
        .map((post) => ({
          slug: post.slug,
          title: post.bnTitle as string,
          blocks: coerceBlogBlocks(post.bnSections),
        }));
      this.chunks = this.buildChunks(enPosts, bnPosts);
      this.index = this.buildIndex(this.chunks);
      this.logger.log(`Loaded ${enPosts.length} published blog posts into AI knowledge`);
    } catch (err) {
      this.logger.warn(
        `Could not load marketing blog posts for AI knowledge; using static seed (${
          err instanceof Error ? err.message : 'unknown error'
        })`,
      );
    }
  }

  private buildChunks(
    enPosts: Array<{ slug: string; title: string; blocks: ReturnType<typeof coerceBlogBlocks> }>,
    bnPosts: Array<{ slug: string; title: string; blocks: ReturnType<typeof coerceBlogBlocks> }>,
  ): KnowledgeChunk[] {
    const pagesEn = [...FEATURE_PAGES, ...PAYMENT_PAGES, ...SHIPPING_PAGES, ...SOLUTION_PAGES];
    const pagesBn = (['features', 'payments', 'shipping', 'solutions'] as const).flatMap((hub) =>
      pagesForHub(hub, 'bn'),
    );
    const faqBn = faqGroups('bn').flatMap((group, groupIndex) =>
      group.items.map((faq, index) => ({
        id: `faq-bn-${groupIndex}-${index}`,
        title: faq.question,
        path: '/faq',
        text: faq.answer,
      })),
    );
    return [
      ...platformFacts(),
      ...pagesEn.flatMap((page) => pageChunks(page)),
      ...pagesBn.flatMap((page) => pageChunks(page, 'bn')),
      ...ALL_FAQS.map((faq, index) => ({
        id: `faq-${index}`,
        title: faq.question,
        path: '/faq',
        text: faq.answer,
      })),
      ...faqBn,
      ...blogChunksFromPosts(enPosts),
      ...blogChunksFromPosts(bnPosts, 'blog-bn'),
    ].filter((chunk) => chunk.text.trim().length > 0);
  }

  private buildIndex(chunks: KnowledgeChunk[]) {
    return chunks.map((chunk) => ({
      chunk,
      title: chunk.title.toLowerCase(),
      body: `${chunk.title}\n${chunk.text}`.toLowerCase(),
    }));
  }

  /** The `limit` most relevant chunks, within `maxChars` in total. */
  search(query: string, limit = 4, maxChars = 3500): KnowledgeChunk[] {
    const queryTerms = [...new Set(terms(query))];
    if (queryTerms.length === 0) return [];
    const documentFrequency = new Map<string, number>();
    for (const term of queryTerms) {
      documentFrequency.set(term, this.index.filter((entry) => entry.body.includes(term)).length);
    }
    const scored = this.index
      .map((entry) => {
        let score = 0;
        for (const term of queryTerms) {
          const df = documentFrequency.get(term) ?? 0;
          if (df === 0 || !entry.body.includes(term)) continue;
          const idf = Math.log(1 + this.index.length / df);
          score += idf * (entry.title.includes(term) ? 3 : 1);
        }
        if (entry.chunk.id.startsWith('fact-')) score *= 1.25;
        return { chunk: entry.chunk, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    const picked: KnowledgeChunk[] = [];
    let used = 0;
    for (const { chunk } of scored) {
      if (picked.length >= limit) break;
      const size = chunk.title.length + chunk.text.length;
      if (used + size > maxChars && picked.length > 0) continue;
      picked.push(chunk);
      used += size;
    }
    return picked;
  }
}
