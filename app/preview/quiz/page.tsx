import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Quiz from '../_components/Quiz'
import { OUTWARD } from '../_components/briefs'
import { buyersIn } from '../_components/briefs-server'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'About your home',
  description: 'Answer a few questions about your home to see which buyers in your postcode would want it.',
  alternates: { canonical: '/quiz' },
  robots: { index: false, follow: true },
}

/** A homeowner describes their home, and the buyers looking in their district are narrowed to the ones who'd want it. */
export default async function QuizPage({ searchParams }: { searchParams: { postcode?: string } }) {
  const code = (typeof searchParams.postcode === 'string' ? searchParams.postcode : '').trim().toUpperCase().match(OUTWARD)?.[1]
  if (!code) redirect('/market')
  const buyers = await buyersIn(code)
  // with nobody to narrow down, the market page says so (or says the list couldn't be read)
  if (!buyers || buyers.length === 0) redirect(`/market?postcode=${code}`)
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`}>
      <Nav base="/" />
      <main>
        <header className="bf-intro wrap">
          <h1 className="display">Tell us about your home</h1>
          <p className="ban-sub">
            A few answers narrow the buyers in {code} down to the ones who&rsquo;d want it. Skip any you like.
          </p>
        </header>
        <Quiz key={code} code={code} buyers={buyers} />
      </main>
      <Footer />
    </div>
  )
}
