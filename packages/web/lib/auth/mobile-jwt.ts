import { SignJWT, jwtVerify, JWTPayload } from 'jose';

// JWT secret - use AUTH_SECRET from NextAuth or a separate mobile secret
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'development-secret-change-me'
);

// Token expiration time (7 days for mobile - longer than web for UX)
const TOKEN_EXPIRATION = '7d';

export interface MobileJWTPayload extends JWTPayload {
  userId: string;
  email: string;
  sessionVersion: number;
}

/**
 * Create a JWT token for mobile authentication
 */
export async function createMobileToken(payload: {
  userId: string;
  email: string;
  sessionVersion: number;
}): Promise<string> {
  const token = await new SignJWT({
    userId: payload.userId,
    email: payload.email,
    sessionVersion: payload.sessionVersion,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRATION)
    .setIssuer('dibgifts-mobile')
    .setAudience('dibgifts-api')
    .sign(secret);

  return token;
}

/**
 * Verify and decode a mobile JWT token
 */
export async function verifyMobileToken(token: string): Promise<MobileJWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: 'dibgifts-mobile',
      audience: 'dibgifts-api',
    });

    return payload as MobileJWTPayload;
  } catch {
    return null;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7);
}
