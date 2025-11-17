/* eslint-disable no-console */
import { MikroORM } from '@mikro-orm/core';
import config from '../mikro-orm.config';
import { User } from '../entities/user/User.entity';
import { generateAvatar } from '../lib/utils/avatar';

async function createUser() {
  const email = 'gray@grayada.ms';
  const displayName = 'gray';
  const birthDate = new Date('2000-01-01'); // Placeholder - you can update this in your profile

  console.log(`🔌 Connecting to database...`);
  const orm = await MikroORM.init(config);
  const em = orm.em.fork();

  try {
    // Check if user already exists
    const existingUser = await em.findOne(User, { email });
    if (existingUser) {
      console.log(`✅ User ${email} already exists!`);
      await orm.close();
      return;
    }

    // Create new user
    const user = new User(email, displayName, birthDate);
    user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle, user.profileColor);
    user.shippingAddress = { encrypted: '' };

    await em.persistAndFlush(user);
    console.log(`✅ Created user ${email} successfully!`);
    console.log(`   Display Name: ${displayName}`);
    console.log(`   Birth Date: ${birthDate.toISOString()}`);
    console.log(`   You can update these in your account settings.`);
  } catch (error) {
    console.error('❌ Error creating user:', error);
    throw error;
  } finally {
    await orm.close();
  }
}

createUser()
  .then(() => {
    console.log('\n✨ User creation complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 User creation failed:', error);
    process.exit(1);
  });
