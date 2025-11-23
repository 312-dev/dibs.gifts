import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { LandingPage } from '@/shared/components/landing';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'dib.gifts - Create & Share Wishlists with Family and Friends',
  description:
    'The easiest way to create, share, and coordinate wishlists. Perfect for birthdays, holidays, weddings, and any gift-giving occasion. Claim items secretly to avoid duplicate gifts.',
  alternates: {
    canonical: 'https://dib.gifts',
  },
};

// JSON-LD structured data for SEO
function JsonLd() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': 'https://dib.gifts/#app',
        name: 'dib.gifts',
        url: 'https://dib.gifts',
        description:
          'Create and share wishlists for birthdays, holidays, and special occasions. Coordinate gift-giving with family and friends.',
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Any',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        featureList: [
          'Create unlimited wishlists',
          'Share with family and friends',
          'Claim items secretly',
          'Group coordination',
          'Birthday and holiday wishlists',
          'Browser bookmarklet for easy adding',
        ],
      },
      {
        '@type': 'Organization',
        '@id': 'https://dib.gifts/#organization',
        name: 'dib.gifts',
        url: 'https://dib.gifts',
        logo: {
          '@type': 'ImageObject',
          url: 'https://dib.gifts/og-image.png',
        },
      },
      {
        '@type': 'WebSite',
        '@id': 'https://dib.gifts/#website',
        url: 'https://dib.gifts',
        name: 'dib.gifts',
        publisher: {
          '@id': 'https://dib.gifts/#organization',
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

export default async function Home() {
  const session = await auth();

  // Show landing page for unauthenticated users
  if (!session) {
    return (
      <>
        <JsonLd />
        <LandingPage />
      </>
    );
  }

  // Get user's landing page preference
  const orm = await getORM();
  const em = orm.em.fork();
  const user = await em.findOne(User, { email: session.user?.email });

  const preference = user?.homePagePreference;

  // Redirect based on preference
  switch (preference?.type) {
    case 'wishlists':
      redirect('/wishlists');
    case 'groups':
      redirect('/groups');
    case 'group':
      if (preference.groupId) {
        redirect(`/groups/${preference.groupId}`);
      }
      // Fall through to dashboard if no groupId
      redirect('/dashboard');
    case 'dashboard':
    default:
      redirect('/dashboard');
  }
}
