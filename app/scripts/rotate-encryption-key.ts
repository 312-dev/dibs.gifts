/**
 * Encryption Key Rotation Script
 *
 * This script migrates all encrypted data from the old encryption key to a new one.
 * It handles: user shipping addresses, user payment methods, group shipping addresses,
 * and admin 2FA secrets.
 *
 * Usage:
 *   OLD_ENCRYPTION_KEY=<old-key> NEW_ENCRYPTION_KEY=<new-key> npx tsx scripts/rotate-encryption-key.ts
 *
 * IMPORTANT: Run this BEFORE deploying the new ENCRYPTION_KEY to production.
 */

import 'reflect-metadata';
import crypto from 'crypto';
import { MikroORM } from '@mikro-orm/core';
import config from '../mikro-orm.config';

// Encryption constants (must match encryption.ts)
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

// Get keys from environment
const OLD_KEY = process.env.OLD_ENCRYPTION_KEY;
const NEW_KEY = process.env.NEW_ENCRYPTION_KEY;

if (!OLD_KEY || OLD_KEY.length !== 32) {
  console.error('❌ OLD_ENCRYPTION_KEY must be exactly 32 characters');
  process.exit(1);
}

if (!NEW_KEY || NEW_KEY.length !== 32) {
  console.error('❌ NEW_ENCRYPTION_KEY must be exactly 32 characters');
  process.exit(1);
}

if (OLD_KEY === NEW_KEY) {
  console.error('❌ OLD and NEW keys are the same - nothing to do');
  process.exit(1);
}

function decrypt(encryptedData: string, key: string): unknown {
  const keyBuffer = Buffer.from(key, 'utf8');
  const combined = Buffer.from(encryptedData, 'base64');

  const iv = combined.subarray(0, IV_LENGTH);
  const authTag = combined.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = combined.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8'));
}

function encrypt(data: unknown, key: string): string {
  const keyBuffer = Buffer.from(key, 'utf8');
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);

  const jsonString = JSON.stringify(data);
  const encrypted = Buffer.concat([cipher.update(jsonString, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const combined = Buffer.concat([iv, authTag, encrypted]);
  return combined.toString('base64');
}

function reEncrypt(encryptedData: string): string {
  const decrypted = decrypt(encryptedData, OLD_KEY!);
  return encrypt(decrypted, NEW_KEY!);
}

async function main() {
  console.log('🔐 Encryption Key Rotation Script');
  console.log('==================================\n');

  const orm = await MikroORM.init(config);
  const em = orm.em.fork();

  let usersUpdated = 0;
  let groupsUpdated = 0;
  let adminConfigsUpdated = 0;
  let errors: string[] = [];

  try {
    // 1. Migrate user shipping addresses and payment methods
    console.log('📦 Migrating user data...');
    const users = await em.getConnection().execute(`
      SELECT id, email, shipping_address, payment_methods
      FROM "user"
      WHERE shipping_address IS NOT NULL OR payment_methods IS NOT NULL
    `);

    for (const user of users) {
      let updated = false;

      try {
        // Migrate shipping address
        if (user.shipping_address?.encrypted) {
          const newEncrypted = reEncrypt(user.shipping_address.encrypted);
          await em.getConnection().execute(
            `UPDATE "user" SET shipping_address = $1 WHERE id = $2`,
            [JSON.stringify({ encrypted: newEncrypted }), user.id]
          );
          updated = true;
          console.log(`  ✓ User ${user.email}: shipping address migrated`);
        }

        // Migrate payment methods
        if (user.payment_methods?.encrypted) {
          const newEncrypted = reEncrypt(user.payment_methods.encrypted);
          await em.getConnection().execute(
            `UPDATE "user" SET payment_methods = $1 WHERE id = $2`,
            [JSON.stringify({ encrypted: newEncrypted }), user.id]
          );
          updated = true;
          console.log(`  ✓ User ${user.email}: payment methods migrated`);
        }

        if (updated) usersUpdated++;
      } catch (err) {
        errors.push(`User ${user.email}: ${err}`);
        console.log(`  ✗ User ${user.email}: FAILED - ${err}`);
      }
    }

    // 2. Migrate group shipping addresses
    console.log('\n👥 Migrating group data...');
    const groups = await em.getConnection().execute(`
      SELECT id, name, shipping_address
      FROM "group"
      WHERE shipping_address IS NOT NULL
    `);

    for (const group of groups) {
      try {
        if (group.shipping_address?.encrypted) {
          const newEncrypted = reEncrypt(group.shipping_address.encrypted);
          await em.getConnection().execute(
            `UPDATE "group" SET shipping_address = $1 WHERE id = $2`,
            [JSON.stringify({ encrypted: newEncrypted }), group.id]
          );
          groupsUpdated++;
          console.log(`  ✓ Group "${group.name}": shipping address migrated`);
        }
      } catch (err) {
        errors.push(`Group ${group.name}: ${err}`);
        console.log(`  ✗ Group "${group.name}": FAILED - ${err}`);
      }
    }

    // 3. Migrate admin 2FA secrets
    console.log('\n🔑 Migrating admin 2FA configs...');
    const configs = await em.getConnection().execute(`
      SELECT id, totp_secret_encrypted
      FROM "admin2_f_a_config"
      WHERE totp_secret_encrypted IS NOT NULL
    `);

    for (const config of configs) {
      try {
        if (config.totp_secret_encrypted) {
          const newEncrypted = reEncrypt(config.totp_secret_encrypted);
          await em.getConnection().execute(
            `UPDATE "admin2_f_a_config" SET totp_secret_encrypted = $1 WHERE id = $2`,
            [newEncrypted, config.id]
          );
          adminConfigsUpdated++;
          console.log(`  ✓ Admin 2FA config ${config.id}: migrated`);
        }
      } catch (err) {
        errors.push(`Admin 2FA ${config.id}: ${err}`);
        console.log(`  ✗ Admin 2FA config ${config.id}: FAILED - ${err}`);
      }
    }

    // Summary
    console.log('\n==================================');
    console.log('📊 Migration Summary');
    console.log('==================================');
    console.log(`Users updated:        ${usersUpdated}`);
    console.log(`Groups updated:       ${groupsUpdated}`);
    console.log(`Admin configs updated: ${adminConfigsUpdated}`);

    if (errors.length > 0) {
      console.log(`\n❌ Errors (${errors.length}):`);
      errors.forEach((e) => console.log(`  - ${e}`));
      console.log('\n⚠️  Some records failed to migrate. Review errors above.');
    } else {
      console.log('\n✅ All records migrated successfully!');
      console.log('\nNext steps:');
      console.log('1. Update ENCRYPTION_KEY in DigitalOcean App Settings');
      console.log('2. Redeploy the application');
    }
  } finally {
    await orm.close();
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
