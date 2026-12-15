'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { requestOtpCode, verifyOtpCode } from '@/lib/supabase/auth'
import { problem } from './briefs'

const DIGITS = 8

/**
 * The eight boxes for the code we email. Checking the code signs the person in; `onDone` then runs whatever they
 * were confirming their email for (signing in, posting a brief, sending a message).
 */
export default function CodeEntry({ email, action, onDone }: { email: string; action: string; onDone: () => void | Promise<void> }) {
  const [code, setCode] = useState('')
  const [focus, setFocus] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resent, setResent] = useState<'no' | 'sending' | 'yes'>('no')

  const check = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (code.length !== DIGITS) {
      setError(`Enter all ${DIGITS} digits of your code`)
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyOtpCode(email, code)
    } catch (err) {
      setError(problem(err, 'That code didn’t work. Check it, or send a new one'))
      setCode('')
      setBusy(false)
      return
    }
    try {
      const { analytics } = await import('@/lib/analytics')
      analytics.signin()
    } catch {
      // counting the sign-in is never a reason to stop it
    }
    await onDone()
    setBusy(false)
  }

  const resend = async () => {
    setResent('sending')
    setError('')
    try {
      await requestOtpCode(email)
      setResent('yes')
      setCode('')
    } catch (err) {
      setError(problem(err))
      setResent('no')
    }
  }

  return (
    <>
      <form className="si-form" onSubmit={check} noValidate>
        <label className="si-code">
          <span className="bf-label">8-digit code</span>
          <span className="si-cells" aria-hidden="true">
            {Array.from({ length: DIGITS }, (_, i) => (
              <span key={i} className="si-cell mono" data-on={focus && i === Math.min(code.length, DIGITS - 1)}>
                {code[i] ?? ''}
              </span>
            ))}
          </span>
          <input
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, '').slice(0, DIGITS))
              if (error) setError('')
            }}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={DIGITS}
            autoFocus
          />
        </label>
        {error && (
          <p className="bf-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-ink" type="submit" disabled={busy}>
          {busy ? 'One moment' : action}
          {!busy && <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />}
        </button>
      </form>
      <p className="si-foot" aria-live="polite">
        {resent === 'yes' ? (
          'A new code is on its way. It can take a minute to arrive'
        ) : (
          <>
            Nothing arrived? Check your junk folder, or{' '}
            <button type="button" onClick={resend} disabled={resent === 'sending'}>
              {resent === 'sending' ? 'sending' : 'send a new code'}
            </button>
          </>
        )}
      </p>
    </>
  )
}
