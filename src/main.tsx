import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import './guides/guides.css'
import { mapEngagement } from './lib/mapEngagement'
import { getGuideKey } from './lib/guideRoutes'
import { initializeAdsenseAutoAds } from './lib/adsense'
import {
  initializeAnalytics,
  initializeLinkTracking,
  trackPageContext,
} from './lib/analytics'
import { classifyPageRoute, isMapCapableRoute } from './lib/pageRoutes'

initializeAdsenseAutoAds()
initializeAnalytics()
initializeLinkTracking()

const appRoot = document.getElementById('app-root')
const pageRoute = classifyPageRoute(window.location.pathname)
const guide = getGuideKey(window.location.pathname)
const queryMap = (pageRoute.kind === 'book' || pageRoute.kind === 'location') && new URLSearchParams(window.location.search).has('book')

trackPageContext(pageRoute)

function reportMapError(error: unknown) {
  mapEngagement.fail('render')
  console.error(error)
}

function reportLoadError(error: unknown) {
  mapEngagement.fail('module')
  console.error(error)
}

const rootOptions = { onUncaughtError: reportMapError }

// The curated page only contains links. Its generated HTML needs no map runtime.
const staticTrending = guide === 'trending' && appRoot?.hasChildNodes()
if (appRoot && guide && !queryMap && !staticTrending) {
  void import('./guides/GuidePage').then(({ GuidePage }) => {
    const content = <GuidePage page={guide} />
    if (appRoot.hasChildNodes()) hydrateRoot(appRoot, content, rootOptions)
    else createRoot(appRoot, rootOptions).render(content)
  }).catch(reportLoadError)
} else if (appRoot && isMapCapableRoute(pageRoute)) {
  void import('./App').then(({ default: App }) => {
    createRoot(appRoot, rootOptions).render(<StrictMode><App /></StrictMode>)
  }).catch(reportLoadError)
}
