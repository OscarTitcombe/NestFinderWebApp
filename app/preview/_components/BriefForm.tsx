'use client'

import { useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { requestOtpCode } from '@/lib/supabase/auth'
import CodeEntry from './CodeEntry'
import { OUTWARD, joinDescription, problem } from './briefs'
import { money, range } from './data'

export { OUTWARD }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const BEDS = [1, 2, 3, 4, 5, 6]
export const TYPES: [string, string][] = [
  ['house', 'House'],
  ['flat', 'Flat'],
  ['maisonette', 'Maisonette'],
  ['bungalow', 'Bungalow'],
  ['any', 'Any type'],
  ['other', 'Other'],
]
const WHEN: [string, string][] = [
  ['immediately', 'Straight away'],
  ['1-3-months', '1–3 months'],
  ['3-6-months', '3–6 months'],
  ['6-12-months', '6–12 months'],
  ['12-plus-months', '12+ months'],
  ['flexible', 'Flexible'],
]
const WANTS: [string, string][] = [
  ['garden', 'Garden'],
  ['parking', 'Parking'],
  ['transport', 'Near transport'],
  ['schools', 'Good schools'],
  ['shopping', 'Near shops'],
  ['period', 'Period features'],
  ['modern', 'Modern kitchen'],
  ['bathroom', 'Modern bathroom'],
  ['quiet', 'Quiet area'],
  ['family', 'Family friendly'],
]

export interface BriefStart {
  bedMin?: number
  bedMax?: number
  type?: string
  areas?: string[]
  min?: string
  max?: string
  when?: string
  wants?: string[]
  notes?: string
}

/** '850k' → 850000, '1.2m' → 1200000, '£850,000' → 850000. A bare number under 10,000 is read as thousands. */
export function parseBudget(text: string) {
  const m = text.replace(/[£,\s]/g, '').match(/^(\d+(?:\.\d+)?)([kKmM])?$/)
  if (!m) return undefined
  const n = Number(m[1])
  if (m[2]) return Math.round(n * (m[2].toLowerCase() === 'm' ? 1000000 : 1000))
  return n < 10000 ? Math.round(n * 1000) : Math.round(n)
}
const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

export default function BriefForm({ start }: { start: BriefStart }) {
  const [bedMin, setBedMin] = useState(start.bedMin ?? 0)
  const [bedMax, setBedMax] = useState(start.bedMax ?? start.bedMin ?? 0)
  const [type, setType] = useState(start.type ?? '')
  const [areas, setAreas] = useState<string[]>(start.areas ?? [])
  const [areaText, setAreaText] = useState('')
  const [areaHint, setAreaHint] = useState('')
  const [min, setMin] = useState(start.min ?? '')
  const [max, setMax] = useState(start.max ?? '')
  const [when, setWhen] = useState(start.when ?? '')
  const [wants, setWants] = useState<string[]>(start.wants ?? [])
  const [notes, setNotes] = useState(start.notes ?? '')
  const { user } = useAuth()
  const [typedEmail, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  // the form, then (for someone not signed in) the code that confirms their email, then the brief is posted
  const [stage, setStage] = useState<'form' | 'code' | 'done'>('form')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  // a signed-in buyer posts from their account's address
  const email = user?.email ?? typedEmail

  const lo = parseBudget(min)
  const hi = parseBudget(max)

  // one click picks a number of bedrooms; a click either side of it stretches that into a range
  const pickBeds = (n: number) => {
    if (!bedMin || (n >= bedMin && n <= bedMax)) {
      setBedMin(n)
      setBedMax(n)
    } else if (n < bedMin) setBedMin(n)
    else setBedMax(n)
  }

  const addArea = (text: string) => {
    const raw = text.trim().toUpperCase()
    if (!raw) return true
    const match = raw.match(OUTWARD)
    if (!match) {
      setAreaHint('That doesn’t look like a UK postcode. Try something like SW11 or BS6')
      return false
    }
    if (!areas.includes(match[1])) setAreas([...areas, match[1]])
    setAreaText('')
    setAreaHint('')
    return true
  }

  const post = async (where = areas) => {
    setBusy(true)
    setFailure('')
    try {
      const { createBuyerRequest } = await import('@/lib/supabase/queries')
      await createBuyerRequest({
        budget_min: lo!,
        budget_max: hi!,
        beds_min: bedMin,
        beds_max: bedMax,
        property_type: type as 'flat' | 'house' | 'maisonette' | 'bungalow' | 'other' | 'any',
        postcode_districts: where,
        description: joinDescription(notes, wantLabels.join(', '), whenLabel),
        email: email.trim(),
        status: 'active',
      })
      try {
        const { analytics } = await import('@/lib/analytics')
        analytics.buyerRequestPosted({ budget_min: lo!, budget_max: hi!, beds_min: bedMin, beds_max: bedMax, property_type: type, postcode_districts: where })
      } catch {
        // counting it is never a reason to say it failed
      }
      setStage('done')
      window.scrollTo({ top: 0 })
    } catch (err) {
      // back to the form with everything still filled in, and the reason above the button
      setFailure(problem(err, 'Your brief couldn’t be posted. Please try again in a moment'))
      setStage('form')
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    const typed = areaText.trim().toUpperCase().match(OUTWARD)?.[1]
    const allAreas = typed && !areas.includes(typed) ? [...areas, typed] : areas
    if (typed) {
      setAreas(allAreas)
      setAreaText('')
    }

    const next: Record<string, string> = {}
    if (!bedMin) next.home = 'Choose how many bedrooms you need'
    else if (!type) next.home = 'Choose a type of home'
    if (allAreas.length === 0) next.where = 'Add at least one postcode district'
    if (lo === undefined || hi === undefined) next.budget = 'Enter your lowest and highest budget'
    else if (lo < 50000) next.budget = 'Your lowest budget needs to be at least £50,000'
    else if (hi < lo) next.budget = 'Your highest budget needs to be at least your lowest'
    else if (hi > 100000000) next.budget = 'That budget looks too high. Check the number of noughts'
    if (notes.trim().length < 20) next.words = 'Write at least 20 characters, so homeowners understand what you need'
    if (!EMAIL.test(email.trim())) next.email = 'Enter your email address'
    setErrors(next)
    setFailure('')

    const first = ['home', 'where', 'budget', 'words', 'email'].find((k) => next[k])
    if (first) {
      document.getElementById(`bf-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (user) return post(allAreas)

    setBusy(true)
    try {
      await requestOtpCode(email.trim())
      setStage('code')
      window.scrollTo({ top: 0 })
    } catch (err) {
      setFailure(problem(err, 'We couldn’t send your code. Please try again in a moment'))
    } finally {
      setBusy(false)
    }
  }

  const bedLabel = bedMin ? `${bedMin}${bedMax > bedMin ? `–${bedMax}` : ''}${bedMax === 6 ? '+' : ''} bed` : ''
  const typeLabel = TYPES.find(([v]) => v === type)?.[1] ?? ''
  const whenLabel = WHEN.find(([v]) => v === when)?.[1] ?? ''
  const wantLabels = WANTS.filter(([v]) => wants.includes(v)).map(([, l]) => l)
  const budgetLabel = lo !== undefined && hi !== undefined ? range(lo, hi) : hi !== undefined ? `Up to ${money(hi)}` : lo !== undefined ? `From ${money(lo)}` : ''

  const preview = (
    <aside className="bf-preview" aria-label="How homeowners will see your brief">
      <div className="bf-photo" aria-hidden="true" />
      <p className="bf-preview-title">How homeowners will see it</p>
      <span className="tag is-yours is-static bf-tag" aria-hidden="true">
        <span className="tag-body mono">
          Your brief
          {hi !== undefined && <small>up to {money(hi)}</small>}
        </span>
      </span>

      <div className="bf-card glass">
        <div className="bf-card-meta">
          {areas.length ? (
            areas.slice(0, 5).map((a) => (
              <span key={a} className="code mono">
                {a}
              </span>
            ))
          ) : (
            <span className="bf-blank">Your postcodes</span>
          )}
          {areas.length > 5 && <span className="bf-more">+{areas.length - 5}</span>}
          <span className="bf-when">Just now</span>
        </div>
        <div className={`bf-card-budget display tnum${budgetLabel ? '' : ' bf-blank'}`}>{budgetLabel || 'Your budget'}</div>
        <div className={`bf-card-kind${bedLabel || typeLabel ? '' : ' bf-blank'}`}>
          {[bedLabel, typeLabel].filter(Boolean).join(' · ') || 'Bedrooms and type of home'}
        </div>
        <p className={`bf-card-note${notes.trim() ? '' : ' bf-blank'}`}>
          {notes.trim() ? <>&ldquo;{notes.trim()}&rdquo;</> : 'A few lines in your own words'}
        </p>
        {(whenLabel || wantLabels.length > 0) && (
          <dl className="bf-card-facts">
            {whenLabel && (
              <div>
                <dt>Moving</dt>
                <dd>{whenLabel}</dd>
              </div>
            )}
            {wantLabels.length > 0 && (
              <div>
                <dt>Would like</dt>
                <dd>{wantLabels.join(', ')}</dd>
              </div>
            )}
          </dl>
        )}
        <p className="bf-card-foot">
          {areas.length ? `Homeowners in ${list(areas)} will be able to read this.` : 'Homeowners in your postcodes will be able to read this.'} Your
          email isn&rsquo;t shown on it.
        </p>
      </div>
    </aside>
  )

  if (stage === 'code') {
    return (
      <div className="bf wrap">
        <div className="bf-done">
          <button type="button" className="si-back" onClick={() => setStage('form')}>
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            Back to your brief
          </button>
          <span className="code mono">One last step</span>
          <h2 className="display">Enter the code we emailed you</h2>
          <p>
            We&rsquo;ve sent an 8-digit code to <b>{email.trim()}</b>. Enter it to confirm it&rsquo;s you, and your brief is posted
            straight away.
          </p>
          <div className="bf-code">
            <CodeEntry email={email.trim()} action="Post your brief" onDone={() => post()} />
          </div>
        </div>
        {preview}
      </div>
    )
  }

  if (stage === 'done') {
    return (
      <div className="bf wrap">
        <div className="bf-done">
          <span className="code mono">Brief posted</span>
          <h2 className="display">Your brief is live</h2>
          <p>
            Homeowners in {list(areas)} can now read it and write to you. We&rsquo;ll email <b>{email.trim()}</b> when someone
            does, and their messages are kept in your inbox.
          </p>
          <div className="bf-done-actions">
            {/* plain links, so the server sees the new session on the next page */}
            <a className="btn btn-ink" href="/dashboard">
              See your briefs
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </a>
            <a className="btn btn-quiet" href="/">
              Return to the home page
            </a>
          </div>
        </div>
        {preview}
      </div>
    )
  }

  return (
    <form className="bf wrap" onSubmit={onSubmit} noValidate>
      <div className="bf-main">
        <Stop id="home" mark="A" title="The home" error={errors.home}>
          <p className="bf-label">Bedrooms</p>
          <div className="bf-beds" role="group" aria-label="Bedrooms">
            {BEDS.map((n) => (
              <button key={n} type="button" className="bf-bed mono" aria-pressed={Boolean(bedMin) && n >= bedMin && n <= bedMax} onClick={() => pickBeds(n)}>
                {n === 6 ? '6+' : n}
              </button>
            ))}
          </div>
          <p className="bf-help">Pick one number, or two for a range</p>

          <p className="bf-label" style={{ marginTop: 24 }}>
            Type of home
          </p>
          <div className="bf-chips" role="group" aria-label="Type of home">
            {TYPES.map(([v, l]) => (
              <button key={v} type="button" className="bf-chip" aria-pressed={type === v} onClick={() => setType(v)}>
                {l}
              </button>
            ))}
          </div>
        </Stop>

        <Stop id="where" mark="B" title="Where" error={errors.where || areaHint}>
          <label className="bf-label" htmlFor="bf-area">
            Postcode districts you&rsquo;d live in
          </label>
          <div className="bf-tags" onClick={(e) => (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.focus()}>
            {areas.map((a) => (
              <span key={a} className="bf-tagchip mono">
                {a}
                <button type="button" aria-label={`Remove ${a}`} onClick={() => setAreas(areas.filter((x) => x !== a))}>
                  <X size={14} strokeWidth={1.75} />
                </button>
              </span>
            ))}
            <input
              id="bf-area"
              value={areaText}
              onChange={(e) => {
                const value = e.target.value
                // phone keyboards don't say which key was pressed, so a typed space or comma is caught here as well
                if (/[\s,]$/.test(value)) {
                  const typed = value.replace(/[\s,]+$/, '')
                  setAreaText(typed)
                  addArea(typed)
                  return
                }
                setAreaText(value)
                if (areaHint) setAreaHint('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
                  e.preventDefault()
                  addArea(areaText)
                } else if (e.key === 'Backspace' && !areaText && areas.length) {
                  setAreas(areas.slice(0, -1))
                }
              }}
              onBlur={() => addArea(areaText)}
              placeholder={areas.length ? 'Add another' : 'SW11'}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              enterKeyHint="done"
              spellCheck={false}
            />
          </div>
          <p className="bf-help">The first part of a postcode, like SW11 or BS6. Press Enter after each one, and add as many as you like</p>
        </Stop>

        <Stop id="budget" mark="C" title="Your budget" error={errors.budget}>
          <div className="bf-pair">
            <label>
              <span className="bf-label">Lowest</span>
              <span className="bf-money">
                <span aria-hidden="true">£</span>
                <input value={min} onChange={(e) => setMin(e.target.value)} placeholder="750k" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              </span>
              <span className="bf-help">{lo !== undefined ? pounds(lo) : ' '}</span>
            </label>
            <label>
              <span className="bf-label">Highest</span>
              <span className="bf-money">
                <span aria-hidden="true">£</span>
                <input value={max} onChange={(e) => setMax(e.target.value)} placeholder="850k" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              </span>
              <span className="bf-help">{hi !== undefined ? pounds(hi) : ' '}</span>
            </label>
          </div>
          <p className="bf-help">You can type 850k or 1.2m</p>
        </Stop>

        <Stop id="extras" mark="D" title="Timing and wishes" note="Optional">
          <p className="bf-label">When you&rsquo;d like to move</p>
          <div className="bf-chips" role="group" aria-label="When you would like to move">
            {WHEN.map(([v, l]) => (
              <button key={v} type="button" className="bf-chip" aria-pressed={when === v} onClick={() => setWhen(when === v ? '' : v)}>
                {l}
              </button>
            ))}
          </div>
          <p className="bf-label" style={{ marginTop: 24 }}>
            Things you&rsquo;d like
          </p>
          <div className="bf-chips" role="group" aria-label="Things you would like">
            {WANTS.map(([v, l]) => (
              <button
                key={v}
                type="button"
                className="bf-chip"
                aria-pressed={wants.includes(v)}
                onClick={() => setWants(wants.includes(v) ? wants.filter((x) => x !== v) : [...wants, v])}
              >
                {l}
              </button>
            ))}
          </div>
        </Stop>

        <Stop id="words" mark="E" title="In your own words" error={errors.words}>
          <label className="bf-label" htmlFor="bf-notes">
            Who is moving, and what matters most
          </label>
          <textarea
            id="bf-notes"
            className="bf-input"
            rows={5}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Family of four, renting nearby. We want a garden and to stay close to the park."
          />
          <p className="bf-help bf-count">
            <span>Homeowners read this first, so write it the way you&rsquo;d say it</span>
            <span className="mono">{notes.length}/1000</span>
          </p>
        </Stop>
      </div>

      {preview}

      <div className="bf-finish">
        <Stop id="email" mark="F" title="Where replies go" error={errors.email}>
          <label className="bf-label" htmlFor="bf-mail">
            Your email address
          </label>
          <input
            id="bf-mail"
            className="bf-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            readOnly={Boolean(user)}
            placeholder="you@example.com"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <p className="bf-help">
            {user
              ? 'You’re signed in, so messages about this brief go to your account'
              : 'We’ll email you an 8-digit code to confirm it’s you, then your brief is posted. It’s never shown on your brief'}
          </p>
          {failure && (
            <p className="bf-error" role="alert">
              {failure}
            </p>
          )}
          <div className="bf-submit">
            <button className="btn btn-ink" type="submit" disabled={busy}>
              {busy ? 'One moment' : 'Post your brief'}
              {!busy && <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          </div>
        </Stop>
      </div>
    </form>
  )
}

function Stop({
  id,
  mark,
  title,
  note,
  error,
  children,
}: {
  id: string
  mark: string
  title: string
  note?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className={`bf-stop${error ? ' has-error' : ''}`} id={`bf-${id}`} role="group" aria-labelledby={`bf-${id}-title`}>
      <div className="bf-stop-head">
        <span className="stop-mark mono" aria-hidden="true">
          {mark}
        </span>
        <h2 id={`bf-${id}-title`}>{title}</h2>
        {note && <span className="bf-optional">{note}</span>}
      </div>
      <div className="bf-stop-body">
        {children}
        {error && (
          <p className="bf-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
