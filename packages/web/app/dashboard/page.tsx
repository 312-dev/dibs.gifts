import type { Metadata } from 'next';
import { auth } from '@/lib/auth/auth-options';
import { redirect } from 'next/navigation';
import { AppLayout } from '@/shared/components/AppLayout';

export const metadata: Metadata = {
  title: 'Dashboard',
};
import { PageContainer } from '@/shared/components/PageContainer';
import { DashboardHeader } from '@/shared/components/DashboardHeader';
import { DashboardModules } from '@/shared/components/DashboardModules';
import { RecentPagesBanner } from '@/shared/components/RecentPagesBanner';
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
      {/* Recent Pages Banner - Full width background, boxed content */}
      <RecentPagesBanner />

      <PageContainer size="md">
        {/* Greeting Header with Home Page Toggle and Edit Button */}
        <DashboardHeader firstName={firstName} />

        {/* Customizable Modules */}
        <DashboardModules />
      </PageContainer>
    </AppLayout>
  );
}
