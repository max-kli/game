export async function loadMapData() {
  const response = await fetch('/data/europe_1938.geojson');
  if (!response.ok) {
    throw new Error(`Failed to load map data: ${response.status}`);
  }
  const geojson = await response.json();
  return geojson.features.map((feature, index) => ({
    id: feature.properties.provinceId || `province_${index}`,
    name: feature.properties.NAME || feature.properties.SUBJECTO || feature.properties.provinceId,
    feature,
    ownerId: feature.properties.provinceId,
    neighbors: [],
  }));
}
