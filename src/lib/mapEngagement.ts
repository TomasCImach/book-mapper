import { trackEvent, type AnalyticsPayload } from './analytics'

type Gesture = 'zoom' | 'pan' | 'rotate'
type Failure = 'module' | 'render' | 'map_style' | 'map_source' | 'webgl' | 'timeout'

// A map page is one opening. Switching layers, chapters or books does not restart the funnel.
export function createMapEngagement(send = trackEvent) {
  let opened = false
  let ready = false
  let visible = false
  let engaged = false
  let first: string | undefined
  let context: AnalyticsPayload = {}
  const gestures = new Set<Gesture>()
  const errors = new Set<Failure>()
  let loadTimer: ReturnType<typeof setTimeout> | undefined
  let exposure: ReturnType<typeof setTimeout> | undefined
  let detach = () => {}

  function emit(name: string, method: string) {
    send(name, { ...context, method })
  }

  function fail(reason: Failure) {
    if (errors.has(reason)) return
    errors.add(reason)
    emit('map_load_error', reason)
  }

  function open(properties: AnalyticsPayload) {
    if (opened) return
    opened = true
    context = { book_id: properties.book_id, route_kind: properties.route_kind }
    send('map_viewed', properties)
    loadTimer = setTimeout(() => fail('timeout'), 30000)
  }

  function flush() {
    if (!visible || engaged || !first) return
    engaged = true
    emit('map_first_interaction', first)
  }

  function interact(method: string) {
    first ??= method
    flush()
  }

  function gesture(type: Gesture, method: string) {
    if (gestures.has(type)) return
    gestures.add(type)
    emit(({ zoom: 'map_zoomed', pan: 'map_panned', rotate: 'map_rotated' })[type], method)
    interact(type)
  }

  function watch(element: Element, renderer: 'guide' | 'local' | 'globe') {
    if (visible) return () => {}
    detach()
    if (!ready) {
      clearTimeout(loadTimer)
      ready = true
      emit('map_ready', renderer)
    }
    let inView = false
    let active = true
    function check() {
      clearTimeout(exposure)
      if (active && inView && document.visibilityState === 'visible') {
        exposure = setTimeout(() => {
          if (!active || !inView || document.visibilityState !== 'visible' || !element.isConnected) return
          visible = true
          cleanup()
          emit('map_visible', renderer)
          flush()
        }, 1000)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!active) return
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5
      check()
    }, { threshold: [0.5] })
    function cleanup() {
      if (!active) return
      active = false
      observer.disconnect()
      document.removeEventListener('visibilitychange', check)
      clearTimeout(exposure)
    }
    detach = cleanup
    document.addEventListener('visibilitychange', check)
    observer.observe(element)
    return cleanup
  }

  return { open, watch, interact, gesture, fail }
}

export const mapEngagement = createMapEngagement()
