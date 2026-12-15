import { createClient } from '@/lib/supabase/server'
import { loadBuyer, loadBuyers } from './briefs'

/** The live briefs for a page that is put together on the server. null when they could not be read. */
export async function buyersIn(district?: string) {
  try {
    return await loadBuyers(await createClient(), district)
  } catch {
    return null
  }
}

export async function buyerById(id: string) {
  try {
    return await loadBuyer(await createClient(), id)
  } catch {
    return null
  }
}
