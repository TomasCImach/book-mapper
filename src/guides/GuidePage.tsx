import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, Compass, Map, TrendingUp } from 'lucide-react'
import paths from '../data/guidePaths.json'
import { trending } from '../data/trending'
import { mapEngagement } from '../lib/mapEngagement'
import { trackEvent } from '../lib/analytics'
import { guidesForBook, type GuideKey, type StoryKey } from '../lib/guideRoutes'
import { chapterSource, distance, sources, stories, waypoint, type Entry, type Source } from './guideData'
import { GuideMap } from './GuideMap'
import { RegionalChart } from './RegionalChart'

function Reference({ source }: { source: Source }) {
  return (
    <a href={source.url} data-analytics-event="source_link_clicked" target="_blank" rel="noreferrer">
      {source.label}<ArrowUpRight aria-hidden size={13} />
    </a>
  )
}

function TrendingNow({ staticMaps }: { staticMaps: boolean }) {
  return (
    <main className="atlas-trending" data-analytics-location="trending">
      <header>
        <p className="atlas-kicker"><TrendingUp size={18} /> Discover the atlas</p>
        <h1>Trending Now</h1>
        <p>New adaptations and maps readers are exploring. Editorial picks for <time dateTime={trending.edition}>
          {new Date(trending.edition).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' })}</time>.
        </p>
      </header>
      <div className="trending-features">
        {trending.features.map((feature) => (
          <article key={feature.page} className={'trending-feature theme-' + feature.page}>
            <a href={feature.href} className="trending-art" aria-label={`Open ${feature.title} map`} data-analytics-event="trending_map_clicked">
              {staticMaps ? (
                <img src={feature.href + 'map.svg'} alt={`${feature.title} route map`} width="580" height="510" />
              ) : (
                <RegionalChart page={feature.page} entry={stories[feature.page].entries[0]} />
              )}
            </a>
            <div>
              <p className="atlas-kicker">{feature.label}</p>
              <h2><a href={feature.href} data-analytics-event="trending_map_clicked">{feature.title}</a></h2>
              <p>{feature.copy}</p>
              <div className="atlas-actions">
                <a className="atlas-cta" href={feature.href} data-analytics-event="trending_map_clicked">
                  <Map size={16} /> Open map
                </a>
                {'filmingHref' in feature && (
                  <a href={feature.filmingHref} data-analytics-event="trending_map_clicked">HBO filming map <ArrowRight size={15} /></a>
                )}
                <a href={feature.secondaryHref} data-analytics-event="trending_map_clicked">{feature.secondary} <ArrowRight size={15} /></a>
              </div>
              <div className="atlas-citations"><Reference source={sources[feature.source]} /></div>
            </div>
          </article>
        ))}
      </div>
      <section className="atlas-extra">
        <h2>Reader favourites</h2>
        <div className="reader-picks">
          {trending.readers.map((pick) => (
            <a key={pick.href} href={pick.href} data-analytics-event="trending_map_clicked">
              <span className="atlas-kicker">{pick.author}</span>
              <strong>{pick.title} <ArrowUpRight size={19} /></strong>
              <span>{pick.copy}</span>
            </a>
          ))}
        </div>
        <a className="atlas-link" href="/titles/">Explore all titles <ArrowRight size={17} /></a>
      </section>
    </main>
  )
}

function watchHash(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

const shortcuts: Record<StoryKey, [string, string]> = {
  austen: ['longbourn-netherfield', 'Compare Longbourn and Netherfield'],
  express: ['scotland', 'See the real train in Scotland'],
  potter: ['hogwarts-express', 'Follow the Hogwarts Express'],
  filming: ['pemberley', 'Find the real Pemberley'],
  hbo: ['privet-drive', 'Find Privet Drive on screen'],
  privet: ['leavesden', 'See the HBO set at Leavesden'],
  hogsmeade: ['windsor', 'Find the HBO station set'],
  hut: ['crossing', 'Trace the crossing in the book'],
}

function StoryGuide({ page }: { page: StoryKey }) {
  const { book, title, eyebrow, entries, index } = stories[page]
  const hash = useSyncExternalStore(watchHash, () => window.location.hash.slice(1), () => '')
  const current = entries.find((entry) => entry.id === hash) ?? entries[0]
  const [novel, setNovel] = useState(false)
  const potter = page !== 'austen' && page !== 'filming'
  const location = paths[page].startsWith('/locations/')
  const chapterLink = `/titles/${book.id}/chapter-${current.chapter}/`
  const chart = useRef<HTMLDivElement>(null)
  const revealChart = useRef(false)
  const [target, label] = current.id === shortcuts[page][0]
    ? [entries[0].id, 'Show ' + entries[0].label]
    : shortcuts[page]

  useEffect(() => {
    const initial = entries.find((entry) => entry.id === window.location.hash.slice(1))
    mapEngagement.open({
      route_kind: location ? 'location' : page === 'austen' || page === 'potter' ? 'book' : 'guide',
      book_id: book.id,
      guide: page,
      entry_id: (initial ?? entries[0]).id,
      has_deep_link: Boolean(initial),
    })
  }, [book.id, entries, location, page])

  useEffect(() => {
    const element = chart.current?.querySelector('.guide-chart')
    if (!element) return
    if (revealChart.current) {
      revealChart.current = false
      if (window.innerWidth < 820) {
        document.querySelector('.guide-answers .current')?.scrollIntoView({ block: 'start' })
        const rect = element.getBoundingClientRect()
        // Keep the answer in view unless the chart would be mostly off screen.
        if (rect.top + rect.height * 0.55 > window.innerHeight) {
          element.scrollIntoView({ block: 'center' })
        }
      } else {
        element.scrollIntoView({ block: 'nearest' })
      }
    }
    return mapEngagement.watch(element, 'guide')
  }, [current.id])

  function select(id: string, shortcut = false) {
    if (current.id !== id) {
      revealChart.current = shortcut
      window.location.hash = id
      mapEngagement.interact(shortcut ? 'guide_action' : 'guide_entry')
      trackEvent('guide_entry_selected', { guide: page, book_id: book.id, entry_id: id })
    }
    if (shortcut) return
    const anchor = document.querySelector('.guide-answers')
    if (anchor && (anchor.getBoundingClientRect().top < 0 || window.innerWidth < 820)) {
      anchor.scrollIntoView({ block: 'start' })
    }
  }

  return (
    <main className={'atlas-story theme-' + (potter ? 'potter' : 'austen')} data-analytics-location={page}>
      <div className="guide-spread">
        <header className="guide-heading">
          <p className="atlas-kicker">{eyebrow}</p>
          <h1>{title}</h1>
          <nav aria-label="Related guides" className="guide-tabs">
            {guidesForBook(book.id).map((guide) => (
              <a key={guide.href} href={guide.href} data-analytics-event="guide_opened"
                aria-current={guide.href === paths[page] ? 'page' : undefined}>{guide.label}</a>
            ))}
          </nav>
        </header>
        <div className="guide-answers" aria-live="polite">
          {entries.map((entry) => (
            <article key={entry.id} className={current.id === entry.id ? 'current' : ''} id={entry.id}>
              <h2>{entry.question}</h2>
              <p>{entry.answer}</p>
              <div className="atlas-citations">
                <Reference source={chapterSource(book, entry.chapter)} />
                {entry.sources?.map((source) => <Reference key={source.url} source={source} />)}
                {entry.estate && <Reference source={{ label: 'Historic England', url: entry.estate.reference }} />}
              </div>
            </article>
          ))}
          <a className="guide-shortcut" href={'#' + target}
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              trackEvent('guide_action_clicked', { book_id: book.id, method: target, guide: page })
              select(target, true)
            }}>
            <Map size={18} aria-hidden /> {label} <ArrowRight size={17} aria-hidden />
          </a>
        </div>
        <div className="guide-map" ref={chart}>
          <GuideMap key={current.id} page={page} entry={current} select={select} novel={novel} setNovel={setNovel} />
          <div className="guide-map-links">
            {current.site && !current.site.fictional && !novel && (
              <a href={openMap(current.site.position)} target="_blank" rel="noreferrer">
                {current.site.name} <ArrowUpRight size={14} />
              </a>
            )}
            <a href={chapterLink} data-analytics-event="guide_chapter_clicked"><BookOpen size={16} /> Chapter {current.chapter} map</a>
            <a href={`/titles/${book.id}/route/`} data-analytics-event="guide_explorer_clicked">
              <Map size={16} /> Full route <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <section className="guide-index" aria-label={index}>
          <h2 className="atlas-kicker">{index}</h2>
          <div>
            {entries.map((entry, i) => (
              <a key={entry.id} href={'#' + entry.id} aria-current={current.id === entry.id ? 'step' : undefined}
                onClick={(event) => {
                  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                  event.preventDefault()
                  select(entry.id)
                }}>
                <span className="guide-index-number">{String(i + 1).padStart(2, '0')}</span>
                <span>{entry.label}</span>
                <span className="guide-index-detail">{entry.detail}</span>
                {current.id === entry.id ? <Check size={16} /> : <ChevronRight size={16} />}
              </a>
            ))}
          </div>
          {page === 'austen' && <p className="guide-index-note">* The fifty-mile reference concerns Charlotte’s family in chapter 32.</p>}
        </section>
      </div>
      <ReadingNotes page={page} />
      {potter && <PotterLinks page={page} />}
      {page === 'austen' || page === 'potter' ? (
        <section className="atlas-extra">
          <details className="guide-chapters">
            <summary>Chapter maps <span>{book.chapters.length} chapters</span></summary>
            <ol>
              {book.chapters.map((chapter) => (
                <li key={chapter.number}>
                  <a href={`/titles/${book.id}/chapter-${chapter.number}/`}>
                    <span>{chapter.number}</span>
                    {page === 'potter' ? chapter.title : (book.chapterFacts[chapter.number - 1] as { anchor: string }).anchor}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        </section>
      ) : null}
      <nav className="guide-recommend" aria-label="More maps">
        <a href={potter ? paths.austen : paths.express}>
          {potter ? 'Explore Pride and Prejudice' : 'Take the Hogwarts Express'} <ArrowRight size={17} />
        </a>
        <a href={paths.trending} data-analytics-event="trending_opened">Trending Now <TrendingUp size={16} /></a>
      </nav>
    </main>
  )
}

function openMap({ lat, lon }: { lat: number; lon: number }) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=12/${lat}/${lon}`
}

const filmingStops = [
  { key: 'privet', label: 'Privet Drive', note: 'The house in Bracknell and the two towns behind HBO’s Little Whinging.' },
  { key: 'hut', label: 'Hut on the Rock', note: 'How the crew brought a lighthouse off the French coast into a studio.' },
  { key: 'hogsmeade', label: 'Hogsmeade Station', note: 'A railway in Yorkshire, a set in Berkshire and a lake in Scotland.' },
] as const

function PotterLinks({ page }: { page: StoryKey }) {
  return (
    <section className="atlas-extra">
      <h2>Explore the filming locations</h2>
      <div className="reader-picks">
        {page !== 'hbo' && (
          <a href={paths.hbo}>
            <span className="atlas-kicker">HBO · Episodes 1 and 2</span>
            <strong>Harry Potter filming map <ArrowRight size={17} /></strong>
            <span>Compare the places on screen with their settings in the book.</span>
          </a>
        )}
        {filmingStops.filter((stop) => stop.key !== page).map(({ key, label, note }) => (
          <a key={key} href={paths[key]}>
            <span className="atlas-kicker">Location guide</span>
            <strong>{label} <ArrowRight size={17} /></strong>
            <span>{note}</span>
          </a>
        ))}
        {page !== 'express' && (
          <a href={paths.express + '#scotland'}>
            <span className="atlas-kicker">West Highland Line</span>
            <strong>The real train in Scotland <ArrowRight size={17} /></strong>
            <span>Trace the Jacobite from Fort William to the coast at Mallaig.</span>
          </a>
        )}
      </div>
    </section>
  )
}

function ReadingNotes({ page }: { page: StoryKey }) {
  if (page === 'hbo') {
    return (
      <section className="atlas-extra">
        <h2>Where was the Harry Potter series filmed?</h2>
        <p>The opening two episodes move between Devon, Hertfordshire, London and Berkshire, with aerial footage from Brittany. Choose a scene and switch to the book to see how far the setting moves. Each pin represents a place or filming area. Studio and park markers do not imply public access.</p>
        <div className="guide-notes">
          <article>
            <h3>Episode 1 · The Dursleys</h3>
            <p>Start in Lustleigh, then find the Dursleys’ street at Leavesden and follow the family out to sea. The crew used both a real island and a studio set for the storm.</p>
          </article>
          <article>
            <h3>Episode 2 · Off to school</h3>
            <p>Compare the London stations and follow the train to its screen destination. Windsor Great Park lies west of London, hundreds of miles south of the Highlands.</p>
          </article>
        </div>
        <div className="atlas-citations">
          <Reference source={{ label: 'HBO · two-episode premiere', url: 'https://press.wbd.com/us/media-release/hbo-original-series-harry-potter-and-philosophers-stone-debut-around-world-christmas' }} />
          <Reference source={{ label: 'Episode guide', url: 'https://www.gamesradar.com/entertainment/fantasy-shows/48-differences-we-spotted-between-harry-potter-episodes-1-and-2-show-and-the-movie/' }} />
        </div>
      </section>
    )
  }
  if (paths[page].startsWith('/locations/')) {
    const { book } = stories[page]
    const id = paths[page].split('/')[2]
    const place = waypoint(book, id)
    const routes = book.paths.filter((path) => path.start.waypointId === id || path.end.waypointId === id)
    return (
      <section className="atlas-extra">
        <h2>{place.name} in the book</h2>
        <p>{place.notes} These distances follow the illustrated book route. The coordinates
          ({place.position.lat}°, {place.position.lon}°) mark an approximate story setting.</p>
        <div className="guide-index location-routes">
          <div>
            {routes.map((route) => (
              <a key={route.id} href={paths.potter + 'chapter-' + route.chapterStart + '/'}>
                <span>Ch. {route.chapterStart}</span>
                <span>{route.title}</span>
                <span className="guide-index-detail">≈ {distance(book, route.id)}</span>
                <ChevronRight size={16} />
              </a>
            ))}
          </div>
        </div>
        <a className="atlas-link" href={paths[page] + '?book=' + book.id + '&chapter=' + place.chapter}>
          View {place.name} on the 3D book map <ArrowRight size={16} />
        </a>
      </section>
    )
  }
  if (page === 'filming') {
    return (
      <section className="atlas-extra">
        <h2>The same houses, two geographies</h2>
        <p>The Netflix map uses locations recorded by Historic England. Switch to the novel to see four approximate settings. Selecting a house keeps the same story location in focus across both maps.</p>
        <div className="estate-index">
          {stories.filming.entries.map((entry) => <EstateNote key={entry.id} entry={entry} />)}
        </div>
        <p>These pins identify filming sites. Check each estate’s access arrangements before visiting. The distances in <a href={paths.austen}>the novel</a> use a separate geography.</p>
      </section>
    )
  }
  if (page === 'austen') {
    return (
      <section className="atlas-extra">
        <h2>Why the route bends west</h2>
        <p>Elizabeth and the Gardiners travel through Oxford, Blenheim, Warwick, Kenilworth and Birmingham before they reach Derbyshire. The map adds the distances between these places. A point near Chatsworth stands in for Pemberley. The roads taken by the carriage remain unknown.</p>
        <p>In the 2026 Netflix series, Harewood House in Yorkshire plays Pemberley. <a href={paths.filming + '#pemberley'}>Compare the four filming locations with the novel.</a></p>
      </section>
    )
  }
  if (page === 'potter') {
    return (
      <section className="atlas-extra">
        <h2>One book, two London stations</h2>
        <p>In <cite>Harry Potter and the Philosopher’s Stone</cite>, published in the US as <cite>Harry Potter and the Sorcerer’s Stone</cite>, Paddington marks the end of the shopping trip. The <a href={paths.express}>Hogwarts Express</a> departs from King’s Cross at the start of term.</p>
        <p>The London stations have real coordinates. The fictional towns, unnamed coast and school grounds use illustrative markers. Chapters 7–16 stay at Hogwarts, so the map leaves the distances between rooms unmeasured.</p>
        <div className="atlas-citations"><Reference source={sources.school} /><Reference source={sources.station} /></div>
      </section>
    )
  }

  return (
    <section className="atlas-extra">
      <h2>Where can you see the real train locations?</h2>
      <div className="guide-notes">
        <article>
          <h3>Goathland Station</h3>
          <p>The first film used a station in North Yorkshire for the arrival at Hogsmeade. In the book, the destination is in Scotland.</p>
          <Reference source={sources.goathland} />
        </article>
        <article>
          <h3>Glenfinnan Viaduct</h3>
          <p>The Scottish viaduct seen in the films lies on the railway between Fort William and Mallaig. This stretch of track has its own real-world itinerary.</p>
          <Reference source={sources.viaduct} />
        </article>
      </div>
      <p>Choose <a href={paths.express + '#scotland'}>Real train · Scotland</a> to see the Jacobite’s route. The line shows the rail corridor with simplified bends. Check <a href="https://westcoastrailways.co.uk/jacobite/steam-train-trip">West Coast Railways</a> for operating dates. Goathland Station is on a separate railway in England.</p>
      <p>The <a href={paths.hbo + '#hogsmeade-station'}>HBO series</a> used a set in Windsor Great Park, and <a href={sources.attraction.url}>Universal Orlando’s Hogwarts Express</a> is a theme-park ride in Florida.</p>
    </section>
  )
}

function EstateNote({ entry }: { entry: Entry }) {
  const { estate } = entry
  if (!estate) return null
  return (
    <article>
      <h3>{entry.label}</h3>
      <span>{estate.name} · {estate.county}</span>
      <a href={`https://www.openstreetmap.org/?mlat=${estate.position.lat}&mlon=${estate.position.lon}#map=14/${estate.position.lat}/${estate.position.lon}`}
        target="_blank" rel="noreferrer" aria-label={`Locate ${estate.name} on OpenStreetMap`}>OpenStreetMap <ArrowUpRight size={14} /></a>
    </article>
  )
}

export function GuidePage({ page, staticMaps = false }: { page: GuideKey; staticMaps?: boolean }) {
  return (
    <div className="atlas-document">
      <div className="atlas-shell">
        <header className="atlas-header">
          <a className="atlas-brand" href="/"><Compass size={32} strokeWidth={1.5} />Mapped Fiction</a>
          <nav aria-label="Atlas">
            <a href={paths.trending} data-analytics-event="trending_opened" aria-current={page === 'trending' ? 'page' : undefined}><TrendingUp size={17} />Trending Now</a>
            <a href="/titles/">Titles</a>
            <a href="/locations/">Locations</a>
          </nav>
        </header>
        {page === 'trending' ? <TrendingNow staticMaps={staticMaps} /> : <StoryGuide page={page} />}
        <footer className="atlas-footer">
          <p>Map data from <a href="https://www.naturalearthdata.com/">Natural Earth</a>. Fictional places use approximate coordinates.</p>
          <nav aria-label="Footer">
            <a href="/titles/">All titles</a><a href="/authors/">Authors</a><a href="/locations/">Locations</a>
          </nav>
        </footer>
      </div>
    </div>
  )
}
