import type { Metadata } from 'next';
import { getORM } from '@/lib/db/orm';
import { Event } from '@/entities/event/Event.entity';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const orm = await getORM();
    const em = orm.em.fork();
    const event = await em.findOne(Event, { id }, { fields: ['name', 'icon'] });

    if (event) {
      const emoji = event.icon || '🎁';
      return {
        title: `${emoji} ${event.name} | dib.gifts`,
      };
    }
  } catch {
    // Fall through to default
  }

  return {
    title: 'Event | dib.gifts',
  };
}

export default function EventDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
