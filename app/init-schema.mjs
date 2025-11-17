/* eslint-disable no-console */
import { MikroORM } from '@mikro-orm/core';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';

const config = {
  driver: PostgreSqlDriver,
  clientUrl: process.env.DATABASE_URL || 'postgresql://wishlist:password@localhost:5432/wishlist_db',
  entities: ['./entities/**/*.entity.js'],
  entitiesTs: ['./entities/**/*.entity.ts'],
  allowGlobalContext: true,
  debug: true,
};

async function init() {
  console.log('🔌 Connecting to database...');
  const orm = await MikroORM.init(config);
  const generator = orm.getSchemaGenerator();

  try {
    console.log('🏗️  Creating schema...');
    await generator.updateSchema();
    console.log('✅ Schema created/updated successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await orm.close();
  }
}

init();
