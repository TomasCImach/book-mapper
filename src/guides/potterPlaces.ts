import potter from '../data/books/harry-potter-and-the-philosophers-stone.json'
import type { BookMapData, Position } from '../data/journey'
import type { Entry, Story } from './guideData'

type Pin = { name: string; position: Position }
export type MapSite = Pin & { setting?: Pin; fictional?: boolean }
export type RailPoint = Position & { name?: string }

const book = potter as BookMapData
const production = {
  label: 'Time Out · HBO locations',
  url: 'https://www.timeout.com/news/where-was-the-new-harry-potter-filmed-all-the-locations-behind-hbos-lavish-new-philosophers-stone-122426',
}
const studio = {
  label: 'Warner Bros. · p. 13',
  url: 'https://www.wbstudiotour.co.uk/wp-content/uploads/2026/03/press-office-press-pack-2026.pdf#page=13',
}
const aerials = {
  label: 'CNC · aerial crew interview',
  url: 'https://www.cnc.fr/web/en/harry-potter-in-brittany-the-magic-of-441-pictures-aerial-cinematography_2724985',
}
const station = {
  label: 'North Yorkshire Moors Railway',
  url: 'https://www.nymr.co.uk/plan-your-visit/our-heritage-stations/goathland-station/',
}
const privet = {
  label: 'Number Four, Privet Drive',
  url: 'https://www.harrypotter.com/fact-file/locations/number-four-privet-drive',
}

function setting(id: string, name?: string): MapSite {
  const place = book.waypoints.find((w) => w.id === id)
  if (!place) throw new Error('Unknown story location ' + id)
  return { name: name ?? place.name, position: place.position, fictional: place.confidence === 'fictional' }
}

// Town and park markers identify the filming area. They do not pinpoint private homes or sets.
const leavesden = { name: 'Leavesden', position: { lat: 51.69, lon: -0.42 } }
const hoddesdon = { name: 'Hoddesdon', position: { lat: 51.762, lon: -0.011 } }
const windsor = { name: 'Windsor Great Park', position: { lat: 51.432, lon: -0.61 } }
const tevennec = { name: 'Tévennec', position: { lat: 48.07139, lon: -4.79528 } }
const littleWhinging = setting('privet-drive', 'Little Whinging')
const hogsmeade = setting('hogsmeade-station', 'Hogsmeade')
const hut = setting('hut-on-the-rock')

