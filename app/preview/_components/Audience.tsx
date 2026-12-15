import Link from 'next/link'
import { ArrowRight, Plus } from 'lucide-react'
import { Head, Lookup } from './Market'
import { Closing } from './Sections'
import { DISTRICTS, money, range } from './data'

/* ---------- Shared pieces ---------- */

function Steps({ steps }: { steps: [string, string][] }) {
  return (
    <section className="section wrap" id="how">
      <p className="kicker">How it works</p>
      <ol className="au-steps">
        {steps.map(([title, body], i) => (
          <li key={title}>
            <span className="stop-mark mono" aria-hidden="true">
              {'ABC'[i]}
            </span>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Answers({ items }: { items: [string, string][] }) {
  return (
    <section className="section wrap qa" id="questions">
      <div>
        <p className="kicker">Questions</p>
        <h2 style={{ marginTop: 16 }}>The short answers</h2>
        <p className="lede">
          Anything else,{' '}
          <Link href="/contact" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
            get in touch
          </Link>{' '}
          and we&rsquo;ll reply by email.
        </p>
      </div>
      <div className="qa-list">
        {items.map(([q, a], i) => (
          <details key={q} open={i === 0}>
            <summary>
              {q}
              <Plus size={18} strokeWidth={1.5} aria-hidden="true" />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/* ---------- For sellers ---------- */

/** `popular` are the districts with the most buyers looking right now. The list further down is an example. */
export function ForSellers({ popular }: { popular: string[] }) {
  const district = DISTRICTS[0]
  const briefs = district.briefs.slice(0, 4)
  // every budget on one scale, as on the market page
  const from = Math.floor(Math.min(...briefs.map((b) => b.min)) / 50000) * 50000
  const to = Math.ceil(Math.max(...briefs.map((b) => b.max)) / 50000) * 50000
  const at = (value: number) => ((value - from) / (to - from)) * 100

  return (
    <main>
      <section className="mk-head">
        <Head scene={1} tall>
          <h1 className="display">See who wants to buy in your area before you list</h1>
          <p className="ban-sub">
            Buyers post what they want and what they&rsquo;ll pay. Enter your postcode to read the briefs for your district.
          </p>
          <Lookup />
          {popular.length > 0 && (
            <div className="tries">
              <span>Buyers are looking in</span>
              {popular.map((code) => (
                <Link key={code} className="try mono" href={`/market?postcode=${code}`}>
                  {code}
                </Link>
              ))}
            </div>
          )}
        </Head>
      </section>

      <section className="section wrap is-center">
        <p className="kicker">What you&rsquo;ll see</p>
        <h2>Each buyer&rsquo;s budget, the home they want, and a few lines in their own words</h2>

        <div className="au-board">
          <div className="au-board-head">
            <span className="code mono">Example</span>
            <b>How the buyers in a district are listed</b>
          </div>
          <ul>
            {briefs.map((b) => (
              <li key={b.id}>
                <div className="m-row">
                  <span className="m-row-budget">
                    <b className="display tnum">{range(b.min, b.max)}</b>
                    <small>{b.position}</small>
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
                </div>
              </li>
            ))}
          </ul>
          <div className="au-board-foot">
            <span>Example buyers, laid out the way the real list is</span>
            <Link href="/market">
              Look up your postcode
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <Steps
        steps={[
          ['Look up your postcode', 'You see the buyers looking in your district. Your address is never asked for.'],
          ['Read their briefs', 'Budget, bedrooms, type of home and where they’d live, with a few lines about who is moving and why.'],
          ['Write to a buyer, if your home fits', 'Send a short message from their brief. Nothing about your home is shown to anyone else.'],
        ]}
      />

      <Answers
        items={[
          ['Is it free?', 'Yes. Looking up buyers and writing to them is free while NestFinder is in beta.'],
          [
            'Do I need an estate agent?',
            'No, and you can still use one. NestFinder works alongside an agent or without one: see who is looking, talk to them privately, then decide how you want to sell.',
          ],
          ['Does my home get listed?', 'No. Homes never appear on NestFinder. A buyer only hears about yours if you write to them.'],
          [
            'What should I tell a buyer?',
            'As much as you’re comfortable with: roughly where the home is, how many bedrooms it has, and when you might sell. Your email address goes with the message, so the buyer can reply to you.',
          ],
        ]}
      />

      <Closing variant="sellers" />
    </main>
  )
}

/* ---------- For buyers ---------- */

export function ForBuyers() {
  const brief = DISTRICTS[0].briefs[0]
  return (
    <main>
      <section className="mk-head">
        <Head scene={2} tall>
          <h1 className="display">Say what you&rsquo;d buy, and let homeowners come to you</h1>
          <p className="ban-sub">
            Post a brief with your budget, the home you want and where. Homeowners in those postcodes can read it and write to
            you before they list anywhere.
          </p>
          <div className="closing-actions">
            <Link className="btn btn-ink au-cta" href="/buy">
              Post a brief
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link className="btn glass btn-glass au-cta" href="/buy?example=1">
              See an example
            </Link>
          </div>
        </Head>
      </section>

      <section className="section wrap is-center">
        <p className="kicker">What homeowners see</p>
        <h2>Your brief, the way someone thinking of selling reads it</h2>

        <div className="au-brief">
          <span className="tag is-yours is-static" aria-hidden="true">
            <span className="tag-body mono">
              Your brief
              <small>up to {money(brief.max)}</small>
            </span>
          </span>
          <div className="bf-card glass">
            <div className="bf-card-meta">
              {brief.areas.map((a) => (
                <span key={a} className="code mono">
                  {a}
                </span>
              ))}
              <span className="bf-when">Posted {brief.posted}</span>
            </div>
            <div className="bf-card-budget display tnum">{range(brief.min, brief.max)}</div>
            <div className="bf-card-kind">
              {brief.beds} · {brief.type}
            </div>
            <p className="bf-card-note">&ldquo;{brief.note}&rdquo;</p>
            <p className="bf-card-foot">Your email address isn&rsquo;t shown on your brief.</p>
          </div>
        </div>
      </section>

      <Steps
        steps={[
          ['Post your brief', 'Your budget, bedrooms, the type of home, the postcode districts you’d live in, and a few lines in your own words.'],
          ['Homeowners find it by postcode', 'Anyone thinking of selling in those districts can look up who is buying there and read what you want.'],
          ['Their messages come to you', 'If their home fits, they write to you. You’re told by email, and the message is kept in your NestFinder inbox.'],
        ]}
      />

      <Answers
        items={[
          ['Is it free?', 'Yes. Posting a brief and reading your messages is free while NestFinder is in beta.'],
          [
            'Who can see my brief?',
            'Homeowners who look up one of the postcode districts you chose. They see your budget, what you want and your own words. Your email address isn’t shown on it.',
          ],
          [
            'How do homeowners reach me?',
            'They write to you from your brief. You get an email when a message arrives, and you can read it and reply from your inbox.',
          ],
          ['Can I change my brief later?', 'Yes. From your dashboard you can edit it, pause it so nobody sees it for a while, or delete it.'],
        ]}
      />

      <Closing variant="buyers" />
    </main>
  )
}
