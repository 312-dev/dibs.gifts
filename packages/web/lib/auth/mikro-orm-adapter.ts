/**
 * Custom MikroORM adapter for Auth.js
 * Compatible with MikroORM v6 and integrates with existing User entity
 */
import type { Adapter, AdapterUser, AdapterAccount, AdapterSession } from 'next-auth/adapters';
import type { EntityManager } from '@mikro-orm/core';
import { User, SystemRole } from '../../entities/user/User.entity';
import { Account } from '../../entities/auth/Account.entity';
import { Session } from '../../entities/auth/Session.entity';
import { VerificationToken } from '../../entities/auth/VerificationToken.entity';
import { generateAvatar } from '../utils/avatar';

/**
 * Check if email matches the configured SUPER_ADMIN_EMAIL environment variable
 */
function getSuperAdminEmail(): string | undefined {
  return process.env.SUPER_ADMIN_EMAIL?.toLowerCase().trim();
}

function userToAdapterUser(user: User): AdapterUser {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified ?? null,
    name: user.displayName,
    image: user.customAvatarUrl || user.generatedAvatarUrl || null,
  };
}

export function MikroOrmAdapter(getEM: () => Promise<EntityManager>): Adapter {
  return {
    async createUser(data) {
      const em = await getEM();
      const displayName = data.name || data.email.split('@')[0];
      const birthDate = new Date('2000-01-01'); // Placeholder - user can update later

      const user = new User(data.email, displayName, birthDate);
      user.emailVerified = data.emailVerified ?? undefined;
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle);
      user.shippingAddress = { encrypted: '' };

      // Check if this user should be the initial SUPER_ADMIN
      const superAdminEmail = getSuperAdminEmail();
      if (superAdminEmail && data.email.toLowerCase().trim() === superAdminEmail) {
        user.systemRole = SystemRole.SUPER_ADMIN;
        console.log(`[Auth] Granted SUPER_ADMIN role to initial admin: ${data.email}`);
      }

      await em.persistAndFlush(user);
      return userToAdapterUser(user);
    },

    async getUser(id) {
      const em = await getEM();
      const user = await em.findOne(User, { id });
      return user ? userToAdapterUser(user) : null;
    },

    async getUserByEmail(email) {
      const em = await getEM();
      const user = await em.findOne(User, { email });
      return user ? userToAdapterUser(user) : null;
    },

    async getUserByAccount({ providerAccountId, provider }) {
      const em = await getEM();
      const account = await em.findOne(
        Account,
        { provider, providerAccountId },
        { populate: ['user'] }
      );
      return account?.user ? userToAdapterUser(account.user) : null;
    },

    async updateUser(data) {
      const em = await getEM();
      const user = await em.findOneOrFail(User, { id: data.id });

      if (data.name !== undefined && data.name !== null) user.displayName = data.name;
      if (data.email !== undefined) user.email = data.email;
      if (data.emailVerified !== undefined) user.emailVerified = data.emailVerified ?? undefined;
      if (data.image !== undefined) user.customAvatarUrl = data.image ?? undefined;

      await em.flush();
      return userToAdapterUser(user);
    },

    async deleteUser(userId) {
      const em = await getEM();
      const user = await em.findOne(User, { id: userId });
      if (user) {
        await em.removeAndFlush(user);
      }
    },

    async linkAccount(data) {
      const em = await getEM();
      const user = await em.findOneOrFail(User, { id: data.userId });

      const account = new Account();
      account.user = user;
      account.type = data.type;
      account.provider = data.provider;
      account.providerAccountId = data.providerAccountId;
      account.refreshToken = data.refresh_token ?? undefined;
      account.accessToken = data.access_token ?? undefined;
      account.expiresAt = data.expires_at ?? undefined;
      account.tokenType = data.token_type ?? undefined;
      account.scope = data.scope ?? undefined;
      account.idToken = data.id_token ?? undefined;
      account.sessionState = typeof data.session_state === 'string' ? data.session_state : undefined;

      await em.persistAndFlush(account);
      return data as AdapterAccount;
    },

    async unlinkAccount({ providerAccountId, provider }) {
      const em = await getEM();
      const account = await em.findOne(Account, { provider, providerAccountId });
      if (account) {
        await em.removeAndFlush(account);
      }
    },

    async createSession(data) {
      const em = await getEM();
      const user = await em.findOneOrFail(User, { id: data.userId });

      const session = new Session();
      session.sessionToken = data.sessionToken;
      session.user = user;
      session.expires = data.expires;

      await em.persistAndFlush(session);
      return {
        sessionToken: session.sessionToken,
        userId: user.id,
        expires: session.expires,
      };
    },

    async getSessionAndUser(sessionToken) {
      const em = await getEM();
      const session = await em.findOne(
        Session,
        { sessionToken },
        { populate: ['user'] }
      );

      if (!session) return null;

      return {
        session: {
          sessionToken: session.sessionToken,
          userId: session.user.id,
          expires: session.expires,
        } as AdapterSession,
        user: userToAdapterUser(session.user),
      };
    },

    async updateSession(data) {
      const em = await getEM();
      const session = await em.findOne(Session, { sessionToken: data.sessionToken });

      if (!session) return null;

      if (data.expires) session.expires = data.expires;

      await em.flush();
      return {
        sessionToken: session.sessionToken,
        userId: session.user.id,
        expires: session.expires,
      };
    },

    async deleteSession(sessionToken) {
      const em = await getEM();
      const session = await em.findOne(Session, { sessionToken });
      if (session) {
        await em.removeAndFlush(session);
      }
    },

    async createVerificationToken(data) {
      const em = await getEM();
      const token = new VerificationToken();
      token.identifier = data.identifier;
      token.token = data.token;
      token.expires = data.expires;

      await em.persistAndFlush(token);
      return {
        identifier: token.identifier,
        token: token.token,
        expires: token.expires,
      };
    },

    async useVerificationToken({ identifier, token }) {
      const em = await getEM();
      const verificationToken = await em.findOne(VerificationToken, {
        identifier,
        token,
      });

      if (!verificationToken) return null;

      await em.removeAndFlush(verificationToken);
      return {
        identifier: verificationToken.identifier,
        token: verificationToken.token,
        expires: verificationToken.expires,
      };
    },
  };
}
