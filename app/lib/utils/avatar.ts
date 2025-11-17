export type AvatarStyle = 'thumbs' | 'avataaars' | 'bottts' | 'lorelei';

export function generateAvatar(
  userId: string,
  style: AvatarStyle = 'thumbs',
  profileColor?: string,
  seed?: string
): string {
  // Using DiceBear API for generated avatars
  // Styles:
  // - thumbs: Geometric/abstract with color backgrounds
  // - avataaars: Cartoon faces (popular, friendly)
  // - bottts: Robots/bots (fun, technical)
  // - lorelei: Illustrated female faces (professional)

  const colorHex = profileColor ? profileColor.replace('#', '') : '8b5cf6';
  const avatarSeed = seed || userId; // Use custom seed if provided, otherwise use userId

  // For thumbs style, use backgroundColor to integrate profile color
  if (style === 'thumbs') {
    return `https://api.dicebear.com/7.x/${style}/svg?seed=${avatarSeed}&backgroundColor=${colorHex}`;
  }

  // For other styles, use backgroundType=gradientLinear with profile color
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${avatarSeed}&backgroundColor=${colorHex}&backgroundType=gradientLinear`;
}

export function getAvatarUrl(user: {
  customAvatarUrl?: string | null;
  generatedAvatarUrl?: string | null;
  avatarStyle?: AvatarStyle;
  avatarSeed?: string | null;
  id: string;
  profileColor?: string | null;
}): string {
  // Simple 2-tier avatar priority:
  // 1. Custom uploaded avatar
  // 2. Generated avatar (with selected style and profile color)

  if (user.customAvatarUrl) {
    return user.customAvatarUrl;
  }

  if (user.generatedAvatarUrl) {
    return user.generatedAvatarUrl;
  }

  // Fallback: generate on-the-fly if no generatedAvatarUrl exists
  const style = user.avatarStyle || 'thumbs';
  const color = user.profileColor || undefined;
  const seed = user.avatarSeed || undefined;
  return generateAvatar(user.id, style, color, seed);
}
