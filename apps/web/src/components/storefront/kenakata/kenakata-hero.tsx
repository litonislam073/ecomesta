'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { KK } from './kenakata-utils';

export interface HeroSlideView {
  key: string;
  eyebrow: string | null;
  eyebrowColor?: string;
  headline: string;
  headlineColor?: string;
  subheadline: string | null;
  bodyColor?: string;
  imageUrl: string | null;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
}

/** How long one Kenakata slide stays up when the merchant has not chosen. */
export const HERO_SLIDE_INTERVAL_DEFAULT_SECONDS = 6;

/** Turns the merchant's seconds (2–30, blank = 6) into a timer delay. */
export function heroSlideIntervalMs(seconds: number | undefined): number {
  const value = typeof seconds === 'number' && Number.isFinite(seconds) ? Math.round(seconds) : HERO_SLIDE_INTERVAL_DEFAULT_SECONDS;
  return Math.min(30, Math.max(2, value)) * 1000;
}

/**
 * The Kenakata hero banner. One slide renders exactly as before; several slides
 * cross-fade on their own and can be stepped with the dots.
 */
export function KenakataHero({ slides, intervalSeconds }: { slides: HeroSlideView[]; intervalSeconds?: number }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const current = slides[Math.min(index, count - 1)] ?? slides[0];

  useEffect(() => {
    setIndex((value) => (value >= count ? 0 : value));
  }, [count]);

  const intervalMs = heroSlideIntervalMs(intervalSeconds);

  useEffect(() => {
    if (count < 2) return undefined;
    const timer = setInterval(() => setIndex((value) => (value + 1) % count), intervalMs);
    return () => clearInterval(timer);
  }, [count, intervalMs]);

  if (!current) return null;

  return (
    <div
      className="relative flex min-h-[260px] min-w-0 flex-[999_1_520px] items-center overflow-hidden rounded-3xl bg-[var(--color-accent)] text-white sm:min-h-[300px] lg:min-h-[340px]"
      data-hero-slides={count}
      data-hero-interval={intervalMs}
    >
      {slides.map((slide, slideIndex) =>
        slide.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={slide.key}
            src={slide.imageUrl}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-[center_30%] transition-opacity duration-700 ${
              slideIndex === index ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : null,
      )}
      {current.imageUrl ? (
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/55 to-black/30" aria-hidden="true" />
      ) : (
        <>
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-white/10" />
          <div aria-hidden="true" className="absolute -bottom-32 right-16 hidden h-[300px] w-[300px] rounded-full md:block" style={{ backgroundColor: KK.sun }} />
        </>
      )}
      <div className="relative flex max-w-xl flex-col gap-3 p-6 sm:gap-4 sm:p-9 lg:p-10">
        {current.eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] sm:text-sm" style={{ color: current.eyebrowColor }}>
            {current.eyebrow}
          </p>
        ) : null}
        <h1
          id="kk-hero"
          className="font-[family-name:var(--font-display)] text-2xl font-bold leading-[1.15] tracking-tight sm:text-3xl lg:text-4xl"
          style={{ color: current.headlineColor }}
        >
          {current.headline}
        </h1>
        {current.subheadline ? (
          <p className="text-sm text-white/90 sm:text-base" style={{ color: current.bodyColor }}>
            {current.subheadline}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href={current.ctaHref}
            className="inline-flex h-11 items-center rounded-full px-6 text-sm font-semibold text-[var(--color-ink)] hover:brightness-95 sm:h-12 sm:px-7"
            style={{ backgroundColor: KK.sun }}
          >
            {current.ctaLabel}
          </Link>
          <Link
            href={current.secondaryHref}
            className="inline-flex h-11 items-center rounded-full border border-white/40 bg-white px-6 text-sm font-semibold text-[var(--color-ink)] shadow-sm hover:bg-white/95 sm:h-12 sm:px-7"
          >
            {current.secondaryLabel}
          </Link>
        </div>
      </div>
      {count > 1 ? (
        <div className="absolute bottom-3 right-4 flex gap-1.5 sm:bottom-4 sm:right-5">
          {slides.map((slide, slideIndex) => (
            <button
              key={slide.key}
              type="button"
              aria-label={`Show slide ${slideIndex + 1}`}
              aria-current={slideIndex === index ? 'true' : undefined}
              onClick={() => setIndex(slideIndex)}
              className={`h-2 rounded-full transition-all ${
                slideIndex === index ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
