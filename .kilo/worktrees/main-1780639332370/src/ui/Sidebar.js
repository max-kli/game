import { getDisplayName } from '../data/countryMapping.js';
import { DIVISION_COST, MOBILIZATION_STEP } from '../game/constants.js';

export class Sidebar {
  constructor(container, gameState, actions) {
    this.container = container;
    this.gameState = gameState;
    this.actions = actions;
  }

  render() {
    const gs = this.gameState;
    const country = gs.getPlayerCountry();
    const province = gs.getProvince(gs.selectedProvinceId);
    const highlights = gs.getInteractionHighlights();

    let actionHint = '';
    if (gs.selectedDivisionId) {
      actionHint = 'Click a green neighbor to move or red neighbor to attack.';
    } else if (province) {
      actionHint = 'Select a division below to move or attack.';
    }

    const legendHtml = this.actions.getLegendHtml?.() || '';

    this.container.innerHTML = `
      <div class="panel">
        <div class="panel-title">${country ? getDisplayName(country.id) : '—'}</div>
        <div class="stat-row">
          <span class="stat-label">Day</span>
          <span class="stat-value">${gs.day}</span>
        </div>
        <div class="stat-row">
          <span class="stat-label">Manpower</span>
          <span class="stat-value">${country ? country.manpower.toLocaleString() : '—'}</span>
        </div>
        <div class="stat-row">
          <span class="stat-label">Mobilization</span>
          <span class="stat-value">${country ? country.mobilization : 0}%</span>
        </div>
        <div class="mobilization-bar">
          <div class="mobilization-fill" style="width: ${country?.mobilization || 0}%"></div>
        </div>
        <button class="btn btn-block" id="btn-mobilize"
          ${!country || country.mobilization >= 100 || gs.gameOver ? 'disabled' : ''}>
          Mobilize +${MOBILIZATION_STEP}%
        </button>
        <div class="stat-row" style="margin-top:0.5rem">
          <span class="stat-label">Provinces held</span>
          <span class="stat-value">${gs.getPlayerProvinces().length}</span>
        </div>
      </div>

      <div class="panel" id="province-panel">
        <h3>Selected Province</h3>
        <div class="panel-title">${province ? getDisplayName(province.id) : 'None'}</div>
        ${province ? `
          <div class="stat-row">
            <span class="stat-label">Owner</span>
            <span class="stat-value">${getDisplayName(province.ownerId)}</span>
          </div>
        ` : ''}
        <button class="btn btn-block" id="btn-create-division"
          ${!province || province.ownerId !== gs.playerCountryId || !country || country.manpower < DIVISION_COST || gs.gameOver ? 'disabled' : ''}>
          Create Division (${DIVISION_COST.toLocaleString()} MP)
        </button>
        ${actionHint ? `<div class="action-hint">${actionHint}</div>` : ''}
      </div>

      <div class="panel" id="division-panel">
        <h3>Divisions</h3>
        <ul class="division-list" id="division-list"></ul>
      </div>

      <div class="panel log-panel">
        <h3>Battle Log</h3>
        <ul class="log-list" id="log-list"></ul>
      </div>

      ${legendHtml ? `<div class="panel"><h3>Nations</h3><div class="legend">${legendHtml}</div></div>` : ''}
    `;

    this.renderDivisionList();
    this.renderLog();
    this.bindEvents();
  }

  renderDivisionList() {
    const list = this.container.querySelector('#division-list');
    if (!list) return;

    const gs = this.gameState;
    const playerDivs = gs.divisions.filter((d) => d.ownerId === gs.playerCountryId);

    list.innerHTML = playerDivs
      .map(
        (d) => `
        <li class="division-item ${d.id === gs.selectedDivisionId ? 'selected' : ''}" data-id="${d.id}">
          <span>${d.name}</span>
          <span class="strength">Str ${d.strength} | ${getDisplayName(d.provinceId)}</span>
        </li>
      `
      )
      .join('');

    list.querySelectorAll('.division-item').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        if (gs.selectedDivisionId === id) {
          gs.clearSelection();
        } else {
          gs.selectDivision(id);
        }
        this.actions.onStateChange();
      });
    });
  }

  renderLog() {
    const list = this.container.querySelector('#log-list');
    if (!list) return;

    list.innerHTML = this.gameState.log
      .map(
        (entry) => `
        <li class="log-item ${entry.type}">
          <span>[Day ${entry.day}]</span> ${entry.message}
        </li>
      `
      )
      .join('');
  }

  bindEvents() {
    const mobilizeBtn = this.container.querySelector('#btn-mobilize');
    mobilizeBtn?.addEventListener('click', () => {
      this.gameState.mobilize();
      this.actions.onStateChange();
    });

    const createBtn = this.container.querySelector('#btn-create-division');
    createBtn?.addEventListener('click', () => {
      this.gameState.createDivision();
      this.actions.onStateChange();
    });
  }
}
