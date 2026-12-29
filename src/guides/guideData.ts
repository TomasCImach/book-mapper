import { potterPlaces, jacobite, type MapSite, type RailPoint } from './potterPlaces'
import potter from '../data/books/harry-potter-and-the-philosophers-stone.json'
import austen from '../data/books/pride-and-prejudice.json'
import type { BookMapData, BookPath, Position, Waypoint } from '../data/journey'
import { haversineDistanceKm, KM_PER_MILE, pathLengthKm } from '../lib/distances'
import type { StoryKey } from '../lib/guideRoutes'

export type Source = { label: string; url: string }
export type Estate = {
  name: string
  county: string
  position: Position
  reference: string
}

export type Entry = {
  id: string
  label: string
  detail: string
  question: string
  answer: string
  paths: string[]
  chapter: number
  sources?: Source[]
  estate?: Estate
  site?: MapSite
  rail?: RailPoint[]
}

export type Story = {
  book: BookMapData
  title: string
  eyebrow: string
  description: string
  index: string
  entries: Entry[]
}

export const sources = {
  schedule: {
    label: 'HBO release schedule',
    url: 'https://www.harrypotter.com/news/the-exact-time-the-hbo-original-harry-potter-television-series-premieres-around-the-world',
  },
  netflix: {
    label: 'Netflix Tudum',
    url: 'https://www.netflix.com/tudum/articles/pride-and-prejudice-cast-photos-release-date-news',
  },
  estates: {
    label: 'ELLE Decor',
    url: 'https://www.elledecor.com/life-culture/a74591830/pride-prejudice-production-design-netflix/',
  },
  station: {
    label: 'Hogsmeade Station',
    url: 'https://www.harrypotter.com/fact-file/locations/hogsmeade-station',
  },
  time: {
    label: 'Departure and arrival',
    url: 'https://www.hp-lexicon.org/event/september-1-1991-harry-potter-hermione-granger-ron/',
  },
  school: {
    label: 'Hogwarts in the Highlands',
    url: 'https://www.harrypotter.com/fact-file/locations/hogwarts',
  },
  railway: {
    label: 'Network Rail',
    url: 'https://www.networkrail.co.uk/our-work/our-routes/east-coast/',
  },
  goathland: {
    label: 'North Yorkshire Moors Railway',
    url: 'https://www.nymr.co.uk/plan-your-visit/our-heritage-stations/goathland-station/',
  },
  viaduct: {
    label: 'VisitScotland',
    url: 'https://www.visitscotland.com/planning/trip-ideas/harry-potter',
  },
  attraction: {
    label: 'Universal Orlando',
    url: 'https://www.universalorlando.com/web/en/us/things-to-do/rides-attractions/hogwarts-express-hogsmeade-station',
  },
}

const harry = potter as BookMapData
const pride = austen as BookMapData

export function waypoint(book: BookMapData, id: string): Waypoint {
  const point = book.waypoints.find((place) => place.id === id)
  if (!point) throw new Error(`Unknown place in ${book.title}: ${id}`)
  return point
}

export function segment(book: BookMapData, id: string): BookPath {
  const path = book.paths.find((item) => item.id === id)
  if (!path) throw new Error(`Unknown path in ${book.title}: ${id}`)
  return path
}

export function positions(book: BookMapData, path: BookPath): Position[] {
  return [
    waypoint(book, path.start.waypointId).position,
    ...(path.points ?? []),
    waypoint(book, path.end.waypointId).position,
  ]
}

export function chapterSource(book: BookMapData, chapter: number): Source {
  const facts = book.chapterFacts as { chapter: number; sourceRefs: Source[] }[]
  const source = facts.find((fact) => fact.chapter === chapter)?.sourceRefs[0]
  if (!source) throw new Error(`Missing source for ${book.title}, chapter ${chapter}`)
  return { label: `Chapter ${chapter}`, url: source.url }
}

function formatBoth(km: number, prose = false) {
  const round = (value: number) => value >= 50 ? Math.round(value) : Math.round(value * 10) / 10
  const miles = round(km / KM_PER_MILE)
  return prose ? `${miles} miles (${round(km)} km)` : `${miles} mi · ${round(km)} km`
}

export function distance(book: BookMapData, id: string, prose = false) {
  const path = segment(book, id)
  return formatBoth(path.distanceKm ?? pathLengthKm(positions(book, path)), prose)
}

