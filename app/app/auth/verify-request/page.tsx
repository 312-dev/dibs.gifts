export default function VerifyRequestPage() {
  return (
    <div className="bg-base-100 flex min-h-screen items-center justify-center">
      <div className="mx-auto w-full max-w-md p-8">
        <div className="bg-base-200 rounded-lg border p-8 text-center">
          <div className="mb-6">
            <svg
              className="text-primary mx-auto h-16 w-16"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 className="mb-4 text-3xl font-bold">Check your email</h1>
          <p className="text-base-content/60 mb-6">
            A sign-in link has been sent to your email address. Click the link in the email to sign
            in.
          </p>
          <div className="bg-base-200 rounded-lg p-4 text-sm">
            <p className="mb-2 font-medium">Tips:</p>
            <ul className="text-base-content/60 space-y-1 text-left">
              <li>• Check your spam folder if you don&apos;t see the email</li>
              <li>• The link will expire in 24 hours</li>
              <li>• You can close this window</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
