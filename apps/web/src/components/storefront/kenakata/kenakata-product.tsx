'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { PublicProductCard, PublicProductDetail } from '@ecomesta/types';
import { RichTextContent } from '@ecomesta/ui';
import { lineKey, useCart } from '@/lib/cart';
import { formatMoney, multiplyMoney } from '@/lib/money';
import { useStorefrontI18n } from '@/lib/storefront-i18n-context';
import { withStoreParam } from '@/lib/theme';
import { useOrderNow } from '@/lib/use-order-now';
import { KIcon } from './icons';
import { KK } from './kenakata-utils';
import { KenakataProductCard } from './kenakata-product-card';

function percentOff(price: string, was: string | null): number | null {
  if (!was) return null;
  const p = Number(price);
  const w = Number(was);
  return w > p && p >= 0 ? Math.round(((w - p) / w) * 100) : null;
}

export function KenakataProductView({
  product,
  storeSlug,
  related,
}: {
  product: PublicProductDetail;
  storeSlug: string;
  related: PublicProductCard[];
}) {
  const { addItem, lines } = useCart();
  const { t, numberLocale } = useStorefrontI18n();
  const orderNow = useOrderNow();
  const [photo, setPhoto] = useState(0);
  const [variantId, setVariantId] = useState(product.variants.find((v) => v.available)?.id ?? product.variants[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(() => product.variants.find((v) => v.id === variantId) ?? null, [product.variants, variantId]);
  const price = selected?.price ?? product.price;
  const was = selected ? selected.compareAtPrice : product.compareAtPrice;
  const off = percentOff(price, was);
  const available = product.hasVariants ? Boolean(selected?.available) : product.available;
  const images = product.images;
  const category = product.categories[0];
  const inCart = lines.some((l) => lineKey(l) === lineKey({ productId: product.id, variantId: selected?.id ?? null }));

  function line() {
    setError(null);
    if (product.hasVariants && !selected) {
      setError('Choose an option first.');
      return null;
    }
    if (!available) {
      setError('This option is out of stock.');
      return null;
    }
    return {
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: selected?.id ?? null,
      variantName: selected?.name ?? null,
      sku: selected?.sku ?? product.sku,
      unitPrice: price,
      quantity,
      imageUrl: images[0]?.url ?? null,
    };
  }

  return (
    <div>
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-[var(--color-muted)]">
        <Link href={withStoreParam('/', storeSlug)} className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        {category ? (
          <>
            <Link href={withStoreParam(`/categories/${category.slug}`, storeSlug)} className="hover:underline">
              {category.name}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        <span className="min-w-0 truncate font-medium text-[var(--color-ink)]" title={product.name}>
          {product.name}
        </span>
      </nav>

      <section className="flex flex-wrap items-start gap-7 pt-6 lg:gap-10">
        {/* Gallery */}
        <div className="flex min-w-0 flex-1 basis-[400px] flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl bg-[var(--color-surface)] sm:rounded-3xl">
            {images[photo] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[photo]!.url}
                alt={images[photo]!.alt || product.name}
                className="aspect-[4/3] w-full object-cover sm:aspect-square"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center text-[var(--color-muted)] sm:aspect-square">
                <KIcon name="box" className="h-14 w-14" />
              </div>
            )}
            {off ? (
              <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold text-white sm:left-4 sm:top-4 sm:text-sm" style={{ backgroundColor: KK.sale }}>
                −{off}%
              </span>
            ) : null}
          </div>
          {images.length > 1 ? (
            <div className="flex gap-2.5">
              {images.slice(0, 5).map((image, index) => (
                <button
                  key={image.url}
                  type="button"
                  onClick={() => setPhoto(index)}
                  aria-label={`View photo ${index + 1}`}
                  aria-pressed={photo === index}
                  className={`min-w-0 flex-1 overflow-hidden rounded-xl border-2 ${photo === index ? 'border-[var(--color-ink)]' : 'border-transparent'}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt="" className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Info */}
        <div className="flex min-w-0 flex-1 basis-[360px] flex-col gap-4 sm:gap-5">
          <div className="flex flex-col gap-1">
            {category ? <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-muted)] sm:text-sm">{category.name}</p> : null}
            <h1 className="font-[family-name:var(--font-display)] text-xl font-bold leading-snug tracking-tight text-[var(--color-ink)] sm:text-2xl lg:text-[1.65rem]">
              {product.name}
            </h1>
          </div>

          <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="text-2xl font-semibold tabular-nums text-[var(--color-ink)] sm:text-[1.65rem]">
              {formatMoney(price, product.currency, numberLocale)}
            </span>
            {off && was ? (
              <span className="text-base text-[var(--color-muted)] line-through tabular-nums">
                {formatMoney(was, product.currency, numberLocale)}
              </span>
            ) : null}
          </p>

          {product.shortDescription ? (
            <p className="text-sm leading-relaxed text-[var(--color-ink)]/75 sm:text-[15px]">{product.shortDescription}</p>
          ) : null}

          {product.hasVariants ? (
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2 text-sm font-semibold text-[var(--color-ink)]">
                Option: <span className="font-normal text-[var(--color-muted)]">{selected?.name ?? 'Choose one'}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const on = variant.id === variantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setVariantId(variant.id);
                        setError(null);
                      }}
                      className={`h-10 min-w-[56px] rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${
                        on
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white'
                          : 'border-[var(--color-border)] bg-white text-[var(--color-ink)] hover:border-[var(--color-ink)]'
                      } ${variant.available ? '' : 'line-through opacity-50'}`}
                    >
                      {variant.name}
                      {variant.available ? null : <span className="sr-only"> (out of stock)</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          <p className={`text-sm font-medium ${available ? 'text-emerald-700' : 'text-[var(--color-muted)]'}`}>
            {available ? 'In stock' : 'Out of stock'}
          </p>

          <div className="flex flex-col gap-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex h-11 items-center rounded-full border-[1.5px] border-[var(--color-border)] px-1">
                <button
                  type="button"
                  aria-label={t.decreaseQty}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-lg leading-none hover:bg-[var(--color-surface)]"
                >
                  −
                </button>
                <span className="min-w-[28px] text-center text-sm font-semibold tabular-nums" aria-live="polite" aria-label={t.quantity}>
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label={t.increaseQty}
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-lg leading-none hover:bg-[var(--color-surface)]"
                >
                  +
                </button>
              </div>
              {inCart ? (
                <Link
                  href={withStoreParam('/cart', storeSlug)}
                  className="flex h-11 flex-1 basis-[200px] items-center justify-center rounded-full bg-[var(--color-accent)] text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
                >
                  {t.inYourCart}
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={!available}
                  onClick={() => {
                    const next = line();
                    if (next) addItem(next);
                  }}
                  className="h-11 flex-1 basis-[200px] rounded-full bg-[var(--color-accent)] text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t.addToCartWithPrice(formatMoney(multiplyMoney(price, quantity), product.currency, numberLocale))}
                </button>
              )}
            </div>
            <button
              type="button"
              disabled={!available}
              onClick={() => {
                const next = line();
                if (next) orderNow(next);
              }}
              className="h-11 rounded-full border-[1.5px] border-[var(--color-ink)] text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-ink)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.buyNow}
            </button>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-[var(--color-danger)]">
              {error}
            </p>
          ) : null}

          <ul className="mt-1 flex flex-col gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/40 px-4 py-3.5 text-sm text-[var(--color-ink)]">
            <li className="flex items-center gap-2.5">
              <KIcon name="cash" className="h-4 w-4 shrink-0" />
              {t.cashOnDeliveryAvailable}
            </li>
            <li className="flex items-center gap-2.5">
              <KIcon name="phone" className="h-4 w-4 shrink-0" />
              {t.onlinePaymentWhereOffered}
            </li>
            <li className="flex items-center gap-2.5">
              <KIcon name="returns" className="h-4 w-4 shrink-0" />
              {t.easyReturnEligible}
            </li>
          </ul>
        </div>
      </section>

      {product.description || product.sku ? (
        <section aria-labelledby="kk-details" className="max-w-3xl pt-12 sm:pt-14">
          <h2 id="kk-details" className="mb-3 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl">
            Product details
          </h2>
          {product.description ? (
            <RichTextContent text={product.description} className="text-sm leading-relaxed text-[var(--color-ink)]/80 sm:text-[15px]" headingClassName="text-[var(--color-ink)]" />
          ) : null}
          {product.sku || selected?.sku ? (
            <dl className="mt-4 border-t border-[var(--color-border)] text-sm">
              <div className="flex gap-4 border-b border-[var(--color-border)] py-3">
                <dt className="shrink-0 basis-28 text-[var(--color-muted)] sm:basis-36">SKU</dt>
                <dd>{selected?.sku ?? product.sku}</dd>
              </div>
            </dl>
          ) : null}
        </section>
      ) : null}

      {related.length > 0 ? (
        <section aria-labelledby="kk-related" className="pt-12 sm:pt-14">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 id="kk-related" className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl">
              You may also like
            </h2>
            <Link href={withStoreParam('/products', storeSlug)} className="shrink-0 text-sm font-semibold text-[var(--color-ink)] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <KenakataProductCard key={item.id} product={item} storeSlug={storeSlug} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