const direct = formatBoth(haversineDistanceKm(
  waypoint(pride, 'longbourn').position, waypoint(pride, 'pemberley').position,
), true)
const tour = distance(pride, 'longbourn-pemberley')
const rail = distance(harry, 'hogwarts-express')

const bookEntries: Entry[] = [
  {
    id: 'first-year', label: 'The first year', detail: 'Full map',
    question: 'Where does Harry Potter’s first journey take him?',
    answer: 'From a street in Surrey, the trail bends through the Midlands and London before the Hogwarts Express heads north to the Scottish Highlands. Select a stage to see the route up close.',
    paths: harry.paths.map((path) => path.id), chapter: 1, sources: [sources.school],
  },
  {
    id: 'privet-drive', label: 'Privet Drive to the hut', detail: 'Ch. 3',
    question: 'Where is Privet Drive?',
    answer: 'Little Whinging is a fictional Surrey town. The family drives to Cokeworth in the Midlands, then escapes by boat to a hut. The book leaves the coast unnamed. We use the Bristol Channel to illustrate the crossing.',
    paths: ['surrey-to-cokeworth', 'cokeworth-coast', 'crossing-to-hut'], chapter: 3,
    sources: [segment(harry, 'surrey-to-cokeworth').sourceRefs[1], segment(harry, 'surrey-to-cokeworth').sourceRefs[2]],
  },
  {
    id: 'diagon-alley', label: 'Diagon Alley to Paddington', detail: 'Ch. 5',
    question: 'Where is the entrance to Diagon Alley?',
    answer: 'A pub on Charing Cross Road hides the entrance. After shopping, Harry heads to Paddington for the ride home to Surrey. King’s Cross comes a month later.',
    paths: ['diagon-to-paddington'], chapter: 5,
    sources: [segment(harry, 'diagon-to-paddington').sourceRefs[1]],
  },
  {
    id: 'hogwarts-express', label: 'The Hogwarts Express', detail: 'Ch. 6',
    question: 'Where does the Hogwarts Express go?',
    answer: 'The train leaves London King’s Cross for Hogsmeade Station. The only two stations in the story are the endpoints. Our line through northern England is one possible route.',
    paths: ['hogwarts-express'], chapter: 6, sources: [sources.station],
  },
  {
    id: 'hogwarts', label: 'The lake and Hogwarts', detail: 'Ch. 6',
    question: 'How do first-years reach the castle?',
    answer: 'The train stops short of Hogwarts. The students follow a path down to the water, then cross by boat. The school grounds, from the Great Hall to the Forbidden Forest, share one approximate pin.',
    paths: ['station-lake', 'lake-to-hogwarts'], chapter: 6, sources: [sources.school],
  },
  {
    id: 'return', label: 'Back to London', detail: 'Ch. 17',
    question: 'Where does the school year end?',
    answer: 'After the final feast, the students travel south to King’s Cross. The return follows the outward line in reverse. Its exact course is unknown.',
    paths: ['hogwarts-express-return'], chapter: 17,
  },
]

const expressEntries: Entry[] = [
  {
    id: 'rail-route', label: 'King’s Cross to Hogsmeade', detail: 'By train',
    question: 'How long is the Hogwarts Express journey?',
    answer: 'The train leaves Platform 9¾ at 11 am on 1 September and reaches Hogsmeade after dark. The journey takes the rest of the day. Chapter 6 gives no precise arrival time.',
    paths: ['hogwarts-express'], chapter: 6, sources: [sources.time, sources.station],
  },
  jacobite,
  {
    id: 'platform', label: 'Platform 9¾', detail: 'London',
    question: 'Which station does the Hogwarts Express leave from?',
    answer: 'King’s Cross is a real London station. Its hidden platform is fictional. The Dursleys drive Harry here from Surrey, leaving him to find his own way to the train.',
    paths: ['surrey-kings-cross'], chapter: 6, sources: [segment(harry, 'surrey-kings-cross').sourceRefs[1]],
  },
  {
    id: 'distance', label: 'Estimated rail distance', detail: '≈ ' + rail,
    question: 'How far is London from Hogsmeade?',
    answer: `Our railway model measures about ${distance(harry, 'hogwarts-express', true)}. We trace the East Coast corridor past York and Newcastle to Edinburgh, then turn into the Highlands. These cities guide the drawing. The book gives no stops in between and no official mileage.`,
    paths: ['hogwarts-express'], chapter: 6, sources: [sources.railway],
  },
  {
    id: 'arrival', label: 'Hogsmeade to Hogwarts', detail: 'Walk & boat',
    question: 'Does the train stop at Hogwarts Castle?',
    answer: 'The platform is at Hogsmeade, near the school. First-years walk down to the lake and board boats for the last crossing. The Highland shore and both endpoints here are approximate.',
    paths: ['station-lake', 'lake-to-hogwarts'], chapter: 6, sources: [sources.station],
  },
  {
    id: 'southbound', label: 'Hogsmeade to King’s Cross', detail: 'Return',
    question: 'Can students take the train home?',
    answer: 'The return service brings the students to London at the end of term. Follow the line south to the same platform where the journey began.',
    paths: ['hogwarts-express-return'], chapter: 17, sources: [sources.station],
  },
]

