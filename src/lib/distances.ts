import type { Position } from '../data/journey'

export const EARTH_RADIUS_KM = 6371
export const KM_PER_MILE = 1.609344
export const KM_PER_LEAGUE = 4.828032

export function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

export function toDegrees(radians: number) {
  return (radians * 180) / Math.PI
}

export function haversineDistanceKm(a: Position, b: Position) {
  const lat1 = toRadians(a.lat)
  const lat2 = toRadians(b.lat)
  const deltaLat = toRadians(b.lat - a.lat)
  const deltaLon = toRadians(b.lon - a.lon)

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function pathLengthKm(positions: Position[]) {
  return positions.reduce((sum, position, index) =>
    index === 0 ? sum : sum + haversineDistanceKm(positions[index - 1], position), 0)
}
