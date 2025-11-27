import { Metadata } from 'next';
import { PageContainer } from '@/shared/components/PageContainer';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for dib.gifts - Learn how we collect, use, and protect your personal data.',
};

export default function PrivacyPolicyPage() {
  const lastUpdated = 'November 27, 2025';
  const contactEmail = 'privacy@dib.gifts';

  return (
    <PageContainer size="md">
      <div className="prose prose-base max-w-none">
        <h1 className="text-3xl font-bold text-base-content mb-2">Privacy Policy</h1>
        <p className="text-base-content/60 text-sm mb-8">Last updated: {lastUpdated}</p>

        <div className="alert alert-info mb-8">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <span>This policy explains how dib.gifts collects, uses, and protects your personal information in compliance with the General Data Protection Regulation (GDPR).</span>
        </div>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">1. Data Controller</h2>
          <p className="text-base-content/80 mb-4">
            dib.gifts is the data controller responsible for your personal data. If you have questions about this privacy policy or our data practices, please contact us at{' '}
            <a href={`mailto:${contactEmail}`} className="link link-primary">{contactEmail}</a>.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">2. Personal Data We Collect</h2>
          <p className="text-base-content/80 mb-4">We collect the following categories of personal data:</p>

          <div className="overflow-x-auto mb-4">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Data Type</th>
                  <th>Purpose</th>
                  <th>Legal Basis</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Email Address</strong></td>
                  <td>Account identification, authentication, notifications</td>
                  <td>Contract performance, Consent</td>
                </tr>
                <tr>
                  <td><strong>Display Name</strong></td>
                  <td>Identification to other users in groups</td>
                  <td>Contract performance</td>
                </tr>
                <tr>
                  <td><strong>Birth Date</strong></td>
                  <td>Birthday wishlist features, age display (optional)</td>
                  <td>Contract performance, Consent</td>
                </tr>
                <tr>
                  <td><strong>Shipping Address</strong> (optional)</td>
                  <td>Gift delivery coordination</td>
                  <td>Consent</td>
                </tr>
                <tr>
                  <td><strong>Profile Avatar</strong></td>
                  <td>Visual identification</td>
                  <td>Contract performance</td>
                </tr>
                <tr>
                  <td><strong>Wishlist Data</strong></td>
                  <td>Core service functionality</td>
                  <td>Contract performance</td>
                </tr>
                <tr>
                  <td><strong>Comments & Messages</strong></td>
                  <td>Communication with group members</td>
                  <td>Contract performance</td>
                </tr>
                <tr>
                  <td><strong>Reactions</strong></td>
                  <td>Expressing interest in wishlist items</td>
                  <td>Contract performance</td>
                </tr>
                <tr>
                  <td><strong>Push Subscription Data</strong></td>
                  <td>Delivering push notifications to your devices</td>
                  <td>Consent</td>
                </tr>
                <tr>
                  <td><strong>Device Information</strong></td>
                  <td>Identifying devices for push notifications (browser type, OS)</td>
                  <td>Consent</td>
                </tr>
                <tr>
                  <td><strong>Preferences</strong></td>
                  <td>Customizing your experience</td>
                  <td>Contract performance</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">3. How We Use Your Data</h2>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li><strong>Account Management:</strong> Creating and managing your user account</li>
            <li><strong>Service Delivery:</strong> Enabling wishlist creation, sharing, and group collaboration</li>
            <li><strong>Authentication:</strong> Verifying your identity via email magic links or password</li>
            <li><strong>Notifications:</strong> Sending email and push notifications about group activities (with your consent)</li>
            <li><strong>Push Notifications:</strong> Delivering real-time updates to your subscribed devices</li>
            <li><strong>Bookmarklet Feature:</strong> Token-based authentication for adding items from external websites</li>
            <li><strong>URL Metadata Fetching:</strong> Retrieving product information when you add items via URL</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">4. Data Security</h2>
          <p className="text-base-content/80 mb-4">We implement appropriate technical and organizational measures to protect your data:</p>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li><strong>Encryption:</strong> Shipping addresses are encrypted at rest using AES encryption</li>
            <li><strong>Password Security:</strong> Passwords are hashed using bcrypt with strong salt rounds</li>
            <li><strong>Secure Sessions:</strong> JWT-based sessions with automatic expiration</li>
            <li><strong>Token Expiration:</strong> Bookmarklet tokens expire after 90 days</li>
            <li><strong>Access Controls:</strong> Group-based permissions control data visibility</li>
            <li><strong>Push Encryption:</strong> Push notification subscriptions use Web Push Protocol encryption</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">5. Data Sharing</h2>
          <p className="text-base-content/80 mb-4">Your data may be shared in the following circumstances:</p>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li><strong>Within Groups:</strong> Your display name, avatar, wishlists, and comments are visible to group members based on your visibility settings</li>
            <li><strong>Email Service:</strong> We use SMTP services to send notification emails (email address and notification content)</li>
            <li><strong>Push Service:</strong> We use Web Push services to deliver push notifications to your subscribed devices</li>
            <li><strong>Public Wishlists:</strong> If you set a wishlist to public, its contents are accessible via shareable link</li>
          </ul>
          <p className="text-base-content/80 mt-4">We do not sell your personal data to third parties.</p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">6. Data Retention</h2>
          <div className="overflow-x-auto mb-4">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Data Type</th>
                  <th>Retention Period</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Account Data</td>
                  <td>Until you delete your account</td>
                </tr>
                <tr>
                  <td>Wishlists & Items</td>
                  <td>Until deleted by you or account deletion</td>
                </tr>
                <tr>
                  <td>Email Verification Tokens</td>
                  <td>24 hours</td>
                </tr>
                <tr>
                  <td>Password Reset Tokens</td>
                  <td>1 hour</td>
                </tr>
                <tr>
                  <td>Bookmarklet Tokens</td>
                  <td>90 days (renewable)</td>
                </tr>
                <tr>
                  <td>Session Data</td>
                  <td>7 days</td>
                </tr>
                <tr>
                  <td>Notifications</td>
                  <td>Until read and cleared, or account deletion</td>
                </tr>
                <tr>
                  <td>Push Subscriptions</td>
                  <td>Until unsubscribed, device inactive, or account deletion</td>
                </tr>
                <tr>
                  <td>Reactions</td>
                  <td>Until removed by you, item deletion, or account deletion</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">7. Your Rights (GDPR)</h2>
          <p className="text-base-content/80 mb-4">Under GDPR, you have the following rights:</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card bg-base-200">
              <div className="card-body p-4">
                <h3 className="font-semibold text-base-content">Right of Access</h3>
                <p className="text-sm text-base-content/70">Request a copy of your personal data</p>
              </div>
            </div>
            <div className="card bg-base-200">
              <div className="card-body p-4">
                <h3 className="font-semibold text-base-content">Right to Rectification</h3>
                <p className="text-sm text-base-content/70">Correct inaccurate personal data</p>
              </div>
            </div>
            <div className="card bg-base-200">
              <div className="card-body p-4">
                <h3 className="font-semibold text-base-content">Right to Erasure</h3>
                <p className="text-sm text-base-content/70">Delete your account and all associated data</p>
              </div>
            </div>
            <div className="card bg-base-200">
              <div className="card-body p-4">
                <h3 className="font-semibold text-base-content">Right to Data Portability</h3>
                <p className="text-sm text-base-content/70">Export your data in a portable format</p>
              </div>
            </div>
            <div className="card bg-base-200">
              <div className="card-body p-4">
                <h3 className="font-semibold text-base-content">Right to Restrict Processing</h3>
                <p className="text-sm text-base-content/70">Limit how we process your data</p>
              </div>
            </div>
            <div className="card bg-base-200">
              <div className="card-body p-4">
                <h3 className="font-semibold text-base-content">Right to Object</h3>
                <p className="text-sm text-base-content/70">Object to certain types of processing</p>
              </div>
            </div>
          </div>
          <p className="text-base-content/80 mt-4">
            To exercise these rights, visit your{' '}
            <Link href="/account" className="link link-primary">Account Settings</Link>{' '}
            or contact us at <a href={`mailto:${contactEmail}`} className="link link-primary">{contactEmail}</a>.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">8. Exercising Your Rights</h2>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li><strong>Access & Export:</strong> Use the &quot;Download My Data&quot; feature in Account Settings</li>
            <li><strong>Rectification:</strong> Edit your profile information in Account Settings</li>
            <li><strong>Erasure:</strong> Use the &quot;Delete Account&quot; option in Account Settings</li>
            <li><strong>Email Preferences:</strong> Manage email notification settings in Account Settings</li>
            <li><strong>Push Notifications:</strong> Enable, disable, or manage push notifications and devices in Account Settings</li>
          </ul>
        </section>

        <section id="cookies" className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">9. Cookies & Local Storage</h2>
          <p className="text-base-content/80 mb-4">We use minimal browser storage:</p>

          <div className="overflow-x-auto mb-4">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Purpose</th>
                  <th>Duration</th>
                  <th>Required</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Session Cookie</strong></td>
                  <td>Authentication and maintaining your logged-in state</td>
                  <td>7 days</td>
                  <td>Yes (essential)</td>
                </tr>
                <tr>
                  <td><strong>Theme Preference</strong> (localStorage)</td>
                  <td>Remembering your dark/light mode choice</td>
                  <td>Permanent</td>
                  <td>No (preference)</td>
                </tr>
                <tr>
                  <td><strong>Cookie Consent</strong> (localStorage)</td>
                  <td>Remembering your cookie consent choice</td>
                  <td>Permanent</td>
                  <td>No (preference)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-medium text-base-content mb-3">Service Worker & PWA</h3>
          <p className="text-base-content/80 mb-4">
            dib.gifts can be installed as a Progressive Web App (PWA). When installed or when push notifications are enabled, a service worker is registered on your device. The service worker:
          </p>
          <ul className="list-disc list-inside text-base-content/80 space-y-2 mb-4">
            <li>Enables push notification delivery when the app is not open</li>
            <li>Does not cache or store your personal data offline</li>
            <li>Can be unregistered at any time through your browser settings</li>
          </ul>

          <div className="alert alert-success mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span>We do <strong>not</strong> use third-party tracking cookies, analytics services, or advertising cookies.</span>
          </div>

          <p className="text-base-content/80">
            You can manage your cookie preferences at any time. Essential cookies cannot be disabled as they are required for the service to function. Preference cookies can be cleared by deleting your browser&apos;s local storage data.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">10. Children&apos;s Privacy</h2>
          <p className="text-base-content/80">
            dib.gifts is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13. If you believe we have collected information from a child under 13, please contact us immediately.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">11. Changes to This Policy</h2>
          <p className="text-base-content/80">
            We may update this privacy policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the &quot;Last updated&quot; date. We encourage you to review this policy periodically.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">12. Contact Us</h2>
          <p className="text-base-content/80 mb-4">
            If you have questions about this privacy policy or wish to exercise your data protection rights, please contact us:
          </p>
          <div className="card bg-base-200">
            <div className="card-body">
              <p className="text-base-content"><strong>Email:</strong> <a href={`mailto:${contactEmail}`} className="link link-primary">{contactEmail}</a></p>
              <p className="text-base-content"><strong>Response Time:</strong> We aim to respond within 30 days</p>
            </div>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">13. Supervisory Authority</h2>
          <p className="text-base-content/80">
            If you are not satisfied with our response to your privacy concerns, you have the right to lodge a complaint with your local data protection supervisory authority.
          </p>
        </section>

        <div className="divider"></div>

        <div className="flex justify-between items-center text-sm text-base-content/60">
          <Link href="/" className="link link-hover">Back to Home</Link>
          <Link href="/terms" className="link link-hover">Terms of Service</Link>
        </div>
      </div>
    </PageContainer>
  );
}
