import { startAppListening } from '../../../app/listenerMiddleware'
import { setUiMode, toggleUiMode, setBasemap } from '../styleSlice'
import { setTerrainEnabled } from '../terrainSlice'
import { selectAugmentationSpec } from './styleAugmentation'
import { flyTo, fitBounds } from '../cameraSlice'
import type { MapEngine } from './MapEngine'

export function registerMapListeners(engine: MapEngine): () => void {
  const unsubs: (() => void)[] = []

  unsubs.push(
    startAppListening({
      predicate: (_action, currentState, previousState) =>
        selectAugmentationSpec(currentState) !== selectAugmentationSpec(previousState),
      effect: (_action, api) => {
        engine.execute({ type: 'STYLE_RECONCILE', spec: selectAugmentationSpec(api.getState()) })
      },
    }),
  )

  // Mode flip — listen on either action (the popover dispatches setUiMode;
  // toggleUiMode is kept for any future one-click toggle).
  unsubs.push(
    startAppListening({
      predicate: (action) => setUiMode.match(action) || toggleUiMode.match(action),
      effect: (_action, api) => {
        engine.execute({ type: 'UI_THEME_CHANGE', mode: api.getState().mapStyle.uiMode })
      },
    }),
  )

  unsubs.push(
    startAppListening({
      actionCreator: setBasemap,
      effect: (_action, api) => {
        engine.execute({ type: 'BASEMAP_CHANGE', basemap: api.getState().mapStyle.basemap })
      },
    }),
  )

  // Terrain on tilts a flat camera so relief is visible; off levels it again.
  unsubs.push(
    startAppListening({
      actionCreator: setTerrainEnabled,
      effect: (action, api) => {
        const pitch = api.getState().camera.observed?.pitch ?? 0
        if (action.payload) {
          if (pitch < 15) engine.execute({ type: 'EASE_TO', options: { pitch: 50, duration: 800 } })
        } else {
          engine.execute({ type: 'EASE_TO', options: { pitch: 0, duration: 800 } })
        }
      },
    }),
  )

  unsubs.push(
    startAppListening({
      actionCreator: flyTo,
      effect: (action) => {
        engine.execute({ type: 'FLY_TO', options: action.payload })
      },
    }),
  )

  unsubs.push(
    startAppListening({
      actionCreator: fitBounds,
      effect: (action) => {
        engine.execute({
          type: 'FIT_BOUNDS',
          bounds: action.payload.bounds,
          options: action.payload,
        })
      },
    }),
  )

  // ── Trip place interaction → feature-state ────────────────────────────
  unsubs.push(
    startAppListening({
      predicate: (_action, currentState, previousState) =>
        currentState.tripInteraction.hoveredPlaceId !==
        previousState.tripInteraction.hoveredPlaceId,
      effect: (_action, api) => {
        engine.execute({
          type: 'PLACE_HOVER',
          placeId: api.getState().tripInteraction.hoveredPlaceId,
        })
      },
    }),
  )

  unsubs.push(
    startAppListening({
      predicate: (_action, currentState, previousState) =>
        currentState.tripInteraction.selectedPlaceId !==
        previousState.tripInteraction.selectedPlaceId,
      effect: (_action, api) => {
        engine.execute({
          type: 'PLACE_SELECT',
          placeId: api.getState().tripInteraction.selectedPlaceId,
        })
      },
    }),
  )

  // Suggestion-preview highlight — a clicked SuggestDays row glows its
  // candidate places in that day's prospective color.
  unsubs.push(
    startAppListening({
      predicate: (_action, currentState, previousState) =>
        currentState.tripInteraction.previewHighlight !==
        previousState.tripInteraction.previewHighlight,
      effect: (_action, api) => {
        const highlight = api.getState().tripInteraction.previewHighlight
        engine.execute({
          type: 'PLACES_HIGHLIGHT',
          placeIds: highlight?.placeIds ?? null,
          color: highlight?.color ?? null,
        })
      },
    }),
  )

  // Selecting a day frames it — stops plus the lodging that anchors it.
  unsubs.push(
    startAppListening({
      predicate: (_action, currentState, previousState) =>
        currentState.tripInteraction.selectedDayId !== previousState.tripInteraction.selectedDayId,
      effect: (_action, api) => {
        engine.execute({ type: 'DAY_FOCUS', dayId: api.getState().tripInteraction.selectedDayId })
      },
    }),
  )

  // Fly-the-day: flyDayId → START/STOP the camera walk. A programmatic STOP
  // restores the camera; gesture-cancel already stopped without restoring.
  unsubs.push(
    startAppListening({
      predicate: (_action, currentState, previousState) =>
        currentState.tripInteraction.flyDayId !== previousState.tripInteraction.flyDayId,
      effect: (_action, api) => {
        const dayId = api.getState().tripInteraction.flyDayId
        if (dayId) engine.execute({ type: 'START_FLY_DAY', dayId })
        else engine.execute({ type: 'STOP_FLY_DAY', restoreCamera: true })
      },
    }),
  )

  return () => unsubs.forEach((u) => u())
}
