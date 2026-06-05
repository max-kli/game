let nextId = 1;

export function createDivision({ ownerId, provinceId, name, strength, organization }) {
  return {
    id: `div_${nextId++}`,
    ownerId,
    provinceId,
    name: name || `Division ${nextId - 1}`,
    strength: strength ?? 10,
    organization: organization ?? 100,
  };
}

export function resetDivisionIds() {
  nextId = 1;
}
