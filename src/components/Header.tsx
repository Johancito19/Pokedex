import { REGIONS } from '../data/catalogMeta'
import type { RegionKey } from '../types/pokemon'
import { PokeballMark, ShuffleIcon } from './Icons'

interface HeaderProps {
  activeRegion: RegionKey
  favoritesCount: number
  onSelectRegion: (region: RegionKey) => void
  onPickRandom: () => void
  isRandomLoading: boolean
}

export function Header({
  activeRegion,
  favoritesCount,
  onSelectRegion,
  onPickRandom,
  isRandomLoading,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a
          className="brand"
          href="#contenido"
          onClick={(event) => {
            event.preventDefault()
            onSelectRegion('kanto')
          }}
        >
          <PokeballMark size={24} className="brand-mark" />
          <span className="brand-name">Pokédex</span>
        </a>

        <nav className="region-nav" aria-label="Regiones y colección">
          {REGIONS.map((region) => (
            <button
              key={region.key}
              type="button"
              className={`nav-link${activeRegion === region.key ? ' is-active' : ''}`}
              aria-current={activeRegion === region.key ? 'page' : undefined}
              onClick={() => onSelectRegion(region.key)}
            >
              {region.label}
            </button>
          ))}
          <button
            type="button"
            className={`nav-link${activeRegion === 'favoritos' ? ' is-active' : ''}`}
            aria-current={activeRegion === 'favoritos' ? 'page' : undefined}
            onClick={() => onSelectRegion('favoritos')}
          >
            Favoritos ({favoritesCount})
          </button>
        </nav>

        <button
          type="button"
          className="btn btn-primary header-action"
          onClick={onPickRandom}
          disabled={isRandomLoading}
        >
          <ShuffleIcon size={16} />
          <span>{isRandomLoading ? 'Buscando...' : 'Ver uno al azar'}</span>
        </button>
      </div>
    </header>
  )
}
