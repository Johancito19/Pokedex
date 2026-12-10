import { useEffect, useRef, useState } from 'react'
import { TOTAL_CATALOG_SPECIES, TYPE_META, formatPokedexNumber } from '../data/catalogMeta'
import { fetchSpeciesInfo } from '../services/pokeapi'
import type { PokemonRecord, PokemonSpeciesInfo } from '../types/pokemon'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  HeartIcon,
  SparkleIcon,
  VolumeIcon,
} from './Icons'

interface PokemonDetailModalProps {
  pokemon: PokemonRecord
  isFavorite: boolean
  onClose: () => void
  onToggleFavorite: (id: number) => void
  onNavigate: (nextId: number) => void
  isNavigating: boolean
}

export function PokemonDetailModal({
  pokemon,
  isFavorite,
  onClose,
  onToggleFavorite,
  onNavigate,
  isNavigating,
}: PokemonDetailModalProps) {
  const [species, setSpecies] = useState<PokemonSpeciesInfo | null>(null)
  const [speciesLoading, setSpeciesLoading] = useState(true)
  const [showShiny, setShowShiny] = useState(false)
  const [isPlayingCry, setIsPlayingCry] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    let cancelled = false

    fetchSpeciesInfo(pokemon.id)
      .then((info) => {
        if (!cancelled) {
          setSpecies(info)
          setSpeciesLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSpecies(null)
          setSpeciesLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [pokemon.id])

  useEffect(() => {
    closeButtonRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowLeft' && pokemon.id > 1 && !isNavigating) {
        onNavigate(pokemon.id - 1)
      } else if (event.key === 'ArrowRight' && pokemon.id < TOTAL_CATALOG_SPECIES && !isNavigating) {
        onNavigate(pokemon.id + 1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose, onNavigate, pokemon.id, isNavigating])

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  const handlePlayCry = () => {
    if (!pokemon.cryUrl) {
      return
    }
    if (audioRef.current) {
      audioRef.current.pause()
    }
    const audio = new Audio(pokemon.cryUrl)
    audio.volume = 0.45
    audioRef.current = audio
    setIsPlayingCry(true)
    audio.onended = () => setIsPlayingCry(false)
    audio.onerror = () => setIsPlayingCry(false)
    audio.play().catch(() => setIsPlayingCry(false))
  }

  const activeArtwork = showShiny ? pokemon.shinyArtwork : pokemon.artwork

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-pokemon-title"
      >
        <div className="modal-topbar">
          <div className="modal-nav-group">
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              onClick={() => onNavigate(pokemon.id - 1)}
              disabled={pokemon.id <= 1 || isNavigating}
            >
              <ArrowLeftIcon size={15} />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              onClick={() => onNavigate(pokemon.id + 1)}
              disabled={pokemon.id >= TOTAL_CATALOG_SPECIES || isNavigating}
            >
              <span>Siguiente</span>
              <ArrowRightIcon size={15} />
            </button>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Cerrar ficha técnica"
          >
            <CloseIcon size={19} />
          </button>
        </div>

        <div className="modal-grid">
          <div className="modal-visual-col">
            <div className="modal-stage">
              <span className="modal-stage-id">{formatPokedexNumber(pokemon.id)}</span>
              {activeArtwork ? (
                <img
                  src={activeArtwork}
                  alt={`${pokemon.displayName}${showShiny ? ' en versión variocolor' : ''}`}
                  width={260}
                  height={260}
                  className="modal-sprite"
                />
              ) : (
                <span className="sprite-fallback">{formatPokedexNumber(pokemon.id)}</span>
              )}
            </div>

            <div className="modal-media-controls">
              <button
                type="button"
                className={`btn btn-secondary btn-compact${showShiny ? ' is-pressed' : ''}`}
                aria-pressed={showShiny}
                onClick={() => setShowShiny((value) => !value)}
              >
                <SparkleIcon size={15} />
                <span>{showShiny ? 'Ver normal' : 'Ver variocolor'}</span>
              </button>

              {pokemon.cryUrl && (
                <button
                  type="button"
                  className="btn btn-secondary btn-compact"
                  onClick={handlePlayCry}
                  disabled={isPlayingCry}
                >
                  <VolumeIcon size={15} />
                  <span>{isPlayingCry ? 'Reproduciendo...' : 'Escuchar grito'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              className={`btn modal-favorite-action ${isFavorite ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => onToggleFavorite(pokemon.id)}
            >
              <HeartIcon size={16} filled={isFavorite} />
              <span>{isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}</span>
            </button>
          </div>

          <div className="modal-info-col">
            <div className="modal-header-block">
              <div className="modal-title-row">
                <h2 id="modal-pokemon-title" className="modal-title">
                  {pokemon.displayName}
                </h2>
                <span className="mono-id mono-id-lg">{formatPokedexNumber(pokemon.id)}</span>
              </div>

              <p className="modal-genus">
                {speciesLoading ? 'Cargando clasificación...' : (species?.genus ?? 'Especie Pokémon')}
              </p>

              <ul className="type-list type-list-lg" aria-label="Tipos">
                {pokemon.types.map((typeKey) => {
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
            </div>

            <p className="modal-description">
              {speciesLoading
                ? 'Obteniendo descripción oficial desde PokéAPI...'
                : (species?.description ?? 'Sin descripción registrada para esta especie.')}
            </p>

            <dl className="spec-list">
              <div className="spec-row">
                <dt>Altura</dt>
                <dd>{pokemon.heightMeters} m</dd>
              </div>
              <div className="spec-row">
                <dt>Peso</dt>
                <dd>{pokemon.weightKg} kg</dd>
              </div>
              <div className="spec-row">
                <dt>Experiencia base</dt>
                <dd>{pokemon.baseExperience} pts</dd>
              </div>
              <div className="spec-row">
                <dt>Habilidades</dt>
                <dd>{pokemon.abilities.join(', ')}</dd>
              </div>
              {species?.habitat && (
                <div className="spec-row">
                  <dt>Hábitat</dt>
                  <dd>{species.habitat}</dd>
                </div>
              )}
            </dl>

            <section className="stats-block" aria-label="Estadísticas base">
              <div className="stats-header">
                <h3>Estadísticas base</h3>
                <span className="mono-total">Total {pokemon.totalStats}</span>
              </div>

              <div className="stats-bars">
                {pokemon.stats.map((stat) => {
                  const widthPercent = Math.min(100, Math.round((stat.value / 180) * 100))
                  return (
                    <div key={stat.key} className="stat-line">
                      <span className="stat-name">{stat.label}</span>
                      <span className="stat-value">{stat.value}</span>
                      <div className="stat-track" aria-hidden="true">
                        <div className="stat-fill" style={{ width: `${widthPercent}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
