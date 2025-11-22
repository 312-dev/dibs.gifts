import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Textarea } from '@/shared/ui/textarea';

interface ProfileSetupStepProps {
  initialData: {
    displayName: string;
    birthDate: string;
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
      giftPreferences,
      allowOfflistIdeas: initialData.allowOfflistIdeas,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Set Up Your Profile</h2>
        <p className="text-base-content/60">Tell us a bit about yourself</p>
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
            className={errors.displayName ? 'border-error' : ''}
            required
          />
          {errors.displayName && <p className="text-error text-sm">{errors.displayName}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="birthDate">Birth Date *</Label>
          <input
            type="date"
            id="birthDate"
            value={birthDate ? birthDate.toISOString().split('T')[0] : ''}
            onChange={(e) => {
              const date = e.target.value ? new Date(e.target.value + 'T12:00:00') : undefined;
              setBirthDate(date);
              if (errors.birthDate) setErrors({ ...errors, birthDate: undefined });
            }}
            className={`input w-full ${errors.birthDate ? 'border-error' : ''}`}
          />
          {errors.birthDate && <p className="text-error text-sm">{errors.birthDate}</p>}
          <p className="text-base-content/60 text-xs">
            We&apos;ll automatically create your birthday wishlist
          </p>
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
          <p className="text-base-content/60 text-xs">Help others choose great gifts for you</p>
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
