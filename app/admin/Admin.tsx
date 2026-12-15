'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Head } from '../preview/_components/Market'
import { createClient } from '@/lib/supabase/client'
import { requestOtpCode, signOut, verifyOtpCode } from '@/lib/supabase/auth'
import AdminView, { AdminNav, type AdminData } from './AdminView'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DIGITS = 8

type Stage = 'checking' | 'signed-out' | 'not-admin' | 'failed' | 'ready'

const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])

async function fetchAll(): Promise<AdminData> {
  const paths = ['stats', 'buyer-requests', 'contacts', 'contact-submissions', 'users']
  const replies = await Promise.all(paths.map((p) => fetch(`/api/admin/${p}`, { cache: 'no-store' })))
  const bad = replies.find((r) => !r.ok)
  if (bad) {
    const body = await bad.json().catch(() => ({}))
    throw new Error(body.error || 'The admin data did not load')
  }
  const [stats, briefs, messages, forms, accounts] = await Promise.all(replies.map((r) => r.json()))
  return { stats, briefs: list(briefs), messages: list(messages), forms: list(forms), accounts: list(accounts) }
}

/** Sends one change to /api/admin and throws with the server's reason if it is refused. */
async function send(path: string, init: RequestInit) {
  const reply = await fetch(`/api/admin/${path}`, init)
  if (!reply.ok) {
    const body = await reply.json().catch(() => ({}))
    throw new Error(body.error || 'That did not save. Try again.')
  }
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/**
 * Works out who is looking at /admin and shows the right thing: the sign-in card, a "not an admin" card, or the
 * dashboard. The page is only a shell. The data comes from /api/admin, which checks the admin role on the server.
 */
export default function Admin() {
  const [stage, setStage] = useState<Stage>('checking')
  const [email, setEmail] = useState('')
  const [data, setData] = useState<AdminData | null>(null)
  const [problem, setProblem] = useState('')

  const enter = useCallback(async () => {
    setStage('checking')
    try {
      const { data: found } = await createClient().auth.getUser()
      if (!found.user) {
        setStage('signed-out')
        return
      }
      setEmail(found.user.email ?? '')
      const check = await fetch('/api/admin/check', { cache: 'no-store' }).then((r) => r.json())
      if (!check.isAdmin) {
        setStage('not-admin')
        return
      }
      setData(await fetchAll())
      setStage('ready')
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Something went wrong')
      setStage('failed')
    }
  }, [])

  useEffect(() => {
    enter()
  }, [enter])

  const reload = async () => setData(await fetchAll())
  const leave = async () => {
    await signOut().catch(() => {})
    setData(null)
    setEmail('')
    setStage('signed-out')
  }

  if (stage === 'ready' && data) {
    return (
      <AdminView
        email={email}
        data={data}
        onSignOut={leave}
        onRefresh={reload}
        onBriefStatus={async (id, status) => {
          await send('buyer-requests', json('PATCH', { id, status }))
          await reload()
        }}
        onBriefDelete={async (id) => {
          await send(`buyer-requests?id=${id}`, { method: 'DELETE' })
          await reload()
        }}
        onFormSave={async (id, changes) => {
          const resolved = changes.status === 'resolved' ? { resolved_at: new Date().toISOString() } : {}
          await send('contact-submissions', json('PATCH', { id, ...changes, ...resolved }))
          await reload()
        }}
        onFormDelete={async (id) => {
          await send(`contact-submissions?id=${id}`, { method: 'DELETE' })
          await reload()
        }}
      />
    )
  }

  if (stage === 'signed-out') {
    return (
      <>
        <AdminNav />
        <main>
          <section className="mk-head">
            <SignIn onDone={enter} />
          </section>
        </main>
      </>
    )
  }

  if (stage === 'not-admin' || stage === 'failed') {
    return (
      <>
        <AdminNav onSignOut={stage === 'not-admin' ? leave : undefined} />
        <main>
          <section className="mk-head">
            <Head scene={3} tall>
              <div className="si-card glass">
                {stage === 'not-admin' ? (
                  <>
                    <h1 className="display">This account isn&rsquo;t an admin</h1>
                    <p className="si-lede">
                      You&rsquo;re signed in as <b>{email}</b>, which can&rsquo;t open the admin area.
                    </p>
                    <div className="si-form">
                      <button className="btn btn-ink" type="button" onClick={leave}>
                        Sign in with a different email
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className="display">The admin area didn&rsquo;t load</h1>
                    <p className="si-lede">{problem}</p>
                    <div className="si-form">
                      <button className="btn btn-ink" type="button" onClick={enter}>
                        Try again
                      </button>
                    </div>
                  </>
                )}
                <p className="si-foot">
                  <Link href="/">Back to NestFinder</Link>
                </p>
              </div>
            </Head>
          </section>
        </main>
      </>
    )
  }

  return (
    <>
      <AdminNav />
      <main className="ac wrap">
        <header className="ac-head">
          <div>
            <h1 className="display">Admin</h1>
            <p className="ac-sum" role="status">
              Checking who&rsquo;s signed in&hellip;
            </p>
          </div>
        </header>
      </main>
    </>
  )
}

/** The real sign-in, in two steps: your email, then the eight digits we email you. */
function SignIn({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [focus, setFocus] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resent, setResent] = useState(false)

  const request = async () => {
    setBusy(true)
    setError('')
    try {
      await requestOtpCode(email.trim().toLowerCase())
      return true
    } catch {
      setError('We couldn’t send a code just now. Wait a minute and try again.')
      return false
    } finally {
      setBusy(false)
    }
  }

  const sendCode = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!EMAIL.test(email.trim())) {
      setError('Enter your email address, like you@example.com')
      return
    }
    if (await request()) setStep('code')
  }

  const verify = async (event: React.FormEvent) => {
    event.preventDefault()
    if (code.length !== DIGITS) {
      setError(`Enter all ${DIGITS} digits of your code`)
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyOtpCode(email.trim().toLowerCase(), code)
      onDone()
    } catch {
      setError('That code didn’t work. Check the digits, or send a new code.')
      setBusy(false)
    }
  }

  return (
    <Head scene={3} tall>
      <div className="si-card glass">
        {step === 'email' ? (
          <>
            <h1 className="display">Sign in to the admin area</h1>
            <p className="si-lede">Enter your admin email and we&rsquo;ll send you an 8-digit code. There&rsquo;s no password.</p>
            <form className="si-form" onSubmit={sendCode} noValidate>
              <label className="bf-label" htmlFor="ad-email">
                Email address
              </label>
              <input
                id="ad-email"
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
                {busy ? 'Sending…' : 'Send me a code'}
                {!busy && <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </form>
            <p className="si-foot">
              <Link href="/">Back to NestFinder</Link>
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              className="si-back"
              onClick={() => {
                setStep('email')
                setCode('')
                setError('')
                setResent(false)
              }}
            >
              <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
              Use a different email
            </button>
            <h1 className="display">Enter your code</h1>
            <p className="si-lede">
              We&rsquo;ve sent an 8-digit code to <b>{email.trim()}</b>
            </p>
            <form className="si-form" onSubmit={verify} noValidate>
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
                {busy ? 'Checking…' : 'Sign in'}
                {!busy && <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </form>
            <p className="si-foot">
              {resent ? (
                'A new code is on its way'
              ) : (
                <>
                  Nothing arrived?{' '}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (await request()) setResent(true)
                    }}
                  >
                    Send a new code
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </Head>
  )
}
