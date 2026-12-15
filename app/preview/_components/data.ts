/**
 * Example content for the illustrations on the marketing pages (how it works, the two sides, the example board),
 * plus the money formatting the live pages share. Real buyers come from the database: see briefs.ts.
 */

export interface Brief {
  id: string
  /** position on the map, in px from the district's focus point */
  dx: number
  dy: number
  min: number
  max: number
  beds: string
  type: string
  areas: string[]
  note: string
  posted: string
  position: string
}

export interface District {
  code: string
  name: string
  city: string
  coords: string
  buyers: number
  /** focus point on the drawn map */
  fx: number
  fy: number
  /** rough outline of the district, in px from the focus point */
  outline: [number, number][]
  briefs: Brief[]
}

export const DISTRICTS: District[] = [
  {
    code: 'SW11',
    name: 'Battersea',
    city: 'London',
    coords: '51.46°N 0.16°W',
    buyers: 14,
    fx: 1470,
    fy: 1400,
    outline: [[-300, -150], [-90, -205], [170, -170], [330, -60], [310, 150], [150, 235], [-120, 215], [-320, 90]],
    briefs: [
      {
        id: 'sw11-a', dx: 20, dy: -40, min: 850000, max: 975000, beds: '3–4 bed', type: 'Terraced house',
        areas: ['SW11', 'SW12', 'SW4'],
        note: 'Family of four, renting nearby. We want a garden and to stay between the commons.',
        posted: '2 days ago', position: 'Chain-free',
      },
      {
        id: 'sw11-b', dx: -210, dy: 20, min: 575000, max: 650000, beds: '2 bed', type: 'Flat',
        areas: ['SW11', 'SW8'],
        note: 'First-time buyers with a mortgage agreed in principle. A period conversion would be ideal.',
        posted: '5 days ago', position: 'First-time buyers',
      },
      {
        id: 'sw11-c', dx: 215, dy: 50, min: 1200000, max: 1450000, beds: '4–5 bed', type: 'Semi-detached',
        areas: ['SW11', 'SW18'],
        note: 'Selling in SW12 and flexible on timing. Needs space for a home office.',
        posted: '1 week ago', position: 'Property to sell',
      },
      {
        id: 'sw11-d', dx: -70, dy: 150, min: 425000, max: 475000, beds: '1 bed', type: 'Flat',
        areas: ['SW11'],
        note: 'Buying alone, ready to move. Would love outside space, even a small balcony.',
        posted: '3 days ago', position: 'Chain-free',
      },
      {
        id: 'sw11-e', dx: 130, dy: -135, min: 700000, max: 780000, beds: '3 bed', type: 'Maisonette',
        areas: ['SW11', 'SW4'],
        note: 'Couple with a baby on the way. Ground floor with a garden, close to the park.',
        posted: 'Yesterday', position: 'Chain-free',
      },
    ],
  },
  {
    code: 'M20',
    name: 'Didsbury',
    city: 'Manchester',
    coords: '53.42°N 2.23°W',
    buyers: 9,
    fx: 2560,
    fy: 610,
    outline: [[-290, -120], [-60, -200], [190, -180], [320, -30], [270, 150], [60, 215], [-200, 190], [-330, 40]],
    briefs: [
      {
        id: 'm20-a', dx: 0, dy: -30, min: 450000, max: 525000, beds: '3 bed', type: 'Semi-detached',
        areas: ['M20', 'M21'],
        note: 'Relocating from London in the spring. We want to be able to walk to the village.',
        posted: '4 days ago', position: 'Chain-free',
      },
      {
        id: 'm20-b', dx: -220, dy: 40, min: 285000, max: 325000, beds: '2 bed', type: 'Terraced house',
        areas: ['M20', 'M19'],
        note: 'First-time buyer with a deposit saved and nothing to sell.',
        posted: '1 week ago', position: 'First-time buyer',
      },
      {
        id: 'm20-c', dx: 205, dy: 60, min: 650000, max: 750000, beds: '4 bed', type: 'Detached',
        areas: ['M20'],
        note: 'Downsizing from Hale and buying with cash. A driveway and a quiet road matter most.',
        posted: '2 days ago', position: 'Cash buyers',
      },
      {
        id: 'm20-d', dx: -80, dy: 150, min: 210000, max: 240000, beds: '1–2 bed', type: 'Flat',
        areas: ['M20', 'M14'],
        note: 'Working at the hospital, looking for somewhere close to the tram.',
        posted: '6 days ago', position: 'Chain-free',
      },
      {
        id: 'm20-e', dx: 120, dy: -140, min: 540000, max: 600000, beds: '4 bed', type: 'Semi-detached',
        areas: ['M20', 'M21'],
        note: 'Two children at school in Didsbury. We need a fourth bedroom more than a big garden.',
        posted: '3 days ago', position: 'Property to sell',
      },
    ],
  },
  {
    code: 'BS6',
    name: 'Redland',
    city: 'Bristol',
    coords: '51.47°N 2.60°W',
    buyers: 11,
    fx: 1500,
    fy: 610,
    outline: [[-310, -110], [-100, -200], [150, -190], [320, -70], [300, 130], [90, 220], [-170, 200], [-320, 60]],
    briefs: [
      {
        id: 'bs6-a', dx: 10, dy: -35, min: 525000, max: 600000, beds: '3 bed', type: 'Terraced house',
        areas: ['BS6', 'BS7'],
        note: 'Renting two streets away and ready to move quickly for the right house.',
        posted: 'Yesterday', position: 'Chain-free',
      },
      {
        id: 'bs6-b', dx: -215, dy: 30, min: 350000, max: 395000, beds: '2 bed', type: 'Flat',
        areas: ['BS6', 'BS8'],
        note: 'A top-floor or garden flat in a period building. High ceilings if we can get them.',
        posted: '4 days ago', position: 'First-time buyers',
      },
      {
        id: 'bs6-c', dx: 210, dy: 55, min: 800000, max: 900000, beds: '4 bed', type: 'Semi-detached',
        areas: ['BS6', 'BS9'],
        note: 'Moving back to Bristol for work. We would like to be near Redland Green.',
        posted: '1 week ago', position: 'Property to sell',
      },
      {
        id: 'bs6-d', dx: -75, dy: 150, min: 280000, max: 310000, beds: '1 bed', type: 'Flat',
        areas: ['BS6'],
        note: 'Buying on my own, with a decision in principle already in place.',
        posted: '5 days ago', position: 'First-time buyer',
      },
      {
        id: 'bs6-e', dx: 125, dy: -140, min: 620000, max: 680000, beds: '3–4 bed', type: 'Terraced house',
        areas: ['BS6', 'BS7', 'BS8'],
        note: 'Happy to take on a project. A house that needs work is fine by us.',
        posted: '2 days ago', position: 'Cash buyers',
      },
    ],
  },
  {
    code: 'EH10',
    name: 'Morningside',
    city: 'Edinburgh',
    coords: '55.93°N 3.21°W',
    buyers: 7,
    fx: 2500,
    fy: 1490,
    outline: [[-300, -130], [-70, -205], [180, -175], [315, -40], [280, 150], [70, 220], [-190, 195], [-325, 50]],
    briefs: [
      {
        id: 'eh10-a', dx: 15, dy: -35, min: 395000, max: 450000, beds: '2–3 bed', type: 'Tenement flat',
        areas: ['EH10', 'EH9'],
        note: 'First or second floor with original features. We have nothing to sell.',
        posted: '3 days ago', position: 'Chain-free',
      },
      {
        id: 'eh10-b', dx: -215, dy: 25, min: 625000, max: 700000, beds: '4 bed', type: 'Terraced house',
        areas: ['EH10'],
        note: 'Family moving from Glasgow in the summer, hoping to be close to the schools.',
        posted: '1 week ago', position: 'Property to sell',
      },
      {
        id: 'eh10-c', dx: 205, dy: 60, min: 290000, max: 330000, beds: '2 bed', type: 'Flat',
        areas: ['EH10', 'EH11'],
        note: 'First-time buyers, flexible on the entry date.',
        posted: '2 days ago', position: 'First-time buyers',
      },
      {
        id: 'eh10-d', dx: -80, dy: 150, min: 820000, max: 950000, beds: '4–5 bed', type: 'Detached',
        areas: ['EH10', 'EH9'],
        note: 'Returning from abroad and buying with cash. A garden is essential.',
        posted: '6 days ago', position: 'Cash buyers',
      },
      {
        id: 'eh10-e', dx: 120, dy: -140, min: 480000, max: 540000, beds: '3 bed', type: 'Main-door flat',
        areas: ['EH10'],
        note: 'Downsizing within Morningside. Own front door and no shared stair.',
        posted: '4 days ago', position: 'Property to sell',
      },
    ],
  },
]

/** £850,000 → £850k, £1,200,000 → £1.2m */
export function money(n: number) {
  if (n >= 1000000) {
    const m = n / 1000000
    return `£${Number.isInteger(m) ? m : m.toFixed(2).replace(/0$/, '')}m`
  }
  return `£${Math.round(n / 1000)}k`
}

export function range(min: number, max: number) {
  return `${money(min)}–${money(max)}`
}

export const BUYER_OPTIONS = {
  beds: ['1 bed', '2 bed', '3 bed', '4 bed', '5+ bed'],
  type: ['flat', 'terraced house', 'semi-detached house', 'detached house'],
  budget: [300000, 450000, 600000, 750000, 950000, 1250000],
}
