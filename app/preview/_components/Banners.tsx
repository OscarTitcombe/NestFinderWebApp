'use client'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import { OUTWARD, count, type Busy } from './briefs'
import { BUYER_OPTIONS, money, range } from './data'
import { SCENES } from './scenes'

type Mode = 'seller' | 'buyer'

/** How long each district stays up while the banner is touring on its own. */
const TOUR_MS = 6500

/**
 * The banner at the top of the home page: an aerial photograph with the buyers looking in a district standing on
 * its rooftops. `districts` are the places with the most live briefs right now, each with a few of its buyers.
 * With none to show, the banner is the photograph and the postcode search.
 */
export default function Banner({ districts }: { districts: Busy[] }) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('seller')
  const [districtIndex, setDistrictIndex] = useState(0)
  const [briefIndex, setBriefIndex] = useState(0)
  const [query, setQuery] = useState('')
  const [warn, setWarn] = useState('')
  const [beds, setBeds] = useState('3 bed')
  const [kind, setKind] = useState('terraced house')
  const [budget, setBudget] = useState(750000)
  const [area, setArea] = useState(districts[0]?.code ?? '')

  // The banner tours the districts by itself until the visitor touches anything.
  const [touring, setTouring] = useState(districts.length > 1)
  const [warm, setWarm] = useState(false)
  const [tourTick, setTourTick] = useState(0)
  const frame = useRef<HTMLDivElement>(null)

  const district: Busy | undefined = districts[districtIndex]
  const buyers = district?.buyers ?? []
  const brief = buyers[briefIndex]
  const scenes = SCENES.slice(0, Math.max(1, districts.length))

  useEffect(() => {
    document.querySelector('.nfp')?.setAttribute('data-mode', mode)
  }, [mode])

  // The other districts' photographs are fetched once the first one is up, so they don't slow the page down.
  useEffect(() => {
    const id = window.setTimeout(() => setWarm(true), 1200)
    return () => window.clearTimeout(id)
  }, [])

  useEffect(() => {
    if (!touring) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTouring(false)
      return
    }
    const id = window.setTimeout(() => {
      const next = (districtIndex + 1) % districts.length
      const photo = frame.current?.querySelectorAll<HTMLImageElement>('.ban-a-photo')[next]
      // Wait a beat if the tab is hidden, the banner is scrolled away or the next photograph isn't in yet.
      if (document.hidden || window.scrollY > 240 || !photo?.complete || !photo.naturalWidth) {
        setTourTick((t) => t + 1)
        return
      }
      setDistrictIndex(next)
      setBriefIndex(0)
    }, TOUR_MS)
    return () => window.clearTimeout(id)
  }, [touring, districtIndex, tourTick, districts.length])

  const goTo = (index: number) => {
    setTouring(false)
    setDistrictIndex(index)
    setBriefIndex(0)
    setWarn('')
  }

  const pickBrief = (index: number) => {
    setTouring(false)
    setBriefIndex(index)
  }

  const pickMode = (next: Mode) => {
    setTouring(false)
    setMode(next)
  }

  const onSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const match = query.trim().toUpperCase().match(OUTWARD)
    if (!match) {
      setWarn('Enter a UK postcode, like SW11 or SW11 6QT')
      return
    }
    // only the district goes in the address, never the full postcode
    router.push(`/market?postcode=${match[1]}`)
  }

  const step = (by: number) => {
    setTouring(false)
    setBriefIndex((i) => (i + by + buyers.length) % buyers.length)
  }
  const kindLabel = kind.charAt(0).toUpperCase() + kind.slice(1)
  // what was picked in the sentence goes along, so it isn't asked for twice
  const briefHref = `/buy?beds=${Number.parseInt(beds, 10)}&type=${/flat/.test(kind) ? 'flat' : 'house'}${area ? `&area=${area}` : ''}&max=${budget}`

  const seg = (
    <div className="seg glass" role="tablist" aria-label="I am" data-mode={mode}>
      <span className="seg-thumb" aria-hidden="true" />
      <button type="button" role="tab" aria-selected={mode === 'seller'} onClick={() => pickMode('seller')}>
        Selling
      </button>
      <button type="button" role="tab" aria-selected={mode === 'buyer'} onClick={() => pickMode('buyer')}>
        Buying
      </button>
    </div>
  )

  const center = (
    <div className="ban-center">
      {seg}
      {mode === 'seller' ? (
        <>
          <h1 className="display">Your buyer is already looking</h1>
          <p className="ban-sub">
            Buyers post what they want and what they&rsquo;ll pay. Enter your postcode to see who is looking near you, then
            message them directly.
          </p>
          <form className="search glass" onSubmit={onSearch} role="search">
            <label className="search-field">
              <MapPin size={18} strokeWidth={1.5} aria-hidden="true" />
              <span className="sr">Your postcode</span>
              <input
                value={query}
                onFocus={() => setTouring(false)}
                onChange={(e) => {
                  setQuery(e.target.value)
                  if (warn) setWarn('')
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
          {districts.length > 1 && (
            <div className="tries">
              <span>Try</span>
              {districts.map((d, i) => (
                <button
                  key={d.code}
                  type="button"
                  className={`try mono${touring && i === districtIndex ? ' is-timed' : ''}`}
                  aria-pressed={i === districtIndex}
                  onClick={() => goTo(i)}
                >
                  {d.code}
                </button>
              ))}
            </div>
          )}
          <p className={`hint${warn ? ' is-warn' : ''}`} aria-live="polite">
            {warn || (district ? `${count(district.count, 'buyer')} looking in ${district.place ?? district.code}` : 'Looking is free, and you don’t need an account')}
          </p>
        </>
      ) : (
        <>
          <h1 className="display">Let homeowners come to you</h1>
          <p className="ban-sub">
            Post a brief with your budget, bedrooms and the postcodes you&rsquo;d live in. Homeowners nearby can see it and
            get in touch before they list anywhere.
          </p>
          <div className="sentence glass">
            <p>
              I&rsquo;m looking for a{' '}
              <Pick label="Bedrooms" value={beds} onChange={setBeds} options={BUYER_OPTIONS.beds.map((v) => [v, v])} />{' '}
              <Pick label="Property type" value={kind} onChange={setKind} options={BUYER_OPTIONS.type.map((v) => [v, v])} />{' '}
              {districts.length > 0 && (
                <>
                  in{' '}
                  <Pick
                    label="Postcode district"
                    mono
                    value={area}
                    onChange={(code) => {
                      setArea(code)
                      goTo(districts.findIndex((d) => d.code === code))
                    }}
                    options={districts.map((d) => [d.code, d.code])}
                  />{' '}
                </>
              )}
              for up to{' '}
              <Pick
                label="Budget"
                mono
                value={String(budget)}
                onChange={(v) => setBudget(Number(v))}
                options={BUYER_OPTIONS.budget.map((v) => [String(v), money(v)])}
              />
            </p>
          </div>
        </>
      )}
    </div>
  )

  const spots = SCENES[districtIndex % SCENES.length].tags

  const tags = (
    <div className="tags" key={`${district?.code}-${mode}`}>
      {mode === 'seller' ? (
        buyers.map((b, i) => {
          const [x, y, mx, my] = spots[i]
          return (
            <button
              key={b.id}
              type="button"
              className={`tag${i === briefIndex ? ' is-active' : ''}${mx ? '' : ' is-wide-only'}`}
              style={{ '--x': `${x}%`, '--y': `${y}%`, '--mx': `${mx}%`, '--my': `${my}%`, animationDelay: `${0.35 + i * 0.07}s` } as React.CSSProperties}
              onClick={() => pickBrief(i)}
              aria-label={`Buyer looking for a ${b.beds} ${b.type.toLowerCase()}, ${range(b.min, b.max)}`}
              aria-pressed={i === briefIndex}
            >
              <span className="tag-body glass mono">
                {money(b.max)}
                <small>{b.beds}</small>
              </span>
            </button>
          )
        })
      ) : (
        <span
          className="tag is-yours"
          style={{ '--x': `${spots[0][0]}%`, '--y': `${spots[0][1]}%`, '--mx': `${spots[0][2]}%`, '--my': `${spots[0][3]}%`, animationDelay: '0.3s' } as React.CSSProperties}
          aria-hidden="true"
        >
          <span className="tag-body mono">
            Your brief
            <small>up to {money(budget)}</small>
          </span>
        </span>
      )}
    </div>
  )

  const strip =
    mode === 'seller' ? (
      brief &&
      district && (
        <aside className="strip glass" aria-label={`Buyers looking in ${district.code}`}>
          <div className="strip-main" key={brief.id}>
            <div className="strip-top">
              <span className="strip-budget display tnum">{range(brief.min, brief.max)}</span>
              <span className="strip-kind">{[brief.beds, brief.type, brief.timing].filter(Boolean).join(' · ')}</span>
            </div>
            <p className="strip-note">&ldquo;{brief.note}&rdquo;</p>
          </div>
          <div className="strip-actions">
            {buyers.length > 1 && <Pager index={briefIndex} count={buyers.length} step={step} />}
            <Link className="btn btn-ink" href={`/market?postcode=${district.code}&buyer=${brief.id}`}>
              Message this buyer
            </Link>
          </div>
        </aside>
      )
    ) : (
      <aside className="strip glass" aria-label="Your brief">
        <div className="strip-main" key={`${area}-${beds}-${kind}-${budget}`}>
          <div className="strip-top">
            <span className="strip-budget display tnum">Up to {money(budget)}</span>
            <span className="strip-kind">{[beds, kindLabel, area].filter(Boolean).join(' · ')}</span>
          </div>
          <p className="strip-note">This is how homeowners will see it. Your name and email are never shown</p>
        </div>
        <div className="strip-actions">
          <Link className="btn btn-ink" href={briefHref}>
            Post your brief
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    )

  return (
    <section className="ban ban-a" id="top">
      <div className="ban-a-frame" ref={frame}>
        {scenes.map((scene, i) => (
          <div key={scene.photo} className="ban-a-scene" data-on={i === districtIndex} style={{ '--shift': scene.shift } as React.CSSProperties}>
            {(i === 0 || warm) && (
              <img
                className="ban-a-photo"
                src={`/preview/${scene.photo}.jpg`}
                srcSet={`/preview/${scene.photo}-1440.jpg 1440w, /preview/${scene.photo}.jpg 2560w`}
                sizes="(max-width: 1099px) 1500px, 110vw"
                alt=""
              />
            )}
            {i === districtIndex && tags}
          </div>
        ))}
        <div className="ban-a-veil" />
        {center}
      </div>
      {strip}
    </section>
  )
}

function Pager({ index, count, step }: { index: number; count: number; step: (by: number) => void }) {
  return (
    <div className="pager">
      <button type="button" onClick={() => step(-1)} aria-label="Previous buyer">
        <ChevronLeft size={18} strokeWidth={1.5} />
      </button>
      <span className="mono">
        {index + 1}/{count}
      </span>
      <button type="button" onClick={() => step(1)} aria-label="Next buyer">
        <ChevronRight size={18} strokeWidth={1.5} />
      </button>
    </div>
  )
}

function Pick({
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
  // In the headline, the box is sized by the chosen words, with the real select laid invisibly over it.
  const text = options.find(([v]) => v === value)?.[1] ?? value
  return (
    <span className="pick">
      <span className={`pick-text${mono ? ' mono' : ''}`} aria-hidden="true">
        {text}
      </span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={mono ? 'mono' : undefined}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
      <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}
