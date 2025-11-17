import { NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';

export async function POST() {
  try {
    // eslint-disable-next-line no-console
    console.log('🔌 Connecting to database...');
    const orm = await getORM();
    const generator = orm.getSchemaGenerator();

    // eslint-disable-next-line no-console
    console.log('🏗️  Creating/updating schema...');
    await generator.updateSchema();

    // eslint-disable-next-line no-console
    console.log('✅ Database schema created/updated successfully!');

    return NextResponse.json({
      success: true,
      message: 'Database schema created/updated successfully',
    });
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
