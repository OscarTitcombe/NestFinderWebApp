import type { Metadata } from 'next'
import Inbox from '../_components/Inbox'
import { display, mono } from '../_components/fonts'
import { Footer } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Inbox',
  description: 'Messages from homeowners about your NestFinder briefs.',
  alternates: { canonical: '/inbox' },
  robots: { index: false, follow: false },
}

type Params = { open?: string; brief?: string }

/** Messages from homeowners. Anyone who isn't signed in is sent to sign in first (see lib/supabase/middleware.ts). */
export default function InboxPage({ searchParams }: { searchParams: Params }) {
  const open = typeof searchParams.open === 'string' ? searchParams.open : undefined
  const brief = typeof searchParams.brief === 'string' ? searchParams.brief : undefined
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`} data-mode="buyer">
      <Inbox key={`${open}-${brief}`} open={open} brief={brief} />
      <Footer />
    </div>
  )
}
