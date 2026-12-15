import type { Metadata } from 'next'
import { ForSellers } from '../_components/Audience'
import { busiest } from '../_components/briefs'
import { buyersIn } from '../_components/briefs-server'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'For sellers',
  description: "See who wants to buy in your area before you list. Buyers post their budget and the home they want, and you can read the briefs for your postcode district.",
  alternates: { canonical: '/for-sellers' },
}

export default async function ForSellersPage() {
  const popular = busiest((await buyersIn()) ?? [], 5).map((d) => d.code)
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`}>
      <Nav base="/" />
      <ForSellers popular={popular} />
      <Footer />
    </div>
  )
}
