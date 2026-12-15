'use client'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, ChevronDown, MapPin, X } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { requestOtpCode } from '@/lib/supabase/auth'
import CodeEntry from './CodeEntry'
import { OUTWARD, isFlat, placeFor, problem, sceneFor, type Buyer } from './briefs'
import { money, range } from './data'
import { SCENES } from './scenes'

const HERE = '/market'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const BEDS: string[][] = [['0', 'Any'], ['1', '1 bed'], ['2', '2 bed'], ['3', '3 bed'], ['4', '4 bed'], ['5', '5+ bed']]
const TYPES: string[][] = [['any', 'Any'], ['house', 'House'], ['flat', 'Flat']]
const PRICES = [300000, 400000, 500000, 600000, 700000, 800000, 900000, 1000000, 1250000, 1500000]

/**
 * The buyers looking in one postcode district. `buyers` is null when the list could not be read,
 * `popular` are districts with buyers in them to suggest, and `open` is a buyer to show first.
 */
export default function Market({
  code,
  invalid,
  buyers,
  popular,
  open,
}: {
  code?: string
  invalid: boolean
  buyers: Buyer[] | null
  popular: string[]
  open?: string
}) {
  useEffect(() => {
    if (!code || !buyers) return
    import('@/lib/analytics').then(({ analytics }) => analytics.marketPageViewed(code, buyers.length)).catch(() => {})
  }, [code, buyers])

  if (code && buyers && buyers.length > 0) return <Results code={code} buyers={buyers} open={open} />
  return <Start code={code} invalid={invalid} failed={buyers === null} popular={popular} />
}

/* ---------- The photograph at the top of the page, with the words in its mist ---------- */
export function Head({ scene, tall, children }: { scene: number; tall?: boolean; children: React.ReactNode }) {
  const { photo, shift } = SCENES[scene]
  return (
    <div className={`mk-frame${tall ? ' is-tall' : ''}`}>
      <div className="mk-scene" style={{ '--shift': shift } as React.CSSProperties}>
        <img src={`/preview/${photo}.jpg`} srcSet={`/preview/${photo}-1440.jpg 1440w, /preview/${photo}.jpg 2560w`} sizes="(max-width: 1099px) 1200px, 100vw" alt="" />
      </div>
      <div className="mk-veil" />
      {children}
    </div>
  )
}

export function Lookup({ initial = '', warn }: { initial?: string; warn?: string }) {
  const router = useRouter()
  const [text, setText] = useState(initial)
  const [hint, setHint] = useState(warn)

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const match = text.trim().toUpperCase().match(OUTWARD)
    if (!match) {
      setHint('Enter a UK postcode, like SW11 or SW11 6QT')
      return
    }
    // only the district goes in the address, never the full postcode
    router.push(`${HERE}?postcode=${match[1]}`)
  }

  return (
    <>
      <form className="search glass" onSubmit={onSubmit} role="search">
        <label className="search-field">
          <MapPin size={18} strokeWidth={1.5} aria-hidden="true" />
          <span className="sr">Your postcode</span>
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              if (hint) setHint(undefined)
            }}
            placeholder="Your postcode"
            autoComplete="postal-code"
            autoCapitalize="characters"
            autoCorrect="off"
            enterKeyHint="search"
            spellCheck={false}
          />
        </label>
        <button className="btn btn-ink" type="submit" aria-label="See who is looking">
          <span className="search-label">See who&rsquo;s looking</span>
          <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </form>
      {hint && (
        <p className="hint is-warn" aria-live="polite">
          {hint}
        </p>
      )}
    </>
  )
}

