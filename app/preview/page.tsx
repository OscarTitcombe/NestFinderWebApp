import type { Metadata } from 'next'
import Banner from './_components/Banners'
import { busiest, placeFor, sceneFor } from './_components/briefs'
import { buyersIn } from './_components/briefs-server'
import { display, mono } from './_components/fonts'
import { Closing, Footer, HowItWorks, Nav, Privacy, Questions, Sides } from './_components/Sections'
import './preview.css'

export const metadata: Metadata = {
  description: "Buyers post what they want and what they'll pay. Enter your postcode to see who is looking to buy in your area before you list, or post a brief and let homeowners come to you.",
  alternates: { canonical: '/' },
}

/** The home page. Its banner shows the districts with the most buyers looking right now. */
export default async function HomePage() {
  const buyers = (await buyersIn()) ?? []
  // up to four districts, each with the five newest briefs: one for each rooftop in its photograph
  // (the banner gives the first district the first photograph and so on, so a district with a photograph of its own goes in that place)
  const districts = busiest(buyers, 4)
    .map((d) => {
      const place = placeFor(d.code)
      return { ...d, buyers: d.buyers.slice(0, 5), place: place && `${place.name}, ${place.city}` }
    })
    .sort((a, b) => (a.place ? sceneFor(a.code) : 4) - (b.place ? sceneFor(b.code) : 4))
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`} data-mode="seller">
      <Nav />
      <main>
        <Banner districts={districts} />
        <HowItWorks />
        <Sides />
        <Privacy />
        <Questions />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}
