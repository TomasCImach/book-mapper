import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Maximize, Minus, Plus } from 'lucide-react'
import type { StoryKey } from '../lib/guideRoutes'
import { mapEngagement } from '../lib/mapEngagement'
import { trackEvent } from '../lib/analytics'
import { stories, type Entry } from './guideData'
import { RegionalChart } from './RegionalChart'
import { width } from './chart'

type GuideMapProps = {
  page: StoryKey
  entry: Entry
  select: (id: string) => void
  novel: boolean
  setNovel: (value: boolean) => void
}

const origin = { x: 0, y: 0 }

export function GuideMap({ page, entry, select, novel, setNovel }: GuideMapProps) {
  const entries = stories[page].entries
  const index = entries.indexOf(entry)
  const [zoom, setZoom] = useState(1)
  const [shift, setShift] = useState(origin)
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null)
  const moved = useRef(false)

  function changeZoom(value: number, method = 'guide_zoom') {
    if (value !== zoom && method !== 'layer') mapEngagement.gesture('zoom', method)
    setZoom(value)
    setShift(value === 1 ? origin : { x: shift.x * value / zoom, y: shift.y * value / zoom })
  }

  function move(x: number, y: number) {
    const bound = (value: number) => Math.min(220 * zoom, Math.max(-220 * zoom, value))
    const next = { x: bound(x), y: bound(y) }
    if ((!drag.current || moved.current) && (next.x !== shift.x || next.y !== shift.y)) {
      mapEngagement.gesture('pan', drag.current ? 'guide_drag' : 'guide_keyboard')
    }
    setShift(next)
  }

  function showNovel(value: boolean) {
    if (novel === value) return
    setNovel(value)
    changeZoom(1, 'layer')
    mapEngagement.interact('guide_layer')
    trackEvent('map_layer_selected', { guide: page, layer: value ? 'novel' : 'filming' })
  }

  const site = entry.site
  const title = site ? (novel && site.setting ? site.setting.name : site.name)
    : entry.estate && !novel ? entry.estate.name : entry.label
  let legend = entry.id === 'first-year' ? 'Story overview' : 'Illustrative route'
  if (entry.rail) legend = 'Railway · approximate'
  if (entry.estate) legend = novel ? 'Approximate settings' : 'Real filming locations'
  if (site) {
    legend = site.fictional ? 'Fictional · approximate' : entry.detail + ' · filming area'
    if (novel) legend = 'Book settings · approximate'
  }
  return (
    <figure className="guide-figure">
      {page === 'express' && (
        <div className="guide-switch" role="group" aria-label="Compare train routes">
          <button type="button" aria-pressed={!entry.rail} onClick={() => select('rail-route')}>Book route</button>
          <button type="button" aria-pressed={Boolean(entry.rail)} onClick={() => select('scotland')}>Real train · Scotland</button>
        </div>
      )}
      {(entry.estate || site?.setting) && (
        <div className="guide-switch" role="group" aria-label="Compare settings">
          <button type="button" aria-pressed={!novel} onClick={() => showNovel(false)}>{site ? 'HBO 2026' : 'Netflix 2026'}</button>
          <button type="button" aria-pressed={novel} onClick={() => showNovel(true)}>{site ? 'Book settings' : 'Austen’s novel'}</button>
        </div>
      )}
      <div className="guide-chart" data-zoomed={zoom > 1}
        tabIndex={zoom > 1 ? 0 : undefined}
        role="group" aria-label="Map. Zoom in to pan by dragging or using the arrow keys."
        onKeyDown={(event) => {
          if (zoom === 1) return
          const delta = { ArrowLeft: [35, 0], ArrowRight: [-35, 0], ArrowUp: [0, 35], ArrowDown: [0, -35] }[event.key]
          if (!delta) return
          event.preventDefault()
          move(shift.x + delta[0], shift.y + delta[1])
        }}
        onPointerDown={(event) => {
          moved.current = false
          if (zoom === 1 || event.button !== 0 || (event.target as Element).closest('button, a')) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { x: event.clientX, y: event.clientY, startX: shift.x, startY: shift.y }
        }}
        onPointerMove={(event) => {
          const start = drag.current
          if (!start) return
          const ratio = width / event.currentTarget.clientWidth
          const dx = event.clientX - start.x
          const dy = event.clientY - start.y
          if (Math.hypot(dx, dy) > 4) moved.current = true
          move(start.startX + dx * ratio, start.startY + dy * ratio)
        }}
        onLostPointerCapture={() => { drag.current = null }}
        onClickCapture={(event) => {
          if (moved.current && event.detail > 0) {
            event.preventDefault()
            event.stopPropagation()
            moved.current = false
          }
        }}
      >
        <RegionalChart page={page} entry={entry} novel={novel} zoom={zoom} shift={shift} onSelect={select} />
        <div className="guide-zoom" role="group" aria-label="Zoom controls" data-requires-js="">
          <button aria-label="Zoom in" disabled={zoom >= 4} onClick={() => changeZoom(zoom * 2)}><Plus size={17} /></button>
          <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => changeZoom(zoom / 2)}><Minus size={17} /></button>
          <button aria-label="Fit map" disabled={zoom === 1} onClick={() => changeZoom(1, 'guide_fit')}><Maximize size={16} /></button>
        </div>
      </div>
      <figcaption>
        <button aria-label="Previous map" onClick={() => select(entries[(index + entries.length - 1) % entries.length].id)}><ArrowLeft size={18} /></button>
        <span aria-live="polite">{title}<small>{legend} · {index + 1} of {entries.length}</small></span>
        <button aria-label="Next map" onClick={() => select(entries[(index + 1) % entries.length].id)}><ArrowRight size={18} /></button>
      </figcaption>
    </figure>
  )
}
