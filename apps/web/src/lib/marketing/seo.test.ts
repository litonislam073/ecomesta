// @vitest-environment node
import type { Metadata } from 'next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const SITE = 'https://ecomesta.com';

type OpenGraphish = { url?: string; images?: unknown };

function titleOf(metadata: Metadata): string {
  const title = metadata.title as { absolute?: string } | string | undefined;
  return typeof title === 'string' ? title : (title?.absolute ?? '');
}

describe('marketing SEO', () => {
  const pages: { path: string; metadata: Metadata }[] = [];

  beforeAll(async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    vi.stubEnv('NEXT_PUBLIC_MERCHANT_URL', 'https://merchant.ecomesta.com');

    const staticPages: [string, () => Promise<{ metadata: Metadata }>][] = [
      ['/features', () => import('@/app/(site)/(marketing)/features/page')],
      ['/payments', () => import('@/app/(site)/(marketing)/payments/page')],
      ['/shipping', () => import('@/app/(site)/(marketing)/shipping/page')],
      ['/pricing', () => import('@/app/(site)/(marketing)/pricing/page')],
      ['/solutions', () => import('@/app/(site)/(marketing)/solutions/page')],
      ['/resources', () => import('@/app/(site)/(marketing)/resources/page')],
      ['/blog', () => import('@/app/(site)/(marketing)/blog/page')],
      ['/faq', () => import('@/app/(site)/(marketing)/faq/page')],
      ['/about', () => import('@/app/(site)/(marketing)/about/page')],
      ['/contact', () => import('@/app/(site)/(marketing)/contact/page')],
      ['/affiliate', () => import('@/app/(site)/(marketing)/affiliate/page')],
      ['/privacy-policy', () => import('@/app/(site)/(marketing)/privacy-policy/page')],
      ['/terms', () => import('@/app/(site)/(marketing)/terms/page')],
      ['/refund-policy', () => import('@/app/(site)/(marketing)/refund-policy/page')],
      ['/cookie-policy', () => import('@/app/(site)/(marketing)/cookie-policy/page')],
      ['/shopify-alternative-bangladesh', () => import('@/app/(site)/(marketing)/shopify-alternative-bangladesh/page')],
      ['/domains', () => import('@/app/(site)/(marketing)/domains/page')],
    ];
    for (const [path, load] of staticPages) {
      pages.push({ path, metadata: (await load()).metadata });
    }

    const { PLATFORM_HOME_METADATA } = await import('@/components/platform-home');
    pages.push({ path: '/', metadata: PLATFORM_HOME_METADATA });

    const { contentRoute } = await import('@/lib/marketing/content-route');
    const { pagesForHub, contentPath } = await import('@/lib/marketing/content');
    for (const hub of ['features', 'payments', 'shipping', 'solutions'] as const) {
      const route = contentRoute(hub);
      for (const page of pagesForHub(hub)) {
        pages.push({
          path: contentPath(page),
          metadata: route.generateMetadata({ params: { slug: page.slug } }),
        });
      }
    }

    const blogPost = await import('@/app/(site)/(marketing)/blog/[slug]/page');
    const { BLOG_POSTS } = await import('@/lib/marketing/content/blog');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const slugMatch = url.match(/\/public\/blog-posts\/([^?]+)/);
        if (slugMatch) {
          const slug = decodeURIComponent(slugMatch[1] ?? '');
          const post = BLOG_POSTS.find((item) => item.slug === slug);
          if (!post) {
            return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 });
          }
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: `static-${post.slug}`,
                slug: post.slug,
                status: 'PUBLISHED',
                category: post.category,
                readingMinutes: post.readingMinutes,
                title: post.title,
                description: post.description,
                intro: post.intro,
                sections: post.sections,
                related: post.related,
                coverImageUrl: null,
                publishedTime: post.publishedTime,
                modifiedTime: post.modifiedTime,
                locale: 'en',
                createdAt: `${post.publishedTime}T00:00:00.000Z`,
                updatedAt: `${post.modifiedTime}T00:00:00.000Z`,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: BLOG_POSTS.map((post) => ({
                id: `static-${post.slug}`,
                slug: post.slug,
                status: 'PUBLISHED',
                category: post.category,
                readingMinutes: post.readingMinutes,
                title: post.title,
                description: post.description,
                intro: post.intro,
                sections: post.sections,
                related: post.related,
                coverImageUrl: null,
                publishedTime: post.publishedTime,
                modifiedTime: post.modifiedTime,
                locale: 'en',
                createdAt: `${post.publishedTime}T00:00:00.000Z`,
                updatedAt: `${post.modifiedTime}T00:00:00.000Z`,
              })),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );
    for (const post of BLOG_POSTS) {
      pages.push({
        path: `/blog/${post.slug}`,
        metadata: await blogPost.generateMetadata({ params: { slug: post.slug } }),
      });
    }
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
  });

  it('covers every indexable marketing path', async () => {
    const { indexableMarketingPaths } = await import('@/lib/marketing/content');
    expect(pages.map((p) => p.path).sort()).toEqual([...indexableMarketingPaths()].sort());
  });

  it('gives every page a unique title and description', () => {
    const titles = pages.map((p) => titleOf(p.metadata));
    const descriptions = pages.map((p) => p.metadata.description);
    expect(titles.every(Boolean)).toBe(true);
    expect(new Set(titles).size).toBe(pages.length);
    expect(new Set(descriptions).size).toBe(pages.length);
    const outOfRange = pages
      .filter(({ metadata }) => {
        const description = metadata.description ?? '';
        return (
          titleOf(metadata).length > 70 || description.length < 50 || description.length > 170
        );
      })
      .map(({ path, metadata }) => `${path} (${titleOf(metadata).length}/${metadata.description?.length})`);
    expect(outOfRange).toEqual([]);
  });

  it('sets absolute canonical, Open Graph and Twitter metadata', () => {
    for (const { path, metadata } of pages) {
      const expected = `${SITE}${path}`;
      expect(String(metadata.alternates?.canonical), path).toBe(expected);
      const og = metadata.openGraph as OpenGraphish;
      expect(og.url, path).toBe(expected);
      expect(og.images, path).toBeTruthy();
      expect((metadata.twitter as { card?: string }).card, path).toBe('summary_large_image');
    }
  });

  it('keeps every indexable page indexable and free of development URLs', () => {
    for (const { path, metadata } of pages) {
      expect(metadata.robots, path).toEqual({ index: true, follow: true });
      expect(JSON.stringify(metadata), path).not.toMatch(/localhost|127\.0\.0\.1/);
    }
  });

  it('marks the login and register redirects as noindex', async () => {
    const login = await import('@/app/(site)/(marketing)/login/page');
    const register = await import('@/app/(site)/(marketing)/register/page');
    expect(login.metadata.robots).toEqual({ index: false, follow: false });
    expect(register.metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe('robots.txt and sitemap.xml', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ success: true, data: { items: [] } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function get(host: string) {
    return new Request(`http://${host}/`, { headers: { host } });
  }

  it('serves marketing robots with private paths disallowed on the platform host', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { GET } = await import('@/app/robots.txt/route');
    const body = await GET(get('ecomesta.com')).text();
    for (const path of ['/dashboard', '/admin', '/login', '/register', '/onboard', '/api']) {
      expect(body).toContain(`Disallow: ${path}\n`);
    }
    expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it('serves storefront robots with a store sitemap on store hosts', async () => {
    const { GET } = await import('@/app/robots.txt/route');
    const body = await GET(get('shop.example.com')).text();
    expect(body).toContain('Disallow: /checkout');
    expect(body).toMatch(/Sitemap: https?:\/\/shop\.example\.com\/sitemap\.xml/);
  });

  it('lists indexable pages and excludes private routes', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { GET } = await import('@/app/sitemap.xml/route');
    const response = await GET(get('localhost:3000'));
    expect(response.status).toBe(200);
    const xml = await response.text();
    for (const path of ['/', '/features/order-management', '/payments/sslcommerz', '/pricing', '/blog']) {
      expect(xml).toContain(`<loc>${SITE}${path}</loc>`);
    }
    for (const path of ['/login', '/register', '/dashboard', '/onboard', '/admin', '/cart', '/checkout']) {
      expect(xml).not.toContain(`<loc>${SITE}${path}</loc>`);
    }
  });

  it('produces a well-formed sitemap of every indexable page and nothing else', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { marketingSitemapXml } = await import('@/lib/marketing/seo-files');
    const { indexableMarketingPaths } = await import('@/lib/marketing/content');
    const xml = await marketingSitemapXml();

    expect(
      xml.startsWith(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ),
    ).toBe(true);
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? '');
    const english = indexableMarketingPaths();
    const bangla = english.map((path) => (path === '/' ? '/bn' : `/bn${path}`));
    expect(locs).toEqual([...english, ...bangla].map((path) => `${SITE}${path}`));
    // English and Bangla versions point at each other.
    expect(xml).toMatch(
      new RegExp(`<loc>${SITE}/bn/pricing</loc>\\s*<xhtml:link rel="alternate" hreflang="en-BD" href="${SITE}/pricing"/>`),
    );
    expect(xml.match(/hreflang="bn-BD"/g)).toHaveLength(english.length * 2);
    expect(new Set(locs).size).toBe(locs.length);
    expect(xml.match(/<url>/g)).toHaveLength(locs.length);
    expect(xml.match(/<changefreq>(weekly|monthly|yearly)<\/changefreq>/g)).toHaveLength(locs.length);
    expect(xml.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)).toHaveLength(locs.length);
    expect(xml).not.toMatch(/localhost|127\.0\.0\.1|store-(unavailable|not-found)/);
    expect(locs.filter((loc) => loc.includes('?') || (loc.endsWith('/') && loc !== `${SITE}/`))).toEqual([]);
    expect(xml).toMatch(new RegExp(`<loc>${SITE}/</loc>\\n(    <xhtml:link [^\\n]+\\n)+    <lastmod>`));
    expect(xml).toMatch(new RegExp(`<loc>${SITE}/</loc>[\\s\\S]*?<priority>1.0</priority>`));
  });

  it('never blocks the whole marketing site in robots.txt', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { marketingRobotsTxt } = await import('@/lib/marketing/seo-files');
    const body = marketingRobotsTxt();
    expect(body).toMatch(/^User-agent: \*\nAllow: \/\n/);
    expect(body).not.toMatch(/^Disallow: \/$/m);
    expect(body).toContain('Disallow: /merchant\n');
    for (const path of ['/features', '/pricing', '/blog', '/faq']) {
      expect(body).not.toMatch(new RegExp(`^Disallow: ${path}`, 'm'));
    }
    expect(body.match(/^Sitemap: /gm)).toHaveLength(1);
  });

  it('serves a store sitemap of products and categories on store hosts', async () => {
    vi.doMock('@/lib/domain-routing', async () => {
      const actual = await vi.importActual<typeof import('@/lib/domain-routing')>(
        '@/lib/domain-routing',
      );
      return {
        ...actual,
        resolveHostname: vi.fn().mockResolvedValue({
          status: 'resolved',
          resolution: {
            storeSlug: 'alpha',
            canonicalHostname: 'alpha.ecomesta.local',
          },
        }),
      };
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/categories')) {
          return new Response(
            JSON.stringify({ success: true, data: { items: [{ slug: 'kitchen' }] } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/products')) {
          return new Response(
            JSON.stringify({ success: true, data: { items: [{ slug: 'mug' }] } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response('not found', { status: 404 });
      }),
    );

    vi.resetModules();
    const { GET } = await import('@/app/sitemap.xml/route');
    const response = await GET(get('alpha.ecomesta.local'));
    expect(response.status).toBe(200);
    const xml = await response.text();
    expect(xml).toContain('<loc>http://alpha.ecomesta.local/</loc>');
    expect(xml).toContain('<loc>http://alpha.ecomesta.local/products</loc>');
    expect(xml).toContain('<loc>http://alpha.ecomesta.local/categories</loc>');
    expect(xml).toContain('<loc>http://alpha.ecomesta.local/categories/kitchen</loc>');
    expect(xml).toContain('<loc>http://alpha.ecomesta.local/products/mug</loc>');
    expect(xml).not.toContain('/pricing');

    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('returns 404 for the sitemap when the store host cannot be resolved', async () => {
    vi.doMock('@/lib/domain-routing', async () => {
      const actual = await vi.importActual<typeof import('@/lib/domain-routing')>(
        '@/lib/domain-routing',
      );
      return {
        ...actual,
        resolveHostname: vi.fn().mockResolvedValue({ status: 'unknown' }),
      };
    });
    vi.resetModules();
    const { GET } = await import('@/app/sitemap.xml/route');
    expect((await GET(get('unknown.example.com'))).status).toBe(404);
    vi.resetModules();
  });
});

describe('structured data', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('links Organization, WebSite and SoftwareApplication with a real logo', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const seo = await import('@/lib/marketing/seo');
    const organization = seo.organizationJsonLd();
    const website = seo.websiteJsonLd();
    const app = seo.softwareApplicationJsonLd();

    expect(organization).toMatchObject({
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Ecomesta',
      url: `${SITE}/`,
      logo: { url: `${SITE}/apple-icon.png`, width: 180, height: 180 },
    });
    expect(website).toMatchObject({ '@id': `${SITE}/#website`, publisher: { '@id': `${SITE}/#organization` } });
    expect(app).toMatchObject({ publisher: { '@id': `${SITE}/#organization` } });

    const text = JSON.stringify([organization, website, app]);
    expect(text).not.toMatch(/aggregateRating|review|ratingValue|localhost/i);
  });

  it('gives Organization the support phone, email and social profiles', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { organizationJsonLd } = await import('@/lib/marketing/seo');
    expect(organizationJsonLd()).toMatchObject({
      telephone: '+8809697493407',
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+8809697493407',
        contactType: 'customer support',
        areaServed: 'BD',
        availableLanguage: ['bn', 'en'],
      },
      sameAs: ['https://www.facebook.com/ecomesta', 'https://www.youtube.com/@Ecomesta'],
    });
  });

  it('lists each plan as a monthly BDT offer, and none without plans', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { softwareApplicationJsonLd } = await import('@/lib/marketing/seo');
    const plan = (name: string, monthlyPrice: number) =>
      ({ name, slug: name.toLowerCase(), monthlyPrice, currency: 'BDT' }) as import('@ecomesta/types').PublicPlan;
    const app = softwareApplicationJsonLd([plan('Starter', 99), plan('Growth', 299), plan('Business', 699)]);
    const offers = app.offers as Record<string, unknown>[];
    expect(offers).toHaveLength(3);
    expect(offers[0]).toMatchObject({ '@type': 'Offer', name: 'Starter', price: '99', priceCurrency: 'BDT', url: `${SITE}/pricing` });
    expect(offers.map((o) => o.price)).toEqual(['99', '299', '699']);
    expect(softwareApplicationJsonLd(null)).not.toHaveProperty('offers');
  });

  it('links English and Bangla versions with hreflang', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { buildMetadata, languageAlternates } = await import('@/lib/marketing/seo');
    const pair = { 'en-BD': `${SITE}/pricing`, 'bn-BD': `${SITE}/bn/pricing`, 'x-default': `${SITE}/pricing` };
    expect(languageAlternates('/pricing')).toEqual(pair);
    expect(languageAlternates('/bn/pricing')).toEqual(pair);
    expect(languageAlternates('/features/coupons')).toEqual({
      'en-BD': `${SITE}/features/coupons`,
      'bn-BD': `${SITE}/bn/features/coupons`,
      'x-default': `${SITE}/features/coupons`,
    });
    expect(languageAlternates('/login')).toBeUndefined();
    const bn = buildMetadata({ path: '/bn/pricing', title: 't', description: 'd', locale: 'bn' });
    expect(bn.alternates).toEqual({ canonical: `${SITE}/bn/pricing`, languages: pair });
    expect(bn.openGraph).toMatchObject({ locale: 'bn_BD', alternateLocale: 'en_BD' });
    expect(buildMetadata({ path: '/login', title: 't', description: 'd' }).alternates).toEqual({ canonical: `${SITE}/login` });
  });

  it('builds breadcrumbs and FAQ markup from the visible content', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    const { breadcrumbJsonLd, faqJsonLd } = await import('@/lib/marketing/seo');
    expect(
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Pricing', path: '/pricing' },
      ]),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Pricing', item: `${SITE}/pricing` },
      ],
    });
    const faq = faqJsonLd([{ question: 'Q?', answer: 'A.' }]);
    expect(faq.mainEntity).toEqual([
      { '@type': 'Question', name: 'Q?', acceptedAnswer: { '@type': 'Answer', text: 'A.' } },
    ]);
  });
});

