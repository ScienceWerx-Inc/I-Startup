import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Reviewer sign in · iStartup Score',
  robots: { index: false, follow: false },
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
