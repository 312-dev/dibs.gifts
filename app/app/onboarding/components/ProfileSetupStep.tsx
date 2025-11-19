import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Textarea } from '@/shared/ui/textarea';
import { DatePicker } from '@/shared/ui/date-picker';

// Generate a pleasant random primary color
function generateRandomPrimaryColor(): string {
  const pleasantColors = [
    '#3b82f6', // Blue
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#f59e0b', // Amber
    '#10b981', // Emerald
    '#06b6d4', // Cyan
    '#6366f1', // Indigo
    '#14b8a6', // Teal
    '#f43f5e', // Rose
    '#84cc16', // Lime
  ];
  return pleasantColors[Math.floor(Math.random() * pleasantColors.length)];
}

interface ProfileSetupStepProps {
  initialData: {
    displayName: string;
    birthDate: string;
    profileColor?: string;
    giftPreferences?: string;
    allowOfflistIdeas: boolean;
  };
  onComplete: (data: Partial<ProfileSetupStepProps['initialData']>) => void;
  onBack: () => void;
}

export function ProfileSetupStep({ initialData, onComplete, onBack }: ProfileSetupStepProps) {
  const [displayName, setDisplayName] = useState(initialData.displayName);
  const [birthDate, setBirthDate] = useState<Date | undefined>(
    initialData.birthDate ? new Date(initialData.birthDate) : undefined
  );
  const [profileColor, setProfileColor] = useState(
    initialData.profileColor || generateRandomPrimaryColor()
  );
  const [giftPreferences, setGiftPreferences] = useState(initialData.giftPreferences || '');
  const [errors, setErrors] = useState<{ displayName?: string; birthDate?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: { displayName?: string; birthDate?: string } = {};

    if (!displayName.trim()) {
      newErrors.displayName = 'Display name is required';
    }

    if (!birthDate) {
      newErrors.birthDate = 'Birth date is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onComplete({
      displayName,
      birthDate: birthDate ? birthDate.toISOString().split('T')[0] : '',
      profileColor,
      giftPreferences,
      allowOfflistIdeas: initialData.allowOfflistIdeas,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Set Up Your Profile</h2>
        <p className="text-muted-foreground">Tell us a bit about yourself</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="displayName">Display Name *</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (errors.displayName) setErrors({ ...errors, displayName: undefined });
            }}
            placeholder="How should we call you?"
            className={errors.displayName ? 'border-destructive' : ''}
            required
          />
          {errors.displayName && <p className="text-destructive text-sm">{errors.displayName}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="birthDate">Birth Date *</Label>
          <DatePicker
            value={birthDate || null}
            onChange={(date) => {
              setBirthDate(date || undefined);
              if (errors.birthDate) setErrors({ ...errors, birthDate: undefined });
            }}
            className={errors.birthDate ? 'border-destructive' : ''}
            placeholder="Pick your birthday"
          />
          {errors.birthDate && <p className="text-destructive text-sm">{errors.birthDate}</p>}
          <p className="text-muted-foreground text-xs">
            We&apos;ll automatically create your birthday wishlist
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profileColor">Profile Color</Label>
          <div className="flex items-center gap-3">
            <Input
              id="profileColor"
              type="color"
              value={profileColor}
              onChange={(e) => setProfileColor(e.target.value)}
              className="h-10 w-20 cursor-pointer"
            />
            <span className="text-muted-foreground text-sm">Choose your accent color</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="giftPreferences">Gift Preferences (Optional)</Label>
          <Textarea
            id="giftPreferences"
            value={giftPreferences}
            onChange={(e) => setGiftPreferences(e.target.value)}
            placeholder="What kinds of gifts do you enjoy? Any preferences or things to avoid?"
            rows={4}
          />
          <p className="text-muted-foreground text-xs">Help others choose great gifts for you</p>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" className="flex-1">
          Continue
        </Button>
      </div>
    </form>
  );
}
