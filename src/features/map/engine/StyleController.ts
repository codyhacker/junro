import type {
  Map as MapboxMap,
  AnySourceData,
  AnyLayer,
  FilterSpecification,
  TerrainSpecification,
} from 'mapbox-gl'
import { diff } from '@mapbox/mapbox-gl-style-spec'
import type { AppStore } from '../../../app/store'
import {
  getPalette,
  applyUiTheme,
  lightPresetFor,
  type UiMode,
} from '../../../shared/constants/uiThemes'
import { selectAugmentationSpec, type AugmentationSpec } from './styleAugmentation'
import { BASEMAP_STYLE_URL, type Basemap } from '../basemap'
import { registerPinIcons } from './icons'

// Standard's config API isn't in the installed type defs yet.
type StandardMap = MapboxMap & {
  setConfigProperty(importId: string, name: string, value: unknown): void
  updateImport(importId: string, spec: string): unknown
}

export class StyleController {
  private map: StandardMap
  private store: AppStore
  private currentAugmentation: AugmentationSpec | null = null

  // True once the first 'load' has fired. Used in place of
  // `map.isStyleLoaded()` because the latter can return false long after the
  // style is actually usable.
  private styleReady = false

  // The basemap URL currently loaded into the 'basemap' import.
  private basemap: Basemap

  constructor(map: MapboxMap, store: AppStore) {
    this.map = map as StandardMap
    this.store = store
    this.basemap = store.getState().mapStyle.basemap

    this.map.on('load', () => {
      this.styleReady = true
      // Reconcile config to whatever mode the store holds by the time the
      // style settles (a toggle during load would otherwise be lost — the
      // UI_THEME_CHANGE handler is gated on styleReady).
      this.applyStandardConfig(this.store.getState().mapStyle.uiMode)
      // Catch up on a basemap toggle made during the initial load.
      this.setBasemap(this.store.getState().mapStyle.basemap)
      registerPinIcons(this.map)
      this.reconcile(selectAugmentationSpec(this.store.getState()))
    })
    // A basemap swap rebuilds only the 'basemap' import fragment, which comes
    // up with constructor-time config — re-apply the live mode + quiet config.
    // Also fires during the initial load, hence the styleReady gate.
    this.map.on('style.import.load', () => {
      if (this.styleReady) this.applyStandardConfig(this.store.getState().mapStyle.uiMode)
    })
    // Safety net: if a symbol layer references a pin before its image has
    // decoded, re-kick registration (idempotent).
    this.map.on('styleimagemissing', () => registerPinIcons(this.map))
  }

  execute(
    cmd:
      | { type: 'STYLE_RECONCILE'; spec: AugmentationSpec }
      | { type: 'UI_THEME_CHANGE'; mode: UiMode }
      | { type: 'BASEMAP_CHANGE'; basemap: Basemap },
  ): void {
    switch (cmd.type) {
      case 'STYLE_RECONCILE':
        return this.reconcile(cmd.spec)
      case 'UI_THEME_CHANGE':
        return this.handleModeChange(cmd.mode)
      case 'BASEMAP_CHANGE':
        return this.setBasemap(cmd.basemap)
    }
  }

  // Swap only the 'basemap' import (never setStyle) so Junro's root sources,
  // layers, images and feature-state survive. Pass the URL string: an object
  // spec with config throws without `data`. Gated on styleReady — the 'load'
  // handler catches up.
  private setBasemap(basemap: Basemap): void {
    if (basemap === this.basemap || !this.styleReady) return
    this.map.updateImport('basemap', BASEMAP_STYLE_URL[basemap])
    this.basemap = basemap
  }

  private handleModeChange(mode: UiMode): void {
    applyUiTheme(getPalette(mode))
    // Basemap follows via setConfigProperty — no style reload, augmentation
    // layers survive untouched. If the style hasn't settled yet the 'load'
    // handler above re-reads the live mode.
    if (!this.styleReady) return
    this.applyStandardConfig(mode)
  }

