/* eslint-disable no-console */
import { MikroORM } from '@mikro-orm/core';
import config from '../mikro-orm.config';

async function runMigration() {
  console.log('🔌 Connecting to database...');

  const orm = await MikroORM.init(config);
  const migrator = orm.getMigrator();

  try {
    console.log('🔄 Running pending migrations...');
    const migrations = await migrator.up();

    if (migrations.length === 0) {
      console.log('✅ No pending migrations to run.');
    } else {
      console.log(`✅ Successfully executed ${migrations.length} migration(s):`);
      migrations.forEach((migration) => {
        console.log(`  - ${migration.name}`);
      });
    }
  } catch (error) {
    console.error('❌ Error running migrations:', error);
    throw error;
  } finally {
    await orm.close();
  }
}

runMigration()
  .then(() => {
    console.log('\n✨ Migration complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error);
    process.exit(1);
  });
