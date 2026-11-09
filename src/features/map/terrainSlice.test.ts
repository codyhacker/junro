import { describe, it, expect } from 'vitest'
import terrainReducer, { setTerrainEnabled, setTerrainExaggeration } from './terrainSlice'

describe('terrain slice', () => {
  it('defaults to terrain off', () => {
    expect(terrainReducer(undefined, { type: 'init' }).terrainEnabled).toBe(false)
  })

  it('setTerrainEnabled sets the flag and leaves exaggeration untouched', () => {
    const next = terrainReducer(
      { terrainExaggeration: 1.5, terrainEnabled: false },
      setTerrainEnabled(true),
    )
    expect(next).toEqual({ terrainExaggeration: 1.5, terrainEnabled: true })
  })

  it('setTerrainExaggeration leaves terrainEnabled untouched', () => {
    const next = terrainReducer(
      { terrainExaggeration: 1.5, terrainEnabled: true },
      setTerrainExaggeration(2),
    )
    expect(next).toEqual({ terrainExaggeration: 2, terrainEnabled: true })
  })
})
