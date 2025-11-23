import type { Metadata } from 'next';
import { auth } from '@/lib/auth/auth-options';
import { redirect } from 'next/navigation';
import { AppLayout } from '@/shared/components/AppLayout';

export const metadata: Metadata = {
  title: 'Dashboard',
};
import { PageContainer } from '@/shared/components/PageContainer';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '@/shared/ui';
import { WishlistIcon, GroupIcon, ProfileIcon } from '@/shared/components/CardIcons';
import { DibsChecklist } from '@/shared/components/DibsChecklist';
import { YouveGotSection } from '@/shared/components/YouveGotSection';
import { GroupsCardContent } from '@/shared/components/GroupsCardContent';
import { DashboardHeader } from '@/shared/components/DashboardHeader';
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

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* My Wishlists */}
          <Card className="group relative overflow-hidden border-l-4 border-primary transition-transform transition-shadow duration-200 bg-gradient-to-br from-primary/5 via-base-200 to-base-200 card-twist-hover hover:[filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))]">
            <div className="absolute -top-2 -left-2 w-20 h-20 bg-primary/5 rounded-full z-0" />
            <CardHeader className="relative z-10">
              <div className="mb-4">
                <WishlistIcon />
              </div>
              <CardTitle className="text-2xl font-bold">My Wishlists</CardTitle>
              <CardDescription className="text-base mt-2 text-base-content/60 leading-relaxed">Create and manage your wishlists</CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Link href="/wishlists" className="block">
                <Button variant="default" size="lg" className="w-full">
                  View Wishlists
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* My Groups */}
          <Card className="group relative overflow-hidden border-l-4 border-secondary transition-transform transition-shadow duration-200 bg-gradient-to-br from-secondary/5 via-base-200 to-base-200 card-twist-hover hover:[filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))]">
            <div className="absolute -top-2 -left-2 w-20 h-20 bg-secondary/5 rounded-full z-0" />
            <CardHeader className="relative z-10">
              <div className="mb-4">
                <GroupIcon />
              </div>
              <CardTitle className="text-2xl font-bold">My Groups</CardTitle>
              <CardDescription className="text-base mt-2 text-base-content/60 leading-relaxed">Manage your family and friend groups</CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <GroupsCardContent />
            </CardContent>
          </Card>

          {/* Profile Settings */}
          <Card className="group relative overflow-hidden border-l-4 border-accent transition-transform transition-shadow duration-200 bg-gradient-to-br from-accent/5 via-base-200 to-base-200 card-twist-hover hover:[filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))]">
            <div className="absolute -top-2 -left-2 w-20 h-20 bg-accent/5 rounded-full z-0" />
            <CardHeader className="relative z-10">
              <div className="mb-4">
                <ProfileIcon />
              </div>
              <CardTitle className="text-2xl font-bold">Your Profile</CardTitle>
              <CardDescription className="text-base mt-2 text-base-content/60 leading-relaxed">Update your profile and preferences</CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Link href="/account" className="block">
                <Button variant="outline" size="lg" className="w-full btn-accent">
                  Edit Profile
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Dibs Checklist Widget */}
        <div id="my-dibs" className="mt-8 scroll-mt-24">
          <DibsChecklist />
        </div>
      </PageContainer>
    </AppLayout>
  );
}