const distanceEntries: Entry[] = [
  {
    id: 'longbourn-pemberley', label: 'Longbourn to Pemberley', detail: '≈ ' + tour,
    question: 'How far is Pemberley from Longbourn?',
    answer: `We estimate ${distance(pride, 'longbourn-pemberley', true)} on the Gardiners’ tour, or ${direct} in a straight line between our markers. Both estates are fictional. Austen names five places along the way and gives no total mileage.`,
    paths: ['longbourn-pemberley'], chapter: 42, sources: [chapterSource(pride, 43)],
  },
  {
    id: 'longbourn-netherfield', label: 'Longbourn to Netherfield', detail: distance(pride, 'longbourn-netherfield'),
    question: 'How far does Elizabeth walk to Netherfield?',
    answer: 'Elizabeth walks three miles across muddy fields to care for Jane. Her sisters turn back at Meryton. The distance comes from the novel, while the field paths on the map are approximate.',
    paths: ['longbourn-netherfield'], chapter: 7, sources: [chapterSource(pride, 18)],
  },
  {
    id: 'longbourn-london', label: 'Longbourn to London', detail: distance(pride, 'longbourn-london'),
    question: 'How far is Longbourn from London?',
    answer: 'The journey with the Lucases to Gracechurch Street covers 24 miles. The story gives the length of this stage into London without fixing the precise starting door. The later search for Lydia is a separate trip.',
    paths: ['longbourn-london'], chapter: 27, sources: [chapterSource(pride, 47)],
  },
  {
    id: 'longbourn-rosings', label: 'Longbourn to Rosings Park', detail: '≈ 50 mi · 80 km*',
    question: 'How far is Rosings Park from Longbourn?',
    answer: 'The best clue is nearly fifty miles between Charlotte’s home in Hunsford and her family in Hertfordshire. The two estates are nearby landmarks at either end. Austen gives no exact distance between their gates.',
    paths: ['longbourn-london', 'longbourn-hunsford', 'hunsford-rosings'], chapter: 32, sources: [chapterSource(pride, 29)],
  },
  {
    id: 'longbourn-meryton', label: 'Longbourn to Meryton', detail: distance(pride, 'longbourn-meryton'),
    question: 'How close is the nearest town?',
    answer: 'The village of Longbourn lies one mile from Meryton. That short walk puts the shops, family visits and news about the officers within easy reach of the Bennet sisters.',
    paths: ['longbourn-meryton'], chapter: 7, sources: [chapterSource(pride, 21)],
  },
  {
    id: 'hunsford-rosings', label: 'Hunsford to Rosings Park', detail: '≈ ' + distance(pride, 'hunsford-rosings'),
    question: 'How far is the walk to Rosings?',
    answer: 'The party walks about half a mile through the park for dinner at Rosings. This short walk begins in Kent, after the journey from Hertfordshire.',
    paths: ['hunsford-rosings'], chapter: 29,
  },
  {
    id: 'pemberley-lambton', label: 'Pemberley to Lambton', detail: 'Within 5 mi · 8 km',
    question: 'How far is Pemberley from Lambton?',
    answer: 'Mrs Gardiner places the estate within five miles of Lambton and only a mile or two off their planned road. The first number limits the distance to the town. The second describes the detour.',
    paths: ['pemberley-lambton'], chapter: 42, sources: [chapterSource(pride, 43)],
  },
]

