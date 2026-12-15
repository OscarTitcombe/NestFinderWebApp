import { createClient } from '@/lib/supabase/server'
import { loadBuyer, loadBuyers } from './briefs'
import { sampleBuyer, sampleBuyers } from './samples'

/**
 * The briefs for a page that is put together on the server: the live ones first, then the example buyers that fill
 * the site out while it is new. null when the live ones could not be read and there are no examples to show.
 */
export async function buyersIn(district?: string) {
  const samples = sampleBuyers(district)
  let live = null
  try {
    live = await loadBuyers(await createClient(), district)
  } catch {
    // treated the same as a list that could not be read
  }
  if (!live) return samples.length > 0 ? samples : null
  return [...live, ...samples]
}

export async function buyerById(id: string) {
  const sample = sampleBuyer(id)
  if (sample) return sample
  try {
    return await loadBuyer(await createClient(), id)
  } catch {
    return null
  }
}
