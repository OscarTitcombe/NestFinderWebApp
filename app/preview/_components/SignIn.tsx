'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { requestOtpCode } from '@/lib/supabase/auth'
import CodeEntry from './CodeEntry'
import { Head } from './Market'
import { problem } from './briefs'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Sign in with an emailed code, in two steps: your email, then the eight digits.
 * `next` is where to go afterwards. `email` fills the first step in, and `send` asks for the code straight away,
 * which is how the links in our emails arrive.
 */
export default function SignIn({ next, email: given = '', send = false }: { next: string; email?: string; send?: boolean }) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState(given)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const asked = useRef(false)

  const request = async (address: string) => {
    setBusy(true)
    setError('')
    try {
      await requestOtpCode(address)
      setStep('code')
    } catch (err) {
      setError(problem(err, 'We couldn’t send your code. Please try again in a moment'))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!send || asked.current || !EMAIL.test(given.trim())) return
    asked.current = true
    request(given.trim())
    // only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendCode = (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (!EMAIL.test(email.trim())) {
      setError('Enter your email address, like you@example.com')
      return
    }
    request(email.trim())
  }

  return (
    <Head scene={3} tall>
      <div className="si-card glass">
        {step === 'email' ? (
          <>
            <h1 className="display">Sign in to NestFinder</h1>
            <p className="si-lede">Enter your email and we&rsquo;ll send you an 8-digit code. There&rsquo;s no password to remember.</p>
            <form className="si-form" onSubmit={sendCode} noValidate>
              <label className="bf-label" htmlFor="si-email">
                Email address
              </label>
              <input
                id="si-email"
                className="bf-input"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                placeholder="you@example.com"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
              />
              {error && (
                <p className="bf-error" role="alert">
                  {error}
                </p>
              )}
              <button className="btn btn-ink" type="submit" disabled={busy}>
                {busy ? 'Sending your code' : 'Send me a code'}
                {!busy && <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </form>
            <p className="si-foot">
              New here? <Link href="/buy">Post a brief</Link> and your account is set up along the way.
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              className="si-back"
              onClick={() => {
                setStep('email')
                setError('')
              }}
            >
              <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
              Use a different email
            </button>
            <h1 className="display">Enter your code</h1>
            <p className="si-lede">
              We&rsquo;ve sent an 8-digit code to <b>{email.trim()}</b>
            </p>
            {/* a full page load, so the server sees the new session before it decides what to show */}
            <CodeEntry email={email.trim()} action="Sign in" onDone={() => window.location.assign(next)} />
          </>
        )}
      </div>
    </Head>
  )
}
