'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Pause, Pencil, Play, Trash2, X } from 'lucide-react'
import { BEDS, OUTWARD, TYPES, parseBudget } from './BriefForm'
import { Head } from './Market'
import { AppNav } from './Sections'
import { useAuth } from '@/lib/auth-context'
import { STATUS_LABELS, TYPE_LABELS, bedsLabel, deleteBrief, loadAccount, saveBrief, senderName, signedOut, type Message, type MyBrief } from './account-data'
import { problem } from './briefs'
import { money, range } from './data'
import { SCENES } from './scenes'

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const short = (n: number) => (n >= 1000000 ? `${n / 1000000}m` : `${Math.round(n / 1000)}k`)

/**
 * The signed-in home: the briefs you have posted, and the latest messages about them.
 * Editing, pausing and deleting are saved straight away.
 */
export default function Dashboard() {
  const { user } = useAuth()
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [briefs, setBriefs] = useState<MyBrief[]>([])
  const [all, setAll] = useState<Message[]>([])

  const load = useCallback(async () => {
    setState('loading')
    try {
      const account = await loadAccount()
      setBriefs(account.briefs)
      setAll(account.messages)
      setState('ready')
    } catch (err) {
      if (signedOut(err)) window.location.assign('/signin?next=/dashboard')
      else setState('failed')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const track = (event: 'buyerRequestEdited' | 'buyerRequestDeleted' | 'buyerRequestPaused' | 'buyerRequestActivated', id: string) => {
    import('@/lib/analytics').then(({ analytics }) => analytics[event](id)).catch(() => {})
  }
  const save = async (next: MyBrief) => {
    const before = briefs.find((b) => b.id === next.id)
    await saveBrief(next)
    setBriefs((list) => list.map((b) => (b.id === next.id ? next : b)))
    track(before?.status === next.status ? 'buyerRequestEdited' : next.status === 'active' ? 'buyerRequestActivated' : 'buyerRequestPaused', next.id)
  }
  const remove = async (id: string) => {
    await deleteBrief(id)
    setBriefs((list) => list.filter((b) => b.id !== id))
    track('buyerRequestDeleted', id)
  }

  const messages = all.filter((m) => briefs.some((b) => b.id === m.briefId))
  const unread = messages.filter((m) => m.unread).length
  const live = briefs.filter((b) => b.status === 'active').length
  const paused = briefs.length - live

  if (state !== 'ready') {
    return (
      <>
        <AppNav current="briefs" />
        <main className="ac wrap">
          <header className="ac-head">
            <div>
              <h1 className="display">Your briefs</h1>
              <p className="ac-sum" role="status">
                {state === 'loading' ? 'Loading your briefs' : 'We couldn’t load your briefs just now.'}
              </p>
            </div>
            {state === 'failed' && (
              <button type="button" className="btn btn-ink" onClick={load}>
                Try again
              </button>
            )}
          </header>
        </main>
      </>
    )
  }

  if (briefs.length === 0) {
    return (
      <>
        <AppNav current="briefs" />
        <main>
          <section className="mk-head">
            <Head scene={0} tall>
              <h1 className="display">You haven&rsquo;t posted a brief yet</h1>
              <p className="ban-sub">Say what you want to buy and where. Homeowners in those postcodes can read it and write to you.</p>
              <Link className="btn btn-ink db-first" href="/buy">
                Post a brief
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </Head>
          </section>
        </main>
      </>
    )
  }

  return (
    <>
      <AppNav current="briefs" unread={unread} />
      <main className="ac wrap">
        <header className="ac-head">
          <div>
            <h1 className="display">Your briefs</h1>
            <p className="ac-sum">
              {[live && `${live} live`, paused && `${paused} not live`].filter(Boolean).join(', ')}
              {unread > 0 && ` · ${count(unread, 'unread message')}`}
              {user?.email && <span className="ac-who"> · Signed in as {user.email}</span>}
            </p>
          </div>
          <Link className="btn btn-ink" href="/buy">
            Post another brief
          </Link>
        </header>

        <div className="db-grid">
          <ul className="db-list">
            {briefs.map((brief) => (
              <BriefCard
                key={brief.id}
                brief={brief}
                total={messages.filter((m) => m.briefId === brief.id).length}
                unread={messages.filter((m) => m.briefId === brief.id && m.unread).length}
                onSave={save}
                onDelete={() => remove(brief.id)}
              />
            ))}
          </ul>

          <aside className="db-side" aria-labelledby="db-side-title">
            <div className="db-side-head">
              <h2 id="db-side-title" className="display">
                Latest messages
              </h2>
              <Link href="/inbox">Open inbox</Link>
            </div>
            {messages.length === 0 ? (
              <p className="db-side-none">No messages yet. When a homeowner writes to you, it shows up here.</p>
            ) : (
              <ul>
                {messages.slice(0, 3).map((m) => (
                  <li key={m.id}>
                    <Link className="db-msg" href={`/inbox?open=${m.id}`} data-unread={m.unread}>
                      <span className="db-msg-from">
                        <b>{senderName(m.from)}</b>
                        {m.unread && <span className="ib-new">New</span>}
                        <span className="db-msg-when">{m.when}</span>
                      </span>
                      <span className="db-msg-text">{m.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </main>
    </>
  )
}

function BriefCard({
  brief,
  total,
  unread,
  onSave,
  onDelete,
}: {
  brief: MyBrief
  total: number
  unread: number
  onSave: (next: MyBrief) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const spot = SCENES[0].tags[brief.spot]
  const paused = brief.status !== 'active'

  /** Runs a change that is saved to the account, and says so here if it doesn't go through. */
  const run = async (change: () => Promise<void>) => {
    setBusy(true)
    setFailure('')
    try {
      await change()
      return true
    } catch (err) {
      setFailure(problem(err, 'That couldn’t be saved. Please try again in a moment'))
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="db-card" data-paused={paused}>
      {/* the brief standing on a rooftop, the way homeowners come across it */}
      <div className="db-photo" aria-hidden="true">
        <img src="/preview/hero-aerial-1440.jpg" alt="" loading="lazy" style={{ transform: `translate(${-spot[0]}%, ${-spot[1]}%)` }} />
        <span className={`tag is-static${paused ? '' : ' is-yours'}`}>
          <span className="tag-body mono">
            {paused ? STATUS_LABELS[brief.status] : 'Your brief'}
            <small>up to {money(brief.max)}</small>
          </span>
        </span>
      </div>

      {mode === 'edit' ? (
        <EditBrief
          brief={brief}
          busy={busy}
          failure={failure}
          onCancel={() => {
            setFailure('')
            setMode('view')
          }}
          onSave={async (next) => {
            if (await run(() => onSave(next))) setMode('view')
          }}
        />
      ) : (
        <div className="db-main">
          <div className="db-top">
            <span className="db-status" data-live={!paused}>
              {STATUS_LABELS[brief.status]}
            </span>
            <span>Posted {brief.posted}</span>
          </div>
          <div className="db-budget display tnum">{range(brief.min, brief.max)}</div>
          <div className="db-kind">
            <span>
              {bedsLabel(brief.bedMin, brief.bedMax)} · {TYPE_LABELS[brief.type] ?? 'Any type'}
            </span>
            {brief.areas.map((a) => (
              <span key={a} className="code mono">
                {a}
              </span>
            ))}
          </div>
          <p className="db-note">&ldquo;{brief.note}&rdquo;</p>
          {paused && <p className="db-hint">Homeowners can&rsquo;t see this brief until you resume it</p>}
          {failure && (
            <p className="bf-error" role="alert">
              {failure}
            </p>
          )}

          {mode === 'delete' ? (
            <div className="db-foot db-confirm" role="alertdialog" aria-label="Delete this brief">
              <p>
                <b>Delete this brief?</b> This can&rsquo;t be undone.
              </p>
              <div className="db-actions">
                <button type="button" className="btn btn-sm db-danger" disabled={busy} onClick={() => run(onDelete)}>
                  {busy ? 'Deleting' : 'Delete brief'}
                </button>
                <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => setMode('view')}>
                  Keep it
                </button>
              </div>
            </div>
          ) : (
            <div className="db-foot">
              <Link className="db-msgs" href={`/inbox?brief=${brief.id}`} data-unread={unread > 0}>
                {unread > 0 ? count(unread, 'new message') : total > 0 ? count(total, 'message') : 'No messages yet'}
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <div className="db-actions">
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setMode('edit')}>
                  <Pencil size={16} strokeWidth={1.5} aria-hidden="true" />
                  Edit
                </button>
                <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => run(() => onSave({ ...brief, status: paused ? 'active' : 'paused' }))}>
                  {paused ? <Play size={16} strokeWidth={1.5} aria-hidden="true" /> : <Pause size={16} strokeWidth={1.5} aria-hidden="true" />}
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setMode('delete')}>
                  <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function EditBrief({
  brief,
  busy,
  failure,
  onSave,
  onCancel,
}: {
  brief: MyBrief
  busy: boolean
  failure: string
  onSave: (next: MyBrief) => void
  onCancel: () => void
}) {
  const [min, setMin] = useState(short(brief.min))
  const [max, setMax] = useState(short(brief.max))
  const [bedMin, setBedMin] = useState(brief.bedMin)
  const [bedMax, setBedMax] = useState(brief.bedMax)
  const [type, setType] = useState(brief.type)
  const [areas, setAreas] = useState(brief.areas)
  const [areaText, setAreaText] = useState('')
  const [note, setNote] = useState(brief.note)
  const [error, setError] = useState('')

  const pickBeds = (n: number) => {
    if (n >= bedMin && n <= bedMax) {
      setBedMin(n)
      setBedMax(n)
    } else if (n < bedMin) setBedMin(n)
    else setBedMax(n)
  }

  const addArea = (text: string) => {
    const code = text.trim().toUpperCase().match(OUTWARD)?.[1]
    if (code && !areas.includes(code)) setAreas([...areas, code])
    if (code || !text.trim()) setAreaText('')
    return code
  }

  const save = (event: React.FormEvent) => {
    event.preventDefault()
    const lo = parseBudget(min)
    const hi = parseBudget(max)
    const typed = areaText.trim().toUpperCase().match(OUTWARD)?.[1]
    const allAreas = typed && !areas.includes(typed) ? [...areas, typed] : areas
    if (lo === undefined || hi === undefined) return setError('Enter your lowest and highest budget')
    if (lo < 50000) return setError('Your lowest budget needs to be at least £50,000')
    if (hi < lo) return setError('Your highest budget needs to be at least your lowest')
    if (allAreas.length === 0) return setError('Add at least one postcode district')
    if (note.trim().length < 20) return setError('Write at least 20 characters in your own words')
    setError('')
    onSave({ ...brief, min: lo, max: hi, bedMin, bedMax, type, areas: allAreas, note: note.trim() })
  }

  return (
    <form className="db-main db-edit" onSubmit={save} noValidate>
      <h3 className="display">Edit this brief</h3>

      <div className="bf-pair">
        <label>
          <span className="bf-label">Lowest</span>
          <span className="bf-money">
            <span aria-hidden="true">£</span>
            <input value={min} onChange={(e) => setMin(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </span>
        </label>
        <label>
          <span className="bf-label">Highest</span>
          <span className="bf-money">
            <span aria-hidden="true">£</span>
            <input value={max} onChange={(e) => setMax(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </span>
        </label>
      </div>

      <div>
        <p className="bf-label">Bedrooms</p>
        <div className="bf-beds" role="group" aria-label="Bedrooms">
          {BEDS.map((n) => (
            <button key={n} type="button" className="bf-bed mono" aria-pressed={n >= bedMin && n <= bedMax} onClick={() => pickBeds(n)}>
              {n === 6 ? '6+' : n}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="bf-label">Type of home</p>
        <div className="bf-chips" role="group" aria-label="Type of home">
          {TYPES.map(([v, l]) => (
            <button key={v} type="button" className="bf-chip" aria-pressed={type === v} onClick={() => setType(v)}>
              {l}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="bf-label" htmlFor={`area-${brief.id}`}>
          Postcode districts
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
            id={`area-${brief.id}`}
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
            placeholder="Add another"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            enterKeyHint="done"
            spellCheck={false}
          />
        </div>
      </div>

      <div>
        <label className="bf-label" htmlFor={`note-${brief.id}`}>
          In your own words
        </label>
        <textarea id={`note-${brief.id}`} className="bf-input" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {(error || failure) && (
        <p className="bf-error" role="alert">
          {error || failure}
        </p>
      )}
      <div className="db-actions">
        <button type="submit" className="btn btn-ink btn-sm" disabled={busy}>
          {busy ? 'Saving' : 'Save changes'}
        </button>
        <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
