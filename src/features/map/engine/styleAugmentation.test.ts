import { describe, it, expect } from 'vitest'
import { terrainSpecFor } from './styleAugmentation'

describe('terrainSpecFor', () => {
  it('returns the spec when enabled with positive exaggeration', () => {
    expect(terrainSpecFor(true, 1.5)).toEqual({ source: 'mapbox-dem', exaggeration: 1.5 })
  })
  it('returns undefined when disabled', () => {
    expect(terrainSpecFor(false, 1.5)).toBeUndefined()
  })
  it('returns undefined when enabled with zero exaggeration', () => {
    expect(terrainSpecFor(true, 0)).toBeUndefined()
  })
})
