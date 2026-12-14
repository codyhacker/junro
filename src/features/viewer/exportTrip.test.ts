import { describe, it, expect } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import { parseTripJson, importTripJson } from './exportTrip'
import tripReducer from '../trip/tripSlice'
import cameraReducer from '../map/cameraSlice'
import type { AppStore } from '../../app/store'
import { TRIP_SCHEMA_VERSION } from '../trip/storage'
import { DEFAULT_PREFS, type Trip } from '../../shared/types/trip'

const trip: Trip = {
  id: 'abc',
  schemaVersion: TRIP_SCHEMA_VERSION,
  name: 'Test',
  destination: { name: 'Paris', center: [2.35, 48.85] },
  lodgings: [],
  places: [],
  days: [],
  prefs: DEFAULT_PREFS,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
}

describe('parseTripJson', () => {
  it('round-trips a valid trip', () => {
    const parsed = parseTripJson(JSON.stringify(trip))
    expect(parsed?.id).toBe('abc')
    expect(parsed?.destination.name).toBe('Paris')
  })

  it('rejects a non-trip object (missing structure)', () => {
    expect(parseTripJson('{"not":"a trip"}')).toBeNull()
  })

  it('rejects malformed JSON', () => {
    expect(parseTripJson('{{{')).toBeNull()
  })
})

describe('importTripJson', () => {
  const makeStore = () => configureStore({ reducer: { trip: tripReducer, camera: cameraReducer } })
  const activeOf = (store: ReturnType<typeof makeStore>) => store.getState().trip.active

  it('imports as a new trip: fresh id, same content, original id untouched', () => {
    const store = makeStore()
    const text = JSON.stringify(trip)
    expect(importTripJson(store as unknown as AppStore, text)).toBe(true)
    const active = activeOf(store)!
    expect(active.id).not.toBe('abc')
    expect(active.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/)
    expect(active.name).toBe(trip.name)
    expect(active.destination).toEqual(trip.destination)
    expect(active.places).toEqual(trip.places)
    expect(active.days).toEqual(trip.days)
    expect(JSON.parse(text).id).toBe('abc')
  })

  it('importing the same JSON twice yields two distinct trips', () => {
    const store = makeStore()
    const text = JSON.stringify(trip)
    importTripJson(store as unknown as AppStore, text)
    const first = activeOf(store)!.id
    importTripJson(store as unknown as AppStore, text)
    expect(activeOf(store)!.id).not.toBe(first)
  })

  it('returns false and loads nothing for invalid JSON', () => {
    const store = makeStore()
    const before = activeOf(store)
    expect(importTripJson(store as unknown as AppStore, '{{{')).toBe(false)
    expect(activeOf(store)).toBe(before)
  })
})
