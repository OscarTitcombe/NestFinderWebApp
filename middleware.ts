import { updateSession } from '@/lib/supabase/middleware'
import { DESIGN_COOKIE, SWITCHABLE_PAGES, newDesignPath } from '@/lib/design-version'
import { type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // The new design answers at the ordinary addresses unless the visitor has switched back to the old one.
  // Either way the session is refreshed and the signed-in pages are guarded: both designs use real accounts.
  const path = request.nextUrl.pathname
  const useNew = SWITCHABLE_PAGES.includes(path) && request.cookies.get(DESIGN_COOKIE)?.value !== 'old'
  return await updateSession(request, useNew ? newDesignPath(path) : undefined)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
