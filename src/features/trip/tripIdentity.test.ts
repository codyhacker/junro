import { describe, it, expect } from 'vitest'
import { cloneTripWithNewId } from './tripIdentity'
import { DEFAULT_PREFS } from '../../shared/types/trip'
import type { Trip } from '../../shared/types/trip'
import { TRIP_SCHEMA_VERSION } from './storage'

const TRIP: Trip = {
  id: 'old-trip-id',
  schemaVersion: TRIP_SCHEMA_VERSION,
  name: 'Paris 2026',
  destination: { name: 'Paris', center: [2.35, 48.86] },
  startDate: '2026-05-01',
  endDate: '2026-05-02',
  lodgings: [
    { id: 'l1', name: 'Hotel', coord: [2.3, 48.85], checkIn: '2026-05-01', checkOut: '2026-05-02' },
  ],
  places: [
    {
      id: 'p1',
      name: 'Cafe',
      coord: [2.35, 48.86],
      category: 'cafe',
      dwellMin: 45,
      priority: 'nice',
      source: 'user',
    },
  ],
  days: [
    { id: 'd1', date: '2026-05-01', lodgingId: 'l1', stopIds: ['p1'], locked: false },
    { id: 'd2', date: '2026-05-02', lodgingId: null, stopIds: [], locked: false },
  ],
  prefs: DEFAULT_PREFS,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

describe('cloneTripWithNewId', () => {
  it('mints a different UUIDv7 id', () => {
    const next = cloneTripWithNewId(TRIP)
    expect(next.id).not.toBe(TRIP.id)
    expect(next.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/)
  })

  it('honours injected id and now', () => {
    const next = cloneTripWithNewId(TRIP, { id: 'fixed', now: '2026-12-13T00:00:00.000Z' })
    expect(next.id).toBe('fixed')
    expect(next.updatedAt).toBe('2026-12-13T00:00:00.000Z')
  })

  it('keeps place/day/lodging ids, stopIds, createdAt, schemaVersion, name', () => {
    const next = cloneTripWithNewId(TRIP)
    expect(next.places).toEqual(TRIP.places)
    expect(next.days).toEqual(TRIP.days)
    expect(next.lodgings).toEqual(TRIP.lodgings)
    expect(next.days.map((d) => d.stopIds)).toEqual([['p1'], []])
    expect(next.createdAt).toBe(TRIP.createdAt)
    expect(next.schemaVersion).toBe(TRIP.schemaVersion)
    expect(next.name).toBe(TRIP.name)
  })

  it('bumps updatedAt by default', () => {
    expect(cloneTripWithNewId(TRIP).updatedAt).not.toBe(TRIP.updatedAt)
  })

  it('does not mutate the input', () => {
    const snapshot = structuredClone(TRIP)
    cloneTripWithNewId(TRIP, { id: 'x', now: 'y' })
    expect(TRIP).toEqual(snapshot)
  })
})
