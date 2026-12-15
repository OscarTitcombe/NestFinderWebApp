import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Compose, Head } from '../_components/Market'
import { sceneFor } from '../_components/briefs'
import { buyerById } from '../_components/briefs-server'
import { range } from '../_components/data'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Message a buyer',
  description: 'Write to a buyer on NestFinder about your home.',
  alternates: { canonical: '/intro' },
  robots: { index: false, follow: false },
}

/** The page a homeowner writes to one buyer from. Older links name the buyer as buyerWantId. */
export default async function IntroPage({ searchParams }: { searchParams: { buyer?: string; buyerWantId?: string } }) {
  const id = searchParams.buyer ?? searchParams.buyerWantId
  const brief = typeof id === 'string' ? await buyerById(id) : undefined
  // a brief that has been paused or deleted since the link was made
  if (!brief) redirect('/market')
  const area = brief.areas[0]
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`}>
      <Nav base="/" />
      <main>
        <section className="mk-head">
          <Head scene={area ? sceneFor(area) : 0} tall>
            <div className="si-card in-card glass">
              <Link className="si-back" href={area ? `/market?postcode=${area}` : '/market'}>
                <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                {area ? `Buyers in ${area}` : 'Browse buyers'}
              </Link>
              <h1 className="display">Write to this buyer</h1>
              <div className="in-brief">
                <div className="bf-card-meta">
                  {brief.areas.map((a) => (
                    <span key={a} className="code mono">
                      {a}
                    </span>
                  ))}
                  <span className="bf-when">Posted {brief.posted.toLowerCase()}</span>
                </div>
                <div className="bf-card-budget display tnum">{range(brief.min, brief.max)}</div>
                <div className="bf-card-kind">{[brief.beds, brief.type, brief.timing].filter(Boolean).join(' · ')}</div>
                <p className="bf-card-note">&ldquo;{brief.note}&rdquo;</p>
              </div>
              <Compose buyer={brief} />
            </div>
          </Head>
        </section>
      </main>
      <Footer />
    </div>
  )
}
