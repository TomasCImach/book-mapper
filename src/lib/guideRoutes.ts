import guidePaths from '../data/guidePaths.json'

export type GuideKey = keyof typeof guidePaths
export type StoryKey = Exclude<GuideKey, 'trending'>
export const guideKeys = Object.keys(guidePaths) as GuideKey[]
export const potterId = guidePaths.potter.split('/')[2]
export const austenId = guidePaths.austen.split('/')[2]

export function getGuideKey(pathname: string) {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`
  return guideKeys.find((key) => guidePaths[key] === path)
}

export function guidesForBook(id: string) {
  if (id === potterId) return [
    { href: guidePaths.potter, label: 'Book map' },
    { href: guidePaths.express, label: 'Hogwarts Express' },
    { href: guidePaths.hbo, label: 'HBO locations' },
  ]
  if (id === austenId) return [
    { href: guidePaths.austen, label: 'Distances' },
    { href: guidePaths.filming, label: 'Filming locations' },
  ]
  return []
}
