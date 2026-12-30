import { describe, expect, it } from 'vitest'
import { bookModels } from '../data/journey'
import paths from '../data/guidePaths.json'
import { trending } from '../data/trending'
import { getSegmentDistanceKm } from '../lib/geo'
import { KM_PER_MILE } from '../lib/distances'
import { classifyPageRoute, isMapCapableRoute } from '../lib/pageRoutes'
import { austenId, getGuideKey, guideKeys, potterId, type StoryKey } from '../lib/guideRoutes'
import { getLocalRouteMapData } from '../lib/localRouteMap'
import { resolveDeepLinkSelection } from '../lib/deepLinks'
import { buildChart } from './chart'
import { chapterSource, positions, segment, stories, waypoint } from './guideData'
import { guidePages } from './prerender'

describe('literary guides', () => {
  it('keeps both novel URLs and chapter deep links while distinguishing companion guides', () => {
    for (const key of guideKeys) {
      expect(getGuideKey(paths[key])).toBe(key)
      expect(getGuideKey(paths[key].slice(0, -1))).toBe(key)
    }
    for (const key of ['filming', 'express', 'hbo', 'trending'] as const) {
      expect(isMapCapableRoute(classifyPageRoute(paths[key]))).toBe(false)
      expect(resolveDeepLinkSelection(paths[key], '')).toBeNull()
    }
    expect(resolveDeepLinkSelection(paths.austen, '')).toEqual({ bookId: austenId, chapter: 61 })
    expect(resolveDeepLinkSelection(paths.potter + 'chapter-6/', '')).toEqual({ bookId: potterId, chapter: 6 })
    expect(resolveDeepLinkSelection('/locations/hogsmeade-station/', '')).toEqual({ bookId: potterId, chapter: 6 })
    expect(getGuideKey(paths.potter + 'route/')).toBeUndefined()
  })

  it('connects the express to the walk and boats, keeping the return separate', () => {
    const book = bookModels[potterId].book
    expect(book.chapters).toHaveLength(17)
    const outbound = segment(book, 'hogwarts-express')
    const inbound = segment(book, 'hogwarts-express-return')
    expect(outbound.start.waypointId).toBe('kings-cross')
    expect(outbound.end.waypointId).toBe('hogsmeade-station')
    expect(outbound.distanceSource).toBe('estimated')
    expect(outbound.chapterStart).toBe(6)
    expect(inbound.chapterStart).toBe(17)
    expect(positions(book, inbound)).toEqual(positions(book, outbound).reverse())
    expect(waypoint(book, 'hogsmeade-station').confidence).toBe('fictional')
    expect(book.paths.filter((path) => path.chapterStart === 6).map((p) => p.medium))
      .toEqual(['road', 'express', 'foot', 'boat'])
    for (const [i, path] of book.paths.entries()) {
      if (i > 0 && path !== inbound) expect(path.start).toEqual(book.paths[i - 1].end)
    }
    const route = getLocalRouteMapData(bookModels[potterId], 6, outbound.id)
    expect(route?.mode).toBe('country')
    expect(route?.selectedSegment?.id).toBe(outbound.id)
    expect(route?.routeFeatures.features.some((f) => f.properties.segmentId === inbound.id)).toBe(false)
  })

  it('matches every HBO marker to a story setting across both premiere episodes', () => {
    const { entries } = stories.hbo
    expect(entries.map((entry) => entry.detail)).toEqual([
      'Episode 1', 'Episode 1', 'Episode 1', 'Episode 2', 'Episode 2',
    ])
    expect(classifyPageRoute(paths.hbo)).toEqual({ kind: 'guide', guide: 'hbo', bookId: potterId })
    for (const entry of entries) {
      expect(entry.site?.setting?.position).not.toEqual(entry.site?.position)
      expect(entry.sources?.[0].url).toMatch(/^https:/)
      for (const novel of [false, true]) {
        const chart = buildChart('hbo', entry, novel)
        expect(chart.labels.filter((l) => l.key).map((l) => l.key)).toEqual(entries.map((e) => e.id))
        expect(chart.labels.find((l) => l.active)?.text).toBe(novel ? entry.site?.setting?.name : entry.site?.name)
        expect(chart.lines).toEqual([])
      }
    }
  })

  it('preserves chapter access from the three location guides and their distinct real and fictional sites', () => {
    const pages = guidePages('https://www.mappedfiction.com')
    for (const [key, chapter] of [['privet', 1], ['hogsmeade', 6], ['hut', 3]] as const) {
      expect(resolveDeepLinkSelection(paths[key], '')).toEqual({ bookId: potterId, chapter })
      const { entries } = stories[key]
      const fictional = entries.filter((e) => e.site?.fictional)
      expect(fictional).toHaveLength(1)
      expect(fictional[0].site?.position).toEqual(waypoint(stories.potter.book, paths[key].split('/')[2]).position)
      for (const entry of entries) {
        const chart = buildChart(key, entry, false)
        expect(chart.labels.filter((l) => l.key)).toHaveLength(entries.length)
        expect(chart.labels.find((l) => l.active)?.text).toBe(entry.site?.name)
      }
      const html = pages.find((p) => p.route === paths[key])!.guideHtml
      expect(html).toContain(paths.hbo)
      expect(html).toContain('?book=' + potterId + '&amp;chapter=' + chapter)
      expect(pages.find((p) => p.route === paths.hbo)!.guideHtml).toContain(paths[key])
    }
    expect(pages.find((p) => p.route === paths.trending)!.guideHtml).toContain(paths.hbo)
  })

  it('keeps the Scottish railway trace separate from the novel and labels the viaduct', () => {
    const entry = stories.express.entries.find((item) => item.id === 'scotland')!
    expect(entry.paths).toEqual([])
    expect(entry.rail!.length).toBeGreaterThan(15)
    expect(entry.sources?.[0].url).toContain('westcoastrailways.co.uk')
    const chart = buildChart('express', entry, false)
    expect(chart.labels.slice(0, chart.stopCount).map((l) => l.text))
      .toEqual(['Fort William', 'Glenfinnan Viaduct', 'Arisaig', 'Mallaig'])
    expect(chart.lines.map((line) => line.id)).toEqual(['scotland'])
    expect(stories.express.book.paths.some((path) => path.id === 'scotland')).toBe(false)
  })

  it('uses Austen’s own distances for four walks or journeys and marks the tour as estimated', () => {
    const model = bookModels[austenId]
    const { book } = model
    for (const [id, miles] of Object.entries({
      'longbourn-netherfield': 3, 'longbourn-london': 24, 'longbourn-meryton': 1, 'hunsford-rosings': 0.5,
    })) {
      const path = segment(book, id)
      expect(path.distanceSource).toBe('book')
      expect(path.distanceKm).toBeCloseTo(miles * KM_PER_MILE, 5)
    }
    expect(segment(book, 'longbourn-netherfield').medium).toBe('foot')
    expect(segment(book, 'longbourn-london-search').distanceSource).toBe('estimated')
    const tour = model.routeSegments.find((route) => route.id === 'longbourn-pemberley')!
    expect(tour.distanceSource).toBe('estimated')
    expect(Math.round(getSegmentDistanceKm(tour, model.waypointById))).toBe(250)
    expect(chapterSource(book, 42).url).toContain('#CHAPTER_XLII')
    expect(chapterSource(book, 1).url).toContain('#page_1')
    const chart = buildChart('austen', stories.austen.entries[0], false)
    expect(chart.labels.slice(0, chart.stopCount).map((label) => label.text)).toEqual([
      'Longbourn', 'Pemberley', 'Oxford', 'Blenheim', 'Warwick', 'Kenilworth', 'Birmingham',
    ])
  })

  it('keeps the four production houses independent of the fictional estate coordinates', () => {
    const { book, entries } = stories.filming
    expect(entries).toHaveLength(4)
    for (const entry of entries) {
      const site = waypoint(book, entry.id)
      expect(site.confidence).toBe('fictional')
      expect(entry.estate?.position).not.toEqual(site.position)
      expect(entry.paths).toEqual([])
      for (const novel of [true, false]) {
        const chart = buildChart('filming', entry, novel)
        expect(chart.labels.filter((l) => l.key)).toHaveLength(4)
        expect(chart.labels.find((l) => l.active)?.text).toBe(novel ? site.name : entry.estate?.name)
        expect(chart.lines).toEqual([])
      }
    }
  })

  it('builds each illustrated view from valid chapter references and route data', () => {
    for (const key of Object.keys(stories) as StoryKey[]) {
      const { book, entries } = stories[key]
      expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
      for (const entry of entries) {
        expect(chapterSource(book, entry.chapter).url).toMatch(/^https:\/\//)
        const chart = buildChart(key, entry, false)
        expect(chart.scale).toBeGreaterThan(0)
        expect(chart.stopCount).toBeGreaterThan(1)
        expect(chart.lines.every((line) => !line.points.includes('NaN'))).toBe(true)
      }
    }
  })

  it('renders a single readable document per guide before JavaScript and links only to published maps', () => {
    const pages = guidePages('https://www.mappedfiction.com')
    expect(pages.map((page) => page.route)).toEqual(Object.values(paths))
    for (const page of pages) {
      expect(page.guideHtml.match(/<h1>/g)).toHaveLength(1)
      expect(page.mapSvg).toContain('<svg')
      expect(page.guideHtml).toContain('Trending Now')
      const key = getGuideKey(page.route)!
      if (key === 'trending') {
        for (const feature of [...trending.features, ...trending.readers]) {
          expect(bookModels[feature.href.split('/')[2]]).toBeDefined()
          expect(page.guideHtml).toContain(feature.href)
        }
      } else {
        const target = page.guideHtml.match(/class="guide-shortcut" href="#([^"]+)"/)?.[1]
        expect(stories[key].entries.slice(1).some((entry) => entry.id === target)).toBe(true)
        expect(page.guideHtml.indexOf('class="guide-shortcut"')).toBeLessThan(page.guideHtml.indexOf('class="guide-map"'))
        for (const entry of stories[key].entries) {
          expect(page.guideHtml).toContain(entry.question)
          expect(page.guideHtml).toContain(chapterSource(stories[key].book, entry.chapter).url)
        }
      }
    }
  })
})
