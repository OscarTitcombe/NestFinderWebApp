'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { count, isFlat, type Buyer } from './briefs'
import { range } from './data'

const TYPES: [string, string][] = [
  ['house', 'House'],
  ['flat', 'Flat or apartment'],
  ['bungalow', 'Bungalow'],
  ['other', 'Other'],
]
const BEDS = [1, 2, 3, 4, 5, 6, 7]
const CONDITION: [string, string][] = [
  ['move-in-ready', 'Move-in ready'],
  ['good-condition', 'Good condition'],
  ['needs-updating', 'Needs updating'],
  ['renovation-project', 'Renovation project'],
]
const WHEN: [string, string][] = [
  ['immediately', 'Straight away'],
  ['1-3-months', '1–3 months'],
  ['3-6-months', '3–6 months'],
  ['6-12-months', '6–12 months'],
  ['just-browsing', 'Just exploring'],
]
const REASON: [string, string][] = [
  ['relocating', 'Relocating'],
  ['upsizing', 'Upsizing'],
  ['downsizing', 'Downsizing'],
  ['investment', 'Investment sale'],
  ['divorce', 'Life change'],
  ['other', 'Another reason'],
]
const FEATURES: [string, string][] = [
  ['garden', 'Garden or outdoor space'],
  ['parking', 'Parking'],
  ['transport', 'Good transport links'],
  ['schools', 'Near good schools'],
  ['shopping', 'Near shops'],
  ['period', 'Period features'],
  ['modern', 'Modern and updated'],
  ['quiet', 'Quiet location'],
  ['family', 'Family friendly'],
]

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

/**
 * A homeowner describes their home, and the buyers who would want it are counted as they go.
 * It replaces the old seven screens and the "calculating" wait with one page and a live answer.
 * Nothing typed here is saved or shown to anyone.
 */
