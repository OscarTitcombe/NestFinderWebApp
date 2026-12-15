'use client'

import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { signOut } from '@/lib/supabase/auth'

/** The link at the end of the navigation: "Sign in", or "Your briefs" once you have. */
export function AccountLink() {
  const { user } = useAuth()
  return user ? (
    <Link href="/dashboard" className="nav-signin is-in">
      Your briefs
    </Link>
  ) : (
    <Link href="/signin" className="nav-signin">
      Sign in
    </Link>
  )
}

export function SignOut() {
  const leave = async () => {
    try {
      await signOut()
      const { analytics } = await import('@/lib/analytics')
      analytics.signout()
    } catch {
      // leaving the page below still takes them out of the account screens
    }
    try {
      localStorage.removeItem('nestfinder_user_cache')
    } catch {
      // private browsing
    }
    window.location.assign('/')
  }
  return (
    <button type="button" className="nav-signin" onClick={leave}>
      Sign out
    </button>
  )
}
