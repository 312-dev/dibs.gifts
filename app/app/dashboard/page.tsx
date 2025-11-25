import type { Metadata } from 'next';
import { auth } from '@/lib/auth/auth-options';
import { redirect } from 'next/navigation';
import { AppLayout } from '@/shared/components/AppLayout';

export const metadata: Metadata = {
  title: 'Dashboard',
};
import { PageContainer } from '@/shared/components/PageContainer';
import { Card, CardTitle, CardDescription, CardContent } from '@/shared/ui';
import { WishlistIcon, GroupIcon, ProfileIcon } from '@/shared/components/CardIcons';
import { DibsChecklist } from '@/shared/components/DibsChecklist';
import { DashboardHeader } from '@/shared/components/DashboardHeader';
import { ActivityCarousel } from '@/shared/components/ActivityCarousel';
import { RecentPages } from '@/shared/components/RecentPages';
import Link from 'next/link';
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

        <div className="grid gap-3 grid-cols-3">
          {/* My Wishlists */}
          <Link href="/wishlists" className="block">
            <Card className="h-full border-l-4 border-primary hover:shadow-lg transition-shadow duration-200 cursor-pointer">
              <CardContent className="p-3 md:p-5">
                <div className="flex flex-col items-center text-center md:flex-row md:text-left gap-2 md:gap-3 md:mb-2">
                  <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                    <WishlistIcon className="w-5 h-5 text-primary" />
                  </div>
                  <CardTitle className="text-sm md:text-lg font-semibold leading-tight">Wishlists</CardTitle>
                </div>
                <CardDescription className="hidden md:block text-sm text-base-content/60">
                  Create and manage your wishlists
                </CardDescription>
              </CardContent>
            </Card>
          </Link>

          {/* My Groups */}
          <Link href="/groups" className="block">
            <Card className="h-full border-l-4 border-secondary hover:shadow-lg transition-shadow duration-200 cursor-pointer">
              <CardContent className="p-3 md:p-5">
                <div className="flex flex-col items-center text-center md:flex-row md:text-left gap-2 md:gap-3 md:mb-2">
                  <div className="p-2 rounded-lg bg-secondary/10 shrink-0">
                    <GroupIcon className="w-5 h-5 text-secondary" />
                  </div>
                  <CardTitle className="text-sm md:text-lg font-semibold leading-tight">Groups</CardTitle>
                </div>
                <CardDescription className="hidden md:block text-sm text-base-content/60">
                  Manage your family and friend groups
                </CardDescription>
              </CardContent>
            </Card>
          </Link>

          {/* Profile Settings */}
          <Link href="/account" className="block">
            <Card className="h-full border-l-4 border-accent hover:shadow-lg transition-shadow duration-200 cursor-pointer">
              <CardContent className="p-3 md:p-5">
                <div className="flex flex-col items-center text-center md:flex-row md:text-left gap-2 md:gap-3 md:mb-2">
                  <div className="p-2 rounded-lg bg-accent/10 shrink-0">
                    <ProfileIcon className="w-5 h-5 text-accent" />
                  </div>
                  <CardTitle className="text-sm md:text-lg font-semibold leading-tight">Profile</CardTitle>
                </div>
                <CardDescription className="hidden md:block text-sm text-base-content/60">
                  Update your profile and preferences
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        </div>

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
