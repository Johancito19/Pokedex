import { TYPE_META, formatPokedexNumber } from '../data/catalogMeta'
import type { PokemonRecord } from '../types/pokemon'
import { HeartIcon } from './Icons'

interface PokemonCardProps {
  pokemon: PokemonRecord
  isFavorite: boolean
  onSelect: (pokemon: PokemonRecord) => void
  onToggleFavorite: (id: number) => void
}

export function PokemonCard({
  pokemon,
  isFavorite,
  onSelect,
  onToggleFavorite,
}: PokemonCardProps) {
  return (
    <article className="pokemon-card">
      <button
        type="button"
        className={`favorite-btn${isFavorite ? ' is-saved' : ''}`}
        aria-label={
          isFavorite
            ? `Quitar a ${pokemon.displayName} de favoritos`
            : `Guardar a ${pokemon.displayName} en favoritos`
        }
        aria-pressed={isFavorite}
        onClick={(event) => {
          event.stopPropagation()
          onToggleFavorite(pokemon.id)
        }}
      >
        <HeartIcon size={17} filled={isFavorite} />
      </button>

      <button
        type="button"
        className="card-trigger"
        onClick={() => onSelect(pokemon)}
        aria-label={`Abrir ficha de ${pokemon.displayName}, número ${pokemon.id}`}
      >
        <div className="card-stage">
          {pokemon.artwork ? (
            <img
              src={pokemon.artwork}
              alt={pokemon.displayName}
              width={168}
              height={168}
              loading="lazy"
              decoding="async"
              className="card-sprite"
            />
          ) : (
            <span className="sprite-fallback">{formatPokedexNumber(pokemon.id)}</span>
          )}
        </div>

        <div className="card-body">
          <div className="card-heading-row">
            <h3 className="card-title">{pokemon.displayName}</h3>
            <span className="mono-id">{formatPokedexNumber(pokemon.id)}</span>
          </div>

          <ul className="type-list" aria-label="Tipos">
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

          <div className="card-metrics">
            <span>PS {pokemon.stats[0]?.value ?? 0}</span>
            <span>ATQ {pokemon.stats[1]?.value ?? 0}</span>
            <span>VEL {pokemon.stats[5]?.value ?? 0}</span>
          </div>
        </div>
      </button>
    </article>
  )
}
