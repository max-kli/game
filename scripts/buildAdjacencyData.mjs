import fs from 'fs';
import * as d3 from 'd3';

const EUROPE_BBOX = [-25, 34, 45, 72];
const EUROPE_COUNTRIES = new Set([
  'Germany', 'France', 'United Kingdom', 'United Kingdom of Great Britain and Ireland',
  'USSR', 'Poland', 'Italy', 'Spain', 'Czechoslovakia', 'Romania', 'Hungary',
  'Netherlands', 'Belgium', 'Switzerland', 'Sweden', 'Norway', 'Denmark', 'Finland',
  'Portugal', 'Greece', 'Yugoslavia', 'Bulgaria', 'Turkey', 'Ireland', 'Lithuania',
  'Latvia', 'Estonia', 'Albania', 'Luxembourg', 'Andorra',
]);

const NAME_TO_ID = {
  Germany: 'germany',
  France: 'france',
  'United Kingdom': 'united_kingdom',
  'United Kingdom of Great Britain and Ireland': 'united_kingdom',
  USSR: 'soviet_union',
  Poland: 'poland',
  Italy: 'italy',
  Spain: 'spain',
  Czechoslovakia: 'czechoslovakia',
  Romania: 'romania',
  Hungary: 'hungary',
  Netherlands: 'netherlands',
  Belgium: 'belgium',
  Switzerland: 'switzerland',
  Sweden: 'sweden',
  Norway: 'norway',
  Denmark: 'denmark',
  Finland: 'finland',
  Portugal: 'portugal',
  Greece: 'greece',
  Yugoslavia: 'yugoslavia',
  Bulgaria: 'bulgaria',
  Turkey: 'turkey',
  Ireland: 'ireland',
  Lithuania: 'lithuania',
  Latvia: 'latvia',
  Estonia: 'estonia',
  Albania: 'albania',
  Luxembourg: 'luxembourg',
  Andorra: 'andorra',
};

function featureInBbox(feature, bbox) {
  const bounds = d3.geoBounds(feature);
  return (
    bounds[0][0] <= bbox[2] &&
    bounds[1][0] >= bbox[0] &&
    bounds[0][1] <= bbox[3] &&
    bounds[1][1] >= bbox[1]
  );
}

function mergeFeatures(features) {
  if (features.length === 1) return features[0];
  const polygons = [];
  for (const f of features) {
    if (f.geometry.type === 'Polygon') polygons.push(f.geometry.coordinates);
    else if (f.geometry.type === 'MultiPolygon') polygons.push(...f.geometry.coordinates);
  }
  return {
    type: 'Feature',
    properties: features[0].properties,
    geometry: { type: 'MultiPolygon', coordinates: polygons },
  };
}

function extractBorderSegments(feature) {
  const segments = [];
  const processPolygon = (coords) => {
    for (const ring of coords) {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i];
        const b = ring[i + 1];
        const key = segmentKey(a, b);
        segments.push({ a, b, key });
      }
    }
  };
  if (feature.geometry.type === 'Polygon') processPolygon(feature.geometry.coordinates);
  else if (feature.geometry.type === 'MultiPolygon') {
    for (const poly of feature.geometry.coordinates) processPolygon(poly);
  }
  return segments;
}

function segmentKey(a, b) {
  const pa = `${a[0].toFixed(4)},${a[1].toFixed(4)}`;
  const pb = `${b[0].toFixed(4)},${b[1].toFixed(4)}`;
  return pa < pb ? `${pa}|${pb}` : `${pb}|${pa}`;
}

function sharesBorder(f1, f2) {
  const segs1 = extractBorderSegments(f1);
  const segSet2 = new Set(extractBorderSegments(f2).map((s) => s.key));
  return segs1.some((s) => segSet2.has(s.key));
}

const raw = JSON.parse(fs.readFileSync('public/data/world_1938.geojson', 'utf8'));
const europeFeatures = raw.features.filter((f) => {
  const name = f.properties.SUBJECTO || f.properties.NAME;
  if (!name || !EUROPE_COUNTRIES.has(name)) return false;
  return featureInBbox(f, EUROPE_BBOX);
});

const byCountry = new Map();
for (const f of europeFeatures) {
  const name = f.properties.SUBJECTO || f.properties.NAME;
  const id = NAME_TO_ID[name];
  if (!id) continue;
  if (!byCountry.has(id)) byCountry.set(id, []);
  byCountry.get(id).push(f);
}

const provinces = [];
for (const [id, features] of byCountry) {
  const merged = mergeFeatures(features);
  merged.properties = { ...merged.properties, countryId: id, NAME: NAME_TO_ID[id] };
  provinces.push({ id, feature: merged });
}

const adjacency = {};
for (const { id: idA, feature: fA } of provinces) {
  adjacency[idA] = [];
  for (const { id: idB, feature: fB } of provinces) {
    if (idA === idB) continue;
    if (sharesBorder(fA, fB)) adjacency[idA].push(idB);
  }
}

const europeGeoJSON = {
  type: 'FeatureCollection',
  features: provinces.map((p) => ({
    ...p.feature,
    properties: { ...p.feature.properties, provinceId: p.id },
  })),
};

fs.writeFileSync('public/data/europe_1938.geojson', JSON.stringify(europeGeoJSON));
fs.writeFileSync('src/data/provinceAdjacency.json', JSON.stringify(adjacency, null, 2));
console.log('Provinces:', provinces.length);
console.log('Adjacency sample (germany):', adjacency.germany);
