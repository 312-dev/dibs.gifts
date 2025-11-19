import { auth } from '@/lib/auth/auth-options';
import { redirect } from 'next/navigation';
import { AppLayout } from '@/shared/components/AppLayout';
import { PageContainer } from '@/shared/components/PageContainer';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '@/shared/ui';
import { WishlistIcon, GroupIcon, ProfileIcon } from '@/shared/components/CardIcons';
import { ConfettiTestButton } from '@/shared/components/ConfettiTestButton';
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
      <PageContainer>
        {/* Greeting Header */}
        <header className="mb-8">
          <h1 className="mb-2 font-heading text-5xl font-bold tracking-tight">
            Welcome back, {firstName}!
          </h1>
          <p className="text-lg text-muted-foreground">{session.user?.email}</p>

          {/* Confetti Test Section */}
          <div className="mt-6">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Test Confetti Effects:</p>
            <ConfettiTestButton />
          </div>
        </header>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* My Wishlists */}
          <Card className="group relative overflow-hidden border-l-4 border-primary transition-transform transition-shadow duration-200 bg-gradient-to-br from-primary/5 via-card to-card card-twist-hover hover:[filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))]">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-8 -mt-8" />
            <CardHeader className="relative z-10">
              <div className="mb-4">
                <WishlistIcon />
              </div>
              <CardTitle className="text-2xl font-bold">My Wishlists</CardTitle>
              <CardDescription className="text-base mt-2 text-muted-foreground leading-relaxed">Create and manage your wishlists</CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Link href="/wishlists" className="block">
                <Button className="w-full bg-gradient-to-r from-primary via-primary/85 to-primary/70 text-white font-black" size="lg">
                  View Wishlists
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* My Groups */}
          <Card className="group relative overflow-hidden border-l-4 border-secondary transition-transform transition-shadow duration-200 bg-gradient-to-br from-secondary/5 via-card to-card card-twist-hover hover:[filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))]">
            <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/5 rounded-full -mr-8 -mt-8" />
            <CardHeader className="relative z-10">
              <div className="mb-4">
                <GroupIcon />
              </div>
              <CardTitle className="text-2xl font-bold">My Groups</CardTitle>
              <CardDescription className="text-base mt-2 text-muted-foreground leading-relaxed">Manage your family and friend groups</CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Link href="/groups" className="block">
                <Button className="w-full bg-secondary hover:bg-secondary/90 text-white font-black border-2 border-secondary/50" size="lg">
                  View Groups
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Profile Settings */}
          <Card className="group relative overflow-hidden border-l-4 border-accent transition-transform transition-shadow duration-200 bg-gradient-to-br from-accent/5 via-card to-card card-twist-hover hover:[filter:drop-shadow(0_8px_16px_rgba(0,0,0,0.12))]">
            <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full -mr-8 -mt-8" />
            <CardHeader className="relative z-10">
              <div className="mb-4">
                <ProfileIcon />
              </div>
              <CardTitle className="text-2xl font-bold">Your Profile</CardTitle>
              <CardDescription className="text-base mt-2 text-muted-foreground leading-relaxed">Update your profile and preferences</CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Link href="/account" className="block">
                <Button className="w-full bg-accent/15 hover:bg-accent/25 text-accent font-black border-2 border-accent" size="lg">
                  Edit Profile
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AppLayout>
  );
}
