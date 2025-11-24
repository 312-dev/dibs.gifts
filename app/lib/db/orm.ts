import 'reflect-metadata';
import { MikroORM } from '@mikro-orm/core';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import config from '../../mikro-orm.config';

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
