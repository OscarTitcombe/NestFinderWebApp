import type { Metadata } from 'next'
import { OUTWARD, busiest } from '../_components/briefs'
import { buyersIn } from '../_components/briefs-server'
import { display, mono } from '../_components/fonts'
import Market from '../_components/Market'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Buyers in your area',
  description: 'Enter your postcode to see the buyers looking to buy in your area, with their budgets and what they want. Looking is free and needs no account.',
  alternates: { canonical: '/market' },
}

/** The buyers looking in a postcode district, read from the live briefs. */
export default async function MarketPage({ searchParams }: { searchParams: { postcode?: string; buyer?: string } }) {
  const query = typeof searchParams.postcode === 'string' ? searchParams.postcode.trim() : ''
  const code = query.toUpperCase().match(OUTWARD)?.[1]
  const buyers = code ? await buyersIn(code) : []
  // with nobody to show, suggest the districts that do have buyers in them
  const popular = buyers?.length ? [] : busiest((await buyersIn()) ?? [], 5).map((d) => d.code)
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`} data-mode="seller">
      <Nav base="/" />
      <main>
        <Market
          key={`${code}-${searchParams.buyer}`}
          code={code}
          invalid={Boolean(query) && !code}
          buyers={buyers}
          popular={popular}
          open={typeof searchParams.buyer === 'string' ? searchParams.buyer : undefined}
        />
      </main>
      <Footer />
    </div>
  )
}
