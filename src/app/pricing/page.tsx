import type { Metadata } from 'next';
import Link from 'next/link';

import { prices } from '@/lib/payments';
import { cn } from '@/lib/utils';
import { Footer } from '@/modules/istartup-score/components/landing/intel/closing';
import { BAND_RANGES, DIMENSION_COUNT, MAX_SCORE, QUESTION_COUNT } from '@/modules/istartup-score/components/landing/intel/data';
import { ASSESSMENT_HREF, ButtonLink, wrap } from '@/modules/istartup-score/components/landing/intel/primitives';
import { FREE, FULL, formatListPrice } from '@/modules/istartup-score/components/landing/intel/price';
import { Tier } from '@/modules/istartup-score/components/landing/intel/pricing';
import { SiteNav } from '@/modules/istartup-score/components/landing/intel/site-nav';

export const metadata: Metadata = {
  title: 'Pricing · iStartup Score',
  description: `Your score out of ${MAX_SCORE} and readiness band are free. The full report is one payment, and the course starts after it.`,
};

/**
 * What is free and what the one payment unlocks, from the same price config checkout
 * charges (read at build time, like the landing page). Only what the product does.
 */
export default function PricingPage() {
  const report = prices().report;
  const price = formatListPrice(report);

  return (
    <div className="theme-bi flex min-h-screen flex-col overflow-x-clip">
      <SiteNav variant="page" />
      <main className={cn(wrap, 'bi-y flex-1')}>
        <h1 className="bi-h2 text-balance text-ink">Pricing</h1>
        <p className="bi-lead mt-5 max-w-[38rem] text-pretty text-mut">
          Your score and readiness band are free and appear as soon as you finish. The full report is one payment, and
          the course starts after it. The free version does not include the course.
        </p>

        <div className="mt-10 grid max-w-3xl gap-3 sm:grid-cols-2">
          <Tier name="Free" price="When you finish" items={FREE} />
          <Tier name="Full report" price={`${price}, one-time`} items={FULL} featured />
        </div>

        <ul className="mt-10 grid max-w-3xl gap-3 text-[15px] leading-relaxed text-mut">
          <li>
            The assessment is {QUESTION_COUNT} questions across {DIMENSION_COUNT} weighted dimensions and takes about
            ten minutes. The score is out of {MAX_SCORE}, in one of {BAND_RANGES.length} readiness bands.
          </li>
          <li>One payment unlocks the full report for every assessment on your account.</li>
          <li>Prices are in {report.currency.toUpperCase()}. Payments are processed by Stripe.</li>
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
          <ButtonLink href={ASSESSMENT_HREF} variant="ink" arrow className="h-[54px]">
            Start your assessment
          </ButtonLink>
          <Link href="/#faq" className="text-[15px] font-semibold text-ink underline-offset-4 hover:underline">
            Questions? Read the FAQ
          </Link>
        </div>
      </main>
      <Footer onLanding={false} />
    </div>
  );
}