export const potterPlaces: Record<'hbo' | 'privet' | 'hogsmeade' | 'hut', Story> = {
  hbo: {
    book, title: 'Harry Potter filming locations', eyebrow: 'HBO  /  Season one · 2026',
    description: 'Where was the Harry Potter series filmed? Compare the first two HBO episodes with the book, from Godric’s Hollow in Devon to Hogsmeade Station in Windsor.',
    index: 'Filming locations by episode',
    entries: [
      {
        id: 'godrics-hollow', label: 'Godric’s Hollow', detail: 'Episode 1', chapter: 1, paths: [],
        site: { name: 'Lustleigh', position: { lat: 50.619, lon: -3.72 },
          setting: { name: 'West Country', position: { lat: 51.04, lon: -3.16 } } },
        question: 'Where was Godric’s Hollow filmed?',
        answer: 'HBO filmed the opening Halloween scenes in Lustleigh, a village on Dartmoor in Devon. Godric’s Hollow itself is fictional. The book map marks the West Country, the region where the Potters lived, with an approximate pin.',
        sources: [production, { label: 'Godric’s Hollow', url: 'https://www.harrypotter.com/fact-file/locations/godrics-hollow' }],
      },
      {
        id: 'privet-drive', label: 'Privet Drive', detail: 'Episode 1', chapter: 1, paths: [],
        site: { ...leavesden, setting: littleWhinging },
        question: 'Where did HBO build Privet Drive?',
        answer: 'The Dursleys’ street stands on the backlot at Warner Bros. Studios Leavesden. For the scenes where Vernon encounters oddly dressed strangers around town, the production went to Hoddesdon, also in Hertfordshire.',
        sources: [production],
      },
      {
        id: 'hut-on-the-rock', label: 'Hut on the Rock', detail: 'Episode 1', chapter: 4, paths: [],
        site: { ...tevennec, setting: hut },
        question: 'Which lighthouse appears in Harry Potter?',
        answer: 'The aerial crew filmed Tévennec lighthouse off the coast of Brittany. A digital model helped the production recreate it in a studio for the meeting with Hagrid. The novel leaves the island unnamed.',
        sources: [aerials],
      },
      {
        id: 'kings-cross', label: 'King’s Cross', detail: 'Episode 2', chapter: 6, paths: [],
        site: { name: 'Waterloo', position: { lat: 51.503, lon: -0.113 }, setting: setting('kings-cross') },
        question: 'Which London station stood in for King’s Cross?',
        answer: 'Waterloo supplied exterior shots of King’s Cross for the HBO series. The crew built Platform 9¾ at Leavesden. In the novel, Harry boards the train at King’s Cross in north London.',
        sources: [production],
      },
      {
        id: 'hogsmeade-station', label: 'Hogsmeade Station', detail: 'Episode 2', chapter: 6, paths: [],
        site: { ...windsor, setting: hogsmeade },
        question: 'Where did the Hogwarts Express arrive?',
        answer: 'The production built Hogsmeade Station in Windsor Great Park, Berkshire. In the story the train has travelled north into Scotland. The first-years still have a lake to cross before they reach the castle.',
        sources: [production],
      },
    ],
  },
  privet: {
    book, title: 'Where was Privet Drive filmed?', eyebrow: 'Harry Potter  /  Little Whinging',
    description: 'Find Little Whinging in the story and compare the first film’s Privet Drive in Bracknell with the HBO street at Leavesden and town scenes in Hoddesdon.',
    index: 'One address, four places',
    entries: [
      {
        id: 'bracknell', label: 'Bracknell', detail: 'Film · 2001', chapter: 1, paths: [],
        site: { name: 'Bracknell', position: { lat: 51.416, lon: -0.749 } },
        question: 'Where is the original house from Harry Potter?',
        answer: 'The first film used a real house in Bracknell, Berkshire, for the exterior of Number Four. The filmmakers later rebuilt the street on the studio backlot. HBO built its own version at Leavesden. The Bracknell pin marks the town to respect residents’ privacy.',
        sources: [studio, production],
      },
      {
        id: 'leavesden', label: 'Leavesden Studios', detail: 'HBO · 2026', chapter: 1, paths: [],
        site: leavesden, question: 'Where is the new Privet Drive set?',
        answer: 'HBO built the Dursleys’ street at Warner Bros. Studios Leavesden in Hertfordshire. The production team studied photographs and television footage of early 1990s homes to dress the interiors. The marker identifies the studio area.',
        sources: [production],
      },
      {
        id: 'hoddesdon', label: 'Hoddesdon', detail: 'HBO · 2026', chapter: 1, paths: [],
        site: hoddesdon, question: 'Which town played Little Whinging?',
        answer: 'Hoddesdon in Hertfordshire doubles for the town around Privet Drive. Look for the streets Vernon Dursley walks through in episode one. The production filmed those scenes separately from the family home.',
        sources: [production],
      },
      {
        id: 'little-whinging', label: 'Little Whinging', detail: 'Book · Surrey', chapter: 1, paths: [],
        site: littleWhinging, question: 'Where is Little Whinging supposed to be?',
        answer: 'Harry’s address is 4 Privet Drive, Little Whinging, Surrey, England. Surrey is a real county southwest of London. Rowling invented the town, so its position on this map is illustrative. From here the Dursleys drive to Cokeworth to escape the letters.',
        sources: [privet],
      },
    ],
  },
  hogsmeade: {
    book, title: 'Where is Hogsmeade Station?', eyebrow: 'Harry Potter  /  The arrival',
    description: 'Find Hogsmeade Station on a map. Compare Goathland Station in Yorkshire, the HBO set in Windsor Great Park and the fictional arrival in the Highlands.',
    index: 'Three versions of the station',
    entries: [
      {
        id: 'goathland', label: 'Goathland Station', detail: 'Film · 2001', chapter: 6, paths: [],
        site: { name: 'Goathland', position: { lat: 54.4006, lon: -0.7126 } },
        question: 'Can you visit the real Hogsmeade train station?',
        answer: 'Yes. The first Harry Potter film used Goathland Station in North Yorkshire. It is a working stop on the North Yorkshire Moors Railway, a short walk from Goathland village. HBO built a separate station in Windsor Great Park.',
        sources: [station, production],
      },
      {
        id: 'windsor', label: 'Windsor Great Park', detail: 'HBO · 2026', chapter: 6, paths: [],
        site: windsor, question: 'Where did HBO film Hogsmeade Station?',
        answer: 'The station in episode two was a set in Windsor Great Park in Berkshire, west of London. The pin identifies the park. To see the heritage railway from the 2001 film, choose Goathland on this map.',
        sources: [production, station],
      },
      {
        id: 'highlands', label: 'Scottish Highlands', detail: 'Book · Ch. 6', chapter: 6, paths: [],
        site: hogsmeade, question: 'How close is Hogsmeade Station to Hogwarts?',
        answer: 'The Hogwarts Express stops near the village of Hogsmeade. From the platform the first-years walk down to the lake and travel to the castle by boat. The book gives no exact distance. The pin illustrates a possible lakeside setting in the Highlands.',
        sources: [{ label: 'Hogsmeade Station', url: 'https://www.harrypotter.com/fact-file/locations/hogsmeade-station' }],
      },
    ],
  },
  hut: {
    book, title: 'Where is the Hut on the Rock?', eyebrow: 'Harry Potter  /  The island',
    description: 'See the real Tévennec lighthouse in Brittany, the island that inspired HBO’s Hut on the Rock and the estimated boat crossing in the first Harry Potter book.',
    index: 'The island and the story',
    entries: [
      {
        id: 'tevennec', label: 'Tévennec lighthouse', detail: 'HBO · 2026', chapter: 4, paths: [],
        site: tevennec, question: 'Is the lighthouse in Harry Potter real?',
        answer: 'Yes. Tévennec lighthouse stands on a rocky islet off Finistère in Brittany, France. For the HBO series a helicopter crew filmed the stormy sea around the lighthouse. The team used a 3D model of the site to recreate it on a soundstage.',
        sources: [aerials, { label: 'French heritage register', url: 'https://pop.culture.gouv.fr/notice/merimee/PA29000081' }],
      },
      {
        id: 'crossing', label: 'The unnamed island', detail: 'Book · Ch. 3', chapter: 3, paths: [],
        site: hut, question: 'Where does Hagrid find Harry in the book?',
        answer: 'Uncle Vernon hires a boat to take the family to a shack on a rock out at sea. Hagrid arrives as Harry turns eleven. The book gives no coordinates. We chose the Bristol Channel to illustrate the short crossing from the unnamed coastal town.',
      },
    ],
  },
}

