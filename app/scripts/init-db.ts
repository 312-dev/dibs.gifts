/* eslint-disable no-console */
import 'dotenv/config';
import { MikroORM } from '@mikro-orm/core';
import config from '../mikro-orm.config';

async function initDatabase() {
  console.log('🔌 Connecting to database...');

  const orm = await MikroORM.init(config);
  const generator = orm.getSchemaGenerator();

  try {
    console.log('🗑️  Dropping existing schema...');
    await generator.dropSchema();

    console.log('🏗️  Creating new schema...');
    await generator.createSchema();

    console.log('✅ Database schema created successfully!');

    // Show the generated SQL for reference
    const createSQL = await generator.getCreateSchemaSQL();
    console.log('\n📝 Generated SQL:');
    console.log(createSQL);
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  } finally {
    await orm.close();
  }
}

initDatabase()
  .then(() => {
    console.log('\n✨ Database initialization complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Database initialization failed:', error);
    process.exit(1);
  });
