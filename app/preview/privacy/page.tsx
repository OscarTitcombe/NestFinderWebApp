import type { Metadata } from 'next'
import Legal from '../_components/Legal'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: "How NestFinder collects and uses your information.",
  alternates: { canonical: '/privacy' },
}

/** The privacy policy. The address it should give is still blank in the wording. */
export default function PrivacyPage() {
  return (
    <Legal
      title="Privacy policy"
      sections={[
        {
          id: 'collect',
          title: 'Information we collect',
          body: (
            <>
              <p>
                We collect information you provide directly to us, such as when you create an account, post a property brief, or
                contact other users through our platform.
              </p>
              <p>
                This may include your name, email address, property preferences, budget information, and any messages you send to
                other users.
              </p>
              <p>
                We also automatically collect certain information about your device and usage of our services, including your IP
                address, browser type, and pages visited.
              </p>
            </>
          ),
        },
        {
          id: 'use',
          title: 'How we use it',
          body: (
            <>
              <p>
                We use the information we collect to provide, maintain, and improve our services, including connecting buyers and
                sellers in the property market.
              </p>
              <p>
                Your contact information is used to facilitate communication between users through our secure email relay system,
                protecting your privacy while enabling connections.
              </p>
              <p>
                We may also use your information to send you important updates about our services, respond to your inquiries, and
                ensure the security of our platform.
              </p>
            </>
          ),
        },
        {
          id: 'contact',
          title: 'Contact',
          body: (
            <>
              <p>If you have any questions about this Privacy Policy or our data practices, please contact us at:</p>
              <address className="lg-card">
                <b>NestFinder Support</b>
                <span>Email: privacy@nestfinder.com</span>
                <span>Address: [Your Business Address]</span>
              </address>
              <p>
                We will respond to your inquiry within 48 hours and work to address any concerns you may have about your privacy
                and data protection.
              </p>
            </>
          ),
        },
      ]}
    />
  )
}
