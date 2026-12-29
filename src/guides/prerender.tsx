import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import paths from '../data/guidePaths.json'
import { trending } from '../data/trending'
import { guideKeys, type GuideKey } from '../lib/guideRoutes'
import { GuidePage } from './GuidePage'
import { RegionalChart } from './RegionalChart'
import { stories } from './guideData'

const titles: Record<GuideKey, string> = {
  trending: 'Trending Now | Book Maps and Filming Locations | Mapped Fiction',
  potter: 'Harry Potter Map | Philosopher’s Stone Chapter by Chapter',
  express: 'Hogwarts Express Route Map | King’s Cross to Hogsmeade',
  hbo: 'Harry Potter HBO Filming Locations Map | Episodes 1 and 2',
  privet: 'Where Was Privet Drive Filmed? Little Whinging on the Map',
  hogsmeade: 'Where Is Hogsmeade Station? Film, HBO and Book Map',
  hut: 'Harry Potter’s Hut on the Rock | Tévennec Lighthouse Map',
  austen: 'Pride and Prejudice Map | Longbourn to Pemberley and Other Distances',
  filming: 'Pride and Prejudice 2026 Filming Locations Map | Netflix and the Novel',
}

export function guidePages(origin: string) {
  return guideKeys.map((page) => {
    const title = titles[page]
    const route = paths[page]
    const url = origin + route
    const story = page === 'trending' ? undefined : stories[page]
    const description = story?.description ??
      'Follow the stories behind new releases, explore literary journeys and see the filming locations that bring the books to life.'
    const artKey = page === 'trending' ? 'express' : page
    const chart = stories[artKey]
    const image = route + 'map.svg'
    const items = story
      ? story.entries.map(({ question, id }) => ({ name: question, url: url + '#' + id }))
      : [...trending.features, ...trending.readers].map((item) => ({ name: item.title, url: origin + item.href }))
    const crumbs = [{ name: 'Home', url: origin + '/' }]
    if (route.startsWith('/locations/')) {
      crumbs.push({ name: 'Locations', url: origin + '/locations/' })
    } else if (story) {
      crumbs.push({ name: 'Titles', url: origin + '/titles/' })
      if (page === 'express' || page === 'filming' || page === 'hbo') {
        crumbs.push({ name: story.book.title, url: origin + '/titles/' + story.book.id + '/' })
      }
    }
    crumbs.push({ name: story?.title ?? 'Trending Now', url })
    const list = (entries: typeof crumbs) => entries.map(({ name, url }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: url,
    }))
    return {
      route, title, description, image,
      mapSvg: renderToStaticMarkup(<RegionalChart page={artKey} entry={chart.entries[0]} />),
      guideHtml: renderToString(<GuidePage page={page} staticMaps />),
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': story ? 'WebPage' : 'CollectionPage',
          name: title, description, url,
          image: origin + image,
          ...(page === 'hbo' ? { about: {
            '@type': 'TVSeries', name: 'Harry Potter and the Philosopher’s Stone',
          } } : story ? { about: {
            '@type': 'Book', name: story.book.title,
            author: { '@type': 'Person', name: story.book.author },
          } } : { dateModified: trending.edition }),
          mainEntity: { '@type': 'ItemList', itemListElement: list(items) },
        },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list(crumbs) },
      ],
    }
  })
}
