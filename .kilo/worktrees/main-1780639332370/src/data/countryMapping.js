export const EUROPE_BBOX = [-25, 34, 45, 72];

export const PLAYABLE_COUNTRIES = [
  'germany',
  'france',
  'united_kingdom',
  'soviet_union',
  'poland',
  'italy',
  'spain',
  'czechoslovakia',
  'romania',
  'hungary',
];

const NAME_TO_COUNTRY = {
  Germany: 'germany',
  'German Reich': 'germany',
  France: 'france',
  'United Kingdom': 'united_kingdom',
  'United Kingdom of Great Britain and Ireland': 'united_kingdom',
  'Great Britain': 'united_kingdom',
  England: 'united_kingdom',
  'Soviet Union': 'soviet_union',
  USSR: 'soviet_union',
  Russia: 'soviet_union',
  Poland: 'poland',
  Italy: 'italy',
  Spain: 'spain',
  Czechoslovakia: 'czechoslovakia',
  Bohemia: 'czechoslovakia',
  Romania: 'romania',
  Hungary: 'hungary',
  Austria: 'germany',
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
};

export function resolveCountryId(feature) {
  const props = feature.properties || {};
  const name = props.SUBJECTO || props.NAME;
  if (!name || name === 'unclaimed' || name === 'Antarctica') return null;
  if (NAME_TO_COUNTRY[name]) return NAME_TO_COUNTRY[name];
  const lower = name.toLowerCase();
  for (const [key, id] of Object.entries(NAME_TO_COUNTRY)) {
    if (key.toLowerCase() === lower) return id;
  }
  return name.toLowerCase().replace(/\s+/g, '_');
}

export function getDisplayName(countryId) {
  const names = {
    germany: 'Germany',
    france: 'France',
    united_kingdom: 'United Kingdom',
    soviet_union: 'Soviet Union',
    poland: 'Poland',
    italy: 'Italy',
    spain: 'Spain',
    czechoslovakia: 'Czechoslovakia',
    romania: 'Romania',
    hungary: 'Hungary',
    netherlands: 'Netherlands',
    belgium: 'Belgium',
    switzerland: 'Switzerland',
    sweden: 'Sweden',
    norway: 'Norway',
    denmark: 'Denmark',
    finland: 'Finland',
    portugal: 'Portugal',
    greece: 'Greece',
    yugoslavia: 'Yugoslavia',
    bulgaria: 'Bulgaria',
    turkey: 'Turkey',
    ireland: 'Ireland',
    lithuania: 'Lithuania',
    latvia: 'Latvia',
    estonia: 'Estonia',
  };
  return names[countryId] || countryId;
}
