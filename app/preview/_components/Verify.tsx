'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { verifyOtp } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/client'
import { Head } from './Market'

const STATES = {
  ok: {
    title: 'You’re signed in',
    text: 'Your email is confirmed. You can post a brief, or see who is looking to buy near you.',
  },
  checking: {
    title: 'Confirming your email',
    text: 'This takes a moment. You don’t need to do anything.',
  },
  expired: {
    title: 'That link has expired',
    text: 'Links last for an hour, to keep your account safe. Ask for a new one and you’ll be signed in.',
  },
  failed: {
    title: 'That link didn’t work',
    text: 'It may have been used already, or part of it was lost when it was copied. Signing in again sends a fresh one.',
  },
} as const
type State = keyof typeof STATES

/** The page a link in one of our emails opens: it confirms the link and says what happened. */
export default function Verify() {
  const [state, setState] = useState<State>('checking')

  useEffect(() => {
    let live = true
    const settle = (next: State) => {
      if (!live) return
      setState(next)
      if (next !== 'ok') return
      import('@/lib/analytics').then(({ analytics }) => analytics.signin()).catch(() => {})
    }

    const check = async () => {
      // the details arrive after the # in the address, or as ordinary parameters
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const query = new URLSearchParams(window.location.search)
      const read = (name: string) => hash.get(name) || query.get(name)

      if (read('error')) {
        const code = read('error_code')
        return settle(code === 'otp_expired' || code === 'expired_token' ? 'expired' : 'failed')
      }

      try {
        const supabase = createClient()
        // following the link usually signs the visitor in on its own
        const { data } = await supabase.auth.getSession()
        if (data.session) return settle('ok')

        const token = read('token')
        const email = read('email')
        if (token && email) {
          try {
            await verifyOtp(email, token)
            return settle('ok')
          } catch (err) {
            return settle(/expired/i.test(err instanceof Error ? err.message : '') ? 'expired' : 'failed')
          }
        }

        // the session can take a moment to appear
        await new Promise((done) => setTimeout(done, 1200))
        const again = await supabase.auth.getSession()
        settle(again.data.session ? 'ok' : 'failed')
      } catch {
        settle('failed')
      }
    }

    check()
    return () => {
      live = false
    }
  }, [])

  const { title, text } = STATES[state]
  return (
    <Head scene={3} tall>
      <div className="si-card vf-card glass" role="status">
        <span className="code mono vf-state" data-state={state}>
          {state === 'ok' ? 'Email confirmed' : state === 'checking' ? 'One moment' : 'Not signed in'}
        </span>
        <h1 className="display">{title}</h1>
        <p className="si-lede">{text}</p>
        {state === 'checking' && <div className="vf-bar" aria-hidden="true" />}
        {state === 'ok' && (
          <div className="vf-actions">
            {/* plain links, so the server sees the new session on the next page */}
            <a className="btn btn-ink" href="/dashboard">
              Go to your briefs
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </a>
            <a className="btn btn-quiet" href="/market">
              Browse buyers
            </a>
          </div>
        )}
        {(state === 'expired' || state === 'failed') && (
          <>
            <div className="vf-actions">
              <Link className="btn btn-ink" href="/signin">
                {state === 'expired' ? 'Send me a new one' : 'Sign in again'}
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
            <p className="si-foot">
              Still stuck? <Link href="/contact">Contact us</Link> and we&rsquo;ll help.
            </p>
          </>
        )}
      </div>
    </Head>
  )
}
