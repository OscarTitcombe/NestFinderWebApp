'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Mail, RefreshCw, Search, Trash2 } from 'lucide-react'

interface Person {
  id: string
  email: string
  full_name: string | null
}

export interface Brief {
  id: string
  user_id: string | null
  budget_min: number
  budget_max: number
  beds_min: number
  beds_max: number | null
  property_type: string
  postcode_districts: string[]
  description: string | null
  email: string | null
  status: string
  created_at: string
  profiles: Person | null
}

export interface Message {
  id: string
  seller_email: string
  message: string
  status: string
  created_at: string
  buyer_requests: {
    id: string
    budget_min: number
    budget_max: number
    postcode_districts: string[]
    profiles: Person | null
  } | null
  seller_profiles: Person | null
}

export interface Form {
  id: string
  name: string
  email: string
  message: string
  status: string
  admin_notes: string | null
  created_at: string
  resolved_at: string | null
}

export interface Account extends Person {
  role: string | null
  created_at: string
  buyerRequestCount: number
  activeBuyerRequestCount: number
  messageCount: number
}

export interface AdminData {
  stats: {
    users: { total: number }
    buyerRequests: { total: number; active: number }
    contacts: { total: number; unread: number }
    contactSubmissions: { total: number; new: number }
  }
  briefs: Brief[]
  messages: Message[]
  forms: Form[]
  accounts: Account[]
}

type Tab = 'overview' | 'briefs' | 'messages' | 'forms' | 'accounts'

const BRIEF_STATUS: Record<string, string> = { active: 'Live', paused: 'Paused', fulfilled: 'Fulfilled', expired: 'Expired' }
const MESSAGE_STATUS: Record<string, string> = { pending: 'Pending', sent: 'Sent', read: 'Read', replied: 'Replied' }
const FORM_STATUS: Record<string, string> = { new: 'New', in_progress: 'In progress', resolved: 'Resolved', archived: 'Archived' }
const TYPES: Record<string, string> = { any: 'Any type', flat: 'Flat', house: 'House', maisonette: 'Maisonette', bungalow: 'Bungalow', other: 'Other' }

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 })
const budget = (min: number, max: number) => `${gbp.format(min)} to ${gbp.format(max)}`
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dayTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const beds = (min: number, max: number | null) => (max == null ? `${min}+ bed` : max === min ? `${min} bed` : `${min} to ${max} bed`)
const has = (text: string | null | undefined, query: string) => (text ?? '').toLowerCase().includes(query)
const unread = (m: Message) => m.status === 'pending' || m.status === 'sent'
const icon = { size: 16, strokeWidth: 1.75, 'aria-hidden': true } as const