export default function Quiz({ code, buyers: briefs }: { code: string; buyers: Buyer[] }) {
  const [type, setType] = useState('')
  const [beds, setBeds] = useState(0)
  const [price, setPrice] = useState(600000)
  const [priced, setPriced] = useState(false)
  const [condition, setCondition] = useState('')
  const [when, setWhen] = useState('')
  const [reason, setReason] = useState('')
  const [features, setFeatures] = useState<string[]>([])

  const matches = briefs.filter((b) => {
    return (
      (type === '' || type === 'other' || b.kind === 'any' || b.kind === 'other' || (type === 'bungalow' ? b.kind === 'bungalow' || b.kind === 'house' : (type === 'flat') === isFlat(b.kind))) &&
      (beds === 0 || (beds >= 5 ? b.bedMax >= 5 : b.bedMin <= beds && b.bedMax >= beds)) &&
      // a price is taken as 15% either way, the same allowance the live site uses
      (!priced || (price * 0.85 <= b.max && price * 1.15 >= b.min))
    )
  })
  const narrowed = type !== '' || beds !== 0 || priced
  const n = matches.length
  const market = `/market?postcode=${code}`
  const all = briefs.length === 1 ? 'See the buyer' : `See all ${briefs.length} buyers`
  const cta = !narrowed || n === 0 ? all : n === 1 ? 'See this buyer' : `See these ${n} buyers`

  return (
    <div className="bf qz wrap">
      <div className="bf-main">
        <Stop mark="A" title="Your home">
          <p className="bf-label">Type of home</p>
          <div className="bf-chips" role="group" aria-label="Type of home">
            {TYPES.map(([v, l]) => (
              <button key={v} type="button" className="bf-chip" aria-pressed={type === v} onClick={() => setType(type === v ? '' : v)}>
                {l}
              </button>
            ))}
          </div>
          <p className="bf-label" style={{ marginTop: 24 }}>
            Bedrooms
          </p>
          <div className="bf-beds qz-beds" role="group" aria-label="Bedrooms">
            {BEDS.map((b) => (
              <button key={b} type="button" className="bf-bed mono" aria-pressed={beds === b} onClick={() => setBeds(beds === b ? 0 : b)}>
                {b === 7 ? '7+' : b}
              </button>
            ))}
          </div>
        </Stop>

        <Stop mark="B" title="The price you’d hope for">
          <label className="bf-label" htmlFor="qz-price">
            Roughly what you&rsquo;d expect it to sell for
          </label>
          <div className={`qz-price display tnum${priced ? '' : ' is-unset'}`}>{pounds(price)}</div>
          <input
            id="qz-price"
            className="qz-range"
            type="range"
            min={50000}
            max={2000000}
            step={10000}
            value={price}
            style={{ '--at': `${((price - 50000) / 1950000) * 100}%` } as React.CSSProperties}
            onChange={(e) => {
              setPrice(Number(e.target.value))
              setPriced(true)
            }}
          />
          <p className="bf-help">{priced ? 'Buyers whose budget is within 15% of this are counted' : 'Drag to set a price, or leave it if you’re not sure'}</p>
        </Stop>
      </div>

      <aside className="bf-preview qz-side" aria-label="Buyers who match" aria-live="polite">
        <div className="bf-photo" aria-hidden="true" />
        <p className="bf-preview-title">
          Buyers looking in {code}
        </p>
        <div className="bf-card glass">
          <div className="qz-count">
            <b className="display tnum">{n}</b>
            <span>
              of {count(briefs.length, 'buyer')}
              <br />
              {!narrowed ? (briefs.length === 1 ? 'is looking here' : 'are looking here') : n === 1 ? 'wants a home like this' : n > 0 ? 'want a home like this' : 'match all of that'}
            </span>
          </div>
          {!narrowed ? (
            <p className="qz-say">Answer a question and this narrows to the buyers who&rsquo;d want your home.</p>
          ) : n === 0 ? (
            <p className="qz-say">Nobody fits every answer yet. Loosen one, or see everyone looking in {code}.</p>
          ) : (
            <ul className="qz-list">
              {matches.slice(0, 3).map((b) => (
                <li key={b.id}>
                  <b className="tnum">{range(b.min, b.max)}</b>
                  <span>
                    {b.beds} · {b.type}
                  </span>
                </li>
              ))}
              {n > 3 && <li className="qz-more">and {n - 3} more</li>}
            </ul>
          )}
          <Link className="btn btn-ink qz-go" href={market}>
            {cta}
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <div className="bf-finish">
        <Stop mark="C" title="A bit more, if you like" note="Optional">
          <p className="bf-label">Condition</p>
          <Chips options={CONDITION} value={condition} onPick={setCondition} label="Condition" />
          <p className="bf-label" style={{ marginTop: 24 }}>
            When you&rsquo;d want to sell
          </p>
          <Chips options={WHEN} value={when} onPick={setWhen} label="When you would want to sell" />
          <p className="bf-label" style={{ marginTop: 24 }}>
            Why you&rsquo;re moving
          </p>
          <Chips options={REASON} value={reason} onPick={setReason} label="Why you are moving" />
          <p className="bf-label" style={{ marginTop: 24 }}>
            What your home has
          </p>
          <div className="bf-chips" role="group" aria-label="What your home has">
            {FEATURES.map(([v, l]) => (
              <button
                key={v}
                type="button"
                className="bf-chip"
                aria-pressed={features.includes(v)}
                onClick={() => setFeatures(features.includes(v) ? features.filter((x) => x !== v) : [...features, v])}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="qz-end">
            <Link className="btn btn-ink" href={market}>
              {cta}
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <p>Buyers can&rsquo;t see any of these answers</p>
          </div>
        </Stop>
      </div>
    </div>
  )
}

function Chips({ options, value, onPick, label }: { options: [string, string][]; value: string; onPick: (v: string) => void; label: string }) {
  return (
    <div className="bf-chips" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className="bf-chip" aria-pressed={value === v} onClick={() => onPick(value === v ? '' : v)}>
          {l}
        </button>
      ))}
    </div>
  )
}

function Stop({ mark, title, note, children }: { mark: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="bf-stop" role="group" aria-label={title}>
      <div className="bf-stop-head">
        <span className="stop-mark mono" aria-hidden="true">
          {mark}
        </span>
        <h2>{title}</h2>
        {note && <span className="bf-optional">{note}</span>}
      </div>
      <div className="bf-stop-body">{children}</div>
    </div>
  )
}
