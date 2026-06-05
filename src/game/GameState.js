import startingCountries from '../data/startingCountries.json';
import { createCountry, addManpowerFromMobilization, increaseMobilization } from './Country.js';
import { createDivision, resetDivisionIds } from './Division.js';
import { resolveBattle } from './Combat.js';
import {
  DIVISION_COST,
  DIVISION_START_STRENGTH,
  DIVISION_START_ORG,
  MOBILIZATION_STEP,
  VICTORY_PROVINCE_COUNT,
} from './constants.js';
import { getDisplayName } from '../data/countryMapping.js';

export class GameState {
  constructor() {
    this.provinces = [];
    this.countries = new Map();
    this.divisions = [];
    this.day = 1;
    this.playerCountryId = null;
    this.selectedProvinceId = null;
    this.selectedDivisionId = null;
    this.actionMode = null;
    this.log = [];
    this.gameOver = false;
    this.winner = null;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this);
  }

  init(provinces, playerCountryId) {
    resetDivisionIds();
    this.provinces = provinces;
    this.playerCountryId = playerCountryId;
    this.day = 1;
    this.divisions = [];
    this.log = [];
    this.gameOver = false;
    this.winner = null;
    this.selectedProvinceId = null;
    this.selectedDivisionId = null;
    this.actionMode = null;
    this.countries = new Map();

    for (const province of this.provinces) {
      province.ownerId = province.id;
    }

    const countryIds = new Set(this.provinces.map((p) => p.id));

    for (const countryId of countryIds) {
      const start = startingCountries[countryId];
      if (start) {
        const country = createCountry({
          id: countryId,
          manpower: start.manpower,
          mobilization: start.mobilization,
          industrialCapacity: start.industrialCapacity,
          isPlayer: countryId === playerCountryId,
        });
        this.countries.set(countryId, country);

        for (let i = 0; i < start.divisions; i++) {
          const div = createDivision({
            ownerId: countryId,
            provinceId: countryId,
            name: `${getDisplayName(countryId)} ${i + 1}`,
            strength: DIVISION_START_STRENGTH,
            organization: DIVISION_START_ORG,
          });
          this.divisions.push(div);
          country.divisions.push(div.id);
        }
      }
    }

    this.addLog(`Game started. Playing as ${getDisplayName(playerCountryId)}.`, 'info');
    this.notify();
  }

  getProvince(id) {
    return this.provinces.find((p) => p.id === id);
  }

  getCountry(id) {
    return this.countries.get(id);
  }

  getDivision(id) {
    return this.divisions.find((d) => d.id === id);
  }

  getDivisionsInProvince(provinceId) {
    return this.divisions.filter((d) => d.provinceId === provinceId);
  }

  getPlayerCountry() {
    return this.countries.get(this.playerCountryId);
  }

  getPlayerProvinces() {
    return this.provinces.filter((p) => p.ownerId === this.playerCountryId);
  }

  selectProvince(provinceId) {
    this.selectedProvinceId = provinceId;
    this.notify();
  }

  selectDivision(divisionId) {
    this.selectedDivisionId = divisionId;
    this.actionMode = 'move';
    this.notify();
  }

  clearSelection() {
    this.selectedDivisionId = null;
    this.actionMode = null;
    this.notify();
  }

  mobilize() {
    const country = this.getPlayerCountry();
    if (!country || this.gameOver) return false;
    const ok = increaseMobilization(country, MOBILIZATION_STEP);
    if (ok) {
      this.addLog(`Mobilization increased to ${country.mobilization}%.`, 'info');
      this.notify();
    }
    return ok;
  }

  createDivision() {
    const country = this.getPlayerCountry();
    const province = this.getProvince(this.selectedProvinceId);
    if (!country || !province || this.gameOver) return false;
    if (province.ownerId !== this.playerCountryId) return false;
    if (country.manpower < DIVISION_COST) return false;

    country.manpower -= DIVISION_COST;
    const div = createDivision({
      ownerId: this.playerCountryId,
      provinceId: province.id,
      name: `${getDisplayName(this.playerCountryId)} Div.`,
      strength: DIVISION_START_STRENGTH,
      organization: DIVISION_START_ORG,
    });
    this.divisions.push(div);
    country.divisions.push(div.id);
    this.addLog(`Created division in ${getDisplayName(province.id)}.`, 'info');
    this.notify();
    return true;
  }

  moveDivision(divisionId, targetProvinceId) {
    const div = this.getDivision(divisionId);
    const target = this.getProvince(targetProvinceId);
    const source = this.getProvince(div?.provinceId);
    if (!div || !target || !source) return false;
    if (div.ownerId !== this.playerCountryId) return false;
    if (!source.neighbors.includes(target.id)) return false;
    if (target.ownerId !== this.playerCountryId) return false;

    div.provinceId = target.id;
    this.addLog(
      `Moved ${div.name} to ${getDisplayName(target.id)}.`,
      'move'
    );
    this.clearSelection();
    this.notify();
    return true;
  }

  attackProvince(divisionId, targetProvinceId) {
    const div = this.getDivision(divisionId);
    const target = this.getProvince(targetProvinceId);
    const source = this.getProvince(div?.provinceId);
    if (!div || !target || !source) return false;
    if (div.ownerId !== this.playerCountryId) return false;
    if (!source.neighbors.includes(target.id)) return false;
    if (target.ownerId === this.playerCountryId) return false;

    const attackers = [div];
    const defenders = this.getDivisionsInProvince(target.id);

    const result = resolveBattle(attackers, defenders.length ? defenders : []);
    this.applyBattleResult(result, attackers, defenders, target, div.ownerId);
    this.clearSelection();
    this.checkVictory();
    this.notify();
    return true;
  }

  attackProvinceAI(divisionId, targetProvinceId) {
    const div = this.getDivision(divisionId);
    const target = this.getProvince(targetProvinceId);
    const source = this.getProvince(div?.provinceId);
    if (!div || !target || !source) return false;
    if (!source.neighbors.includes(target.id)) return false;
    if (target.ownerId === div.ownerId) return false;

    const attackers = [div];
    const defenders = this.getDivisionsInProvince(target.id);
    const result = resolveBattle(attackers, defenders.length ? defenders : []);
    this.applyBattleResult(result, attackers, defenders, target, div.ownerId);
    this.checkVictory();
    return true;
  }

  moveDivisionAI(divisionId, targetProvinceId) {
    const div = this.getDivision(divisionId);
    const target = this.getProvince(targetProvinceId);
    const source = this.getProvince(div?.provinceId);
    if (!div || !target || !source) return false;
    if (!source.neighbors.includes(target.id)) return false;
    if (target.ownerId !== div.ownerId) return false;
    div.provinceId = target.id;
    return true;
  }

  applyBattleResult(result, attackers, defenders, targetProvince, attackerOwnerId) {
    const removeDivisions = (ids) => {
      this.divisions = this.divisions.filter((d) => !ids.includes(d.id));
      for (const country of this.countries.values()) {
        country.divisions = country.divisions.filter((id) => !ids.includes(id));
      }
    };

    const updateDivisions = (original, surviving) => {
      const removed = original
        .filter((d) => !surviving.find((s) => s.id === d.id))
        .map((d) => d.id);
      if (removed.length) removeDivisions(removed);
    };

    updateDivisions(attackers, result.survivingAttackers);
    updateDivisions(defenders, result.survivingDefenders);

    const attackerName = getDisplayName(attackerOwnerId);
    const defenderName = getDisplayName(targetProvince.ownerId);

    if (result.winner === 'attacker') {
      const oldOwner = targetProvince.ownerId;
      targetProvince.ownerId = attackerOwnerId;
      for (const div of result.survivingAttackers) {
        div.provinceId = targetProvince.id;
      }
      for (const div of result.survivingDefenders) {
        if (div.strength > 0) {
          div.provinceId = this.findRetreatProvince(targetProvince, oldOwner) || div.provinceId;
        }
      }
      this.addLog(
        `${attackerName} captured ${getDisplayName(targetProvince.id)} from ${defenderName}!`,
        'battle'
      );
    } else {
      this.addLog(
        `${defenderName} repelled ${attackerName}'s attack on ${getDisplayName(targetProvince.id)}.`,
        'battle'
      );
    }
  }

  findRetreatProvince(province, ownerId) {
    for (const neighborId of province.neighbors) {
      const neighbor = this.getProvince(neighborId);
      if (neighbor && neighbor.ownerId === ownerId) return neighborId;
    }
    return null;
  }

  handleProvinceClick(provinceId) {
    if (this.gameOver) return;

    if (this.selectedDivisionId && this.actionMode === 'move') {
      const div = this.getDivision(this.selectedDivisionId);
      const target = this.getProvince(provinceId);
      const source = this.getProvince(div.provinceId);

      if (target.ownerId !== this.playerCountryId && source.neighbors.includes(provinceId)) {
        this.attackProvince(this.selectedDivisionId, provinceId);
        return;
      }
      if (target.ownerId === this.playerCountryId && source.neighbors.includes(provinceId)) {
        this.moveDivision(this.selectedDivisionId, provinceId);
        return;
      }
    }

    this.selectProvince(provinceId);
  }

  getInteractionHighlights() {
    if (!this.selectedDivisionId) {
      return { neighbors: [], attackable: [], movable: [] };
    }
    const div = this.getDivision(this.selectedDivisionId);
    if (!div) return { neighbors: [], attackable: [], movable: [] };
    const source = this.getProvince(div.provinceId);
    if (!source) return { neighbors: [], attackable: [], movable: [] };

    const attackable = [];
    const movable = [];
    for (const nid of source.neighbors) {
      const n = this.getProvince(nid);
      if (!n) continue;
      if (n.ownerId === this.playerCountryId) movable.push(nid);
      else attackable.push(nid);
    }
    return { neighbors: source.neighbors, attackable, movable };
  }

  processDay() {
    if (this.gameOver) return;

    this.day += 1;
    for (const country of this.countries.values()) {
      const gain = addManpowerFromMobilization(country);
      if (country.isPlayer && gain > 0) {
        this.addLog(`Recruited ${gain.toLocaleString()} manpower.`, 'info');
      }
    }
    this.notify();
  }

  checkVictory() {
    const playerProvinces = this.getPlayerProvinces().length;
    if (playerProvinces >= VICTORY_PROVINCE_COUNT) {
      this.gameOver = true;
      this.winner = this.playerCountryId;
      this.addLog('Victory! You dominate Europe!', 'info');
      return;
    }

    const enemiesWithProvinces = [...this.countries.values()].filter(
      (c) => c.id !== this.playerCountryId && this.provinces.some((p) => p.ownerId === c.id)
    );
    if (enemiesWithProvinces.length === 0) {
      this.gameOver = true;
      this.winner = this.playerCountryId;
      this.addLog('Victory! All enemies defeated!', 'info');
    }
  }

  addLog(message, type = 'info') {
    this.log.unshift({ message, type, day: this.day });
    if (this.log.length > 50) this.log.pop();
  }

  getAllDivisions() {
    return this.divisions;
  }
}
