import { DEFENSE_BONUS } from './constants.js';

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

export function resolveBattle(attackerDivisions, defenderDivisions) {
  const attackPower = attackerDivisions.reduce(
    (sum, d) => sum + d.strength * (d.organization / 100),
    0
  );
  const defensePower =
    defenderDivisions.reduce((sum, d) => sum + d.strength * (d.organization / 100), 0) *
    DEFENSE_BONUS;

  const attackerWins = attackPower >= defensePower;
  const casualtyRate = randomBetween(0.2, 0.4);

  const applyCasualties = (divisions, rate) => {
    for (const div of divisions) {
      const loss = Math.max(1, Math.floor(div.strength * rate));
      div.strength = Math.max(0, div.strength - loss);
      div.organization = Math.max(20, div.organization - Math.floor(rate * 50));
    }
    return divisions.filter((d) => d.strength > 0);
  };

  if (attackerWins) {
    const survivingAttackers = applyCasualties(attackerDivisions, casualtyRate * 0.7);
    const survivingDefenders = applyCasualties(defenderDivisions, casualtyRate * 1.3);
    return {
      winner: 'attacker',
      survivingAttackers,
      survivingDefenders,
      attackPower,
      defensePower,
    };
  }

  const survivingAttackers = applyCasualties(attackerDivisions, casualtyRate * 1.3);
  const survivingDefenders = applyCasualties(defenderDivisions, casualtyRate * 0.7);
  return {
    winner: 'defender',
    survivingAttackers,
    survivingDefenders,
    attackPower,
    defensePower,
  };
}
