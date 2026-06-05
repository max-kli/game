import { loadMapData } from './map/loadMapData.js';
import { applyAdjacency } from './map/buildAdjacency.js';
import { MapRenderer } from './map/MapRenderer.js';
import { GameState } from './game/GameState.js';
import { TurnManager } from './game/TurnManager.js';
import { Sidebar } from './ui/Sidebar.js';
import { PLAYABLE_COUNTRIES, getDisplayName } from './data/countryMapping.js';
import startingCountries from './data/startingCountries.json';

const gameState = new GameState();
let mapRenderer = null;
let sidebar = null;
let turnManager = null;
let provinces = [];
let selectedNation = null;

async function init() {
  provinces = applyAdjacency(await loadMapData());

  const svgEl = document.getElementById('map-svg');
  const tooltipEl = document.getElementById('map-tooltip');

  mapRenderer = new MapRenderer(
    svgEl,
    tooltipEl,
    (provinceId) => {
      gameState.handleProvinceClick(provinceId);
      refreshUI();
    }
  );

  turnManager = new TurnManager(gameState);

  sidebar = new Sidebar(document.getElementById('sidebar'), gameState, {
    onStateChange: refreshUI,
    getLegendHtml: () =>
      mapRenderer
        .getLegendEntries()
        .map(
          (e) =>
            `<div class="legend-item"><span class="legend-color" style="background:${e.color}"></span>${e.name}</div>`
        )
        .join(''),
  });

  setupStartScreen();
  setupHeaderButtons();

  window.addEventListener('resize', () => {
    if (gameState.playerCountryId) refreshUI();
  });
}

function setupStartScreen() {
  const nationSelect = document.getElementById('nation-select');
  const startBtn = document.getElementById('btn-start');

  const playable = PLAYABLE_COUNTRIES.filter((id) => startingCountries[id]);

  nationSelect.innerHTML = playable
    .map(
      (id) => `
      <button class="btn nation-btn" data-nation="${id}">
        <strong>${getDisplayName(id)}</strong><br/>
        <small>${startingCountries[id].divisions} div · ${startingCountries[id].mobilization}% mobilized</small>
      </button>
    `
    )
    .join('');

  nationSelect.querySelectorAll('.nation-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      nationSelect.querySelectorAll('.nation-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedNation = btn.dataset.nation;
      startBtn.disabled = false;
    });
  });

  startBtn.addEventListener('click', () => {
    if (!selectedNation) return;
    document.getElementById('start-overlay').classList.add('hidden');
    startGame(selectedNation);
  });
}

function setupHeaderButtons() {
  document.getElementById('btn-next-day').addEventListener('click', () => {
    turnManager.nextDay();
    refreshUI();
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    document.getElementById('victory-overlay').classList.add('hidden');
    document.getElementById('start-overlay').classList.remove('hidden');
    selectedNation = null;
    document.getElementById('btn-start').disabled = true;
    document.querySelectorAll('.nation-btn').forEach((b) => b.classList.remove('selected'));
  });
}

function startGame(playerCountryId) {
  gameState.init(provinces, playerCountryId);
  refreshUI();
}

function refreshUI() {
  const highlights = gameState.getInteractionHighlights();
  mapRenderer.setSelection(
    gameState.selectedProvinceId,
    highlights.neighbors,
    highlights.attackable,
    highlights.movable
  );
  mapRenderer.render(gameState.provinces, gameState.getAllDivisions());
  mapRenderer.updateHighlights();
  sidebar.render();

  document.getElementById('day-label').textContent = `Day ${gameState.day}`;

  if (gameState.gameOver) {
    const overlay = document.getElementById('victory-overlay');
    document.getElementById('victory-title').textContent = 'Victory!';
    document.getElementById('victory-message').textContent =
      `${getDisplayName(gameState.winner)} dominates Europe with ${gameState.getPlayerProvinces().length} provinces!`;
    overlay.classList.remove('hidden');
  }
}

init().catch((err) => {
  console.error(err);
  document.body.innerHTML = `<div style="padding:2rem;color:#e74c3c">Failed to load game: ${err.message}</div>`;
});
