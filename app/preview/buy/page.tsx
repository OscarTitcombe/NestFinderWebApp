import type { Metadata } from 'next'
import BriefForm, { type BriefStart } from '../_components/BriefForm'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Post a brief',
  description: 'Say what you want to buy, where, and what you’ll pay. Homeowners in those postcodes can read your brief and get in touch before they list anywhere.',
  alternates: { canonical: '/buy' },
}

type Params = { beds?: string; type?: string; area?: string; max?: string; example?: string }

const OUTWARD = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/
const EXAMPLE: BriefStart = {
  bedMin: 3,
  bedMax: 4,
  type: 'house',
  areas: ['SW11', 'SW12', 'SW4'],
  min: '850k',
  max: '975k',
  when: '3-6-months',
  wants: ['garden', 'schools'],
  notes: 'Family of four, renting nearby. We want a garden and to stay between the commons.',
}

/** What the visitor already chose in the landing page's sentence arrives in the address, so they don't choose it twice. */
function startFrom(params: Params): BriefStart {
  if (params.example) return EXAMPLE
  const beds = Number.parseInt(params.beds ?? '', 10)
  const area = (params.area ?? '').toUpperCase()
  const max = Number(params.max)
  return {
    bedMin: beds >= 1 && beds <= 6 ? beds : undefined,
    bedMax: beds === 5 ? 6 : undefined,
    type: params.type ? (/flat/.test(params.type) ? 'flat' : /house/.test(params.type) ? 'house' : undefined) : undefined,
    areas: OUTWARD.test(area) ? [area] : undefined,
    max: max >= 100000 ? (max >= 1000000 ? `${max / 1000000}m` : `${Math.round(max / 1000)}k`) : undefined,
  }
}

/** Where a buyer writes their brief. It is posted once their email address is confirmed. */
export default function BuyPage({ searchParams }: { searchParams: Params }) {
  const start = startFrom(searchParams)
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`} data-mode="buyer">
      <Nav base="/" />
      <main>
        <header className="bf-intro wrap">
          <h1 className="display">Write your brief</h1>
          <p className="ban-sub">
            Say what you want and what you&rsquo;ll pay. Homeowners in those postcodes can read it and get in touch before
            they list anywhere.
          </p>
        </header>
        <BriefForm key={JSON.stringify(start)} start={start} />
      </main>
      <Footer />
    </div>
  )
}
