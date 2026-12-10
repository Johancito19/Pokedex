import { useCallback, useEffect, useMemo, useState } from 'react'
import { Header } from './components/Header'
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, SearchIcon } from './components/Icons'
import { PokemonCard } from './components/PokemonCard'
import { PokemonDetailModal } from './components/PokemonDetailModal'
import {
  FILTERABLE_TYPES,
  REGIONS,
  TOTAL_CATALOG_SPECIES,
  TYPE_META,
  formatPokedexNumber,
} from './data/catalogMeta'
import {
  fetchCatalogIndex,
  fetchIdsByType,
  fetchPokemonBatch,
  fetchPokemonByIdOrName,
} from './services/pokeapi'
import type { CatalogEntry, PokemonRecord, PokemonTypeKey, RegionKey } from './types/pokemon'

const PAGE_SIZE = 20
const FAVORITES_STORAGE_KEY = 'pokedex-spa-favorites-v1'

interface TypeFilterResult {
  type: PokemonTypeKey
  ids: Set<number>
}

interface BatchResult {
  key: string
  items: PokemonRecord[]
  error: string | null
}

function loadSavedFavorites(): number[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter((id): id is number => typeof id === 'number' && Number.isInteger(id))
  } catch {
    return []
  }
}

export function App() {
  const [catalogIndex, setCatalogIndex] = useState<CatalogEntry[]>([])
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [activeRegion, setActiveRegion] = useState<RegionKey>('kanto')
  const [selectedType, setSelectedType] = useState<PokemonTypeKey | 'all'>('all')
  const [typeFilterResult, setTypeFilterResult] = useState<TypeFilterResult | null>(null)
  const [typeFilterError, setTypeFilterError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [batchResult, setBatchResult] = useState<BatchResult>({
    key: '',
    items: [],
    error: null,
  })
  const [spotlightPokemon, setSpotlightPokemon] = useState<PokemonRecord | null>(null)
  const [selectedPokemon, setSelectedPokemon] = useState<PokemonRecord | null>(null)
  const [favorites, setFavorites] = useState<number[]>(loadSavedFavorites)

  const [isLoadingRandom, setIsLoadingRandom] = useState(false)
  const [isNavigatingModal, setIsNavigatingModal] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchCatalogIndex()
      .then((entries) => {
        if (!cancelled) {
          setCatalogIndex(entries)
          setCatalogError(null)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCatalogError(
            error instanceof Error ? error.message : 'No se pudo conectar con PokéAPI.',
          )
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites))
    } catch {
      return
    }
  }, [favorites])

  useEffect(() => {
    const regionMeta = REGIONS.find((region) => region.key === activeRegion) ?? REGIONS[0]
    let cancelled = false
    fetchPokemonByIdOrName(regionMeta.spotlightId)
      .then((record) => {
        if (!cancelled) {
          setSpotlightPokemon(record)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSpotlightPokemon(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [activeRegion])

  useEffect(() => {
    if (selectedType === 'all') {
      return
    }

    let cancelled = false
    fetchIdsByType(selectedType)
      .then((ids) => {
        if (!cancelled) {
          setTypeFilterResult({ type: selectedType, ids })
          setTypeFilterError(null)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setTypeFilterError(
            error instanceof Error ? error.message : 'No se pudo aplicar el filtro por tipo.',
          )
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedType])

  const activeTypeIds =
    selectedType === 'all'
      ? null
      : typeFilterResult?.type === selectedType
        ? typeFilterResult.ids
        : null

  const isWaitingTypeFilter = selectedType !== 'all' && activeTypeIds === null && !typeFilterError

  const filteredEntries = useMemo(() => {
    if (catalogIndex.length === 0) {
      return []
    }

    const trimmedQuery = searchQuery.trim().toLowerCase()
    const cleanNumeric = trimmedQuery.replace(/^#/, '')

    let pool = catalogIndex

    if (activeRegion === 'favoritos') {
      const favoriteSet = new Set(favorites)
      pool = pool.filter((entry) => favoriteSet.has(entry.id))
    } else if (!trimmedQuery) {
      const regionMeta = REGIONS.find((item) => item.key === activeRegion)
      if (regionMeta) {
        const minId = regionMeta.offset + 1
        const maxId = regionMeta.offset + regionMeta.limit
        pool = pool.filter((entry) => entry.id >= minId && entry.id <= maxId)
      }
    }

    if (activeTypeIds) {
      pool = pool.filter((entry) => activeTypeIds.has(entry.id))
    }

    if (trimmedQuery) {
      pool = pool.filter(
        (entry) =>
          entry.name.includes(trimmedQuery) ||
          String(entry.id) === cleanNumeric ||
          formatPokedexNumber(entry.id).includes(trimmedQuery),
      )
    }

    return pool
  }, [catalogIndex, activeRegion, favorites, activeTypeIds, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const currentPageIds = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredEntries.slice(start, start + PAGE_SIZE).map((entry) => entry.id)
  }, [filteredEntries, safePage])

  const pageKey = currentPageIds.join(',')

  useEffect(() => {
    if (catalogIndex.length === 0 || isWaitingTypeFilter || currentPageIds.length === 0) {
      return
    }

    let cancelled = false
    fetchPokemonBatch(currentPageIds)
      .then((records) => {
        if (!cancelled) {
          setBatchResult({ key: pageKey, items: records, error: null })
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setBatchResult({
            key: pageKey,
            items: [],
            error: error instanceof Error ? error.message : 'Error al consultar PokéAPI.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [catalogIndex.length, currentPageIds, isWaitingTypeFilter, pageKey])

  const visiblePokemon = currentPageIds.length === 0 ? [] : batchResult.key === pageKey ? batchResult.items : []
  const errorMessage = catalogError ?? typeFilterError ?? actionError ?? (batchResult.key === pageKey ? batchResult.error : null)
  const isLoadingGrid =
    !errorMessage &&
    (catalogIndex.length === 0 ||
      isWaitingTypeFilter ||
      (currentPageIds.length > 0 && batchResult.key !== pageKey))

  const handleSelectRegion = useCallback((region: RegionKey) => {
    setActiveRegion(region)
    setActionError(null)
    setPage(1)
  }, [])

  const handleSelectType = useCallback((typeKey: PokemonTypeKey | 'all') => {
    setSelectedType(typeKey)
    setTypeFilterError(null)
    setActionError(null)
    setPage(1)
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value)
    setActionError(null)
    setPage(1)
  }, [])

  const handleToggleFavorite = useCallback((id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }, [])

  const handlePickRandom = useCallback(async () => {
    setIsLoadingRandom(true)
    setActionError(null)
    try {
      const randomId = Math.floor(Math.random() * TOTAL_CATALOG_SPECIES) + 1
      const record = await fetchPokemonByIdOrName(randomId)
      setSelectedPokemon(record)
    } catch {
      setActionError('No se pudo cargar un Pokémon al azar en este momento.')
    } finally {
      setIsLoadingRandom(false)
    }
  }, [])

  const handleNavigateModal = useCallback(async (nextId: number) => {
    if (nextId < 1 || nextId > TOTAL_CATALOG_SPECIES) {
      return
    }
    setIsNavigatingModal(true)
    try {
      const record = await fetchPokemonByIdOrName(nextId)
      setSelectedPokemon(record)
    } finally {
      setIsNavigatingModal(false)
    }
  }, [])

  const activeRegionLabel = useMemo(() => {
    if (searchQuery.trim()) {
      return `Resultados para "${searchQuery.trim()}"`
    }
    if (activeRegion === 'favoritos') {
      return 'Tu colección de favoritos'
    }
    const found = REGIONS.find((region) => region.key === activeRegion)
    return found ? `Región de ${found.label}` : 'Catálogo'
  }, [activeRegion, searchQuery])

  const rangeStart = filteredEntries.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filteredEntries.length)

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <Header
        activeRegion={activeRegion}
        favoritesCount={favorites.length}
        onSelectRegion={handleSelectRegion}
        onPickRandom={handlePickRandom}
        isRandomLoading={isLoadingRandom}
      />

      <main id="contenido">
        <section className="hero-section">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">Pokédex de consulta rápida</h1>
              <p className="hero-lead">
                Consulta {TOTAL_CATALOG_SPECIES} especies de cinco regiones conectadas en vivo a
                PokéAPI. Busca por nombre o número, filtra por tipo elemental y abre la ficha
                técnica de cada Pokémon.
              </p>

              <dl className="hero-facts">
                <div className="hero-fact">
                  <dt>Especies activas</dt>
                  <dd>{TOTAL_CATALOG_SPECIES}</dd>
                </div>
                <div className="hero-fact">
                  <dt>Regiones</dt>
                  <dd>{REGIONS.length}</dd>
                </div>
                <div className="hero-fact">
                  <dt>Guardados</dt>
                  <dd>{favorites.length}</dd>
                </div>
              </dl>
            </div>

            <aside className="spotlight-card" aria-label="Ficha destacada de la región">
              {spotlightPokemon ? (
                <button
                  type="button"
                  className="spotlight-trigger"
                  onClick={() => setSelectedPokemon(spotlightPokemon)}
                >
                  <div className="spotlight-head">
                    <span className="spotlight-region">
                      {REGIONS.find((r) => r.key === activeRegion)?.label ?? 'Kanto'}
                    </span>
                    <span className="mono-id">{formatPokedexNumber(spotlightPokemon.id)}</span>
                  </div>

                  <div className="spotlight-body">
                    <div className="spotlight-visual">
                      <img
                        src={spotlightPokemon.artwork}
                        alt={spotlightPokemon.displayName}
                        width={176}
                        height={176}
                        className="spotlight-sprite"
                      />
                    </div>

                    <div className="spotlight-meta">
                      <h2 className="spotlight-name">{spotlightPokemon.displayName}</h2>
                      <ul className="type-list">
                        {spotlightPokemon.types.map((typeKey) => {
                          const meta = TYPE_META[typeKey] ?? { label: typeKey, dot: '#7B766D' }
                          return (
                            <li key={typeKey} className="type-item">
                              <span
                                className="type-dot"
                                style={{ backgroundColor: meta.dot }}
                                aria-hidden="true"
                              />
                              <span>{meta.label}</span>
                            </li>
                          )
                        })}
                      </ul>
                      <dl className="spotlight-specs">
                        <div>
                          <dt>Altura</dt>
                          <dd>{spotlightPokemon.heightMeters} m</dd>
                        </div>
                        <div>
                          <dt>Peso</dt>
                          <dd>{spotlightPokemon.weightKg} kg</dd>
                        </div>
                        <div>
                          <dt>Base</dt>
                          <dd>{spotlightPokemon.totalStats}</dd>
                        </div>
                      </dl>
                      <span className="spotlight-link">Abrir ficha completa</span>
                    </div>
                  </div>
                </button>
              ) : (
                <div className="spotlight-skeleton" aria-hidden="true" />
              )}
            </aside>
          </div>
        </section>

        <section className="catalog-section" aria-labelledby="catalog-heading">
          <div className="wrap">
            <div className="controls-panel">
              <div className="search-field">
                <label htmlFor="pokemon-search" className="visually-hidden">
                  Buscar Pokémon por nombre o número
                </label>
                <SearchIcon size={18} className="search-icon" />
                <input
                  id="pokemon-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder="Buscar por nombre o número, por ejemplo pikachu o 25"
                  autoComplete="off"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => handleSearchChange('')}
                    aria-label="Limpiar búsqueda"
                  >
                    <CloseIcon size={16} />
                  </button>
                )}
              </div>

              <div className="type-filter-bar" role="group" aria-label="Filtrar por tipo elemental">
                <button
                  type="button"
                  className={`type-filter-btn${selectedType === 'all' ? ' is-selected' : ''}`}
                  aria-pressed={selectedType === 'all'}
                  onClick={() => handleSelectType('all')}
                >
                  Todos los tipos
                </button>
                {FILTERABLE_TYPES.map((typeKey) => {
                  const meta = TYPE_META[typeKey]
                  const isActive = selectedType === typeKey
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      className={`type-filter-btn${isActive ? ' is-selected' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => handleSelectType(typeKey)}
                    >
                      <span
                        className="type-dot"
                        style={{ backgroundColor: isActive ? '#F6F4EF' : meta.dot }}
                        aria-hidden="true"
                      />
                      <span>{meta.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="catalog-header">
              <h2 id="catalog-heading" className="section-title">
                {activeRegionLabel}
              </h2>
              <p className="catalog-count">
                {filteredEntries.length === 0
                  ? 'Sin coincidencias'
                  : `Mostrando ${rangeStart} a ${rangeEnd} de ${filteredEntries.length}`}
              </p>
            </div>

            {errorMessage ? (
              <div className="feedback-box" role="alert">
                <p>{errorMessage}</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => window.location.reload()}
                >
                  Reintentar conexión
                </button>
              </div>
            ) : isLoadingGrid ? (
              <div className="pokemon-grid" aria-busy="true" aria-label="Cargando especies">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="skeleton-card" aria-hidden="true">
                    <div className="skeleton-stage" />
                    <div className="skeleton-line skeleton-line-lg" />
                    <div className="skeleton-line skeleton-line-sm" />
                  </div>
                ))}
              </div>
            ) : visiblePokemon.length === 0 ? (
              <div className="feedback-box">
                <p>
                  {activeRegion === 'favoritos'
                    ? 'Aún no tienes Pokémon guardados en favoritos. Pulsa el ícono de corazón en cualquier tarjeta para agregarlo.'
                    : 'No encontramos especies con ese nombre o filtro. Prueba con otro término o quita el tipo activo.'}
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedType('all')
                    setTypeFilterError(null)
                    if (activeRegion === 'favoritos') {
                      setActiveRegion('kanto')
                    }
                    setPage(1)
                  }}
                >
                  Restablecer filtros
                </button>
              </div>
            ) : (
              <>
                <div className="pokemon-grid">
                  {visiblePokemon.map((pokemon) => (
                    <PokemonCard
                      key={pokemon.id}
                      pokemon={pokemon}
                      isFavorite={favorites.includes(pokemon.id)}
                      onSelect={setSelectedPokemon}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav className="pagination" aria-label="Paginación del catálogo">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={safePage <= 1}
                      onClick={() => {
                        setPage((current) => Math.max(1, current - 1))
                        window.scrollTo({ top: 320, behavior: 'smooth' })
                      }}
                    >
                      <ArrowLeftIcon size={16} />
                      <span>Página anterior</span>
                    </button>

                    <span className="pagination-status">
                      Página {safePage} de {totalPages}
                    </span>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        setPage((current) => Math.min(totalPages, current + 1))
                        window.scrollTo({ top: 320, behavior: 'smooth' })
                      }}
                    >
                      <span>Página siguiente</span>
                      <ArrowRightIcon size={16} />
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <p className="footer-brand">Pokédex SPA creada con React y Vite</p>
          <p className="footer-credit">
            Datos técnicos e ilustraciones vía{' '}
            <a href="https://pokeapi.co/" target="_blank" rel="noreferrer">
              PokéAPI
            </a>
          </p>
        </div>
      </footer>

      {selectedPokemon && (
        <PokemonDetailModal
          key={selectedPokemon.id}
          pokemon={selectedPokemon}
          isFavorite={favorites.includes(selectedPokemon.id)}
          onClose={() => setSelectedPokemon(null)}
          onToggleFavorite={handleToggleFavorite}
          onNavigate={handleNavigateModal}
          isNavigating={isNavigatingModal}
        />
      )}
    </div>
  )
}

export default App
