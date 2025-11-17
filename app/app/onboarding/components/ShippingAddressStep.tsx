import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

interface ShippingAddressStepProps {
  initialData?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  onComplete: (data: { shippingAddress: ShippingAddressStepProps['initialData'] }) => void;
  onBack: () => void;
  isSubmitting: boolean;
}

export function ShippingAddressStep({
  initialData,
  onComplete,
  onBack,
  isSubmitting,
}: ShippingAddressStepProps) {
  const [street, setStreet] = useState(initialData?.street || '');
  const [city, setCity] = useState(initialData?.city || '');
  const [state, setState] = useState(initialData?.state || '');
  const [zipCode, setZipCode] = useState(initialData?.zipCode || '');
  const [country, setCountry] = useState(initialData?.country || 'United States');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};

    if (!street.trim()) newErrors.street = 'Street address is required';
    if (!city.trim()) newErrors.city = 'City is required';
    if (!state.trim()) newErrors.state = 'State is required';
    if (!zipCode.trim()) newErrors.zipCode = 'Zip code is required';
    if (!country.trim()) newErrors.country = 'Country is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onComplete({
      shippingAddress: {
        street,
        city,
        state,
        zipCode,
        country,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Shipping Address</h2>
        <p className="text-muted-foreground">This helps group members know where to send gifts</p>
      </div>

      <div className="bg-muted/50 border-border space-y-1 rounded-lg border p-4">
        <div className="flex items-start gap-2">
          <span className="text-lg">🔒</span>
          <div className="text-sm">
            <p className="font-medium">Your address is encrypted and private</p>
            <p className="text-muted-foreground">
              Only members of groups you join can see your shipping address
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="street">Street Address *</Label>
          <Input
            id="street"
            value={street}
            onChange={(e) => {
              setStreet(e.target.value);
              if (errors.street) {
                const { street: _street, ...rest } = errors;
                setErrors(rest);
              }
            }}
            placeholder="123 Main Street"
            className={errors.street ? 'border-destructive' : ''}
            required
          />
          {errors.street && <p className="text-destructive text-sm">{errors.street}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (errors.city) {
                  const { city: _city, ...rest } = errors;
                  setErrors(rest);
                }
              }}
              placeholder="New York"
              className={errors.city ? 'border-destructive' : ''}
              required
            />
            {errors.city && <p className="text-destructive text-sm">{errors.city}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="state">State *</Label>
            <Input
              id="state"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                if (errors.state) {
                  const { state: _state, ...rest } = errors;
                  setErrors(rest);
                }
              }}
              placeholder="NY"
              className={errors.state ? 'border-destructive' : ''}
              required
            />
            {errors.state && <p className="text-destructive text-sm">{errors.state}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="zipCode">Zip Code *</Label>
            <Input
              id="zipCode"
              value={zipCode}
              onChange={(e) => {
                setZipCode(e.target.value);
                if (errors.zipCode) {
                  const { zipCode: _zipCode, ...rest } = errors;
                  setErrors(rest);
                }
              }}
              placeholder="10001"
              className={errors.zipCode ? 'border-destructive' : ''}
              required
            />
            {errors.zipCode && <p className="text-destructive text-sm">{errors.zipCode}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="country">Country *</Label>
            <Input
              id="country"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                if (errors.country) {
                  const { country: _country, ...rest } = errors;
                  setErrors(rest);
                }
              }}
              placeholder="United States"
              className={errors.country ? 'border-destructive' : ''}
              required
            />
            {errors.country && <p className="text-destructive text-sm">{errors.country}</p>}
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Back
        </Button>
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? 'Completing Setup...' : 'Complete Setup'}
        </Button>
      </div>
    </form>
  );
}
