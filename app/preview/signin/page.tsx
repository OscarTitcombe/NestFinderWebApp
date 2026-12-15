import type { Metadata } from 'next'
import SignIn from '../_components/SignIn'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to NestFinder with a code sent to your email. There is no password to remember.',
  alternates: { canonical: '/signin' },
  robots: { index: false, follow: true },
}

type Params = { next?: string; redirect?: string; email?: string; autoRequest?: string }

/** Where to go after signing in. Only ever a page on this site. */
function destination({ next, redirect }: Params) {
  if (typeof next === 'string' && /^\/(?!\/)/.test(next)) return next
  // the links in older emails carry a full address
  if (typeof redirect === 'string') {
    try {
      const path = new URL(redirect, 'https://www.nestfinder.co.uk').pathname
      if (path !== '/signin' && path !== '/verify') return path
    } catch {
      // not an address
    }
  }
  return '/dashboard'
}

export default function SignInPage({ searchParams }: { searchParams: Params }) {
  const email = typeof searchParams.email === 'string' ? searchParams.email : ''
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`}>
      <Nav base="/" />
      <main>
        <section className="mk-head">
          <SignIn next={destination(searchParams)} email={email} send={searchParams.autoRequest === 'true'} />
        </section>
      </main>
      <Footer />
    </div>
  )
}
