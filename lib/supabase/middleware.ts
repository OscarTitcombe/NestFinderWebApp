import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Refreshes the visitor's session and guards the signed-in pages. `rewriteTo` is the path of the page to serve
 * in place of the one asked for (the new design lives under /preview); the address in the browser stays the same.
 */
export async function updateSession(request: NextRequest, rewriteTo?: string) {
  // the response that lets the request through, to the page asked for or to its new-design twin
  const pass = () => {
    if (!rewriteTo) return NextResponse.next({ request })
    const url = request.nextUrl.clone()
    url.pathname = rewriteTo
    return NextResponse.rewrite(url, { request })
  }

  try {
    // Check for required environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Missing Supabase environment variables')
      // Return a basic response if env vars are missing
      return pass()
    }

    let supabaseResponse = pass()

    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
            supabaseResponse = pass()
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    // IMPORTANT: Avoid writing any logic between createServerClient and
    // supabase.auth.getUser(). A simple mistake could make it very hard to debug
    // issues with users being randomly logged out.

    const {
      data: { user },
    } = await supabase.auth.getUser()

    // Protected routes - add your protected routes here
    // Note: /verify should NOT be protected as users need to access it to verify their email
    if (
      !user &&
      (request.nextUrl.pathname.startsWith('/dashboard') ||
       request.nextUrl.pathname.startsWith('/inbox'))
    ) {
      // remember where they were going, so signing in takes them there
      const url = request.nextUrl.clone()
      url.pathname = '/signin'
      url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`
      return NextResponse.redirect(url)
    }

    // /admin is not redirected from here. The page is an empty shell with its own sign-in card, so an admin can
    // always get in whichever design /signin is showing. Nothing on it is secret: every piece of admin data comes
    // from /api/admin, which checks the admin role on the server, and the database's own policies check it again.

    // IMPORTANT: You *must* return the supabaseResponse object as it is. If you're
    // creating a new response object with NextResponse.next() make sure to:
    // 1. Pass the request in it, like so:
    //    const myNewResponse = NextResponse.next({ request })
    // 2. Copy over the cookies, like so:
    //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
    // 3. Change the myNewResponse object to fit your needs, but avoid changing
    //    the cookies!
    // 4. Finally:
    //    return myNewResponse
    // If this is not done, you may be causing the browser and server to go out
    // of sync and terminate the user's session prematurely.

    return supabaseResponse
  } catch (error) {
    // Log the error but don't crash the middleware
    console.error('Middleware error:', error)
    // Return a basic response to allow the request to continue
    return pass()
  }
}

