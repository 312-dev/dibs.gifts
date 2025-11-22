/* eslint-disable no-console */
import { MikroORM } from '@mikro-orm/core';
import config from '../mikro-orm.config';

async function updateSchema() {
  console.log('🔌 Connecting to database...');

  const orm = await MikroORM.init(config);
  const generator = orm.getSchemaGenerator();

  try {
    console.log('📋 Getting schema diff...');
    const diffSQL = await generator.getUpdateSchemaSQL();

    if (!diffSQL.trim()) {
      console.log('✅ Schema is already up to date!');
    } else {
      console.log('\n📝 Schema changes to apply:');
      console.log(diffSQL);

      console.log('\n🏗️  Applying schema updates...');
      await generator.updateSchema();
      console.log('✅ Schema updated successfully!');
    }
  } catch (error) {
    console.error('❌ Error updating schema:', error);
    throw error;
  } finally {
    await orm.close();
  }
}

updateSchema()
  .then(() => {
    console.log('\n✨ Schema update complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Schema update failed:', error);
    process.exit(1);
  });
