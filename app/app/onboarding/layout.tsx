import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Get Started | dib.gifts',
};

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
