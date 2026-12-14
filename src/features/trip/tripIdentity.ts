import type { Trip } from '../../shared/types/trip'
import { uuidv7 } from '../../shared/lib/uuidv7'

// Re-identify a trip: fresh top-level id, updatedAt bumped. Trip ids are server
// primary keys across all accounts, so an imported/foreign doc must never keep
// its original id. Place/day/lodging ids are doc-scoped and deliberately kept.
// Pure: returns a new object, never mutates `trip`.
export function cloneTripWithNewId(trip: Trip, opts: { id?: string; now?: string } = {}): Trip {
  return {
    ...trip,
    id: opts.id ?? uuidv7(),
    updatedAt: opts.now ?? new Date().toISOString(),
  }
}
