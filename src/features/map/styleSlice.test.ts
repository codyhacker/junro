import { describe, it, expect } from 'vitest'
import styleReducer, { setBasemap, setUiMode, toggleUiMode } from './styleSlice'

describe('mapStyle slice', () => {
  it('defaults to the standard basemap', () => {
    expect(styleReducer(undefined, { type: 'init' }).basemap).toBe('standard')
  })

  it('setBasemap sets the basemap and leaves uiMode untouched', () => {
    const next = styleReducer({ uiMode: 'dark', basemap: 'standard' }, setBasemap('satellite'))
    expect(next).toEqual({ uiMode: 'dark', basemap: 'satellite' })
  })

  it('uiMode changes leave the basemap untouched', () => {
    const start = { uiMode: 'light' as const, basemap: 'satellite' as const }
    expect(styleReducer(start, toggleUiMode()).basemap).toBe('satellite')
    expect(styleReducer(start, setUiMode('dark')).basemap).toBe('satellite')
  })
})
