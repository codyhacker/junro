export type Basemap = 'standard' | 'satellite'

export const BASEMAP_STYLE_URL: Record<Basemap, string> = {
  standard: 'mapbox://styles/mapbox/standard',
  satellite: 'mapbox://styles/mapbox/standard-satellite',
}
