import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { loadPersisted } from '../../app/persist'

interface TerrainState {
  terrainExaggeration: number
  terrainEnabled: boolean
}

const initialState: TerrainState = {
  terrainExaggeration: 1.5,
  terrainEnabled: false,
  ...loadPersisted<TerrainState>('terrain'),
}

const terrainSlice = createSlice({
  name: 'terrain',
  initialState,
  reducers: {
    setTerrainExaggeration(state, action: PayloadAction<number>) {
      state.terrainExaggeration = action.payload
    },
    setTerrainEnabled(state, action: PayloadAction<boolean>) {
      state.terrainEnabled = action.payload
    },
  },
})

export const { setTerrainExaggeration, setTerrainEnabled } = terrainSlice.actions
export default terrainSlice.reducer
