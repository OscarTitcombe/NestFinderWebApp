import type { Metadata } from 'next'
import Dashboard from '../_components/Dashboard'
import { display, mono } from '../_components/fonts'
import { Footer } from '../_components/Sections'
import '../preview.css'

export const metadata: Metadata = {
  title: 'Your briefs',
  description: 'Your NestFinder briefs and the latest messages about them.',
  alternates: { canonical: '/dashboard' },
  robots: { index: false, follow: false },
}

/** The signed-in home. Anyone who isn't signed in is sent to sign in first (see lib/supabase/middleware.ts). */
export default function DashboardPage() {
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`} data-mode="buyer">
      <Dashboard />
      <Footer />
    </div>
  )
}
