import { useEffect, useRef, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { setBasemap, setUiMode } from '../map/styleSlice'
import { setTerrainEnabled } from '../map/terrainSlice'

// Floating "Map appearance" control: a layers button that opens a popover with
// Light/Dark, Satellite and 3D terrain. Dispatches Redux actions only.
export function ModeToggle() {
  const dispatch = useAppDispatch()
  const mode = useAppSelector((s) => s.mapStyle.uiMode)
  const basemap = useAppSelector((s) => s.mapStyle.basemap)
  const terrainEnabled = useAppSelector((s) => s.terrain.terrainEnabled)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const satellite = basemap === 'satellite'

  return (
    <div className="mode-toggle-wrap">
      <button
        ref={triggerRef}
        className="mode-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-label="Map appearance"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Map appearance"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3 3 8l9 5 9-5-9-5z" />
          <path d="m3 12 9 5 9-5" />
          <path d="m3 16 9 5 9-5" />
        </svg>
      </button>
      {open && <div className="trip-head-scrim" onClick={() => setOpen(false)} />}
      {open && (
        <div className="trip-head-pop map-style-pop" role="dialog" aria-label="Map appearance">
          <div className="map-style-row">
            <span>Theme</span>
            <div className="plan-mode-toggle">
              <button
                className={`plan-mode-btn${mode === 'light' ? ' active' : ''}`}
                aria-pressed={mode === 'light'}
                onClick={() => dispatch(setUiMode('light'))}
              >
                Light
              </button>
              <button
                className={`plan-mode-btn${mode === 'dark' ? ' active' : ''}`}
                aria-pressed={mode === 'dark'}
                onClick={() => dispatch(setUiMode('dark'))}
              >
                Dark
              </button>
            </div>
          </div>
          <div className="map-style-row">
            <span>Satellite</span>
            <button
              className={`travel-info-toggle${satellite ? ' active' : ''}`}
              aria-label="Satellite"
              aria-pressed={satellite}
              onClick={() => dispatch(setBasemap(satellite ? 'standard' : 'satellite'))}
            >
              {satellite ? 'On' : 'Off'}
            </button>
          </div>
          <div className="map-style-row">
            <span>3D terrain</span>
            <button
              className={`travel-info-toggle${terrainEnabled ? ' active' : ''}`}
              aria-label="3D terrain"
              aria-pressed={terrainEnabled}
              onClick={() => dispatch(setTerrainEnabled(!terrainEnabled))}
            >
              {terrainEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
