export function createCountry({ id, manpower, mobilization, industrialCapacity, isPlayer = false }) {
  return {
    id,
    manpower,
    mobilization,
    industrialCapacity,
    isPlayer,
    divisions: [],
  };
}

export function addManpowerFromMobilization(country) {
  const gain = Math.floor((country.industrialCapacity * country.mobilization) / 100);
  country.manpower += gain;
  return gain;
}

export function increaseMobilization(country, step = 5) {
  if (country.mobilization >= 100) return false;
  country.mobilization = Math.min(100, country.mobilization + step);
  return true;
}
