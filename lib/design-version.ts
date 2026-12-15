/**
 * The site has two designs, both on the same accounts and the same data. The new one lives under /preview and is
 * served at the ordinary addresses (/, /market, /buy …) unless the visitor has switched back to the old one.
 * The choice is kept in a cookie.
 */
export const DESIGN_COOKIE = 'nf_design'

/** Addresses that exist in both designs. The admin area is not here: it only has the new design, and it is live. */
export const SWITCHABLE_PAGES = [
  '/',
  '/market',
  '/buy',
  '/signin',
  '/dashboard',
  '/inbox',
  '/for-sellers',
  '/for-buyers',
  '/quiz',
  '/intro',
  '/verify',
  '/contact',
  '/privacy',
  '/terms',
]

/** '/market' → '/preview/market', '/' → '/preview' */
export const newDesignPath = (path: string) => (path === '/' ? '/preview' : `/preview${path}`)
