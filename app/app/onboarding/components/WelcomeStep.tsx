import { Button } from '@/shared/ui/button';

interface WelcomeStepProps {
  onContinue: () => void;
}

export function WelcomeStep({ onContinue }: WelcomeStepProps) {
  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold">Welcome to Adams Family Wishlist!</h1>
        <p className="text-muted-foreground text-xl">Let&apos;s get you set up in just a few steps</p>
      </div>

      <div className="mx-auto max-w-md space-y-4 py-8 text-left">
        <div className="flex gap-4">
          <div className="text-3xl">🎁</div>
          <div>
            <h3 className="mb-1 font-semibold">Create & Share Wishlists</h3>
            <p className="text-muted-foreground text-sm">
              Make wishlists for birthdays, holidays, and special occasions
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="text-3xl">👨‍👩‍👧‍👦</div>
          <div>
            <h3 className="mb-1 font-semibold">Connect with Family & Friends</h3>
            <p className="text-muted-foreground text-sm">
              Create groups to share wishlists and coordinate gift-giving
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="text-3xl">🔒</div>
          <div>
            <h3 className="mb-1 font-semibold">Private & Secure</h3>
            <p className="text-muted-foreground text-sm">
              Your information is encrypted and private by default
            </p>
          </div>
        </div>
      </div>

      <div className="pt-6">
        <Button onClick={onContinue} size="lg" className="px-12">
          Get Started
        </Button>
      </div>
    </div>
  );
}