  private applyStandardConfig(mode: UiMode): void {
    // While an updateImport'd basemap fragment is still fetching it has no
    // stylesheet yet, and setConfigProperty throws. The fragment's own
    // 'style.import.load' re-applies config once it's up, so skipping is safe.
    try {
      this.applyStandardConfigNow(mode)
    } catch {
      /* basemap fragment not loaded yet — re-applied on style.import.load */
    }
  }

  private applyStandardConfigNow(mode: UiMode): void {
    this.map.setConfigProperty('basemap', 'lightPreset', lightPresetFor(mode))
    // Quiet the basemap hard so Junro's pins + neighborhood circles are the
    // figure and the map is a near-silent ground (UX_PLAN.md WS1). 'monochrome'
    // desaturates to grayscale; transit + 3D + footpaths come off; Standard's
    // own POI icons stay off so they never compete with our pins. Road + place
    // labels stay on (planners need street/area context).
    this.map.setConfigProperty('basemap', 'theme', 'monochrome')
    this.map.setConfigProperty('basemap', 'showTransitLabels', false)
    this.map.setConfigProperty('basemap', 'show3dObjects', false)
    this.map.setConfigProperty('basemap', 'showPedestrianRoads', false)
    this.map.setConfigProperty('basemap', 'showPointOfInterestLabels', false)
    // Satellite-only keys (no-ops on Standard): keep roads + road/place labels.
    this.map.setConfigProperty('basemap', 'showRoadsAndTransit', true)
    this.map.setConfigProperty('basemap', 'showRoadLabels', true)
    this.map.setConfigProperty('basemap', 'showPlaceLabels', true)
  }

  private reconcile(next: AugmentationSpec): void {
    if (!this.styleReady) return
    if (!this.currentAugmentation) {
      for (const [id, source] of Object.entries(next.sources)) {
        if (!this.map.getSource(id)) this.map.addSource(id, source as AnySourceData)
      }
      // null (not skipped) when off: otherwise Standard's own terrain applies.
      if (next.terrain) this.map.setTerrain(next.terrain)
      else this.map.setTerrain(null)
      for (const layer of next.layers) {
        if (!this.map.getLayer(layer.id)) this.map.addLayer(layer as AnyLayer)
      }
    } else {
      const ops = diff({ glyphs: '', ...this.currentAugmentation }, { glyphs: '', ...next })
      for (const op of ops) this.applyOperation(op)
    }
    this.currentAugmentation = next
  }

  private applyOperation(op: { command: string; args: unknown[] }): void {
    const m = this.map
    const [a0, a1, a2] = op.args

    switch (op.command) {
      case 'setPaintProperty':
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        m.setPaintProperty(a0 as string, a1 as any, a2)
        break
      case 'setLayoutProperty':
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        m.setLayoutProperty(a0 as string, a1 as any, a2)
        break
      case 'setFilter':
        m.setFilter(a0 as string, a1 as FilterSpecification | null)
        break
      case 'setTerrain':
        m.setTerrain((a0 as TerrainSpecification) ?? null)
        break
      case 'addLayer':
        if (!m.getLayer((a0 as AnyLayer).id)) {
          m.addLayer(a0 as AnyLayer, (a1 as string) ?? undefined)
        }
        break
      case 'removeLayer':
        if (m.getLayer(a0 as string)) m.removeLayer(a0 as string)
        break
      case 'addSource':
        if (!m.getSource(a0 as string)) m.addSource(a0 as string, a1 as AnySourceData)
        break
      case 'removeSource':
        if (m.getSource(a0 as string)) m.removeSource(a0 as string)
        break
      case 'setLayerZoomRange':
        m.setLayerZoomRange(a0 as string, a1 as number, a2 as number)
        break
      case 'setGeoJSONSourceData': {
        const src = m.getSource(a0 as string)
        if (src && 'setData' in src) {
          ;(src as { setData(d: unknown): void }).setData(a1)
        }
        break
      }
    }
  }
}
