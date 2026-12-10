import {
  HABITAT_LABELS,
  STAT_LABELS,
  TOTAL_CATALOG_SPECIES,
  formatDisplayName,
} from '../data/catalogMeta'
import type {
  CatalogEntry,
  PokemonRecord,
  PokemonSpeciesInfo,
  PokemonTypeKey,
} from '../types/pokemon'

const API_BASE = 'https://pokeapi.co/api/v2'

interface RawPokemonResponse {
  id: number
  name: string
  height: number
  weight: number
  base_experience: number | null
  types: Array<{ type: { name: string } }>
  abilities: Array<{ ability: { name: string } }>
  stats: Array<{ base_stat: number; stat: { name: string } }>
  sprites: {
    front_default: string | null
    front_shiny: string | null
    other?: {
      'official-artwork'?: {
        front_default: string | null
        front_shiny: string | null
      }
    }
  }
  cries?: {
    latest?: string | null
    legacy?: string | null
  }
}

interface RawSpeciesResponse {
  capture_rate: number
  habitat: { name: string } | null
  genera: Array<{ genus: string; language: { name: string } }>
  flavor_text_entries: Array<{ flavor_text: string; language: { name: string } }>
}

interface RawListResponse {
  results: Array<{ name: string; url: string }>
}

interface RawTypeResponse {
  pokemon: Array<{ pokemon: { name: string; url: string } }>
}

const pokemonCache = new Map<number, PokemonRecord>()
const pokemonByNameCache = new Map<string, PokemonRecord>()
const speciesCache = new Map<number, PokemonSpeciesInfo>()
const typeIdsCache = new Map<PokemonTypeKey, Set<number>>()
let catalogIndexCache: CatalogEntry[] | null = null

function extractIdFromUrl(url: string): number {
  const parts = url.replace(/\/+$/, '').split('/')
  return Number(parts[parts.length - 1])
}

function normalizePokemon(raw: RawPokemonResponse): PokemonRecord {
  const official = raw.sprites.other?.['official-artwork']
  const artwork = official?.front_default ?? raw.sprites.front_default ?? ''
  const shinyArtwork = official?.front_shiny ?? raw.sprites.front_shiny ?? artwork

  const stats = raw.stats.map((entry) => ({
    key: entry.stat.name,
    label: STAT_LABELS[entry.stat.name] ?? entry.stat.name,
    value: entry.base_stat,
  }))

  const totalStats = stats.reduce((sum, stat) => sum + stat.value, 0)

  return {
    id: raw.id,
    name: raw.name,
    displayName: formatDisplayName(raw.name),
    artwork,
    shinyArtwork,
    types: raw.types.map((entry) => entry.type.name as PokemonTypeKey),
    heightMeters: Number((raw.height / 10).toFixed(1)),
    weightKg: Number((raw.weight / 10).toFixed(1)),
    baseExperience: raw.base_experience ?? 0,
    abilities: raw.abilities.map((entry) => formatDisplayName(entry.ability.name)),
    stats,
    totalStats,
    cryUrl: raw.cries?.latest ?? raw.cries?.legacy ?? null,
  }
}

export async function fetchCatalogIndex(): Promise<CatalogEntry[]> {
  if (catalogIndexCache) {
    return catalogIndexCache
  }

  const response = await fetch(`${API_BASE}/pokemon?limit=${TOTAL_CATALOG_SPECIES}&offset=0`)
  if (!response.ok) {
    throw new Error('No se pudo cargar el listado de especies desde PokéAPI.')
  }

  const data = (await response.json()) as RawListResponse
  catalogIndexCache = data.results.map((item) => ({
    id: extractIdFromUrl(item.url),
    name: item.name,
  }))

  return catalogIndexCache
}

export async function fetchPokemonByIdOrName(query: number | string): Promise<PokemonRecord> {
  if (typeof query === 'number') {
    const cached = pokemonCache.get(query)
    if (cached) {
      return cached
    }
  } else {
    const cleanKey = query.trim().toLowerCase()
    const numericId = Number(cleanKey)
    if (Number.isInteger(numericId) && numericId > 0) {
      const cached = pokemonCache.get(numericId)
      if (cached) {
        return cached
      }
    }
    const byName = pokemonByNameCache.get(cleanKey)
    if (byName) {
      return byName
    }
  }

  const target = typeof query === 'number' ? String(query) : encodeURIComponent(query.trim().toLowerCase())
  const response = await fetch(`${API_BASE}/pokemon/${target}`)
  if (!response.ok) {
    throw new Error('No se encontró ese Pokémon en PokéAPI.')
  }

  const raw = (await response.json()) as RawPokemonResponse
  const record = normalizePokemon(raw)
  pokemonCache.set(record.id, record)
  pokemonByNameCache.set(record.name.toLowerCase(), record)
  return record
}

export async function fetchPokemonBatch(ids: number[]): Promise<PokemonRecord[]> {
  const uniqueIds = Array.from(new Set(ids))
  const results = await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        return await fetchPokemonByIdOrName(id)
      } catch {
        return null
      }
    }),
  )
  return results.filter((item): item is PokemonRecord => item !== null)
}

export async function fetchIdsByType(typeKey: PokemonTypeKey): Promise<Set<number>> {
  const cached = typeIdsCache.get(typeKey)
  if (cached) {
    return cached
  }

  const response = await fetch(`${API_BASE}/type/${typeKey}`)
  if (!response.ok) {
    throw new Error('No se pudo filtrar por ese tipo en PokéAPI.')
  }

  const data = (await response.json()) as RawTypeResponse
  const idSet = new Set<number>()
  for (const item of data.pokemon) {
    const id = extractIdFromUrl(item.pokemon.url)
    if (id >= 1 && id <= TOTAL_CATALOG_SPECIES) {
      idSet.add(id)
    }
  }

  typeIdsCache.set(typeKey, idSet)
  return idSet
}

export async function fetchSpeciesInfo(id: number): Promise<PokemonSpeciesInfo> {
  const cached = speciesCache.get(id)
  if (cached) {
    return cached
  }

  const response = await fetch(`${API_BASE}/pokemon-species/${id}`)
  if (!response.ok) {
    throw new Error('No se pudo cargar la ficha descriptiva de la especie.')
  }

  const raw = (await response.json()) as RawSpeciesResponse
  const spanishGenus = raw.genera.find((item) => item.language.name === 'es')
  const englishGenus = raw.genera.find((item) => item.language.name === 'en')
  const spanishFlavor = raw.flavor_text_entries.find((item) => item.language.name === 'es')
  const englishFlavor = raw.flavor_text_entries.find((item) => item.language.name === 'en')

  const rawDescription =
    spanishFlavor?.flavor_text ??
    englishFlavor?.flavor_text ??
    'Sin registro descriptivo disponible para esta especie.'

  const cleanDescription = rawDescription
    .replace(/[\n\f\r]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()

  const habitatKey = raw.habitat?.name ?? null
  const info: PokemonSpeciesInfo = {
    genus: spanishGenus?.genus ?? englishGenus?.genus ?? 'Especie Pokémon',
    description: cleanDescription,
    habitat: habitatKey ? (HABITAT_LABELS[habitatKey] ?? formatDisplayName(habitatKey)) : null,
    captureRate: raw.capture_rate,
  }

  speciesCache.set(id, info)
  return info
}
