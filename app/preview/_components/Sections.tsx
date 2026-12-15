import Link from 'next/link'
import { ArrowRight, Check, Lock, Plus } from 'lucide-react'
import { AccountLink, SignOut } from './Account'
import { DISTRICTS, money, range } from './data'

const icon = { size: 18, strokeWidth: 1.5, 'aria-hidden': true } as const

/** `base` is where the landing page lives, so the section links also work from the other pages. */
export function Nav({ base = '' }: { base?: string }) {
  return (
    <header className="nav">
      <div className="nav-bar glass">
        <Link href="/" className="brand" aria-label="NestFinder">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">NestFinder</span>
        </Link>
        <nav className="nav-links" aria-label="Sections">
          <a href={`${base}#how`}>How it works</a>
          <Link href="/for-sellers">For sellers</Link>
          <Link href="/for-buyers">For buyers</Link>
          <a href={`${base}#questions`}>Questions</a>
        </nav>
        <div className="nav-end">
          <AccountLink />
          <Link href="/buy" className="btn btn-ink btn-sm">
            Post a brief
          </Link>
        </div>
      </div>
    </header>
  )
}

/** The navigation once you are signed in. */
export function AppNav({ current, unread = 0 }: { current: 'briefs' | 'inbox'; unread?: number }) {
  return (
    <header className="nav">
      <div className="nav-bar glass">
        <Link href="/" className="brand" aria-label="NestFinder">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">NestFinder</span>
        </Link>
        <nav className="nav-links is-app" aria-label="Your account">
          <Link href="/dashboard" aria-current={current === 'briefs' ? 'page' : undefined}>
            Your briefs
          </Link>
          <Link href="/inbox" aria-current={current === 'inbox' ? 'page' : undefined}>
            Inbox
            {unread > 0 && <span className="nav-count mono">{unread}</span>}
          </Link>
          <Link href="/market" className="nav-wide">
            Browse buyers
          </Link>
        </nav>
        <div className="nav-end">
          <SignOut />
        </div>
      </div>
    </header>
  )
}

