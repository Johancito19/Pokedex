export type PokemonTypeKey =
  | 'normal'
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy'

export type RegionKey = 'kanto' | 'johto' | 'hoenn' | 'sinnoh' | 'teselia' | 'favoritos'

export interface RegionDefinition {
  key: Exclude<RegionKey, 'favoritos'>
  label: string
  offset: number
  limit: number
  spotlightId: number
}

export interface PokemonStat {
  key: string
  label: string
  value: number
}

export interface PokemonRecord {
  id: number
  name: string
  displayName: string
  artwork: string
  shinyArtwork: string
  types: PokemonTypeKey[]
  heightMeters: number
  weightKg: number
  baseExperience: number
  abilities: string[]
  stats: PokemonStat[]
  totalStats: number
  cryUrl: string | null
}

export interface PokemonSpeciesInfo {
  genus: string
  description: string
  habitat: string | null
  captureRate: number
}

export interface CatalogEntry {
  id: number
  name: string
}
