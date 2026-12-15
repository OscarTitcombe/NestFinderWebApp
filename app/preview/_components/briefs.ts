/**
 * Buyers' briefs as the pages show them, read from the buyer_requests table.
 * A buyer's email address is never selected here, so it never reaches a visitor's browser.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { DISTRICTS } from './data'

export interface Buyer {
  id: string
  min: number
  max: number
  bedMin: number
  bedMax: number
  /** '3–4 bed' */
  beds: string
  /** as stored: house, flat, maisonette, bungalow, other or any */
  kind: string
  /** 'House' */
  type: string
  areas: string[]
  /** the buyer's own words */
  note: string
  /** 'Garden, Parking', when they chose any */
  wants: string
  /** 'Moving in 3–6 months', when they said */
  timing: string
  /** 'Yesterday', '3 days ago' */
  posted: string
  /** an example buyer, not a real one: see samples.ts */
  sample?: boolean
}

/** A postcode district and the buyers looking in it. */
export interface Busy {
  code: string
  /** 'Battersea, London', for the districts we have a name for */
  place?: string
  count: number
  buyers: Buyer[]
}

interface Row {
  id: string
  budget_min: number
  budget_max: number
  beds_min: number
  beds_max: number | null
  property_type: string
  postcode_districts: string[] | null
  description: string | null
  created_at: string
}

const COLUMNS = 'id, budget_min, budget_max, beds_min, beds_max, property_type, postcode_districts, description, created_at'

export const OUTWARD = /^([A-Z]{1,2}[0-9][A-Z0-9]?)(\s*[0-9][A-Z]{2})?$/

export const TYPE_LABELS: Record<string, string> = {
  house: 'House',
  flat: 'Flat',
  maisonette: 'Maisonette',
  bungalow: 'Bungalow',
  other: 'Other',
  any: 'Any type',
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const bedsLabel = (min: number, max: number) => `${min}${max > min ? `–${max}` : ''}${max >= 6 ? '+' : ''} bed`
export const isFlat = (kind: string) => kind === 'flat' || kind === 'maisonette'

/** When something happened, the way a person would say it: 'Today', 'Yesterday', '3 days ago', '2 weeks ago'. */
export function ago(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  if (!Number.isFinite(days) || days < 1) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) return count(Math.floor(days / 7), 'week') + ' ago'
  if (days < 365) return count(Math.floor(days / 30), 'month') + ' ago'
  return count(Math.floor(days / 365), 'year') + ' ago'
}

/**
 * A brief is stored as one piece of text: the buyer's own words, then the things they would like and when they
 * want to move, each on a line of its own. Both designs write it this way.
 */
export function splitDescription(text: string | null) {
  let note = text ?? ''
  let wants = ''
  let when = ''
  const timeframe = note.match(/\n+Move-in timeframe: (.+)\s*$/)
  if (timeframe) {
    when = timeframe[1].trim()
    note = note.slice(0, timeframe.index)
  }
  const features = note.match(/\n+Desired features: (.+)\s*$/)
  if (features) {
    wants = features[1].trim()
    note = note.slice(0, features.index)
  }
  return { note: note.trim(), wants, when }
}

export function joinDescription(note: string, wants: string, when: string) {
  return note.trim() + (wants ? `\n\nDesired features: ${wants}` : '') + (when ? `\n\nMove-in timeframe: ${when}` : '')
}

function timingLabel(when: string) {
  if (!when) return ''
  if (/^(immediately|straight away)$/i.test(when)) return 'Ready to move now'
  if (/^flexible$/i.test(when)) return 'Flexible on timing'
  return `Moving in ${when.replace(/(\d)-(\d)/, '$1–$2')}`
}

function toBuyer(row: Row): Buyer {
  const { note, wants, when } = splitDescription(row.description)
  const bedMax = row.beds_max ?? row.beds_min
  return {
    id: row.id,
    min: row.budget_min,
    max: row.budget_max,
    bedMin: row.beds_min,
    bedMax,
    beds: bedsLabel(row.beds_min, bedMax),
    kind: row.property_type,
    type: TYPE_LABELS[row.property_type] ?? 'Any type',
    areas: row.postcode_districts ?? [],
    note,
    wants,
    timing: timingLabel(when),
    posted: ago(row.created_at),
  }
}

/**
 * The live briefs, newest first: everyone looking in one district, or everyone.
 * Gives null when the list could not be read, so a page can say so rather than claim nobody is looking.
 */
export async function loadBuyers(supabase: SupabaseClient, district?: string): Promise<Buyer[] | null> {
  try {
    let query = supabase.from('buyer_requests').select(COLUMNS).eq('status', 'active').order('created_at', { ascending: false }).limit(500)
    if (district) query = query.contains('postcode_districts', [district])
    const { data, error } = await query
    if (error || !data) return null
    return (data as unknown as Row[]).map(toBuyer)
  } catch {
    return null
  }
}

/** One live brief. Gives undefined when it is no longer there, and null when it could not be read. */
export async function loadBuyer(supabase: SupabaseClient, id: string): Promise<Buyer | undefined | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined
  try {
    const { data, error } = await supabase.from('buyer_requests').select(COLUMNS).eq('status', 'active').eq('id', id).maybeSingle()
    if (error) return null
    return data ? toBuyer(data as unknown as Row) : undefined
  } catch {
    return null
  }
}

/** The districts with the most buyers looking, busiest first. */
export function busiest(buyers: Buyer[], limit: number): Busy[] {
  const districts = new Map<string, Buyer[]>()
  for (const buyer of buyers) {
    for (const code of buyer.areas) districts.set(code, [...(districts.get(code) ?? []), buyer])
  }
  return Array.from(districts, ([code, list]) => ({ code, count: list.length, buyers: list }))
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
    .slice(0, limit)
}

/** 'Battersea, London' for the districts we have a name for. */
export function placeFor(code: string) {
  const district = DISTRICTS.find((d) => d.code === code)
  return district && { name: district.name, city: district.city }
}

/**
 * Which of the four aerial photographs a district is shown with. The four example districts each have their own;
 * any other district always gets the same one of the four.
 */
export function sceneFor(code: string) {
  const own = DISTRICTS.findIndex((d) => d.code === code)
  if (own >= 0) return own
  let sum = 0
  for (const letter of code) sum += letter.charCodeAt(0)
  return sum % 4
}

/** What to tell someone when signing in, or anything else that talks to the server, goes wrong. */
export function problem(error: unknown, fallback = 'Something went wrong. Please try again in a moment') {
  const text = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : ''
  if (/security purposes|rate limit|too many/i.test(text)) return 'Please wait a minute before asking for another code'
  if (/email address.*invalid|invalid.*email/i.test(text)) return 'That email address doesn’t look right. Check it and try again'
  if (/expired|is invalid|invalid token/i.test(text)) return 'That code is wrong or has expired. Check it, or send a new one'
  if (/fetch|network|load failed/i.test(text)) return 'We couldn’t reach NestFinder just now. Please try again in a moment'
  return text || fallback
}
