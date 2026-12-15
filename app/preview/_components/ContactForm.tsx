'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Name, email and a message. It is saved for the NestFinder team, who reply by email. */
export default function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = 'Enter your name'
    if (!EMAIL.test(email.trim())) next.email = 'Enter your email address, like you@example.com'
    if (message.trim().length < 10) next.message = 'Write at least 10 characters'
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length > 0) return

    setBusy(true)
    try {
      const response = await fetch('/api/contact-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      })
      if (response.ok) setSent(true)
      else if (response.status === 429) setFailure('You’ve sent a few messages in a short time. Please wait a little and try again')
      else setFailure('Your message couldn’t be sent. Please try again in a moment')
    } catch {
      setFailure('We couldn’t reach NestFinder just now. Please try again in a moment')
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <div className="ct-card ct-sent">
        <span className="code mono">Message received</span>
        <h2 className="display">Thanks, {name.trim().split(' ')[0]}. We&rsquo;ll reply by email</h2>
        <p>We usually reply within 24 hours, to {email.trim()}.</p>
        <div className="bf-done-actions">
          <Link className="btn btn-quiet" href="/">
            Return to the home page
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form className="ct-card" onSubmit={onSubmit} noValidate>
      <div className="ct-pair">
        <Field id="ct-name" label="Your name" error={errors.name}>
          <input id="ct-name" className="bf-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" />
        </Field>
        <Field id="ct-email" label="Email address" error={errors.email}>
          <input id="ct-email" className="bf-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </Field>
      </div>
      <Field id="ct-message" label="Message" error={errors.message}>
        <textarea id="ct-message" className="bf-input" rows={6} maxLength={800} value={message} onChange={(e) => setMessage(e.target.value)} />
        <p className="bf-help bf-count">
          <span>The more detail you give, the quicker we can help</span>
          <span className="mono">{message.length}/800</span>
        </p>
      </Field>
      {failure && (
        <p className="bf-error" role="alert">
          {failure}
        </p>
      )}
      <div className="ct-send">
        <button className="btn btn-ink" type="submit" disabled={busy}>
          {busy ? 'Sending' : 'Send message'}
          {!busy && <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />}
        </button>
        <p>We reply to the email address you give here</p>
      </div>
    </form>
  )
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className={`ct-field${error ? ' has-error' : ''}`}>
      <label className="bf-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error && (
        <p className="bf-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
