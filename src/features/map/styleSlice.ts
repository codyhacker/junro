import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { UiMode } from '../../shared/constants/uiThemes'
import type { Basemap } from './basemap'
import { loadPersisted } from '../../app/persist'

interface MapStyleState {
  uiMode: UiMode
  basemap: Basemap
}

const initialState: MapStyleState = {
  uiMode: 'light',
  basemap: 'standard',
  ...loadPersisted<MapStyleState>('mapStyle'),
}

const mapStyleSlice = createSlice({
  name: 'mapStyle',
  initialState,
  reducers: {
    setUiMode(state, action: PayloadAction<UiMode>) {
      state.uiMode = action.payload
    },
    setBasemap(state, action: PayloadAction<Basemap>) {
      state.basemap = action.payload
    },
    toggleUiMode(state) {
      state.uiMode = state.uiMode === 'dark' ? 'light' : 'dark'
    },
  },
})

export const { setUiMode, toggleUiMode, setBasemap } = mapStyleSlice.actions
export default mapStyleSlice.reducer
