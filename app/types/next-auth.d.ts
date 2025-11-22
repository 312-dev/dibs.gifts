import { DefaultSession, DefaultUser } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id?: string;
      customAvatarUrl?: string | null;
      generatedAvatarUrl?: string | null;
      avatarStyle?: string | null;
      avatarSeed?: string | null;
      profileColor?: string | null;
    } & DefaultSession['user'];
  }

  interface User extends DefaultUser {
    customAvatarUrl?: string | null;
    generatedAvatarUrl?: string | null;
    avatarStyle?: string | null;
    avatarSeed?: string | null;
    profileColor?: string | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    customAvatarUrl?: string | null;
    generatedAvatarUrl?: string | null;
    avatarStyle?: string | null;
    avatarSeed?: string | null;
    profileColor?: string | null;
  }
}
