import { describe, expect, it } from 'vitest';
import {
  defaultStorefrontMenu,
  storefrontCopy,
  storefrontLocaleFromStore,
  storeNumberLocale,
} from './storefront-i18n';

describe('storefront i18n', () => {
  it('maps store language and locale to en/bn', () => {
    expect(storefrontLocaleFromStore({ language: 'bn', locale: 'en-BD' })).toBe('bn');
    expect(storefrontLocaleFromStore({ language: 'en', locale: 'bn-BD' })).toBe('en');
    expect(storefrontLocaleFromStore({ locale: 'bn-BD' })).toBe('bn');
    expect(storefrontLocaleFromStore({ locale: 'en-BD' })).toBe('en');
  });

  it('returns Bangla chrome strings for bn', () => {
    const t = storefrontCopy('bn');
    expect(t.addToCart).toBe('কার্টে যোগ করুন');
    expect(t.cashOnDelivery).toBe('ক্যাশ অন ডেলিভারি');
    expect(t.placeOrder).toBe('অর্ডার করুন');
    expect(t.emptyCart).toContain('খালি');
  });

  it('returns English chrome strings for en', () => {
    const t = storefrontCopy('en');
    expect(t.addToCart).toBe('Add to cart');
    expect(t.cashOnDelivery).toBe('Cash on delivery');
    expect(t.placeOrder).toBe('Place order');
  });

  it('localizes default menus', () => {
    expect(defaultStorefrontMenu('bn', 'kenakata')[0]?.label).toBe('সব পণ্য');
    expect(defaultStorefrontMenu('en', 'kenakata')[0]?.label).toBe('All products');
    expect(defaultStorefrontMenu('bn', 'shopease')[0]?.label).toBe('শপ');
  });

  it('uses BD number locales', () => {
    expect(storeNumberLocale('bn')).toBe('bn-BD');
    expect(storeNumberLocale('en')).toBe('en-BD');
  });
});
