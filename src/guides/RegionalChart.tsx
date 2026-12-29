import { useId } from 'react'
import type { StoryKey } from '../lib/guideRoutes'
import base from './britain.json'
import { buildChart, height, width } from './chart'
import { stories, type Entry } from './guideData'

type ChartProps = {
  page: StoryKey
  entry: Entry
  novel?: boolean
  zoom?: number
  shift?: { x: number; y: number }
  onSelect?: (id: string) => void
}

export function RegionalChart({ page, entry, novel = false, zoom, shift, onSelect }: ChartProps) {
  const view = buildChart(page, entry, novel, zoom, shift)
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const isPotter = page !== 'filming' && page !== 'austen'
  const isLake = entry.id === 'arrival' || entry.id === 'hogwarts'
  const ink = isPotter ? '#a53623' : '#076654'
  const paper = '#f5ebd2'
  const sea = '#b9d3d3'
  const title = page === 'hbo'
    ? (novel ? 'Harry Potter story settings' : 'Harry Potter HBO filming locations')
    : entry.site ? stories[page].title
    : page === 'filming'
    ? `${novel ? 'Fictional estates' : 'Netflix locations'} in England`
    : `${entry.label} · illustrated route`
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`}
      aria-label={title} role={onSelect && view.labels.some((pin) => pin.key) ? 'group' : 'img'}
      style={{ display: 'block', width: '100%', background: sea, fontFamily: 'Arial, sans-serif' }}
    >
      <title>{title}</title>
      <desc>{view.labels.slice(0, view.stopCount).map((pin) => pin.text).join(', ')}. Land and water from Natural Earth.</desc>
      <defs>
        <pattern id={id + 'grid'} width="58" height="51" patternUnits="userSpaceOnUse">
          <path d="M0 51V0H58" stroke="#435e51" strokeOpacity=".13" fill="none" />
          <path d="M0 4V0H4M54 0H58V4M0 47V51H4M54 51H58V47" stroke="#435e51" strokeOpacity=".22" fill="none" />
        </pattern>
        <pattern id={id + 'wave'} width="16" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 4Q4 2 8 4T16 4" fill="none" stroke="#6498a3" strokeOpacity=".26" strokeWidth=".8" />
        </pattern>
        <marker id={id + 'point'} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0 0L10 5 0 10 2 5Z" fill={ink} />
        </marker>
      </defs>
      <rect width={width} height={height} fill={sea} />
      <rect width={width} height={height} fill={`url(#${id}wave)`} />
      <g transform={`translate(${view.left} ${view.top}) scale(${view.scale})`}>
        <path d={base.land} vectorEffect="non-scaling-stroke" stroke="#658685" strokeWidth="4" strokeOpacity=".21" fill="none" />
        <path d={base.land} vectorEffect="non-scaling-stroke" fill={paper} stroke="#678683" strokeWidth="1.1" strokeLinejoin="round" />
        <path d={base.regions} vectorEffect="non-scaling-stroke" stroke="#bea880" strokeOpacity=".55" strokeWidth=".75" fill="none" />
        <path d={base.rivers} vectorEffect="non-scaling-stroke" stroke="#88b4bd" strokeWidth="1.3" fill="none" />
        {isLake && (
          <path d="M4500 5305 Q4582 5294 4631 5309 C4649 5314 4642 5321 4618 5323 Q4570 5328 4500 5320Z" fill={sea} stroke="#729b9a" vectorEffect="non-scaling-stroke" />
        )}
      </g>
      <rect width={width} height={height} fill={`url(#${id}grid)`} />
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        {view.lines.map(({ id: pathId, points, medium }) => {
          const rail = medium === 'express'
          const color = medium === 'boat' ? '#186186' : ink
          if (entry.id === 'first-year' && pathId === 'hogwarts-express-return') return null
          return (
            <g key={pathId}>
              <polyline points={points} stroke="#fff8e5" strokeWidth={rail ? 9 : 7} />
              <polyline points={points} stroke={color} strokeWidth={rail ? 5.5 : 4}
                strokeDasharray={medium === 'boat' || medium === 'foot' ? '4 6' : undefined}
                markerEnd={entry.id === 'first-year' || medium === 'boat' ? undefined : `url(#${id}point)`} />
              {rail && <polyline points={points} stroke="#fff1d4" strokeWidth="1.65" strokeLinecap="butt" strokeDasharray="2.5 5" />}
            </g>
          )
        })}
      </g>
      {[...view.labels].reverse().map(({ x, y, tx, ty, text, anchor, active, key }, index) => {
        const prominent = active || Boolean(key)
        const spot = view.labels.length - 1 - index < view.stopCount
        const back = active ? ink : '#263c3f'
        const clickable = key && onSelect
        const name = (
          <text x={tx} y={ty + 5.2} textAnchor={anchor}
            fill={prominent ? back : spot ? '#26332f' : '#515f5f'} fontSize={prominent ? 17 : spot ? 14 : 13}
            stroke={paper} strokeWidth={prominent ? 5 : 3.5} strokeLinejoin="round" paintOrder="stroke"
            fontWeight={prominent ? 'bold' : 'normal'}>{text}</text>
        )
        const textWidth = text.length * 9.2
        return (
          <g key={text}>
            <g aria-hidden="true" cursor={clickable ? 'pointer' : undefined}
              onClick={clickable ? () => onSelect(key) : undefined}>
              {(prominent || (spot && ty !== y)) && <path d={`M${x} ${y}L${tx + (anchor === 'end' ? 5 : -5)} ${ty}`} stroke={back} strokeWidth="1.4" />}
              {active && <circle cx={x} cy={y} r="12" fill={ink} opacity=".16" />}
              <circle cx={x} cy={y} r={prominent ? 6 : spot ? 3.9 : 2.4}
                fill={prominent ? back : spot ? ink : '#5d6a68'} stroke={paper} strokeWidth={prominent ? 2 : 1} />
              {clickable && <circle cx={x} cy={y} r="10" fill="transparent" />}
            </g>
            {clickable ? (
              <a href={'#' + key} aria-label={`Show ${text}`}
                onClick={(event) => { event.preventDefault(); onSelect(key) }}>
                <rect x={tx - 6 - (anchor === 'end' ? textWidth : 0)} y={ty - 17}
                  width={textWidth + 12} height="34" fill="transparent" />
                {name}
              </a>
            ) : name}
          </g>
        )
      })}
      <g transform="translate(536 58)" fill="#293e3d" textAnchor="middle">
        <circle r="19" stroke="#3e5653" fill={paper} fillOpacity=".5" strokeWidth=".8" />
        <path d="M0 -26L7 0 0 25 -7 0ZM-20 0L0 -4 20 0 0 4Z" />
        <path d="M0 -24L6 0H0V23L-6 0H0Z" fill={paper} />
        <text y="-30" fontFamily="Georgia, serif" fontSize="15" fontWeight="bold">N</text>
      </g>
      <g transform="translate(26 480)" stroke="#243a37" fill="#243a37">
        <path d={`M0 -7V0H${view.length}V-7M${view.length / 2} 0v-5`} fill="none" strokeWidth="1.7" />
        <text y="-13" fontSize="13" letterSpacing=".6" paintOrder="stroke" strokeWidth="3" stroke={paper}>{view.scaleLabel}</text>
      </g>
      <rect x="6" y="6" width={width - 12} height={height - 12} fill="none" stroke="#3a5043" opacity=".26" pointerEvents="none" />
    </svg>
  )
}
