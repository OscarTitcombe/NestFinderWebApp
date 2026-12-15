/**
 * A signed-in buyer's own briefs and the messages homeowners have sent about them, read from the database
 * for the dashboard and the inbox.
 */

import { createClient } from '@/lib/supabase/client'
import { deleteBuyerRequest, getBuyerContacts, getUserBuyerRequests, updateBuyerRequest } from '@/lib/supabase/queries'
import { TYPE_LABELS, ago, bedsLabel, joinDescription, splitDescription } from './briefs'

export { TYPE_LABELS, bedsLabel }

export interface MyBrief {
  id: string
  status: 'active' | 'paused' | 'fulfilled' | 'expired'
  min: number
  max: number
  bedMin: number
  bedMax: number
  type: string
  areas: string[]
  /** the buyer's own words */
  note: string
  /** what was chosen from the lists when the brief was written. Kept as it is when the brief is edited */
  wants: string
  when: string
  posted: string
  /** which rooftop of the photograph its tag stands on */
  spot: number
}

export interface Message {
  id: string
  briefId: string
  from: string
  when: string
  /** when it was sent, for sorting */
  at: number
  text: string
  unread: boolean
}

export const STATUS_LABELS: Record<MyBrief['status'], string> = { active: 'Live', paused: 'Paused', fulfilled: 'Fulfilled', expired: 'Expired' }

/** 'hannah.whitlock@example.com' → 'hannah.whitlock' */
export const senderName = (email: string) => email.split('@')[0]

type BriefRow = Awaited<ReturnType<typeof getUserBuyerRequests>>[number]

function toBrief(row: BriefRow, index: number): MyBrief {
  const { note, wants, when } = splitDescription(row.description)
  return {
    id: row.id,
    status: (row.status ?? 'active') as MyBrief['status'],
    min: row.budget_min,
    max: row.budget_max,
    bedMin: row.beds_min,
    bedMax: row.beds_max ?? row.beds_min,
    type: row.property_type,
    areas: row.postcode_districts ?? [],
    note,
    wants,
    when,
    posted: ago(row.created_at).toLowerCase(),
    spot: index % 5,
  }
}

/** Everything the dashboard and the inbox show. Throws if nobody is signed in. */
export async function loadAccount(): Promise<{ briefs: MyBrief[]; messages: Message[] }> {
  const [rows, contacts] = await Promise.all([getUserBuyerRequests(), getBuyerContacts()])
  return {
    briefs: rows.map(toBrief),
    messages: contacts.map((c) => ({
      id: c.id,
      briefId: c.buyer_request_id,
      from: c.seller_email,
      when: ago(c.created_at),
      at: new Date(c.created_at).getTime(),
      text: c.message,
      unread: c.status !== 'read' && c.status !== 'replied',
    })),
  }
}

/** Saves an edited, paused or resumed brief. */
export async function saveBrief(brief: MyBrief) {
  await updateBuyerRequest(brief.id, {
    status: brief.status,
    budget_min: brief.min,
    budget_max: brief.max,
    beds_min: brief.bedMin,
    beds_max: brief.bedMax,
    property_type: brief.type as BriefRow['property_type'],
    postcode_districts: brief.areas,
    description: joinDescription(brief.note, brief.wants, brief.when),
  })
}

export const deleteBrief = (id: string) => deleteBuyerRequest(id)

/** Marks a message read or unread. Only the buyer it was sent to is allowed to, which the database checks. */
export async function setRead(id: string, read: boolean) {
  const { error } = await createClient().from('contacts').update({ status: read ? 'read' : 'sent' }).eq('id', id)
  if (error) throw error
}

/** True when the reason something failed is that nobody is signed in any more. */
export const signedOut = (error: unknown) => error instanceof Error && /authenticated/i.test(error.message)
