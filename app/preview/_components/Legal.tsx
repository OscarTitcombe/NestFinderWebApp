import { display, mono } from './fonts'
import { Footer, Nav } from './Sections'

export interface LegalSection {
  id: string
  title: string
  body: React.ReactNode
}

/**
 * The layout the privacy policy and the terms share: the sections listed down the side, the text in one readable column.
 * The wording is the live site's own, unchanged.
 */
export default function Legal({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <div className={`nfp ${display.variable} ${mono.variable}`}>
      <Nav base="/" />
      <main className="lg wrap">
        <header className="lg-head">
          <h1 className="display">{title}</h1>
          <p>Last updated: {new Date().getFullYear()}</p>
        </header>
        <div className="lg-grid">
          <nav className="lg-index" aria-label="On this page">
            <p>On this page</p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="lg-text">
            {sections.map((s) => (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                {s.body}
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
