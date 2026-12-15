import type { Metadata } from 'next'
import Verify from '../_components/Verify'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Email confirmation',
  description: 'Confirming your email address for NestFinder.',
  alternates: { canonical: '/verify' },
  robots: { index: false, follow: false },
}

/** The page the link in a confirmation email opens. */
export default function VerifyPage() {
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`}>
      <Nav base="/" />
      <main>
        <section className="mk-head">
          <Verify />
        </section>
      </main>
      <Footer />
    </div>
  )
}
