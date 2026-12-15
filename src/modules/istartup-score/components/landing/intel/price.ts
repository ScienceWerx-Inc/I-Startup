import type { Price } from '@/lib/payments';
import { MAX_SCORE } from './data';

/** A list price for display, e.g. "$49": whole amounts without cents. Server or client. */
export function formatListPrice(p: Price): string {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: p.currency.toUpperCase(),
    minimumFractionDigits: p.amountCents % 100 === 0 ? 0 : 2,
  }).format(p.amountCents / 100);
}

/** What the free version and the one-time payment include: the landing page and /pricing. */
export const FREE = [`Your score out of ${MAX_SCORE}`, 'Your readiness band'];
export const FULL = [
  'A result for every dimension',
  'Key strengths and critical gaps',
  'Priority actions, each with a next step',
  'Every response you gave',
  'PDF download',
  'The course, which starts after payment',
];

export const PRICING_HREF = '/pricing';