describe('merchant and site URLs', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses the configured merchant URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_MERCHANT_URL', 'https://merchant.example.com/');
    const { registerUrl, loginUrl } = await import('@/lib/marketing/site');
    expect(registerUrl()).toBe('https://merchant.example.com/register');
    expect(loginUrl()).toBe('https://merchant.example.com/login');
  });

  it('never falls back to localhost in production builds', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_MERCHANT_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_WEB_URL', '');
    vi.stubEnv('NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN', 'ecomesta.com');
    const { registerUrl, siteUrl } = await import('@/lib/marketing/site');
    expect(registerUrl()).toBe('https://merchant.ecomesta.com/register');
    expect(siteUrl()).toBe('https://ecomesta.com');
  });
});

describe('content claims', () => {
  it('only mentions unsupported providers in a negative context', async () => {
    const content = await import('@/lib/marketing/content');
    const { ALL_FAQS } = await import('@/lib/marketing/content/faq');
    const text = JSON.stringify([
      content.FEATURE_PAGES,
      content.PAYMENT_PAGES,
      content.SHIPPING_PAGES,
      content.SOLUTION_PAGES,
      content.BLOG_POSTS,
      ALL_FAQS,
    ]);
    const sentences = text.split(/(?<=[.?!])\s+|","/);
    // Couriers without direct booking.
    const unsupported = /\b(Delivery Tiger|CarryBee|Karatoa)\b/i;
    for (const sentence of sentences.filter((s) => unsupported.test(s))) {
      expect(sentence, sentence).toMatch(/\b(no|not)\b|\?$/i);
    }
    // bKash, Nagad and Rocket: shoppers pay with them only through SSLCommerz; merchants
    // use them to pay Ecomesta for a plan or theme. Never a direct store checkout claim.
    const wallets = /\b(bKash|Nagad|Rocket)\b/i;
    for (const sentence of sentences.filter((s) => wallets.test(s))) {
      expect(sentence, sentence).toMatch(/\b(no|not)\b|\?$|SSLCommerz|\bplan\b|Ecomesta team/i);
    }
  });

  it('contains no fabricated social proof or ratings', async () => {
    const content = await import('@/lib/marketing/content');
    const text = JSON.stringify([
      content.FEATURE_PAGES,
      content.PAYMENT_PAGES,
      content.SHIPPING_PAGES,
      content.SOLUTION_PAGES,
      content.BLOG_POSTS,
    ]);
    expect(text).not.toMatch(/trusted by|#1\b|award-winning|\d[\d,]*\+ (merchants|stores|sellers)|aggregateRating/i);
  });
});

describe('Google Search Console verification', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('puts the verification meta tag on the home page when it is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION', 'de4CNHkovLx6G1neyBe5AXxpdONRp5APnujbhw6_z4I');
    vi.resetModules();
    const { PLATFORM_HOME_METADATA } = await import('@/components/platform-home');
    // Next renders this as <meta name="google-site-verification" content="…"> in <head>.
    expect(PLATFORM_HOME_METADATA.verification).toEqual({ google: 'de4CNHkovLx6G1neyBe5AXxpdONRp5APnujbhw6_z4I' });
  });

  it('adds no verification tag when none is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION', '');
    vi.resetModules();
    const { PLATFORM_HOME_METADATA } = await import('@/components/platform-home');
    expect(PLATFORM_HOME_METADATA.verification).toBeUndefined();
  });
});
