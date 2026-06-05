# Europe 1938 — HOI-lite Strategy Game

## Overview

Browser-based turn-based grand strategy MVP set in Europe, 1938. The player controls a major power, mobilizes manpower, raises divisions, moves troops, and attacks neighboring territories. Built with vanilla JavaScript, Vite, and d3.js.

## Tech Stack

- **Build**: Vite + ES modules
- **Map rendering**: d3.js (d3-geo, d3-selection, d3-zoom, d3-scale-chromatic)
- **Map data**: [aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps) `world_1938.geojson`
- **Filtered dataset**: `public/data/europe_1938.geojson` (29 European nations, merged polygons)
- **Adjacency**: precomputed in `src/data/provinceAdjacency.json` via `scripts/buildAdjacencyData.mjs`

## Game Entities

### Province
- One territory on the map (country-level in MVP)
- Fields: `id`, `name`, `ownerId`, `neighbors[]`, GeoJSON `feature`

### Country
- Fields: `id`, `manpower`, `mobilization` (0–100%), `industrialCapacity`, `divisions[]`, `isPlayer`

### Division
- Fields: `id`, `name`, `strength`, `organization`, `provinceId`, `ownerId`
- Creation cost: 10,000 manpower

## Playable Nations (1938)

Germany, France, United Kingdom, Soviet Union, Poland, Italy, Spain, Czechoslovakia, Romania, Hungary.

Starting stats in `src/data/startingCountries.json`.

## Core Mechanics

1. **Mobilization** — +5% per click (max 100%). Each day: `manpower += floor(industrialCapacity * mobilization / 100)`.
2. **Create Division** — spend 10,000 manpower on owned province.
3. **Move** — select division, click friendly neighbor province.
4. **Attack** — select division, click enemy neighbor:
   - `attackPower = sum(strength * org/100)`
   - `defensePower = sum(defender strength * org/100) * 1.2`
   - Winner takes province; casualties 20–40%.
5. **Next Day** — manpower tick + simple AI moves/attacks.
6. **Victory** — control 25 provinces OR eliminate all enemies.

## Map Implementation

```javascript
const projection = d3.geoNaturalEarth1();
const path = d3.geoPath().projection(projection);
projection.fitExtent([[padding, padding], [width - padding, height - padding]], featureCollection);
```

- Zoom/pan via `d3.zoom`
- Province colors by `ownerId` (d3.schemeTableau10)
- Division markers at province centroids

## UI Layout

- Left: interactive SVG map (75%)
- Right: sidebar with nation stats, mobilization, division list, battle log, legend
- Header: day counter + "Next Day" button
- Start overlay: nation selection

## File Structure

```
game/
├── index.html
├── package.json
├── PROMPT.md
├── public/data/
│   ├── world_1938.geojson
│   └── europe_1938.geojson
├── scripts/buildAdjacencyData.mjs
└── src/
    ├── main.js
    ├── data/
    │   ├── countryMapping.js
    │   ├── startingCountries.json
    │   └── provinceAdjacency.json
    ├── game/
    │   ├── GameState.js
    │   ├── Country.js
    │   ├── Division.js
    │   ├── Combat.js
    │   ├── TurnManager.js
    │   ├── SimpleAI.js
    │   └── constants.js
    ├── map/
    │   ├── MapRenderer.js
    │   ├── loadMapData.js
    │   └── buildAdjacency.js
    ├── ui/
    │   └── Sidebar.js
    └── styles/
        └── main.css
```

## Out of Scope (MVP)

Navy, air force, technology tree, diplomacy, historical events (Anschluss, Munich), multiplayer, save/load.

## Running

```bash
npm install
npm run dev
```

Rebuild map adjacency after changing GeoJSON filter:

```bash
node scripts/buildAdjacencyData.mjs
```

## Future Enhancements

- Province-level subdivisions (not just countries)
- Historical events and focus trees
- Smarter AI (threat assessment, concentration of force)
- Diplomacy and alliances
- Save/load game state
