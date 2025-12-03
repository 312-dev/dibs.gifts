import { auth } from '@/lib/auth/auth-options';
import { Navigation } from '@/shared/components/Navigation';
import { HelpSubNav } from './_components/HelpSubNav';
import { HelpPublicNav } from './_components/HelpPublicNav';
import { Footer } from '@/shared/components/Footer';

export default async function HelpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Get user data for navigation if logged in
  const user = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-base-100">
      {session && user ? (
        <>
          <Navigation user={user} />
          <HelpSubNav />
        </>
      ) : (
        <HelpPublicNav />
      )}
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
