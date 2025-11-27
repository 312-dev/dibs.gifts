import { Metadata } from 'next';
import { PageContainer } from '@/shared/components/PageContainer';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for dib.gifts - The rules and guidelines for using our wishlist service.',
};

export default function TermsOfServicePage() {
  const lastUpdated = 'November 27, 2025';
  const contactEmail = 'support@dib.gifts';

  return (
    <PageContainer size="md">
      <div className="prose prose-base max-w-none">
        <h1 className="text-3xl font-bold text-base-content mb-2">Terms of Service</h1>
        <p className="text-base-content/60 text-sm mb-8">Last updated: {lastUpdated}</p>

        <div className="alert alert-info mb-8">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <span>By using dib.gifts, you agree to these terms. Please read them carefully.</span>
        </div>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">1. Acceptance of Terms</h2>
          <p className="text-base-content/80 mb-4">
            By accessing or using dib.gifts (&quot;the Service&quot;), you agree to be bound by these Terms of Service (&quot;Terms&quot;). If you do not agree to these Terms, you may not use the Service.
          </p>
          <p className="text-base-content/80">
            These Terms apply to all visitors, users, and others who access or use the Service.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">2. Description of Service</h2>
          <p className="text-base-content/80 mb-4">
            dib.gifts is a wishlist management and gift coordination platform that allows users to:
          </p>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li>Create and manage personal wishlists</li>
            <li>Join groups to share wishlists with family and friends</li>
            <li>Coordinate gift-giving by &quot;dibbing&quot; items</li>
            <li>React to and comment on wishlist items</li>
            <li>Communicate with group members about gifts</li>
            <li>Add items from external websites using the bookmarklet feature</li>
            <li>Receive push notifications about group activity (with your consent)</li>
            <li>Install the service as a Progressive Web App (PWA)</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">3. User Accounts</h2>
          <h3 className="text-lg font-medium text-base-content mb-2">3.1 Account Creation</h3>
          <p className="text-base-content/80 mb-4">
            To use certain features of the Service, you must create an account. You agree to provide accurate, current, and complete information during registration.
          </p>

          <h3 className="text-lg font-medium text-base-content mb-2">3.2 Account Security</h3>
          <p className="text-base-content/80 mb-4">
            You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.
          </p>

          <h3 className="text-lg font-medium text-base-content mb-2">3.3 Age Requirements</h3>
          <p className="text-base-content/80">
            You must be at least 13 years old to use this Service. If you are under 18, you must have parental consent to use the Service.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">4. User Conduct</h2>
          <p className="text-base-content/80 mb-4">You agree not to:</p>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li>Use the Service for any unlawful purpose</li>
            <li>Harass, abuse, or harm other users</li>
            <li>Impersonate any person or entity</li>
            <li>Upload or share content that is offensive, harmful, or violates others&apos; rights</li>
            <li>Attempt to gain unauthorized access to the Service or other users&apos; accounts</li>
            <li>Use automated systems (bots, scrapers) to access the Service without permission</li>
            <li>Interfere with or disrupt the Service or servers</li>
            <li>Share your bookmarklet token with others</li>
            <li>Misuse push notifications or attempt to spam other users</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">5. User Content</h2>
          <h3 className="text-lg font-medium text-base-content mb-2">5.1 Your Content</h3>
          <p className="text-base-content/80 mb-4">
            You retain ownership of content you create on the Service (wishlists, comments, reactions, etc.). By posting content, you grant us a non-exclusive license to display and distribute that content as necessary to provide the Service.
          </p>

          <h3 className="text-lg font-medium text-base-content mb-2">5.2 Content Responsibility</h3>
          <p className="text-base-content/80">
            You are solely responsible for the content you post. We do not endorse or verify user content and are not liable for any content posted by users.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">6. Privacy</h2>
          <p className="text-base-content/80">
            Your use of the Service is also governed by our{' '}
            <Link href="/privacy" className="link link-primary">Privacy Policy</Link>, which describes how we collect, use, and protect your personal information. By using the Service, you consent to the collection and use of your information as described in the Privacy Policy.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">7. Third-Party Links</h2>
          <p className="text-base-content/80">
            The Service may contain links to third-party websites (e.g., product URLs in wishlists). We are not responsible for the content, privacy practices, or availability of these external sites. Using the bookmarklet feature to add items from external websites does not imply any endorsement or affiliation with those sites.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">8. Intellectual Property</h2>
          <p className="text-base-content/80 mb-4">
            The Service and its original content (excluding user-generated content) are owned by dib.gifts and are protected by copyright, trademark, and other intellectual property laws.
          </p>
          <p className="text-base-content/80">
            Product images and descriptions added via URLs remain the property of their respective owners.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">9. Service Availability</h2>
          <p className="text-base-content/80 mb-4">
            We strive to maintain Service availability but do not guarantee uninterrupted access. We may:
          </p>
          <ul className="list-disc list-inside text-base-content/80 space-y-2">
            <li>Modify or discontinue features with or without notice</li>
            <li>Perform maintenance that temporarily interrupts access</li>
            <li>Suspend or terminate accounts that violate these Terms</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">10. Disclaimer of Warranties</h2>
          <div className="alert alert-warning mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <span className="text-sm">THE SERVICE IS PROVIDED &quot;AS IS&quot; WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED.</span>
          </div>
          <p className="text-base-content/80">
            We do not warrant that the Service will be error-free, secure, or available at all times. We disclaim all warranties, including implied warranties of merchantability, fitness for a particular purpose, and non-infringement.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">11. Limitation of Liability</h2>
          <p className="text-base-content/80">
            To the maximum extent permitted by law, dib.gifts shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible losses resulting from your use of the Service.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">12. Termination</h2>
          <p className="text-base-content/80 mb-4">
            You may terminate your account at any time through your Account Settings. We may terminate or suspend your account immediately, without prior notice, for conduct that we believe violates these Terms or is harmful to other users, us, or third parties.
          </p>
          <p className="text-base-content/80">
            Upon termination, your right to use the Service will cease immediately. See our <Link href="/privacy" className="link link-primary">Privacy Policy</Link> for information about data retention after account deletion.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">13. Changes to Terms</h2>
          <p className="text-base-content/80">
            We reserve the right to modify these Terms at any time. We will notify users of material changes by updating the &quot;Last updated&quot; date and, where appropriate, providing notice through the Service. Your continued use of the Service after changes constitutes acceptance of the new Terms.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">14. Governing Law</h2>
          <p className="text-base-content/80">
            These Terms shall be governed by and construed in accordance with applicable laws, without regard to conflict of law principles.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-base-content mb-4">15. Contact Us</h2>
          <p className="text-base-content/80 mb-4">
            If you have questions about these Terms of Service, please contact us:
          </p>
          <div className="card bg-base-200">
            <div className="card-body">
              <p className="text-base-content"><strong>Email:</strong> <a href={`mailto:${contactEmail}`} className="link link-primary">{contactEmail}</a></p>
            </div>
          </div>
        </section>

        <div className="divider"></div>

        <div className="flex justify-between items-center text-sm text-base-content/60">
          <Link href="/" className="link link-hover">Back to Home</Link>
          <Link href="/privacy" className="link link-hover">Privacy Policy</Link>
        </div>
      </div>
    </PageContainer>
  );
}
