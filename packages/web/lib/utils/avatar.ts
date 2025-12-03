export type AvatarStyle = 'thumbs' | 'avataaars' | 'bottts' | 'lorelei';

// A curated palette of pleasant primary colors for avatar backgrounds
const AVATAR_COLORS = [
  '8b5cf6', // violet
  '6366f1', // indigo
  '3b82f6', // blue
  '0ea5e9', // sky
  '14b8a6', // teal
  '22c55e', // green
  '84cc16', // lime
  'eab308', // yellow
  'f97316', // orange
  'ef4444', // red
  'ec4899', // pink
  'a855f7', // purple
];

/**
 * Generate a deterministic color from a seed string
 * Uses simple hash to pick from the color palette
 */
function getColorFromSeed(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

export function generateAvatar(
  userId: string,
  style: AvatarStyle = 'thumbs',
  seed?: string
): string {
  // Using DiceBear API for generated avatars
  // Styles:
  // - thumbs: Geometric/abstract with color backgrounds
  // - avataaars: Cartoon faces (popular, friendly)
  // - bottts: Robots/bots (fun, technical)
  // - lorelei: Illustrated female faces (professional)

  const avatarSeed = seed || userId; // Use custom seed if provided, otherwise use userId
  const colorHex = getColorFromSeed(avatarSeed);

  // For thumbs style, use backgroundColor to integrate the color
  if (style === 'thumbs') {
    return `https://api.dicebear.com/7.x/${style}/svg?seed=${avatarSeed}&backgroundColor=${colorHex}`;
  }

  // For other styles, use backgroundType=gradientLinear with the color
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${avatarSeed}&backgroundColor=${colorHex}&backgroundType=gradientLinear`;
}

export function getAvatarUrl(user: {
  customAvatarUrl?: string | null;
  generatedAvatarUrl?: string | null;
  avatarStyle?: AvatarStyle;
  avatarSeed?: string | null;
  id: string;
}): string {
  // Simple 2-tier avatar priority:
  // 1. Custom uploaded avatar
  // 2. Generated avatar (with selected style and random color)

  if (user.customAvatarUrl) {
    return user.customAvatarUrl;
  }

  if (user.generatedAvatarUrl) {
    return user.generatedAvatarUrl;
  }

  // Fallback: generate on-the-fly if no generatedAvatarUrl exists
  const style = user.avatarStyle || 'thumbs';
  const seed = user.avatarSeed || undefined;
  return generateAvatar(user.id, style, seed);
}