export function HowItWorks() {
  const bristol = DISTRICTS[2]
  const sample = bristol.briefs[0]
  // price tags planted on the two rows of roofs in the middle window: [x %, y %]
  const roofs = [
    [24, 30],
    [70, 27],
    [44, 86],
  ]
  return (
    <section className="section wrap is-center" id="how">
      <p className="kicker">How it works</p>
      <h2>
        Portals show buyers a list of homes. <em>NestFinder shows homeowners who&rsquo;s looking</em>
      </h2>

      {/* one photograph of a street, seen through three windows */}
      <div className="route">
        <article className="stop">
          <div className="stop-head">
            <span className="stop-mark mono">A</span>
            <span className="stop-line" />
          </div>
          <div className="stop-view">
            <div className="mini glass">
              <div className="mini-budget display tnum">{range(sample.min, sample.max)}</div>
              <div className="mini-kind">
                {sample.beds} · {sample.type}
              </div>
              <div className="brief-areas">
                {sample.areas.map((a) => (
                  <span key={a} className="code mono">
                    {a}
                  </span>
                ))}
              </div>
              <p className="mini-note">&ldquo;{sample.note}&rdquo;</p>
            </div>
          </div>
          <h3>Buyers post a brief</h3>
          <p className="body">
            A budget range, bedrooms, property type and the postcode districts they&rsquo;d live in, plus a few lines in
            their own words.
          </p>
        </article>

        <article className="stop">
          <div className="stop-head">
            <span className="stop-mark mono">B</span>
            <span className="stop-line" />
          </div>
          <div className="stop-view is-roofs">
            {roofs.map(([x, y], i) => {
              const b = bristol.briefs[i]
              return (
                <span key={b.id} className={`tag is-static${i === 0 ? ' is-active' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">
                  <span className="tag-body glass mono">
                    {money(b.max)}
                    <small>{b.beds}</small>
                  </span>
                </span>
              )
            })}
            <span className="badge glass">
              <span className="code mono">{bristol.code}</span>
              {bristol.buyers} buyers looking
            </span>
          </div>
          <h3>You look up your postcode</h3>
          <p className="body">
            See every brief that covers your area, with real budgets attached. Looking is free and doesn&rsquo;t need an
            account.
          </p>
        </article>

        <article className="stop">
          <div className="stop-head">
            <span className="stop-mark mono">C</span>
            <span className="stop-line" />
          </div>
          <div className="stop-view">
            <div className="thread">
              <div className="bubble me">We have a three-bed terrace off Chandos Road and may sell next year. Would you like to see it?</div>
              <div className="bubble them glass">Yes please. We could come on Saturday morning.</div>
              <div className="locked glass">
                <Lock size={14} strokeWidth={1.5} aria-hidden="true" />
                Email addresses hidden
              </div>
            </div>
          </div>
          <h3>You message the ones that fit</h3>
          <p className="body">
            Write to a buyer directly. Your contact details stay private until you choose to share them, and what happens
            next is up to the two of you.
          </p>
        </article>
      </div>
    </section>
  )
}

export function Sides() {
  const london = DISTRICTS[0]
  const rows = [london.briefs[0], london.briefs[4], london.briefs[2]]
  return (
    <section className="section wrap is-center">
      <p className="kicker">Two ways in</p>
      <h2>
        It works from <em>either side of the sale</em>
      </h2>

      <div className="sides">
        <article className="side sell" id="sellers">
          <div className="side-photo" aria-hidden="true" />
          <span className="side-tag">Selling</span>
          <h3>Find out who wants a home like yours before you commit to anything</h3>
          <ul className="ticks">
            <li>
              <Check {...icon} />
              See the budgets buyers have set for your area
            </li>
            <li>
              <Check {...icon} />
              No listing, no photos and nothing public
            </li>
            <li>
              <Check {...icon} />
              Message the buyers you like, when you&rsquo;re ready
            </li>
          </ul>
          <div className="side-cta">
            <a className="btn btn-ink" href="#top">
              See buyers near you
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
          <div className="side-view glass">
            <div className="ledger-title">
              <span className="code mono">{london.code}</span>
              Buyers looking for a family home
            </div>
            {rows.map((b) => (
              <div className="ledger-row" key={b.id}>
                <b className="mono">{range(b.min, b.max)}</b>
                <span>{b.posted}</span>
                <span className="who">
                  {b.beds} · {b.type}
                </span>
                <span>{b.position}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="side buy" id="buyers">
          <div className="side-photo" aria-hidden="true" />
          <span className="side-tag">Buying</span>
          <h3>Say what you want once, and let homeowners find you</h3>
          <ul className="ticks">
            <li>
              <Check {...icon} />
              One brief covers every postcode you&rsquo;d live in
            </li>
            <li>
              <Check {...icon} />
              Hear from owners who haven&rsquo;t listed anywhere
            </li>
            <li>
              <Check {...icon} />
              Your email stays hidden until you reply
            </li>
          </ul>
          <div className="side-cta">
            <Link className="btn btn-ink" href="/buy">
              Post a brief
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
          <div className="side-view glass">
            <div className="ledger-title">
              Replies to your brief
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                {['SW11', 'SW12', 'SW4'].map((a) => (
                  <span key={a} className="code mono">
                    {a}
                  </span>
                ))}
              </span>
            </div>
            <div className="ledger-row">
              <b>Homeowner in SW12</b>
              <span>Yesterday</span>
              <span className="who" style={{ gridColumn: '1 / -1' }}>
                &ldquo;We have a four-bed off Nightingale Lane and are thinking of moving next year.&rdquo;
              </span>
            </div>
            <div className="ledger-row">
              <b>Homeowner in SW11</b>
              <span>3 days ago</span>
              <span className="who" style={{ gridColumn: '1 / -1' }}>
                &ldquo;Our house backs on to the park. Happy to show you round before we speak to an agent.&rdquo;
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}

export function Privacy() {
  return (
    <section className="section wrap is-center privacy">
      <p className="kicker">Privacy</p>
      <h2>
        Your home never appears on NestFinder. <em>A buyer only hears about it if you choose to message them</em>
      </h2>
      <div className="facts">
        <div className="fact">
          <h3>Contact details stay hidden</h3>
          <p>Messages are passed on by NestFinder, so neither side sees the other&rsquo;s email address until they share it.</p>
        </div>
        <div className="fact">
          <h3>No password to remember</h3>
          <p>Sign in with a code sent to your email. You only need to when you want to message someone or post a brief.</p>
        </div>
      </div>
    </section>
  )
}

const QUESTIONS = [
  {
    q: 'What is a brief?',
    a: 'A short description of the home a buyer wants: a budget range, the number of bedrooms, the type of property, the postcode districts they would live in, and a few lines in their own words.',
  },
  {
    q: 'Do I have to be ready to sell?',
    a: 'No. Looking up the buyers in your area is free and does not need an account. You only sign in when you want to message one of them.',
  },
  {
    q: 'Who can see my details?',
    a: 'Nobody, until you share them. Messages go through NestFinder, so buyers and homeowners do not see each other’s email address unless they choose to pass it on.',
  },
  {
    q: 'What happens after I message a buyer?',
    a: 'They are told by email and can reply from their NestFinder inbox. From there it is a conversation between the two of you.',
  },
]

export function Questions() {
  return (
    <section className="section wrap qa" id="questions">
      <div>
        <p className="kicker">
            Questions
        </p>
        <h2 style={{ marginTop: 16 }}>The short answers</h2>
        <p className="lede">
          Anything else, <Link href="/contact" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>get in touch</Link> and
          we&rsquo;ll reply by email.
        </p>
      </div>
      <div className="qa-list">
        {QUESTIONS.map((item, i) => (
          <details key={item.q} open={i === 0}>
            <summary>
              {item.q}
              <Plus size={18} strokeWidth={1.5} aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Closing({ variant = 'home' }: { variant?: 'home' | 'sellers' | 'buyers' }) {
  const buyers = variant === 'buyers'
  return (
    <div className="wrap">
      <section className="closing">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="closing-photo"
          src="/preview/hero-bs6.jpg"
          srcSet="/preview/hero-bs6-1440.jpg 1440w, /preview/hero-bs6.jpg 2560w"
          sizes="(max-width: 719px) 300vw, 1280px"
          alt=""
          loading="lazy"
        />
        <div>
          <h2>{buyers ? 'The right home may not be on the market yet' : 'Somebody may already want your home'}</h2>
          <p>
            {buyers
              ? 'Post a brief and let the people who own it find you. It’s free while NestFinder is in beta.'
              : 'Look up your postcode and see who is looking. It’s free, and you don’t need an account.'}
          </p>
          <div className="closing-actions">
            <Link className="btn btn-ink" href={buyers ? '/buy' : variant === 'sellers' ? '/market' : '#top'}>
              {buyers ? 'Post a brief' : 'See buyers near you'}
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link className="btn glass btn-glass" href={buyers ? '/market' : '/buy'}>
              {buyers ? 'Browse buyers' : 'Post a brief'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="foot wrap">
      <div className="foot-card">
        <div>
          <span className="brand">
            <span className="brand-mark" aria-hidden="true" />
            NestFinder
          </span>
          <p>The property market in reverse. Buyers say what they want, and homeowners decide who to talk to.</p>
        </div>
        <div className="foot-cols">
          <div>
            <h3>NestFinder</h3>
            <ul>
              <li><Link href="/market">Browse buyers</Link></li>
              <li><Link href="/buy">Post a brief</Link></li>
              <li><Link href="/signin">Sign in</Link></li>
            </ul>
          </div>
          <div>
            <h3>Company</h3>
            <ul>
              <li><Link href="/contact">Contact</Link></li>
              <li><Link href="/privacy">Privacy</Link></li>
              <li><Link href="/terms">Terms</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="foot-base">
        <span>© 2026 NestFinder</span>
        <span>nestfinder.co.uk</span>
      </div>
    </footer>
  )
}