/** The bar across the top of the admin area. Without onSignOut it is just the way back to the site. */
export function AdminNav({ onSignOut }: { onSignOut?: () => void }) {
  return (
    <header className="nav ad-nav">
      <div className="nav-bar glass">
        <Link href="/" className="brand" aria-label="NestFinder">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">NestFinder</span>
        </Link>
        <span className="code mono">Admin</span>
        <div className="nav-end">
          <Link href="/" className="nav-signin">
            View site
          </Link>
          {onSignOut && (
            <button type="button" className="btn btn-quiet btn-sm" onClick={onSignOut}>
              Sign out
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

/**
 * The admin dashboard itself. It only shows what it is given and reports what the admin did:
 * loading, saving and the admin check all live in Admin.tsx and on the server.
 */
export default function AdminView({
  email,
  data,
  onSignOut,
  onRefresh,
  onBriefStatus,
  onBriefDelete,
  onFormSave,
  onFormDelete,
}: {
  email: string
  data: AdminData
  onSignOut: () => void
  onRefresh: () => Promise<void>
  onBriefStatus: (id: string, status: string) => Promise<void>
  onBriefDelete: (id: string) => Promise<void>
  onFormSave: (id: string, changes: { status?: string; admin_notes?: string }) => Promise<void>
  onFormDelete: (id: string) => Promise<void>
}) {
  const { stats, briefs, messages, forms, accounts } = data
  const [tab, setTab] = useState<Tab>('overview')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [accountId, setAccountId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null)

  // on a phone the sections scroll sideways, so bring the one you are on into view
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const bar = strip.current
    const on = bar?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2 })
  }, [tab])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), notice.bad ? 6000 : 2600)
    return () => clearTimeout(timer)
  }, [notice])

  /** Go to a tab with its search, filter and open item cleared. */
  const go = (next: Tab, open: string | null = null) => {
    setTab(next)
    setQuery('')
    setFilter('all')
    setOpenId(open)
    setConfirmId(null)
    if (next !== 'briefs') setAccountId(null)
    if (next === 'forms') setNotes(forms.find((f) => f.id === open)?.admin_notes ?? '')
    window.scrollTo({ top: 0 })
  }

  /** Run one change, then say how it went. */
  const run = async (change: () => Promise<void>, done: string) => {
    setBusy(true)
    try {
      await change()
      setNotice({ text: done })
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'That did not work. Try again.', bad: true })
    } finally {
      setBusy(false)
    }
  }

  const q = query.trim().toLowerCase()
  const newForms = forms.filter((f) => f.status === 'new')
  const unreadMessages = messages.filter(unread)
  const scoped = accountId ? accounts.find((a) => a.id === accountId) : undefined

  const shownBriefs = briefs.filter(
    (b) =>
      (!accountId || b.user_id === accountId) &&
      (filter === 'all' || b.status === filter) &&
      (!q || has(b.email, q) || has(b.profiles?.email, q) || has(b.profiles?.full_name, q) || has(b.description, q) || b.postcode_districts?.some((d) => has(d, q))),
  )
  const shownMessages = messages.filter(
    (m) => (filter === 'all' || m.status === filter) && (!q || has(m.seller_email, q) || has(m.message, q) || has(m.buyer_requests?.profiles?.email, q)),
  )
  const shownForms = forms.filter((f) => (filter === 'all' || f.status === filter) && (!q || has(f.name, q) || has(f.email, q) || has(f.message, q)))
  const shownAccounts = accounts.filter((a) => !q || has(a.email, q) || has(a.full_name, q))

  const openMessage = tab === 'messages' ? messages.find((m) => m.id === openId) : undefined
  const openForm = tab === 'forms' ? forms.find((f) => f.id === openId) : undefined

  const tabs: { id: Tab; label: string; total?: number; flag?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'briefs', label: 'Briefs', total: stats.buyerRequests.total },
    { id: 'messages', label: 'Messages', total: stats.contacts.total, flag: stats.contacts.unread },
    { id: 'forms', label: 'Contact forms', total: stats.contactSubmissions.total, flag: stats.contactSubmissions.new },
    { id: 'accounts', label: 'Accounts', total: stats.users.total },
  ]

  const tools = (placeholder: string, statuses?: Record<string, string>) => (
    <div className="ad-tools">
      <label className="ib-search">
        <Search size={18} strokeWidth={1.5} aria-hidden="true" />
        <span className="sr">{placeholder}</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} />
      </label>
      {statuses && (
        <select className="ad-select" aria-label="Show" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Every status</option>
          {Object.entries(statuses).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </div>
  )

  const nothing = (all: number, what: string) => (
    <p className="mk-none">{all === 0 ? `No ${what} yet.` : `No ${what} match that. Clear the search or change the status.`}</p>
  )

  return (
    <>
      <AdminNav onSignOut={onSignOut} />
      <main className="ac wrap ad">
        <header className="ac-head">
          <div>
            <h1 className="display">Admin</h1>
            <p className="ac-sum">
              Every brief, message, contact form and account on NestFinder
              <span className="ac-who"> · Signed in as {email}</span>
            </p>
          </div>
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(onRefresh, 'Up to date')}>
            <RefreshCw {...icon} />
            Refresh
          </button>
        </header>

        <div className="ad-tabs" role="group" aria-label="Admin sections" ref={strip}>
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => go(t.id)}>
              {t.label}
              {t.flag ? <span className="nav-count mono">{t.flag}</span> : t.total != null && <span className="mono">{t.total}</span>}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            <ul className="ad-tiles">
              {[
                { to: 'briefs' as Tab, name: 'Briefs', total: stats.buyerRequests.total, sub: `${stats.buyerRequests.active} live`, on: false },
                { to: 'messages' as Tab, name: 'Messages', total: stats.contacts.total, sub: `${stats.contacts.unread} unread`, on: stats.contacts.unread > 0 },
                { to: 'forms' as Tab, name: 'Contact forms', total: stats.contactSubmissions.total, sub: `${stats.contactSubmissions.new} new`, on: stats.contactSubmissions.new > 0 },
                { to: 'accounts' as Tab, name: 'Accounts', total: stats.users.total, sub: count(accounts.filter((a) => a.role === 'admin').length, 'admin'), on: false },
              ].map((tile) => (
                <li key={tile.to}>
                  <button type="button" className="ad-tile" onClick={() => go(tile.to)}>
                    <span className="ad-tile-name">{tile.name}</span>
                    <b className="display tnum">{tile.total}</b>
                    <span className="ad-tile-sub" data-on={tile.on}>
                      {tile.sub}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="ad-over">
              <Panel title="Contact forms to answer" all="All contact forms" onAll={() => go('forms')} none="Nothing is waiting for a reply.">
                {newForms.slice(0, 4).map((f) => (
                  <Mini key={f.id} title={f.name} when={day(f.created_at)} text={f.message} flag="New" onClick={() => go('forms', f.id)} />
                ))}
              </Panel>
              <Panel title="Latest messages" all="All messages" onAll={() => go('messages')} none="No homeowner has written to a buyer yet.">
                {messages.slice(0, 4).map((m) => (
                  <Mini key={m.id} title={m.seller_email} when={day(m.created_at)} text={m.message} flag={unread(m) ? 'Unread' : undefined} onClick={() => go('messages', m.id)} />
                ))}
              </Panel>
              <Panel title="Newest briefs" all="All briefs" onAll={() => go('briefs')} none="No brief has been posted yet.">
                {briefs.slice(0, 4).map((b) => (
                  <Mini
                    key={b.id}
                    title={budget(b.budget_min, b.budget_max)}
                    when={day(b.created_at)}
                    text={`${beds(b.beds_min, b.beds_max)}, ${(TYPES[b.property_type] ?? b.property_type).toLowerCase()}, ${b.postcode_districts?.join(', ') ?? ''}`}
                    onClick={() => go('briefs')}
                  />
                ))}
              </Panel>
              <Panel title="Newest accounts" all="All accounts" onAll={() => go('accounts')} none="Nobody has signed up yet.">
                {accounts.slice(0, 4).map((a) => (
                  <Mini key={a.id} title={a.email} when={day(a.created_at)} text={a.full_name || 'No name given'} flag={a.role === 'admin' ? 'Admin' : undefined} onClick={() => go('accounts')} />
                ))}
              </Panel>
            </div>
          </>
        )}

        {tab === 'briefs' && (
          <>
            {tools('Search by email, postcode or words', BRIEF_STATUS)}
            {scoped && (
              <p className="ib-scope">
                Briefs posted by {scoped.email}
                <button type="button" onClick={() => setAccountId(null)}>
                  Show everyone&rsquo;s
                </button>
              </p>
            )}
            {shownBriefs.length === 0 ? (
              nothing(briefs.length, 'briefs')
            ) : (
              <ul className="ad-rows">
                {shownBriefs.map((b) => (
                  <li key={b.id} className="ad-brief">
                    <div className="ad-brief-main">
                      <p className="ad-top">
                        <span className="db-status" data-live={b.status === 'active'}>
                          {BRIEF_STATUS[b.status] ?? b.status}
                        </span>
                        Posted {day(b.created_at)}
                      </p>
                      <p className="ad-budget display">{budget(b.budget_min, b.budget_max)}</p>
                      <p className="ad-kind">
                        <span>
                          {beds(b.beds_min, b.beds_max)} · {TYPES[b.property_type] ?? b.property_type}
                        </span>
                        {b.postcode_districts?.map((d) => (
                          <span key={d} className="code mono">
                            {d}
                          </span>
                        ))}
                      </p>
                      {b.description && <p className="ad-note">{b.description}</p>}
                      <p className="ad-by">
                        <b>{b.profiles?.email || b.email || 'No email'}</b>
                        {b.profiles?.full_name && ` · ${b.profiles.full_name}`}
                        {!b.user_id && ' · posted without an account'}
                      </p>
                    </div>
                    {confirmId === b.id ? (
                      <div className="ad-confirm">
                        <p>Delete this brief for good?</p>
                        <button
                          type="button"
                          className="btn btn-sm db-danger"
                          disabled={busy}
                          onClick={() => run(() => onBriefDelete(b.id), 'Brief deleted').then(() => setConfirmId(null))}
                        >
                          Delete
                        </button>
                        <button type="button" className="btn btn-sm btn-quiet" onClick={() => setConfirmId(null)}>
                          Keep it
                        </button>
                      </div>
                    ) : (
                      <div className="ad-acts">
                        <select
                          className="ad-select is-sm"
                          aria-label="Status of this brief"
                          value={b.status}
                          disabled={busy}
                          onChange={(e) => run(() => onBriefStatus(b.id, e.target.value), `Brief set to ${BRIEF_STATUS[e.target.value].toLowerCase()}`)}
                        >
                          {Object.entries(BRIEF_STATUS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <button type="button" className="btn btn-sm btn-quiet" onClick={() => setConfirmId(b.id)}>
                          <Trash2 {...icon} />
                          Delete
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === 'messages' && (
          <>
            {tools('Search by email or words', MESSAGE_STATUS)}
            {shownMessages.length === 0 ? (
              nothing(messages.length, 'messages')
            ) : (
              <div className="ad-split" data-open={Boolean(openMessage)}>
                <div className="ib-list">
                  <ul>
                    {shownMessages.map((m) => (
                      <li key={m.id}>
                        <button type="button" className="ib-row" aria-pressed={openId === m.id} data-unread={unread(m)} onClick={() => setOpenId(m.id)}>
                          <span className="ib-from">
                            <b>{m.seller_email}</b>
                            {unread(m) && <span className="ib-new">Unread</span>}
                          </span>
                          <span className="ib-when">{day(m.created_at)}</span>
                          <span className="ib-snip">{m.message}</span>
                          <span className="ib-about">To {m.buyer_requests?.profiles?.email ?? 'a buyer without an account'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                <aside className="ad-detail" aria-live="polite">
                  {openMessage ? (
                    <>
                      <Back onClick={() => setOpenId(null)} label="All messages" />
                      <p className="ib-read-when">{dayTime(openMessage.created_at)}</p>
                      <h2 className="ib-read-from">{openMessage.seller_email}</h2>
                      <p className="ib-read-text ad-pre">{openMessage.message}</p>
                      <dl className="ad-facts">
                        <Fact name="Status">{MESSAGE_STATUS[openMessage.status] ?? openMessage.status}</Fact>
                        <Fact name="From">
                          {openMessage.seller_email}
                          {openMessage.seller_profiles?.full_name && ` (${openMessage.seller_profiles.full_name})`}
                        </Fact>
                        <Fact name="To">
                          {openMessage.buyer_requests?.profiles?.email ?? 'A buyer without an account'}
                          {openMessage.buyer_requests?.profiles?.full_name && ` (${openMessage.buyer_requests.profiles.full_name})`}
                        </Fact>
                        {openMessage.buyer_requests && (
                          <Fact name="Their brief">
                            {budget(openMessage.buyer_requests.budget_min, openMessage.buyer_requests.budget_max)}
                            {openMessage.buyer_requests.postcode_districts?.length > 0 && ` in ${openMessage.buyer_requests.postcode_districts.join(', ')}`}
                          </Fact>
                        )}
                      </dl>
                    </>
                  ) : (
                    <p className="ad-pick">Choose a message to read it in full.</p>
                  )}
                </aside>
              </div>
            )}
          </>
        )}

        {tab === 'forms' && (
          <>
            {tools('Search by name, email or words', FORM_STATUS)}
            {shownForms.length === 0 ? (
              nothing(forms.length, 'contact forms')
            ) : (
              <div className="ad-split" data-open={Boolean(openForm)}>
                <div className="ib-list">
                  <ul>
                    {shownForms.map((f) => (
                      <li key={f.id}>
                        <button
                          type="button"
                          className="ib-row"
                          aria-pressed={openId === f.id}
                          data-unread={f.status === 'new'}
                          onClick={() => {
                            setOpenId(f.id)
                            setNotes(f.admin_notes ?? '')
                            setConfirmId(null)
                          }}
                        >
                          <span className="ib-from">
                            <b>{f.name}</b>
                            {f.status === 'new' && <span className="ib-new">New</span>}
                          </span>
                          <span className="ib-when">{day(f.created_at)}</span>
                          <span className="ib-snip">{f.message}</span>
                          <span className="ib-about">
                            {f.email}
                            {f.status !== 'new' && ` · ${FORM_STATUS[f.status] ?? f.status}`}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                <aside className="ad-detail" aria-live="polite">
                  {openForm ? (
                    <>
                      <Back onClick={() => setOpenId(null)} label="All contact forms" />
                      <p className="ib-read-when">
                        {dayTime(openForm.created_at)}
                        {openForm.resolved_at && ` · resolved ${day(openForm.resolved_at)}`}
                      </p>
                      <h2 className="ib-read-from">{openForm.name}</h2>
                      <p className="ad-by">{openForm.email}</p>
                      <p className="ib-read-text ad-pre">{openForm.message}</p>
                      <a
                        className="btn btn-ink ad-wide"
                        href={`mailto:${openForm.email}?subject=${encodeURIComponent('Re: Your message to NestFinder')}&body=${encodeURIComponent(
                          `Hi ${openForm.name},\n\nThank you for contacting us.\n\n---\nYour message:\n${openForm.message}`,
                        )}`}
                        onClick={() => {
                          if (openForm.status === 'new') run(() => onFormSave(openForm.id, { status: 'in_progress' }), 'Marked as in progress')
                        }}
                      >
                        <Mail {...icon} />
                        Reply by email
                      </a>
                      <div className="ad-fields">
                        <label>
                          <span className="bf-label">Status</span>
                          <select
                            className="ad-select"
                            value={openForm.status}
                            disabled={busy}
                            onChange={(e) => run(() => onFormSave(openForm.id, { status: e.target.value }), `Marked as ${FORM_STATUS[e.target.value].toLowerCase()}`)}
                          >
                            {Object.entries(FORM_STATUS).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          <span className="bf-label">Notes, only admins see these</span>
                          <textarea className="bf-input" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What was said, what happens next" />
                        </label>
                      </div>
                      {confirmId === openForm.id ? (
                        <div className="ad-confirm">
                          <p>Delete this contact form for good?</p>
                          <button
                            type="button"
                            className="btn btn-sm db-danger"
                            disabled={busy}
                            onClick={() =>
                              run(() => onFormDelete(openForm.id), 'Contact form deleted').then(() => {
                                setConfirmId(null)
                                setOpenId(null)
                              })
                            }
                          >
                            Delete
                          </button>
                          <button type="button" className="btn btn-sm btn-quiet" onClick={() => setConfirmId(null)}>
                            Keep it
                          </button>
                        </div>
                      ) : (
                        <div className="ad-acts">
                          <button
                            type="button"
                            className="btn btn-sm btn-quiet"
                            disabled={busy || notes === (openForm.admin_notes ?? '')}
                            onClick={() => run(() => onFormSave(openForm.id, { admin_notes: notes }), 'Notes saved')}
                          >
                            Save notes
                          </button>
                          <button type="button" className="btn btn-sm btn-quiet" onClick={() => setConfirmId(openForm.id)}>
                            <Trash2 {...icon} />
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="ad-pick">Choose a contact form to read it, reply and keep notes.</p>
                  )}
                </aside>
              </div>
            )}
          </>
        )}

        {tab === 'accounts' && (
          <>
            {tools('Search by email or name')}
            {shownAccounts.length === 0 ? (
              nothing(accounts.length, 'accounts')
            ) : (
              <ul className="ad-rows ad-accounts">
                {shownAccounts.map((a) => (
                  <li key={a.id} className="ad-account">
                    <div className="ad-who">
                      <p>
                        <b>{a.email}</b>
                        {a.role === 'admin' && <span className="ib-new">Admin</span>}
                      </p>
                      <p className="ad-by">
                        {a.full_name || 'No name given'} · Joined {day(a.created_at)}
                      </p>
                    </div>
                    <p className="ad-num">
                      <b className="tnum">{a.buyerRequestCount || 0}</b>
                      {a.buyerRequestCount === 1 ? 'brief' : 'briefs'}
                      {a.activeBuyerRequestCount > 0 && `, ${a.activeBuyerRequestCount} live`}
                    </p>
                    <p className="ad-num">
                      <b className="tnum">{a.messageCount || 0}</b>
                      {a.messageCount === 1 ? 'message sent' : 'messages sent'}
                    </p>
                    <button
                      type="button"
                      className="btn btn-sm btn-quiet"
                      disabled={!a.buyerRequestCount}
                      onClick={() => {
                        go('briefs')
                        setAccountId(a.id)
                      }}
                    >
                      See their briefs
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      {notice && (
        <p className="ad-notice" role="status" data-bad={notice.bad}>
          {notice.text}
        </p>
      )}
    </>
  )
}

function Panel({ title, all, onAll, none, children }: { title: string; all: string; onAll: () => void; none: string; children: React.ReactNode[] }) {
  return (
    <section className="ad-panel">
      <div className="ad-panel-head">
        <h2 className="display">{title}</h2>
        <button type="button" className="ad-link" onClick={onAll}>
          {all}
        </button>
      </div>
      {children.length === 0 ? <p className="ad-none">{none}</p> : <ul>{children}</ul>}
    </section>
  )
}

function Mini({ title, when, text, flag, onClick }: { title: string; when: string; text: string; flag?: string; onClick: () => void }) {
  return (
    <li>
      <button type="button" className="ad-mini" onClick={onClick}>
        <span className="ad-mini-top">
          <b>{title}</b>
          {flag && <span className="ib-new">{flag}</span>}
          <span className="ad-mini-when">{when}</span>
        </span>
        <span className="ad-mini-text">{text}</span>
      </button>
    </li>
  )
}

function Back({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="si-back ad-back" onClick={onClick}>
      <ArrowLeft {...icon} />
      {label}
    </button>
  )
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}
