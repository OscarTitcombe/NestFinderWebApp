'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronDown, Reply, Search, X } from 'lucide-react'
import { Head } from './Market'
import { AppNav } from './Sections'
import { TYPE_LABELS, bedsLabel, loadAccount, senderName, setRead, signedOut, type Message, type MyBrief } from './account-data'
import { money, range } from './data'
import { SCENES } from './scenes'

type Show = 'all' | 'unread' | 'read'
type Sort = 'newest' | 'oldest' | 'sender'
const SORTS: [Sort, string][] = [
  ['newest', 'Newest first'],
  ['oldest', 'Oldest first'],
  ['sender', 'By sender'],
]

/**
 * Messages from homeowners about your briefs. This part loads them; the screen itself is InboxView below.
 * `open` is a message to show first, and `brief` narrows the list to the messages about one brief.
 */
export default function Inbox({ open, brief }: { open?: string; brief?: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [account, setAccount] = useState<{ briefs: MyBrief[]; messages: Message[] }>({ briefs: [], messages: [] })

  const load = useCallback(async () => {
    setState('loading')
    try {
      setAccount(await loadAccount())
      setState('ready')
    } catch (err) {
      if (signedOut(err)) window.location.assign('/signin?next=/inbox')
      else setState('failed')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (state !== 'ready') {
    return (
      <>
        <AppNav current="inbox" />
        <main className="ac wrap">
          <header className="ac-head">
            <div>
              <h1 className="display">Inbox</h1>
              <p className="ac-sum" role="status">
                {state === 'loading' ? 'Loading your messages' : 'We couldn’t load your messages just now.'}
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
  return <InboxView briefs={account.briefs} all={account.messages} open={open} brief={brief} />
}

/**
 * A list on the left, the message you are reading on the right (a sheet over the list on phones).
 * Opening a message marks it read, and that is saved.
 */
function InboxView({ briefs, all, open, brief }: { briefs: MyBrief[]; all: Message[]; open?: string; brief?: string }) {
  const briefOf = (m: Message) => briefs.find((b) => b.id === m.briefId)
  const about = briefs.find((b) => b.id === brief)
  const [unread, setUnread] = useState(() => all.filter((m) => m.unread).map((m) => m.id))
  const [show, setShow] = useState<Show>('all')
  const [sort, setSort] = useState<Sort>('newest')
  const [query, setQuery] = useState('')
  const [onlyBrief, setOnlyBrief] = useState(Boolean(about))
  const [openId, setOpenId] = useState(() => (all.find((m) => m.id === open) ?? all.find((m) => !about || m.briefId === about.id) ?? all[0])?.id)
  const [sheet, setSheet] = useState(false)

  const read = (id: string) => {
    if (!unread.includes(id)) return
    setUnread((ids) => ids.filter((x) => x !== id))
    // if saving it fails the message simply shows as new again next time
    setRead(id, true).catch(() => {})
    import('@/lib/analytics').then(({ analytics }) => analytics.messageRead(id)).catch(() => {})
  }

  // on a wide screen the first message is already open beside the list, so it counts as read
  useEffect(() => {
    if (!openId) return
    if (window.matchMedia('(min-width: 900px)').matches) read(openId)
    else if (open) {
      read(openId)
      setSheet(true)
    }
    // only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // on a phone the message opens as a sheet over the list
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

  const q = query.trim().toLowerCase()
  const scoped = all.filter((m) => !onlyBrief || !about || m.briefId === about.id)
  const shown = scoped
    .filter((m) => show === 'all' || (show === 'unread') === unread.includes(m.id))
    .filter((m) => !q || m.from.toLowerCase().includes(q) || m.text.toLowerCase().includes(q) || briefOf(m)?.areas.some((a) => a.toLowerCase().includes(q)))
    .sort((a, b) => (sort === 'sender' ? a.from.localeCompare(b.from) : sort === 'oldest' ? a.at - b.at : b.at - a.at))
  const selected = all.find((m) => m.id === openId)
  const filtered = show !== 'all' || q !== '' || (onlyBrief && Boolean(about))
  const unreadCount = unread.length

  const pick = (m: Message) => {
    setOpenId(m.id)
    setSheet(true)
    read(m.id)
  }
  const clear = () => {
    setShow('all')
    setQuery('')
    setOnlyBrief(false)
  }

  if (all.length === 0) {
    return (
      <>
        <AppNav current="inbox" />
        <main>
          <section className="mk-head">
            <Head scene={0} tall>
              <h1 className="display">No messages yet</h1>
              <p className="ban-sub">When a homeowner writes to you about one of your briefs, their message appears here.</p>
              <Link className="btn btn-ink db-first" href="/dashboard">
                See your briefs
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
      <AppNav current="inbox" unread={unreadCount} />
      <main className="ac wrap">
        <header className="ac-head">
          <div>
            <h1 className="display">Inbox</h1>
            <p className="ac-sum">
              {all.length === 1 ? '1 message' : `${all.length} messages`} from homeowners{unreadCount > 0 && ` · ${unreadCount} unread`}
            </p>
          </div>
        </header>

        <div className="ib-tools" role="group" aria-label="Filter messages">
          <div className="seg" role="group" aria-label="Show">
            {(['all', 'unread', 'read'] as Show[]).map((s) => {
              const n = s === 'all' ? scoped.length : scoped.filter((m) => (s === 'unread') === unread.includes(m.id)).length
              return (
                <button key={s} type="button" aria-pressed={show === s} onClick={() => setShow(s)}>
                  {s === 'all' ? 'All' : s === 'unread' ? 'Unread' : 'Read'}
                  <span className="mono">{n}</span>
                </button>
              )
            })}
          </div>
          <label className="ib-search">
            <Search size={16} strokeWidth={1.5} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search messages" autoComplete="off" />
          </label>
          <label className="mk-filter ib-sort">
            <span className="mk-filter-label">Sort</span>
            <span className="mk-filter-value" aria-hidden="true">
              {SORTS.find(([v]) => v === sort)?.[1]}
              <ChevronDown size={16} strokeWidth={1.5} />
            </span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort messages">
              {SORTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        {onlyBrief && about && (
          <p className="ib-scope">
            About your brief for {range(about.min, about.max)} in {about.areas[0]}
            <button type="button" onClick={() => setOnlyBrief(false)}>
              Show all messages
            </button>
          </p>
        )}

        <div className="mk-body ib-body">
          <div className="ib-list">
            {shown.length === 0 ? (
              <div className="mk-none">
                <p>{show === 'unread' && !q ? 'You have read everything' : 'No messages match'}</p>
                {filtered && (
                  <button type="button" className="btn btn-quiet btn-sm" onClick={clear}>
                    Show all messages
                  </button>
                )}
              </div>
            ) : (
              <ul>
                {shown.map((m) => {
                  const b = briefOf(m)
                  const isNew = unread.includes(m.id)
                  return (
                    <li key={m.id}>
                      <button type="button" className="ib-row" aria-pressed={m.id === openId} data-unread={isNew} onClick={() => pick(m)}>
                        <span className="ib-from">
                          <b>{senderName(m.from)}</b>
                          {isNew && <span className="ib-new">New</span>}
                        </span>
                        <span className="ib-when">{m.when}</span>
                        <span className="ib-snip">{m.text}</span>
                        {b && (
                          <span className="ib-about">
                            About {range(b.min, b.max)} · {bedsLabel(b.bedMin, b.bedMax)} {(TYPE_LABELS[b.type] ?? 'home').toLowerCase()}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {selected && (
            <>
              <div className={`mk-scrim${sheet ? ' is-open' : ''}`} onClick={() => setSheet(false)} aria-hidden="true" />
              <aside className={`m-detail ib-detail${sheet ? ' is-open' : ''}`} aria-label="Message">
                <button type="button" className="m-close" onClick={() => setSheet(false)} aria-label="Close">
                  <X size={18} strokeWidth={1.5} />
                </button>
                <Reading
                  key={selected.id}
                  message={selected}
                  brief={briefOf(selected)}
                  onUnread={() => {
                    setUnread((ids) => (ids.includes(selected.id) ? ids : [...ids, selected.id]))
                    setRead(selected.id, false).catch(() => {})
                    setSheet(false)
                  }}
                  isUnread={unread.includes(selected.id)}
                />
              </aside>
            </>
          )}
        </div>
      </main>
    </>
  )
}

function Reading({ message, brief, isUnread, onUnread }: { message: Message; brief?: MyBrief; isUnread: boolean; onUnread: () => void }) {
  const spot = SCENES[0].tags[brief?.spot ?? 0]
  const subject = brief ? `Your message about my NestFinder brief (${range(brief.min, brief.max)}, ${brief.areas.join(', ')})` : 'Your message on NestFinder'
  return (
    <div className="m-body ib-read">
      <p className="ib-read-when">{message.when}</p>
      <h2 className="ib-read-from">{message.from}</h2>
      <p className="ib-read-text">{message.text}</p>

      <div className="db-actions">
        {/* replies go from the buyer's own email, so the two of them carry on from there */}
        <a className="btn btn-ink" href={`mailto:${message.from}?subject=${encodeURIComponent(subject)}`}>
          <Reply size={16} strokeWidth={1.75} aria-hidden="true" />
          Reply by email
        </a>
        {!isUnread && (
          <button type="button" className="btn btn-quiet" onClick={onUnread}>
            Mark as unread
          </button>
        )}
      </div>

      {brief && (
        <div className="ib-brief">
          <p className="ib-brief-label">They wrote about this brief</p>
          <Link className="ib-brief-card" href="/dashboard">
            <span className="m-photo" aria-hidden="true">
              <img src="/preview/hero-aerial-1440.jpg" alt="" loading="lazy" style={{ transform: `translate(${-spot[0]}%, ${-spot[1]}%)` }} />
              <span className="tag is-yours is-static">
                <span className="tag-body mono">
                  Your brief
                  <small>up to {money(brief.max)}</small>
                </span>
              </span>
            </span>
            <span className="ib-brief-text">
              <b className="display tnum">{range(brief.min, brief.max)}</b>
              <span>
                {bedsLabel(brief.bedMin, brief.bedMax)} · {TYPE_LABELS[brief.type] ?? 'Any type'} · {brief.areas.join(', ')}
              </span>
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}