const heritage = 'https://historicengland.org.uk/listing/heritage-gateway/results/record/'
const herts = heritage + '8fb85ebe-9746-4b69-913b-01e07726c4d7/'

const filmEntries: Entry[] = [
  {
    id: 'longbourn', label: 'Longbourn', detail: 'Golden Parsonage',
    question: 'Where was Longbourn filmed?',
    answer: 'Golden Parsonage in Great Gaddesden plays the Bennets’ home. The production stayed in Hertfordshire, the county Austen chose for the family. This private home is shown for geographic context.',
    estate: { name: 'Golden Parsonage', county: 'Hertfordshire', position: { lat: 51.80167, lon: -0.477684 }, reference: herts + 'MHT15824' },
    paths: [], chapter: 1, sources: [sources.netflix],
  },
  {
    id: 'netherfield-park', label: 'Netherfield Park', detail: 'West Wycombe Park',
    question: 'Where was Netherfield filmed?',
    answer: 'West Wycombe Park in Buckinghamshire stands in for Bingley’s rented house. Elizabeth’s three-mile walk belongs to the Hertfordshire setting of the novel. The two filming estates are considerably farther apart.',
    estate: { name: 'West Wycombe Park', county: 'Buckinghamshire', position: { lat: 51.641398, lon: -0.802963 }, reference: heritage + 'c30a9cd9-4500-41f0-acda-ed2a4d72a681/MNA130955' },
    paths: [], chapter: 7, sources: [sources.estates],
  },
  {
    id: 'rosings-park', label: 'Rosings Park', detail: 'Hatfield House',
    question: 'Which house plays Rosings Park?',
    answer: 'Hatfield House in Hertfordshire appears as Lady Catherine’s grand estate. In the book, Elizabeth must travel south through London to reach Hunsford and neighbouring Rosings in Kent.',
    estate: { name: 'Hatfield House', county: 'Hertfordshire', position: { lat: 51.760631, lon: -0.209051 }, reference: herts + 'MHT2027' },
    paths: [], chapter: 29, sources: [sources.netflix],
  },
  {
    id: 'pemberley', label: 'Pemberley', detail: 'Harewood House',
    question: 'Where was Pemberley filmed in 2026?',
    answer: 'Harewood House near Leeds, West Yorkshire, plays Darcy’s home. Pemberley is in Derbyshire in the book. The journey on the novel map ends south of the house seen on screen.',
    estate: { name: 'Harewood House', county: 'West Yorkshire', position: { lat: 53.896642, lon: -1.527458 }, reference: heritage + 'c08bded6-08f6-4d13-8699-29c79effb01d/MWY4919' },
    paths: [], chapter: 43, sources: [sources.netflix],
  },
]

export const stories: Record<StoryKey, Story> = {
  ...potterPlaces,
  potter: {
    book: harry, title: 'Harry Potter and the Philosopher’s Stone',
    eyebrow: 'J. K. Rowling  /  Book one', index: 'The journey in order',
    description: 'Explore the first Harry Potter book, from Privet Drive and Diagon Alley to Hogwarts. Follow 17 chapters on a map of Britain.',
    entries: bookEntries,
  },
  express: {
    book: harry, title: 'Hogwarts Express route map',
    eyebrow: 'Harry Potter  /  Chapter six', index: 'The journey by train',
    description: 'Map the Hogwarts Express from King’s Cross to Hogsmeade and the real Jacobite train from Fort William over Glenfinnan Viaduct to Mallaig in Scotland.',
    entries: expressEntries,
  },
  austen: {
    book: pride, title: 'Pride and Prejudice',
    eyebrow: 'Jane Austen  /  1813', index: 'Distances in the novel',
    description: 'How far is Pemberley from Longbourn? Compare the tour, the walk to Netherfield and distances to London and Rosings with chapter references in miles and kilometres.',
    entries: distanceEntries,
  },
  filming: {
    book: pride, title: 'Pride and Prejudice filming locations',
    eyebrow: 'Netflix  /  2026', index: 'Four houses on screen',
    description: 'See where Netflix filmed Pride and Prejudice in 2026. Compare the real houses used for Longbourn, Netherfield, Rosings and Pemberley with Austen’s geography.',
    entries: filmEntries,
  },
}
