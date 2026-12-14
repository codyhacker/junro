import { describe, it, expect } from 'vitest'
import reducer, { tripAdopted, tripAdoptFailed, tripAdoptRequested } from './syncSlice'
import { tripRekeyed } from './tripSlice'
import { TRIP_SCHEMA_VERSION } from './storage'
import { DEFAULT_PREFS, type Trip } from '../../shared/types/trip'

const trip = (id: string): Trip => ({
  id,
  schemaVersion: TRIP_SCHEMA_VERSION,
  name: 'T',
  destination: { name: 'Paris', center: [2.35, 48.85] },
  lodgings: [],
  places: [],
  days: [],
  prefs: DEFAULT_PREFS,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
})

describe('syncSlice', () => {
  it('tripAdoptFailed with a code sets errorCode; tripAdoptRequested clears it', () => {
    let s = reducer(
      undefined,
      tripAdoptFailed({ tripId: 'a', error: 'x', code: 'id-owned-elsewhere' }),
    )
    expect(s.byTripId.a.status).toBe('error')
    expect(s.byTripId.a.errorCode).toBe('id-owned-elsewhere')
    s = reducer(s, tripAdoptRequested({ tripId: 'a' }))
    expect(s.byTripId.a.errorCode).toBeUndefined()
    s = reducer(s, tripAdoptFailed({ tripId: 'a', error: 'y' }))
    expect(s.byTripId.a.errorCode).toBeUndefined()
  })

  it('tripRekeyed drops an unadopted entry', () => {
    let s = reducer(undefined, tripAdoptFailed({ tripId: 'old', error: 'x' }))
    s = reducer(s, tripRekeyed({ fromId: 'old', trip: trip('new') }))
    expect(s.byTripId.old).toBeUndefined()
  })

  it('tripRekeyed keeps an adopted entry', () => {
    let s = reducer(undefined, tripAdopted({ tripId: 'old', revision: 4 }))
    s = reducer(s, tripRekeyed({ fromId: 'old', trip: trip('new') }))
    expect(s.byTripId.old.remoteRevision).toBe(4)
  })
})
