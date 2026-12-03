import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';
import { Panel } from '@/modules/istartup-score/components/chrome';

/** A course, lesson or certificate the founder cannot open: missing, not theirs, or not paid for. */
export default function CourseNotFound() {
  return (
    <Panel className="text-center">
      <p className="text-lg font-semibold text-ink">This course is not available</p>
      <p className="mt-1 text-sm text-mut">
        It may not exist, or it has not been unlocked. The course starts after the one-time payment for the full report.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link href="/interview" className={buttonVariants()}>
          Go to my assessment
        </Link>
        <Link href="/learn" className={buttonVariants({ variant: 'outline' })}>
          My courses
        </Link>
      </div>
    </Panel>
  );
}
