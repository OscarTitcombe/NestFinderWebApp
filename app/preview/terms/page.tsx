import type { Metadata } from 'next'
import Legal from '../_components/Legal'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Terms of use',
  description: "The terms for using NestFinder.",
  alternates: { canonical: '/terms' },
}

/** The terms of use. */
export default function TermsPage() {
  return (
    <Legal
      title="Terms of use"
      sections={[
        {
          id: 'acceptance',
          title: 'Acceptance of terms',
          body: (
            <>
              <p>
                By accessing and using NestFinder, you accept and agree to be bound by the terms and provision of this agreement.
                If you do not agree to abide by the above, please do not use this service.
              </p>
              <p>
                These terms apply to all visitors, users, and others who access or use the service. Your continued use of the
                platform constitutes acceptance of any modifications to these terms.
              </p>
            </>
          ),
        },
        {
          id: 'use',
          title: 'Platform use',
          body: (
            <>
              <p>
                NestFinder is a platform that connects property buyers and sellers. Users may post property briefs, browse buyer
                demand, and communicate through our secure email relay system.
              </p>
              <p>
                You agree to use the platform only for lawful purposes and in accordance with these terms. You may not use the
                service in any way that could damage, disable, overburden, or impair any NestFinder server or interfere with any
                other party&apos;s use of the service.
              </p>
              <p>
                All content posted on the platform must be accurate, lawful, and not infringe on the rights of others. We reserve
                the right to remove content that violates these terms.
              </p>
            </>
          ),
        },
        {
          id: 'liability',
          title: 'Limitation of liability',
          body: (
            <>
              <p>
                NestFinder provides a platform for connecting buyers and sellers but does not guarantee the accuracy of information
                posted by users or the success of any property transactions.
              </p>
              <p>
                To the maximum extent permitted by law, NestFinder shall not be liable for any indirect, incidental, special,
                consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other
                intangible losses.
              </p>
              <p>
                Users are responsible for conducting their own due diligence when engaging with other users and entering into
                property transactions. NestFinder is not a party to any transactions between users.
              </p>
            </>
          ),
        },
        {
          id: 'law',
          title: 'Governing law',
          body: (
            <>
              <p>
                These terms shall be governed by and construed in accordance with the laws of the United Kingdom, without regard to
                its conflict of law provisions.
              </p>
              <p>
                Any disputes arising from these terms or your use of the platform shall be subject to the exclusive jurisdiction of
                the courts of England and Wales.
              </p>
              <p>
                If any provision of these terms is found to be unenforceable or invalid, that provision will be limited or
                eliminated to the minimum extent necessary so that these terms will otherwise remain in full force and effect.
              </p>
            </>
          ),
        },
      ]}
    />
  )
}
