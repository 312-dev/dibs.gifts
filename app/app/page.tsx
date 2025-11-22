import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { LandingPage } from '@/shared/components/landing';

export default async function Home() {
  const session = await auth();

  // Show landing page for unauthenticated users
  if (!session) {
    return <LandingPage />;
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
