export function CompletionStep() {
  return (
    <div className="space-y-6 py-12 text-center">
      <div className="text-6xl">✨</div>
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">All Set!</h2>
        <p className="text-muted-foreground text-lg">
          Your account is ready. Redirecting to your dashboard...
        </p>
      </div>
      <div className="flex justify-center">
        <div className="border-primary h-8 w-8 animate-spin rounded-full border-4 border-t-transparent" />
      </div>
    </div>
  );
}
