/**
 * Example buyers, shown alongside the real ones while NestFinder is filling up, so the pages have something on
 * them. They are made up: nobody receives a message sent to one, and the message form says so instead of sending.
 *
 * To take them off the site, set SHOW_SAMPLES to false. Nothing else needs to change.
 */

import type { Buyer } from './briefs'
import { DISTRICTS, type Brief } from './data'

export const SHOW_SAMPLES = true

type Extra = [id: string, min: number, max: number, beds: string, type: string, areas: string[], note: string, posted: string, position: string]

/** More briefs for each example district, so its list is as long as the number the home page gives for it. */
const MORE: Record<string, Extra[]> = {
  SW11: [
    ['sw11-f', 760000, 840000, '3 bed', 'Terraced house', ['SW11'], 'Renting off Northcote Road and ready to go. A house that needs updating would suit us.', 'Yesterday', 'Chain-free'],
    ['sw11-g', 660000, 720000, '2–3 bed', 'Flat', ['SW11'], 'Sold and living with family, so we can move as quickly as you like.', '2 days ago', 'Chain-free'],
    ['sw11-h', 495000, 540000, '2 bed', 'Flat', ['SW11'], 'Moving out of a house share. Somewhere near Clapham Junction for the commute.', '3 days ago', 'First-time buyer'],
    ['sw11-i', 380000, 420000, '1 bed', 'Flat', ['SW11', 'SW8'], 'A mansion block or a modern flat, as long as it is a short walk to the park.', '4 days ago', 'First-time buyer'],
    ['sw11-j', 540000, 590000, '2 bed', 'Flat', ['SW11', 'SW12'], 'Downsizing from a family house nearby. Ground floor or a lift, please.', '5 days ago', 'Property to sell'],
    ['sw11-k', 925000, 1050000, '4 bed', 'Terraced house', ['SW11', 'SW12'], 'We have outgrown our flat on Lavender Hill and want to stay near the same schools.', '6 days ago', 'Property to sell'],
    ['sw11-l', 610000, 675000, '2 bed', 'Maisonette', ['SW11', 'SW4'], 'Own front door and a patch of garden for the dog. Happy to redecorate.', '1 week ago', 'Chain-free'],
    ['sw11-m', 1050000, 1200000, '4 bed', 'Semi-detached', ['SW11', 'SW12', 'SW18'], 'Three children and a piano. Side access and a garden matter more than a new kitchen.', '1 week ago', 'Property to sell'],
    ['sw11-n', 1500000, 1750000, '5 bed', 'Terraced house', ['SW11', 'SW18'], 'Moving back from abroad in August and buying with cash.', '2 weeks ago', 'Cash buyers'],
  ],
  M20: [
    ['m20-f', 475000, 520000, '3 bed', 'Semi-detached', ['M20', 'M19'], 'Our sale in Burnage is agreed, so we are ready when you are.', 'Yesterday', 'Property to sell'],
    ['m20-g', 250000, 280000, '2 bed', 'Flat', ['M20', 'M14'], 'To live in, not to let. A parking space is the one thing we need.', '3 days ago', 'Chain-free'],
    ['m20-h', 340000, 380000, '3 bed', 'Terraced house', ['M20', 'M21'], 'Renting in Chorlton and looking for our first house. A small yard is enough.', '5 days ago', 'First-time buyers'],
    ['m20-i', 760000, 850000, '5 bed', 'Detached', ['M20'], 'Moving up from a semi in West Didsbury. We need room for grandparents to stay.', '1 week ago', 'Property to sell'],
  ],
  BS6: [
    ['bs6-f', 560000, 610000, '3 bed', 'Semi-detached', ['BS6', 'BS7'], 'We have sold in Bath and are renting, so we can fit around your dates.', '2 days ago', 'Chain-free'],
    ['bs6-g', 440000, 480000, '2 bed', 'Terraced house', ['BS6', 'BS7'], 'Two of us and a cat, renting in Bishopston. A small garden would do.', '3 days ago', 'First-time buyers'],
    ['bs6-h', 395000, 430000, '2 bed', 'Maisonette', ['BS6'], 'A hall-floor or garden maisonette with its own entrance.', '4 days ago', 'First-time buyer'],
    ['bs6-i', 700000, 760000, '4 bed', 'Terraced house', ['BS6'], 'Our third child arrives in March. We need the extra bedroom before then.', '6 days ago', 'Property to sell'],
    ['bs6-j', 320000, 350000, '2 bed', 'Flat', ['BS6', 'BS8'], 'Retired and moving closer to family. No more than one flight of stairs.', '1 week ago', 'Cash buyers'],
    ['bs6-k', 950000, 1100000, '5 bed', 'Semi-detached', ['BS6', 'BS9'], 'Relocating from Reading with work. We would like a room to work from.', '2 weeks ago', 'Property to sell'],
  ],
  EH10: [
    ['eh10-f', 560000, 620000, '3 bed', 'Terraced house', ['EH10'], 'Moving back to be near parents. A small garden and somewhere to park.', 'Yesterday', 'Chain-free'],
    ['eh10-g', 340000, 375000, '2 bed', 'Tenement flat', ['EH10', 'EH9'], 'Renting in Bruntsfield. Top floor is fine if the roof has been looked after.', '5 days ago', 'First-time buyers'],
  ],
}

function toBuyer(b: Pick<Brief, 'id' | 'min' | 'max' | 'beds' | 'type' | 'areas' | 'note' | 'posted' | 'position'>): Buyer {
  const [bedMin, bedMax = bedMin] = (b.beds.match(/\d+/g) ?? ['1']).map(Number)
  return {
    id: b.id,
    min: b.min,
    max: b.max,
    bedMin,
    bedMax,
    beds: b.beds,
    kind: /maisonette/i.test(b.type) ? 'maisonette' : /flat/i.test(b.type) ? 'flat' : 'house',
    type: b.type,
    areas: b.areas,
    note: b.note,
    wants: '',
    timing: b.position,
    posted: b.posted,
    sample: true,
  }
}

/** Every example buyer. Each district's first five are the ones that stand on the rooftops in its photograph. */
const SAMPLES: Buyer[] = DISTRICTS.flatMap((d) => [
  ...d.briefs.map(toBuyer),
  ...(MORE[d.code] ?? []).map(([id, min, max, beds, type, areas, note, posted, position]) =>
    toBuyer({ id, min, max, beds, type, areas, note, posted, position })
  ),
])

/** The example buyers looking in one district, or all of them. None when the examples are switched off. */
export function sampleBuyers(district?: string): Buyer[] {
  if (!SHOW_SAMPLES) return []
  return district ? SAMPLES.filter((b) => b.areas.includes(district)) : SAMPLES
}

export function sampleBuyer(id: string): Buyer | undefined {
  return SHOW_SAMPLES ? SAMPLES.find((b) => b.id === id) : undefined
}
