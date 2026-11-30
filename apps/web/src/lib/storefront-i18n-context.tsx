'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { PublicStore } from '@ecomesta/types';
import {
  storefrontCopy,
  storefrontLocaleFromStore,
  storeNumberLocale,
  type StorefrontI18nValue,
} from '@/lib/storefront-i18n';

const StorefrontI18nContext = createContext<StorefrontI18nValue>({
  locale: 'en',
  numberLocale: 'en-BD',
  t: storefrontCopy('en'),
});

export function StorefrontI18nProvider({
  store,
  children,
}: {
  store: Pick<PublicStore, 'language' | 'locale'>;
  children: ReactNode;
}) {
  const locale = storefrontLocaleFromStore(store);
  const value: StorefrontI18nValue = {
    locale,
    numberLocale: storeNumberLocale(locale),
    t: storefrontCopy(locale),
  };
  return (
    <StorefrontI18nContext.Provider value={value}>{children}</StorefrontI18nContext.Provider>
  );
}

export function useStorefrontI18n(): StorefrontI18nValue {
  return useContext(StorefrontI18nContext);
}
