import type { Position } from '../data/journey'
import type { StoryKey } from '../lib/guideRoutes'
import { positions, segment, stories, waypoint, type Entry } from './guideData'

export const width = 580
export const height = 510

type Point = { x: number; y: number }
type Label = Point & { text: string; tx: number; ty: number; anchor: 'start' | 'end'; active: boolean; key?: string }
type Frame = { left: number; top: number; right: number; bottom: number }
type Mark = { id: string; name: string; position: Position }

const towns = [
  ['Edinburgh', 55.95, -3.19], ['Glasgow', 55.86, -4.25], ['Newcastle', 54.97, -1.61],
  ['York', 53.96, -1.08], ['Liverpool', 53.408, -2.99], ['Leeds', 53.8, -1.55],
  ['Manchester', 53.48, -2.24], ['Birmingham', 52.48, -1.89], ['Norwich', 52.63, 1.3],
  ['Cardiff', 51.48, -3.18], ['Cambridge', 52.21, 0.12], ['London', 51.507, -0.128],
  ['Bristol', 51.45, -2.59], ['Exeter', 50.72, -3.53], ['Dover', 51.13, 1.31],
  ['Brighton', 50.82, -0.14], ['Oxford', 51.75, -1.26], ['Reading', 51.45, -0.97],
  ['St Albans', 51.75, -0.34], ['Watford', 51.655, -0.395], ['Hertford', 51.798, -0.078],
  ['Southend', 51.54, 0.71], ['Windsor', 51.481, -0.61], ['Croydon', 51.37, -0.1],
  ['Maidstone', 51.27, 0.52], ['Richmond', 51.46, -0.3], ['Kingston', 51.41, -0.304],
  ['Hyde Park', 51.507, -0.166], ['Soho', 51.513, -0.136], ['Regent’s Park', 51.53, -0.154],
] as const

// Matches the equirectangular coordinates of the local Natural Earth extract.
function project({ lat, lon }: Position): Point {
  return { x: (lon + 12) * 600, y: (62 - lat) * 1000 }
}

function fit(points: Position[], zoom: number, shift: Point) {
  const projected = points.map(project)
  const xs = projected.map(({ x }) => x)
  const ys = projected.map(({ y }) => y)
  const dx = Math.max(...xs) - Math.min(...xs)
  const dy = Math.max(...ys) - Math.min(...ys)
  const scale = Math.min((width - 220) / (dx || 1), (height - 148) / (dy || 1)) * zoom
  const left = width / 2 - (Math.min(...xs) + dx / 2) * scale + shift.x
  const top = height / 2 - (Math.min(...ys) + dy / 2) * scale + shift.y
  function locate(position: Position) {
    const { x, y } = project(position)
    return { x: Math.round(x * scale + left), y: Math.round(y * scale + top) }
  }
  function line(points: Position[]) {
    return points.map((point) => {
      const { x, y } = locate(point)
      return `${x},${y}`
    }).join(' ')
  }
  const kmPerPixel = 0.1112 / scale
  const km = [200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05].find(
    (value) => value / kmPerPixel <= 100,
  ) ?? 0.02
  return {
    locate, line, left, top, scale, length: Math.round(km / kmPerPixel),
    scaleLabel: km >= 1 ? km + ' km' : Math.round(km * 1000) + ' m',
  }
}

export function buildChart(key: StoryKey, entry: Entry, novel: boolean, zoom = 1, shift = { x: 0, y: 0 }) {
  const { book, entries } = stories[key]
  const paths = entry.paths.map((id) => segment(book, id))
  const lines = paths.map((path) => positions(book, path))
  const houses: Mark[] = entries.flatMap(({ id, estate }) => {
    if (!estate) return []
    return [novel ? waypoint(book, id) : { ...estate, id }]
  })
  const sites = key === 'filming' ? houses.map((house) => house.position) : lines.flat()
  const view = fit(sites, zoom, shift)
  const labels: Label[] = []
  const taken: Frame[] = [
    { left: width - 87, right: width, top: 0, bottom: 98 },
    { left: width - 98, right: width, top: 135, bottom: 375 },
    { left: 0, top: height - 62, right: 150, bottom: height },
  ]

  // Offset labels in screen space so nearby houses remain distinct at country scale.
  function label(mark: Mark, active = false, pin?: string, landmark = false) {
    const { x, y } = view.locate(mark.position)
    if (x < 6 || x > width - 6 || y < 6 || y > height - 6) return
    const strong = active || Boolean(pin)
    const size = mark.name.length * (strong ? 9.2 : 7.6) + 14
    const london = entry.id === 'first-year' && mark.id === 'kings-cross'
    const home = entry.id === 'first-year' && mark.id === 'privet-drive'
    const preferRight = london || home || x < width / 2
    const offsets = strong || landmark ? [0, -42, 42, -84, 84, -126, 126] : [0, 23, -23]
    for (const offset of london ? [-28, -84, 0] : offsets) {
      for (const right of [preferRight, !preferRight]) {
        const tx = x + (right ? 1 : -1) * (strong || landmark ? 26 : 10)
        const ty = y + offset
        const box = { left: right ? tx - 8 : tx - size, right: right ? tx + size : tx + 8, top: ty - 17, bottom: ty + 17 }
        if (box.left < 9 || box.right > width - 9 || box.top < 9 || box.bottom > height - 9) continue
        if (taken.some((r) => r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top)) continue
        if (!strong && !landmark && labels.some((l) => Math.hypot(l.x - x, l.y - y) < 28)) return
        taken.push(box)
        labels.push({ x, y, text: mark.name, tx, ty, active, anchor: right ? 'start' : 'end', key: pin })
        return
      }
    }
  }

  const first = paths[0]
  const last = paths.at(-1)
  if (key === 'filming') {
    for (const house of houses) label(house, house.id === entry.id, house.id)
  } else if (first && last) {
    if (entry.id === 'first-year') {
      for (const [id, target] of [
        ['hogwarts', 'hogwarts'], ['kings-cross', 'hogwarts-express'], ['privet-drive', 'privet-drive'],
        ['cokeworth', 'privet-drive'], ['hut-on-the-rock', 'privet-drive'],
      ]) label(waypoint(book, id), true, target)
    } else {
      label(waypoint(book, first.start.waypointId), true)
      label(waypoint(book, last.end.waypointId), true)
    }
    if (entry.id === 'longbourn-pemberley') {
      const names = ['Oxford', 'Blenheim', 'Warwick', 'Kenilworth', 'Birmingham']
      first.points?.forEach((position, i) => label({ id: names[i], name: names[i], position }, false, undefined, true))
    }
    if (entry.id === 'longbourn-netherfield') label(waypoint(book, 'meryton'))
    if (entry.id === 'privet-drive') label(waypoint(book, 'cokeworth'))
    if (entry.id === 'longbourn-rosings') label(waypoint(book, 'london-gardiner-house'))
    if (paths.some((p) => p.id === 'station-lake') && entry.id !== 'first-year') {
      label(waypoint(book, 'black-lake-landing'))
    }
  }
  const stopCount = labels.length
  for (const [name, lat, lon] of towns) {
    if (labels.length - stopCount >= 8) break
    label({ id: name, name, position: { lat, lon } })
  }
  return {
    ...view, labels, stopCount, lines: paths.map((path, i) => ({
      id: path.id, medium: path.medium, points: view.line(lines[i]),
    })),
  }
}