export const jacobite: Entry = {
  id: 'scotland', label: 'The real train in Scotland', detail: '42 mi · 68 km', chapter: 6, paths: [],
  question: 'Where is the real Hogwarts Express in Scotland?',
  answer: 'The Jacobite steam train runs from Fort William to Mallaig on the West Highland Line. It crosses Glenfinnan Viaduct, the curved bridge seen in the films. The operator lists 84 miles for the round trip, about 42 miles (68 km) each way.',
  sources: [
    { label: 'West Coast Railways', url: 'https://westcoastrailways.co.uk/jacobite/steam-train-trip' },
    { label: 'National Trust for Scotland', url: 'https://www.nts.org.uk/visit/places/glenfinnan-monument/highlights/viaduct' },
  ],
  // Simplified West Highland Line. Intermediate bends illustrate the corridor, not station stops.
  rail: [
    { name: 'Fort William', lat: 56.82, lon: -5.105 },
    { lat: 56.837, lon: -5.079 }, { lat: 56.852, lon: -5.095 },
    { lat: 56.858, lon: -5.132 }, { lat: 56.855, lon: -5.191 },
    { lat: 56.857, lon: -5.29 }, { lat: 56.866, lon: -5.385 },
    { name: 'Glenfinnan Viaduct', lat: 56.8763, lon: -5.4319 },
    { lat: 56.875, lon: -5.442 }, { lat: 56.872, lon: -5.45 },
    { lat: 56.878, lon: -5.492 }, { lat: 56.891, lon: -5.527 },
    { lat: 56.888, lon: -5.575 }, { lat: 56.88, lon: -5.622 },
    { lat: 56.884, lon: -5.663 }, { lat: 56.891, lon: -5.687 },
    { lat: 56.908, lon: -5.727 }, { lat: 56.916, lon: -5.762 },
    { name: 'Arisaig', lat: 56.913, lon: -5.84 },
    { lat: 56.932, lon: -5.848 }, { lat: 56.956, lon: -5.831 },
    { lat: 56.966, lon: -5.795 }, { lat: 56.987, lon: -5.82 },
    { name: 'Mallaig', lat: 57.006, lon: -5.83 },
  ],
}
