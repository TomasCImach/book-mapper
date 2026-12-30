import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMapEngagement } from './mapEngagement'

describe('map exploration funnel', () => {
  const chart = { isConnected: true } as Element
  const visibility = { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() }
  let intersect: (ratio: number) => void
  const send = vi.fn()
  const names = () => send.mock.calls.map(([name]) => name)

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    visibility.visibilityState = 'visible'
    vi.stubGlobal('document', visibility)
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = (ratio) => callback([{ isIntersecting: ratio > 0, intersectionRatio: ratio } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver)
      }
      observe() {}
      disconnect() {}
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('requires a whole second at half exposure in a foreground tab, without counting a passive view', () => {
    const map = createMapEngagement(send)
    map.open({ book_id: 'genesis-joseph' })
    map.open({})
    map.watch(chart, 'local')
    intersect(0.49)
    vi.advanceTimersByTime(2000)
    intersect(0.8)
    vi.advanceTimersByTime(800)
    visibility.visibilityState = 'hidden'
    const onChange = visibility.addEventListener.mock.calls[0][1]
    onChange()
    vi.advanceTimersByTime(1000)
    visibility.visibilityState = 'visible'
    onChange()
    vi.advanceTimersByTime(950)
    intersect(0)
    vi.advanceTimersByTime(1000)
    expect(names()).toEqual(['map_viewed', 'map_ready'])
    intersect(0.5)
    vi.advanceTimersByTime(31000)
    expect(names()).toEqual(['map_viewed', 'map_ready', 'map_visible'])
    expect(send).toHaveBeenLastCalledWith('map_visible', expect.objectContaining({ method: 'local', book_id: 'genesis-joseph' }))
  })

  it('retains an early shortcut through chart replacement and counts only one first action', () => {
    const map = createMapEngagement(send)
    map.open({ book_id: 'pride-and-prejudice' })
    const stop = map.watch(chart, 'guide')
    intersect(1)
    map.interact('guide_action')
    stop()
    vi.advanceTimersByTime(1001)
    expect(names()).toEqual(['map_viewed', 'map_ready'])
    map.watch(chart, 'guide')
    intersect(1)
    vi.advanceTimersByTime(1000)
    map.interact('guide_entry')
    expect(names()).toEqual(['map_viewed', 'map_ready', 'map_visible', 'map_first_interaction'])
    expect(send).toHaveBeenLastCalledWith('map_first_interaction', expect.objectContaining({ method: 'guide_action' }))
  })

  it('limits each manual gesture to one event per opening, even across repeated frames', () => {
    const map = createMapEngagement(send)
    map.open({})
    map.watch(chart, 'globe')
    intersect(1)
    vi.advanceTimersByTime(1100)
    for (let frame = 0; frame < 25; frame++) {
      map.gesture('zoom', 'wheel')
      map.gesture('rotate', 'button')
      map.gesture('pan', 'drag')
    }
    expect(names()).toEqual(['map_viewed', 'map_ready', 'map_visible', 'map_zoomed',
      'map_first_interaction', 'map_rotated', 'map_panned'])
  })

  it('reports bounded failure codes and never counts a failed render as a visible map', () => {
    const map = createMapEngagement(send)
    map.open({})
    map.interact('playback')
    map.fail('webgl')
    map.fail('webgl')
    vi.advanceTimersByTime(31000)
    expect(names()).toEqual(['map_viewed', 'map_load_error', 'map_load_error'])
    expect(send.mock.calls.map(([, params]) => params.method)).toEqual([undefined, 'webgl', 'timeout'])
  })
})
