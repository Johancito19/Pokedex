import type { PokemonTypeKey, RegionDefinition } from '../types/pokemon'

export const REGIONS: RegionDefinition[] = [
  { key: 'kanto', label: 'Kanto', offset: 0, limit: 151, spotlightId: 25 },
  { key: 'johto', label: 'Johto', offset: 151, limit: 100, spotlightId: 196 },
  { key: 'hoenn', label: 'Hoenn', offset: 251, limit: 135, spotlightId: 282 },
  { key: 'sinnoh', label: 'Sinnoh', offset: 386, limit: 107, spotlightId: 448 },
  { key: 'teselia', label: 'Teselia', offset: 493, limit: 156, spotlightId: 571 },
]

export const TOTAL_CATALOG_SPECIES = 649

export const TYPE_META: Record<PokemonTypeKey, { label: string; dot: string }> = {
  normal: { label: 'Normal', dot: '#7B766D' },
  fire: { label: 'Fuego', dot: '#C94A2A' },
  water: { label: 'Agua', dot: '#2A6FA8' },
  grass: { label: 'Planta', dot: '#3B7A47' },
  electric: { label: 'Eléctrico', dot: '#B88914' },
  ice: { label: 'Hielo', dot: '#398698' },
  fighting: { label: 'Lucha', dot: '#9E382E' },
  poison: { label: 'Veneno', dot: '#7C4359' },
  ground: { label: 'Tierra', dot: '#9B723E' },
  flying: { label: 'Volador', dot: '#4C7699' },
  psychic: { label: 'Psíquico', dot: '#B64660' },
  bug: { label: 'Bicho', dot: '#6C7D2C' },
  rock: { label: 'Roca', dot: '#877650' },
  ghost: { label: 'Fantasma', dot: '#49546E' },
  dragon: { label: 'Dragón', dot: '#3B568A' },
  dark: { label: 'Siniestro', dot: '#443F3B' },
  steel: { label: 'Acero', dot: '#64727D' },
  fairy: { label: 'Hada', dot: '#B46078' },
}

export const STAT_LABELS: Record<string, string> = {
  hp: 'PS',
  attack: 'Ataque',
  defense: 'Defensa',
  'special-attack': 'At. Esp.',
  'special-defense': 'Def. Esp.',
  speed: 'Velocidad',
}

export const HABITAT_LABELS: Record<string, string> = {
  cave: 'Caverna',
  forest: 'Bosque',
  grassland: 'Pradera',
  mountain: 'Montaña',
  rare: 'Poco común',
  'rough-terrain': 'Terreno árido',
  sea: 'Mar',
  urban: 'Urbano',
  'waters-edge': 'Orilla',
}

export const FILTERABLE_TYPES: PokemonTypeKey[] = [
  'grass',
  'fire',
  'water',
  'electric',
  'psychic',
  'fighting',
  'ground',
  'dragon',
  'ghost',
  'steel',
  'ice',
  'fairy',
  'normal',
  'poison',
  'rock',
  'bug',
  'flying',
  'dark',
]

export function formatPokedexNumber(id: number): string {
  return `#${String(id).padStart(3, '0')}`
}

export function formatDisplayName(rawName: string): string {
  return rawName
    .split('-')
    .map((segment) => (segment ? segment[0].toUpperCase() + segment.slice(1) : ''))
    .join(' ')
}
