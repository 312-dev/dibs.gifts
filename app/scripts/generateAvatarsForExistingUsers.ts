#!/usr/bin/env tsx
/* eslint-disable no-console */
/**
 * Migration script to generate colored avatars for existing users
 * Run with: npx tsx app/scripts/generateAvatarsForExistingUsers.ts
 */

import { MikroORM } from '@mikro-orm/core';
import config from '../mikro-orm.config';
import { User } from '../entities/user/User.entity';
import { generateAvatar } from '../lib/utils/avatar';

async function main() {
  console.log('🚀 Starting avatar generation for existing users...\n');

  const orm = await MikroORM.init(config);
  const em = orm.em.fork();

  try {
    // Find all users without generated avatars
    const users = await em.find(User, {
      generatedAvatarUrl: null,
    });

    console.log(`Found ${users.length} users without generated avatars\n`);

    let updated = 0;
    for (const user of users) {
      // Generate avatar with user's profile color and style
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle, user.profileColor);
      updated++;

      console.log(`✅ Generated avatar for ${user.displayName} (${user.email})`);
      console.log(`   Style: ${user.avatarStyle || 'thumbs'}`);
      console.log(`   Color: ${user.profileColor || 'default'}`);
      console.log(`   Avatar: ${user.generatedAvatarUrl}\n`);
    }

    // Save all changes
    await em.flush();

    console.log(`\n🎉 Successfully generated avatars for ${updated} users!`);
  } catch (error) {
    console.error('❌ Error generating avatars:', error);
    process.exit(1);
  } finally {
    await orm.close();
  }
}

main();
