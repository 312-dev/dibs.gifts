import type { Metadata } from 'next';
import { getORM } from '@/lib/db/orm';
import { Group } from '@/entities/group/Group.entity';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const orm = await getORM();
    const em = orm.em.fork();
    const group = await em.findOne(Group, { id }, { fields: ['name'] });

    if (group) {
      return {
        title: `${group.name} | dib.gifts`,
      };
    }
  } catch {
    // Fall through to default
  }

  return {
    title: 'Group | dib.gifts',
  };
}

export default function GroupDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
