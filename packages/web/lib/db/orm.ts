import 'reflect-metadata';
import { MikroORM } from '@mikro-orm/core';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import pg from 'pg';
import config from '../../mikro-orm.config';

// Configure pg to parse NUMERIC/DECIMAL as JavaScript numbers instead of strings
// OID 1700 = NUMERIC type in PostgreSQL
pg.types.setTypeParser(1700, (val: string) => parseFloat(val));

let orm: MikroORM<PostgreSqlDriver> | undefined;

export async function initORM() {
  if (orm) return orm;

  orm = await MikroORM.init<PostgreSqlDriver>(config);
  return orm;
}

export async function getORM() {
  if (!orm) {
    orm = await initORM();
  }
  return orm;
}

export async function closeORM() {
  if (orm) {
    await orm.close();
    orm = undefined;
  }
}
