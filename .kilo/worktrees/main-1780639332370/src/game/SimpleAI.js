import { AI_COUNTRIES } from './constants.js';

export class SimpleAI {
  constructor(gameState) {
    this.gameState = gameState;
  }

  takeTurn() {
    const gs = this.gameState;
    const aiCountries = AI_COUNTRIES.filter(
      (id) => id !== gs.playerCountryId && gs.getCountry(id)
    );

    for (const countryId of aiCountries) {
      this.actForCountry(countryId);
    }
  }

  actForCountry(countryId) {
    const gs = this.gameState;
    const divisions = gs.divisions.filter((d) => d.ownerId === countryId);
    if (!divisions.length) return;

    const shuffled = [...divisions].sort(() => Math.random() - 0.5);
    const actionsCount = Math.min(2, shuffled.length);

    for (let i = 0; i < actionsCount; i++) {
      const div = shuffled[i];
      const source = gs.getProvince(div.provinceId);
      if (!source) continue;

      const neighbors = source.neighbors
        .map((id) => gs.getProvince(id))
        .filter(Boolean);

      const enemies = neighbors.filter((n) => n.ownerId !== countryId);
      const friends = neighbors.filter((n) => n.ownerId === countryId);

      if (enemies.length && Math.random() < 0.6) {
        const target = enemies[Math.floor(Math.random() * enemies.length)];
        gs.attackProvinceAI(div.id, target.id);
      } else if (friends.length) {
        const target = friends[Math.floor(Math.random() * friends.length)];
        gs.moveDivisionAI(div.id, target.id);
      }
    }
  }
}
