import paths from './guidePaths.json'

// Curated edition. Keep the notice dated and link each release to its primary source.
export const trending = {
  edition: '2026-12-29',
  features: [
    {
      page: 'potter', title: 'Harry Potter', label: 'HBO · 25 December 2026',
      copy: 'Where did HBO film the first two episodes? Find Godric’s Hollow in Devon and a lighthouse off Brittany, then compare the locations with the book.',
      href: paths.potter, secondary: 'Hogwarts Express', secondaryHref: paths.express,
      filmingHref: paths.hbo, source: 'schedule',
    },
    {
      page: 'austen', title: 'Pride and Prejudice', label: 'Netflix · 3 December 2026',
      copy: 'How far is Pemberley from Longbourn? Trace Elizabeth’s tour and compare Austen’s fictional estates with the four houses on screen.',
      href: paths.austen, secondary: 'Filming locations', secondaryHref: paths.filming,
      source: 'netflix',
    },
  ],
  readers: [
    {
      href: '/titles/around-the-world-in-eighty-days/', title: 'Around the World in Eighty Days',
      author: 'Jules Verne', copy: 'Leave London by train and follow the race across oceans and continents.',
    },
    {
      href: '/titles/the-count-of-monte-cristo/', title: 'The Count of Monte Cristo',
      author: 'Alexandre Dumas and Auguste Maquet', copy: 'Find the island prison off Marseille, then follow the trail to Rome and Paris.',
    },
  ],
} as const
