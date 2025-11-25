import { LucideIcon, SearchX } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/shared/ui';

interface NotFoundProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  backHref: string;
  backLabel: string;
  userEmail?: string | null;
}

export function NotFound({
  icon: Icon = SearchX,
  title,
  description,
  backHref,
  backLabel,
  userEmail,
}: NotFoundProps) {
  return (
    <div className="mx-auto max-w-md">
      <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
        <div className="bg-base-200 mb-6 rounded-full p-5">
          <Icon className="h-12 w-12 text-base-content opacity-50" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-base-content">{title}</h2>
        {description && (
          <p className="text-base-content/60 mb-6 text-base">{description}</p>
        )}
        <Link href={backHref}>
          <Button>{backLabel}</Button>
        </Link>
        {userEmail && (
          <p className="text-base-content/40 mt-8 text-sm">
            Logged in as {userEmail}
          </p>
        )}
      </div>
    </div>
  );
}
