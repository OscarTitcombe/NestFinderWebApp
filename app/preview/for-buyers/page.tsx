import type { Metadata } from 'next'
import { ForBuyers } from '../_components/Audience'
import { display, mono } from '../_components/fonts'
import { Footer, Nav } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'For buyers',
  description: "Post a brief with your budget, the home you want and where. Homeowners in those postcodes can read it and write to you before they list anywhere.",
  alternates: { canonical: '/for-buyers' },
}

export default function ForBuyersPage() {
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`} data-mode="buyer">
      <Nav base="/" />
      <ForBuyers />
      <Footer />
    </div>
  )
}
