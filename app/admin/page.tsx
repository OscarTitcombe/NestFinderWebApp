import type { Metadata, Viewport } from 'next'
import { display, mono } from '../preview/_components/fonts'
import Admin from './Admin'
import '../preview/preview.css'
import './admin.css'

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

/**
 * The admin area, in the new design. Unlike the other new pages this one is live: it signs you in for real and reads
 * the real briefs, messages, contact forms and accounts through /api/admin, which only answers to admins.
 */
export default function AdminPage() {
  return (
    <div className={`nfp ad-root ${display.variable} ${mono.variable}`}>
      <Admin />
    </div>
  )
}