/* ---------- No postcode yet, or one nobody has posted a brief for ---------- */
function Start({ code, invalid, failed, popular }: { code?: string; invalid: boolean; failed: boolean; popular: string[] }) {
  return (
    <section className="mk-head">
      <Head scene={code ? sceneFor(code) : 0} tall>
        {code && failed ? (
          <>
            <p className="mk-where">
              <span className="code mono">{code}</span>
            </p>
            <h1 className="display">We couldn&rsquo;t load the buyers just now</h1>
            <p className="ban-sub">Something went wrong on our side. Please try again in a moment.</p>
          </>
        ) : code ? (
          <>
            <p className="mk-where">
              <span className="code mono">{code}</span>
            </p>
            <h1 className="display">No buyers have posted a brief for {code} yet</h1>
            <p className="ban-sub">
              New briefs are posted all the time, so it&rsquo;s worth looking again soon. You can also try a neighbouring
              postcode.
            </p>
          </>
        ) : (
          <>
            <h1 className="display">Who is looking to buy where you live?</h1>
            <p className="ban-sub">
              Enter your postcode to see the buyers looking there, with their budgets and what they want. Looking is free
              and doesn&rsquo;t need an account.
            </p>
          </>
        )}
        <Lookup initial={code && failed ? code : ''} warn={invalid ? 'Enter a UK postcode, like SW11 or SW11 6QT' : undefined} />
        {popular.length > 0 && (
          <div className="tries">
            <span>Buyers are looking in</span>
            {popular
              .filter((p) => p !== code)
              .map((p) => (
                <Link key={p} className="try mono" href={`${HERE}?postcode=${p}`}>
                  {p}
                </Link>
              ))}
          </div>
        )}
      </Head>
    </section>
  )
}

