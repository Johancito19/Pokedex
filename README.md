# Pokédex SPA con React y Vite

Aplicación de una sola página hecha con React, TypeScript y Vite que consume la API pública de [PokéAPI](https://pokeapi.co/) para mostrar 649 especies de cinco regiones (Kanto, Johto, Hoenn, Sinnoh y Teselia).

## Qué incluye

- Consulta en tiempo real a PokéAPI con caché en memoria.
- Búsqueda por nombre o número de Pokédex y filtro por los 18 tipos elementales.
- Ficha técnica en modal con descripción en español, hábitat, habilidades, versión variocolor, audio del grito oficial y barras de estadísticas base.
- Lista de favoritos guardada en `localStorage` y botón para abrir un Pokémon al azar.

## Cómo ejecutarla en local

```bash
npm install
npm run dev
```

Para generar la versión de producción:

```bash
npm run build
```

## Publicación en GitHub Pages

El proyecto usa `base: './'` en `vite.config.ts` e incluye el flujo `.github/workflows/deploy.yml`. Al subir el repositorio a GitHub y activar Pages con fuente **GitHub Actions**, el sitio se compila y publica en automático cada vez que llega un cambio a `main`.
