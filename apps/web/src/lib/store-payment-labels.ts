import type { PublicStore } from '@ecomesta/types';
import {
  storefrontCopy,
  storefrontLocaleFromStore,
  type StorefrontLocale,
} from '@/lib/storefront-i18n';

/** Customer-facing payment badges from the store's enabled methods. */
export function storePaymentLabels(
  store: PublicStore,
  locale?: StorefrontLocale,
): string[] {
  const t = storefrontCopy(locale ?? storefrontLocaleFromStore(store));
  const labels: string[] = [];
  const offline = store.payments?.offline ?? [];
  const online = store.payments?.online ?? [];

  if (offline.includes('COD')) labels.push(t.cashOnDelivery);
  if (offline.includes('BANK_TRANSFER')) labels.push(t.bankTransfer);
  if (offline.includes('OTHER')) labels.push(t.otherPayment);
  if (online.includes('SSL_COMMERZ')) {
    labels.push('bKash', 'Nagad', t.cards);
  } else if (online.includes('STRIPE')) {
    labels.push(t.cards);
  }
  // Never show TEST to shoppers.
  return labels;
}