/* ---------- The buyers looking in one district ---------- */
function Results({ code, buyers: briefs, open }: { code: string; buyers: Buyer[]; open?: string }) {
  const scene = SCENES[sceneFor(code)]
  const place = placeFor(code)
  const opened = briefs.find((b) => b.id === open)

  const [beds, setBeds] = useState('0')
  const [type, setType] = useState('any')
  const [price, setPrice] = useState(0)
  const [selectedId, setSelectedId] = useState((opened ?? briefs[0]).id)
  // a buyer asked for by name opens straight away, which on a phone means the sheet is up
  const [sheet, setSheet] = useState(Boolean(opened))

  // every budget is drawn on one shared scale, so the bars can be compared down the list
  const lo = Math.min(...briefs.map((b) => b.min))
  const hi = Math.max(...briefs.map((b) => b.max))
  const from = Math.floor(lo / 50000) * 50000
  const to = Math.max(Math.ceil(hi / 50000) * 50000, from + 50000)
  const at = (value: number) => ((value - from) / (to - from)) * 100

  const shown = briefs.filter((b) => {
    const n = Number(beds)
    return (
      (n === 0 || (n === 5 ? b.bedMax >= 5 : b.bedMin <= n && b.bedMax >= n)) &&
      (type === 'any' || b.kind === 'any' || b.kind === 'other' || (type === 'flat') === isFlat(b.kind)) &&
      (price === 0 || b.max >= price)
    )
  })
  const filtered = beds !== '0' || type !== 'any' || price !== 0
  const selected = shown.find((b) => b.id === selectedId) ?? shown[0]
  const spot = selected ? scene.tags[briefs.indexOf(selected) % scene.tags.length] : [50, 75]

  const clear = () => {
    setBeds('0')
    setType('any')
    setPrice(0)
  }

  // on a phone the brief opens as a sheet over the list
  useEffect(() => {
    if (!sheet) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false)
    const narrow = window.matchMedia('(max-width: 899px)').matches
    if (narrow) document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [sheet])

  return (
    <>
      <section className="mk-head">
        <Head scene={sceneFor(code)}>
          <p className="mk-where">
            <span className="code mono">{code}</span>
            {place && `${place.name}, ${place.city}`}
          </p>
          <h1 className="display">
            {briefs.length === 1 ? '1 buyer is' : `${briefs.length} buyers are`} looking in {place?.name ?? code}
          </h1>
          <p className="ban-sub">
            {briefs.length === 1
              ? `Their budget is ${range(lo, hi)}. Read their brief and write to them.`
              : `Their budgets run from ${money(lo)} to ${money(hi)}. Pick one to read their brief and write to them.`}
          </p>
          <Lookup initial={code} />
        </Head>

      </section>

      <div className="mk-filters glass" role="group" aria-label="Filter buyers">
        <Filter label="Bedrooms" value={beds} onChange={setBeds} options={BEDS} />
        <Filter label="Type" value={type} onChange={setType} options={TYPES} />
        <Filter
          label="Can pay"
          mono={price !== 0}
          value={String(price)}
          onChange={(v) => setPrice(Number(v))}
          options={[['0', 'Any price'], ...PRICES.filter((p) => p <= hi).map((p) => [String(p), money(p)])]}
        />
        <p className="mk-count" aria-live="polite">
          <b className="tnum">{filtered ? `${shown.length} of ${briefs.length}` : briefs.length}</b> {briefs.length === 1 ? 'buyer' : 'buyers'}
          {filtered && (
            <button type="button" onClick={clear}>
              Clear
            </button>
          )}
        </p>
      </div>

      <section className="mk-body wrap">
        <div className="mk-list">
          <div className="mk-cols" aria-hidden="true">
            <span>Budget</span>
            <span>Looking for</span>
            <span className="mk-axis mono">
              <span>{money(from)}</span>
              <span>{money(to)}</span>
            </span>
            <span>Posted</span>
          </div>

          {shown.length === 0 ? (
            <div className="mk-none">
              <p>No buyers in {code} match those filters</p>
              <button type="button" className="btn btn-quiet btn-sm" onClick={clear}>
                Clear filters
              </button>
            </div>
          ) : (
            <ul>
              {shown.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    className="m-row"
                    aria-pressed={b.id === selected.id}
                    onClick={() => {
                      setSelectedId(b.id)
                      setSheet(true)
                    }}
                  >
                    <span className="m-row-budget">
                      <b className="display tnum">{range(b.min, b.max)}</b>
                      <small>{b.timing}</small>
                    </span>
                    <span className="m-row-want">
                      <span>
                        {b.beds} · {b.type}
                      </span>
                      <small>{b.note}</small>
                    </span>
                    <span className="m-row-bar" aria-hidden="true">
                      <span className="m-bar">
                        <i style={{ left: `${at(b.min)}%`, width: `${at(b.max) - at(b.min)}%` }} />
                        {price !== 0 && <u style={{ left: `${at(price)}%` }} />}
                      </span>
                      <span className="m-row-codes">
                        {b.areas.map((a) => (
                          <span key={a} className="mono">
                            {a}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className="m-row-when">{b.posted}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="mk-foot">
            Buying, not selling?{' '}
            <Link href="/buy">Post a brief of your own</Link>
          </p>
        </div>

        {selected && (
          <>
            <div className={`mk-scrim${sheet ? ' is-open' : ''}`} onClick={() => setSheet(false)} aria-hidden="true" />
            <aside className={`m-detail${sheet ? ' is-open' : ''}`} aria-label="Buyer's brief">
              <button type="button" className="m-close" onClick={() => setSheet(false)} aria-label="Close">
                <X size={18} strokeWidth={1.5} />
              </button>

              {/* a window onto the district's streets, with this buyer standing on one of the roofs */}
              <div className="m-photo" aria-hidden="true">
                <img
                  src={`/preview/${scene.photo}-1440.jpg`}
                  alt=""
                  loading="lazy"
                  style={{ transform: `translate(${-spot[0]}%, ${-spot[1]}%)` }}
                />
                <span className="tag is-active is-static" key={selected.id}>
                  <span className="tag-body mono">
                    {money(selected.max)}
                    <small>{selected.beds}</small>
                  </span>
                </span>
              </div>

              <div className="m-body" key={selected.id}>
                <div className="m-meta">
                  {selected.areas.map((a) => (
                    <span key={a} className="code mono">
                      {a}
                    </span>
                  ))}
                  <span className="m-when">Posted {selected.posted.toLowerCase()}</span>
                </div>
                <div className="m-budget display tnum">{range(selected.min, selected.max)}</div>
                <div className="m-kind">{[selected.beds, selected.type, selected.timing].filter(Boolean).join(' · ')}</div>
                <p className="m-note">&ldquo;{selected.note}&rdquo;</p>
                {selected.wants && <p className="m-wants">Would like: {selected.wants.toLowerCase()}</p>}
                <Compose buyer={selected} />
              </div>
            </aside>
          </>
        )}
      </section>
    </>
  )
}

/**
 * The message form. A homeowner writes to one buyer; if they aren't signed in, the email they give is confirmed
 * with a code first, which also signs them in. The message is kept in the buyer's inbox and they are emailed.
 */
export function Compose({ buyer }: { buyer: Buyer }) {
  const { user } = useAuth()
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [stage, setStage] = useState<'write' | 'code' | 'sent' | 'example'>('write')
  const [busy, setBusy] = useState(false)
  const [emailed, setEmailed] = useState(false)
  const [error, setError] = useState('')
  const from = user?.email ?? email.trim()

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      const { createContact } = await import('@/lib/supabase/queries')
      await createContact({ buyer_request_id: buyer.id, seller_email: from, message: message.trim(), status: 'pending' })
    } catch (err) {
      const duplicate = typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505'
      setError(duplicate ? 'You’ve already written to this buyer. They can reply to you by email.' : problem(err, 'Your message couldn’t be sent. Please try again in a moment'))
      setStage('write')
      setBusy(false)
      return
    }
    // the buyer is told by email. The message is already in their inbox, so a failure here doesn't lose it
    try {
      const told = await fetch('/api/send-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buyerRequestId: buyer.id, sellerEmail: from, message: message.trim() }),
      })
      setEmailed(told.ok)
      const { analytics } = await import('@/lib/analytics')
      analytics.sellerContacted({ buyer_request_id: buyer.id, budget_min: buyer.min, budget_max: buyer.max })
    } catch {
      // nothing the homeowner can do about it
    }
    setBusy(false)
    setStage('sent')
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (message.trim().length < 10) return setError('Write a little more, so the buyer knows what you’re offering')
    // an example buyer has nobody behind it: say so before any code is emailed, rather than pretend to send
    if (buyer.sample) return setStage('example')
    if (user) return send()
    if (!EMAIL.test(email.trim())) return setError('Enter your email address, so the buyer can reply to you')
    setBusy(true)
    setError('')
    try {
      await requestOtpCode(email.trim())
      setStage('code')
    } catch (err) {
      setError(problem(err, 'We couldn’t send your code. Please try again in a moment'))
    } finally {
      setBusy(false)
    }
  }

  if (stage === 'example') {
    return (
      <div className="m-sent" role="status">
        <p>
          <b>This is an example brief, so your message wasn&rsquo;t sent.</b> NestFinder is just getting started, and the
          example buyers show how it works. Real buyers&rsquo; briefs appear here as they&rsquo;re posted, and those you can
          write to.
        </p>
      </div>
    )
  }

  if (stage === 'sent') {
    return (
      <div className="m-sent" role="status">
        <p>
          <b>Your message has been sent.</b>{' '}
          {emailed ? 'We’ve emailed the buyer, and it’s waiting in their NestFinder inbox.' : 'It’s waiting in the buyer’s NestFinder inbox.'}{' '}
          If they&rsquo;re interested they&rsquo;ll reply to you at {from}.
        </p>
      </div>
    )
  }

  if (stage === 'code') {
    return (
      <div className="m-compose m-confirm">
        <p>
          <b>Confirm your email to send it.</b> We&rsquo;ve sent an 8-digit code to {email.trim()}.
        </p>
        <CodeEntry email={email.trim()} action="Send message" onDone={send} />
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => setStage('write')}>
          Back to the message
        </button>
      </div>
    )
  }

  return (
    <form className="m-compose" onSubmit={onSubmit} noValidate>
      <label>
        <span>Message this buyer</span>
        <textarea
          rows={4}
          maxLength={2000}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value)
            if (error) setError('')
          }}
          placeholder="Tell them about your home: where it is, how many bedrooms, and when you might sell"
        />
      </label>
      {!user && (
        <label>
          <span>Your email address</span>
          <input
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
          />
        </label>
      )}
      {error && (
        <p className="bf-error" role="alert">
          {error}
        </p>
      )}
      <div className="m-send">
        <p>{user ? `The buyer can reply to you at ${user.email}` : 'We’ll email you a code to confirm it’s you. The buyer replies to this address'}</p>
        <button className="btn btn-ink" type="submit" disabled={busy}>
          {busy ? 'Sending' : 'Send message'}
        </button>
      </div>
    </form>
  )
}

function Filter({
  label,
  value,
  onChange,
  options,
  mono,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[][]
  mono?: boolean
}) {
  const text = options.find(([v]) => v === value)?.[1] ?? value
  return (
    <label className="mk-filter" data-set={value !== options[0][0]}>
      <span className="mk-filter-label">{label}</span>
      <span className={`mk-filter-value${mono ? ' mono' : ''}`} aria-hidden="true">
        {text}
        <ChevronDown size={14} strokeWidth={1.75} />
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  )
}
