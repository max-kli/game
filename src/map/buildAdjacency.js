import adjacencyData from '../data/provinceAdjacency.json';

export function applyAdjacency(provinces) {
  const provinceMap = new Map(provinces.map((p) => [p.id, p]));
  for (const province of provinces) {
    const neighbors = adjacencyData[province.id] || [];
    province.neighbors = neighbors.filter((id) => provinceMap.has(id));
  }
  return provinces;
}
