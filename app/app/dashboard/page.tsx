import type { Metadata } from 'next';
import { auth } from '@/lib/auth/auth-options';
import { redirect } from 'next/navigation';
import { AppLayout } from '@/shared/components/AppLayout';

export const metadata: Metadata = {
  title: 'Dashboard',
};
import { PageContainer } from '@/shared/components/PageContainer';
import { DibsChecklist } from '@/shared/components/DibsChecklist';
import { DashboardHeader } from '@/shared/components/DashboardHeader';
import { ActivityCarousel } from '@/shared/components/ActivityCarousel';
import { RecentPages } from '@/shared/components/RecentPages';
import { QuickLinks } from '@/shared/components/QuickLinks';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.email) {
    redirect('/auth/signin');
  }

  // Check if user has completed onboarding
  const orm = await getORM();
  const em = orm.em.fork();
  const user = await em.findOne(User, { email: session.user.email });

  if (user && !user.hasCompletedOnboarding) {
    redirect('/onboarding');
  }

  const firstName = session.user?.name?.split(' ')[0] || 'Friend';

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        {/* Greeting Header with Home Page Toggle */}
        <DashboardHeader firstName={firstName} />

        {/* Recently Visited */}
        <RecentPages />

        {/* Quick Links */}
        <QuickLinks />

        {/* Activity Carousel */}
        <div className="mt-8">
          <ActivityCarousel />
        </div>

        {/* Dibs Checklist Widget */}
        <div id="my-dibs" className="scroll-mt-24">
          <DibsChecklist />
        </div>
      </PageContainer>
    </AppLayout>
  );
}
