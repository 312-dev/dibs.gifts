import crypto from 'crypto';

export function getGravatarUrl(email: string, size: number = 200): string {
  const trimmedEmail = email.trim().toLowerCase();
  const hash = crypto.createHash('md5').update(trimmedEmail).digest('hex');
  return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=404`;
}

export async function checkGravatarExists(email: string): Promise<boolean> {
  try {
    const url = getGravatarUrl(email);
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
}

export function generateRandomAvatar(userId: string): string {
  // Using DiceBear API for random avatars
  const style = 'avataaars';
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${userId}`;
}
