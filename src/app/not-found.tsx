import type { Metadata } from 'next';

import { ButtonLink, wrap } from '@/modules/istartup-score/components/landing/intel/primitives';
import { SiteNav } from '@/modules/istartup-score/components/landing/intel/site-nav';

export const metadata: Metadata = { title: 'Page not found · iStartup Score' };

/** Any unknown path: the site's header and a way back, instead of a bare 404. */
export default function NotFound() {
  return (
    <div className="theme-bi flex min-h-screen flex-col">
      <SiteNav variant="page" />
      <main className={`${wrap} bi-y flex-1`}>
        <h1 className="bi-h2 text-ink">Page not found</h1>
        <p className="bi-lead mt-5 max-w-[34rem] text-mut">This page does not exist.</p>
        <div className="mt-8">
          <ButtonLink href="/" variant="ink" arrow>
            Back to the home page
          </ButtonLink>
        </div>
      </main>
    </div>
  );
}
