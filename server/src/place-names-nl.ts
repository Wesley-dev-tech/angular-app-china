/**
 * Dutch names of countries and cities, following the Nederlandse Taalunie.
 *
 * Source: Nederlandse Taalunie, Commissie Aardrijkskundige Namen, "Buitenlandse aardrijkskundige
 * namen" (https://namen.taalunie.org), the country list (/landen) and the page of every country
 * (/land/<code>), consulted on 2 December 2026.
 *
 * How the Taalunie works: a foreign place keeps its own name (the endonym, e.g. München,
 * Shanghai, Mumbai) unless the list gives a Dutch name (an exonym, e.g. Aken, Keulen, Peking,
 * Parijs). Names under "Historische benamingen" are no longer the norm (Sjanghai, Kanton,
 * Bombay, Saigon).
 *
 * The geocoder (Open-Meteo, data from GeoNames) answers with Dutch names that mostly follow that
 * norm. Where it does not, CITY_NAMES below puts it right. Belgian and Dutch places are not
 * foreign names: their Dutch names (Luik, Bergen, Den Haag) stay as the geocoder gives them.
 */

/**
 * Every country by ISO 3166-1 code, with the Dutch name from the Taalunie list. Where the list
 * gives two names, the one it calls the most used or official is taken (noted).
 */
export const COUNTRY_NAMES: Readonly<Record<string, string>> = {
  AD: 'Andorra',
  AE: 'Verenigde Arabische Emiraten',
  AF: 'Afghanistan',
  AG: 'Antigua en Barbuda',
  AI: 'Anguilla',
  AL: 'Albanië',
  AM: 'Armenië',
  AO: 'Angola',
  AQ: 'Antarctica',
  AR: 'Argentinië',
  AS: 'Amerikaans-Samoa',
  AT: 'Oostenrijk',
  AU: 'Australië',
  AW: 'Aruba',
  AX: 'Åland',
  AZ: 'Azerbeidzjan',
  BA: 'Bosnië en Herzegovina',
  BB: 'Barbados',
  BD: 'Bangladesh',
  BE: 'België',
  BF: 'Burkina Faso',
  BG: 'Bulgarije',
  BH: 'Bahrein',
  BI: 'Burundi',
  BJ: 'Benin',
  BL: 'Saint-Barthélemy',
  BM: 'Bermuda',
  BN: 'Brunei',
  // Taalunie: Bolivië is "vrijwel alleen in Vlaanderen gebruikelijk", Bolivia is also listed.
  BO: 'Bolivia',
  BQ: 'Caribisch-Nederland',
  BR: 'Brazilië',
  BS: "Bahama's",
  BT: 'Bhutan',
  BV: 'Bouvet',
  BW: 'Botswana',
  // Taalunie: "Voor officiële teksten wordt Belarus gebruikt."
  BY: 'Belarus',
  BZ: 'Belize',
  CA: 'Canada',
  CC: 'Cocoseilanden',
  CD: 'Congo (Kinshasa)',
  CF: 'Centraal-Afrikaanse Republiek',
  CG: 'Congo (Brazzaville)',
  CH: 'Zwitserland',
  CI: 'Ivoorkust',
  CK: 'Cookeilanden',
  CL: 'Chili',
  CM: 'Kameroen',
  CN: 'China',
  CO: 'Colombia',
  CR: 'Costa Rica',
  CU: 'Cuba',
  CV: 'Kaapverdië',
  CW: 'Curaçao',
  CX: 'Christmaseiland',
  CY: 'Cyprus',
  CZ: 'Tsjechië',
  DE: 'Duitsland',
  DJ: 'Djibouti',
  DK: 'Denemarken',
  DM: 'Dominica',
  DO: 'Dominicaanse Republiek',
  DZ: 'Algerije',
  EC: 'Ecuador',
  EE: 'Estland',
  EG: 'Egypte',
  EH: 'Westelijke Sahara',
  ER: 'Eritrea',
  ES: 'Spanje',
  ET: 'Ethiopië',
  FI: 'Finland',
  FJ: 'Fiji',
  FK: 'Falklandeilanden',
  FM: 'Micronesië',
  FO: 'Faeröer',
  FR: 'Frankrijk',
  GA: 'Gabon',
  // The code GB is the whole United Kingdom, not only Great Britain.
  GB: 'Verenigd Koninkrijk',
  GD: 'Grenada',
  GE: 'Georgië',
  GF: 'Frans-Guyana',
  GG: 'Guernsey',
  GH: 'Ghana',
  GI: 'Gibraltar',
  GL: 'Groenland',
  GM: 'Gambia',
  GN: 'Guinee',
  GP: 'Guadeloupe',
  GQ: 'Equatoriaal-Guinea',
  GR: 'Griekenland',
  GS: 'Zuid-Georgia en de Zuidelijke Sandwicheilanden',
  GT: 'Guatemala',
  GU: 'Guam',
  GW: 'Guinee-Bissau',
  GY: 'Guyana',
  HK: 'Hongkong',
  HM: 'Heard en McDonaldeilanden',
  HN: 'Honduras',
  HR: 'Kroatië',
  HT: 'Haïti',
  HU: 'Hongarije',
  ID: 'Indonesië',
  IE: 'Ierland',
  IL: 'Israël',
  IM: 'Man',
  IN: 'India',
  IQ: 'Irak',
  IR: 'Iran',
  IS: 'IJsland',
  IT: 'Italië',
  JE: 'Jersey',
  JM: 'Jamaica',
  JO: 'Jordanië',
  JP: 'Japan',
  KE: 'Kenia',
  KG: 'Kirgizië',
  KH: 'Cambodja',
  KI: 'Kiribati',
  KM: 'Comoren',
  KN: 'Saint Kitts en Nevis',
  KP: 'Noord-Korea',
  KR: 'Zuid-Korea',
  KW: 'Koeweit',
  KY: 'Kaaimaneilanden',
  KZ: 'Kazachstan',
  LA: 'Laos',
  LB: 'Libanon',
  LC: 'Saint Lucia',
  LI: 'Liechtenstein',
  LK: 'Sri Lanka',
  LR: 'Liberia',
  LS: 'Lesotho',
  LT: 'Litouwen',
  LU: 'Luxemburg',
  LV: 'Letland',
  LY: 'Libië',
  MA: 'Marokko',
  MC: 'Monaco',
  MD: 'Moldavië',
  ME: 'Montenegro',
  MF: 'Sint-Maarten (Frankrijk)',
  MG: 'Madagaskar',
  MH: 'Marshalleilanden',
  MK: 'Noord-Macedonië',
  ML: 'Mali',
  MM: 'Myanmar',
  MN: 'Mongolië',
  MO: 'Macau',
  MP: 'Noordelijke Marianen',
  MQ: 'Martinique',
  MR: 'Mauritanië',
  MS: 'Montserrat',
  MT: 'Malta',
  MU: 'Mauritius',
  // Taalunie: "'Malediven' is de meest gebruikte vorm in het Nederlands."
  MV: 'Malediven',
  MW: 'Malawi',
  MX: 'Mexico',
  MY: 'Maleisië',
  MZ: 'Mozambique',
  NA: 'Namibië',
  NC: 'Nieuw-Caledonië',
  NE: 'Niger',
  NF: 'Norfolk',
  NG: 'Nigeria',
  NI: 'Nicaragua',
  NL: 'Nederland',
  NO: 'Noorwegen',
  NP: 'Nepal',
  NR: 'Naoëro',
  NU: 'Niue',
  NZ: 'Nieuw-Zeeland',
  OM: 'Oman',
  PA: 'Panama',
  PE: 'Peru',
  PF: 'Frans-Polynesië',
  PG: 'Papoea-Nieuw-Guinea',
  PH: 'Filipijnen',
  PK: 'Pakistan',
  PL: 'Polen',
  PM: 'Saint-Pierre en Miquelon',
  PN: 'Pitcairneilanden',
  PR: 'Puerto Rico',
  PS: 'Palestina',
  PT: 'Portugal',
  PW: 'Palau',
  PY: 'Paraguay',
  QA: 'Qatar',
  RE: 'Réunion',
  RO: 'Roemenië',
  RS: 'Servië',
  RU: 'Rusland',
  RW: 'Rwanda',
  SA: 'Saoedi-Arabië',
  SB: 'Salomonseilanden',
  SC: 'Seychellen',
  // Taalunie: "'Soedan' is de meest gebruikte vorm in het Nederlands."
  SD: 'Soedan',
  SE: 'Zweden',
  SG: 'Singapore',
  SH: 'Sint-Helena, Ascension en Tristan da Cunha',
  SI: 'Slovenië',
  SJ: 'Spitsbergen',
  // Taalunie: Slovakije is "vrijwel alleen in Vlaanderen gebruikelijk".
  SK: 'Slowakije',
  SL: 'Sierra Leone',
  SM: 'San Marino',
  SN: 'Senegal',
  SO: 'Somalië',
  SR: 'Suriname',
  SS: 'Zuid-Soedan',
  ST: 'Sao Tomé en Principe',
  SV: 'El Salvador',
  SX: 'Sint-Maarten (Nederland)',
  SY: 'Syrië',
  SZ: 'Swaziland',
  TC: 'Turks- en Caicoseilanden',
  TD: 'Tsjaad',
  TF: 'Franse Zuidelijke Gebieden',
  TG: 'Togo',
  TH: 'Thailand',
  TJ: 'Tadzjikistan',
  TK: 'Tokelau',
  TL: 'Oost-Timor',
  TM: 'Turkmenistan',
  TN: 'Tunesië',
  TO: 'Tonga',
  TR: 'Turkije',
  TT: 'Trinidad en Tobago',
  TV: 'Tuvalu',
  TW: 'Taiwan',
  TZ: 'Tanzania',
  UA: 'Oekraïne',
  // Taalunie: "'Oeganda' is de meest gebruikte vorm in het Nederlands."
  UG: 'Oeganda',
  UM: 'Amerikaanse Kleinere Afgelegen Eilanden',
  US: 'Verenigde Staten',
  UY: 'Uruguay',
  UZ: 'Oezbekistan',
  VA: 'Vaticaanstad',
  VC: 'Saint Vincent en de Grenadines',
  VE: 'Venezuela',
  VG: 'Britse Maagdeneilanden',
  VI: 'Amerikaanse Maagdeneilanden',
  VN: 'Vietnam',
  VU: 'Vanuatu',
  WF: 'Wallis en Futuna',
  WS: 'Samoa',
  XK: 'Kosovo',
  YE: 'Jemen',
  YT: 'Mayotte',
  ZA: 'Zuid-Afrika',
  ZM: 'Zambia',
  ZW: 'Zimbabwe',
};

/**
 * City names the geocoder gives that are not the Taalunie norm, per country: the old Dutch
 * name (under "Historische benamingen") or a Dutch form the list does not have, mapped to the
 * name the Taalunie list gives, or to the endonym when the list has no Dutch name.
 */
export const CITY_NAMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  // /land/af: hoofdstad Kaboel (Kabul: "vrijwel alleen in Nederland gebruikelijk").
  AF: { Kabul: 'Kaboel' },
  // /land/at: historisch Gratz.
  AT: { Gratz: 'Graz' },
  // /land/ch: historisch Lucern.
  CH: { Lucern: 'Luzern' },
  // /land/cl: hoofdstad Santiago ("Volledige plaatselijke naam: Santiago de Chile").
  CL: { 'Santiago de Chile': 'Santiago' },
  // /land/cn: historisch Kanton, Nanking, Sjanghai, Tientsin, Tsjoengking.
  CN: {
    Kanton: 'Guangzhou',
    Nanking: 'Nanjing',
    Sjanghai: 'Shanghai',
    Tientsin: 'Tianjin',
    Tsjoengking: 'Chongqing',
  },
  // /land/cz: historisch Austerlitz.
  CZ: { Austerlitz: 'Slavkov u Brna' },
  // /land/de: historisch Brunswijk, Dusseldorp, Frankfort, Gulik, Karl-Marx-Stadt, Munster.
  DE: {
    Brunswijk: 'Braunschweig',
    Dusseldorp: 'Düsseldorf',
    Frankfort: 'Frankfurt',
    Gulik: 'Jülich',
    'Karl-Marx-Stadt': 'Chemnitz',
    Munster: 'Münster',
  },
  // /land/dk: historisch Elseneur.
  DK: { Elseneur: 'Helsingør' },
  // /land/eg: historisch Kaïro.
  EG: { Kaïro: 'Caïro' },
  // /land/es: historisch Cadix, Sarragossa, Sint-Sebastiaan.
  ES: { Cadix: 'Cádiz', Sarragossa: 'Zaragoza', 'Sint-Sebastiaan': 'San Sebastián' },
  // /land/fr: historisch Atrecht, Dowaai, Kales, Kamerijk, Mulhuizen, Nizza, Robaais,
  // Rouaan, Rowaan, Toerkonje, Valencijn.
  FR: {
    Atrecht: 'Arras',
    Dowaai: 'Douai',
    Kales: 'Calais',
    Kamerijk: 'Cambrai',
    Mulhuizen: 'Mulhouse',
    Nizza: 'Nice',
    Robaais: 'Roubaix',
    Rouaan: 'Rouen',
    Rowaan: 'Rouen',
    Toerkonje: 'Tourcoing',
    Valencijn: 'Valenciennes',
  },
  // /land/gb-0: historisch Cambrits, Doveren, Edenburg, Edinburg, Glasgouw, Kantelberg.
  GB: {
    Cambrits: 'Cambridge',
    Doveren: 'Dover',
    Edenburg: 'Edinburgh',
    Edinburg: 'Edinburgh',
    Glasgouw: 'Glasgow',
    Kantelberg: 'Canterbury',
  },
  // /land/gr: historisch Iraklion, Thessalonica.
  GR: { Iraklion: 'Heraklion', Thessalonica: 'Thessaloniki' },
  // /land/in: historisch Benares, Bombay, Madras, Poona, Trivandrum. Calcutta and Bangalore
  // are the current Dutch names ("Heet sinds 2001 in het Engels 'Kolkata'"). Hyderabad is not
  // on the list, so it keeps its own name.
  IN: {
    Benares: 'Varanasi',
    Bengaluru: 'Bangalore',
    Bombay: 'Mumbai',
    Haiderabad: 'Hyderabad',
    Kolkata: 'Calcutta',
    Madras: 'Chennai',
    Poona: 'Pune',
    Trivandrum: 'Thiruvananthapuram',
  },
  // /land/it: historisch Assisië, Catanië, Florentië, Leghorn, Sienna.
  IT: {
    Assisië: 'Assisi',
    Catanië: 'Catania',
    Florentië: 'Florence',
    Leghorn: 'Livorno',
    Sienna: 'Siena',
  },
  // /land/jp: historisch Kioto.
  JP: { Kioto: 'Kyoto' },
  // /land/kz: historisch Alma-Ata.
  KZ: { 'Alma-Ata': 'Almaty' },
  // /land/mm: historisch Rangoon.
  MM: { Rangoon: 'Yangon' },
  // /land/mn: historisch Oelanbator.
  MN: { Oelanbator: 'Ulaanbaatar' },
  // /land/mx: hoofdstad Mexico-Stad.
  MX: { 'Mexico-stad': 'Mexico-Stad' },
  // /land/pl: historisch Breslau, Dantzig, Lods, Stettin; Gdańsk is the local name (the
  // geocoder leaves out the accent).
  PL: {
    Breslau: 'Wrocław',
    Dantzig: 'Gdańsk',
    Gdansk: 'Gdańsk',
    Lods: 'Łódź',
    Stettin: 'Szczecin',
  },
  // /land/ro: historisch Hermanstad, Kroonstad.
  RO: { Hermanstad: 'Sibiu', Kroonstad: 'Brașov' },
  // /land/ru: historisch Koningsbergen, Leningrad, Petrograd, Stalingrad.
  RU: {
    Koningsbergen: 'Kaliningrad',
    Leningrad: 'Sint-Petersburg',
    Petrograd: 'Sint-Petersburg',
    Stalingrad: 'Volgograd',
  },
  // /land/sa: historisch Djedda.
  SA: { Djedda: 'Jeddah' },
  // /land/se: Gothenburg is the current Dutch name, Gotenburg is historisch.
  SE: { Gotenburg: 'Gothenburg' },
  // /land/th: historisch Ajoethia, Ayuthia.
  TH: { Ajoethia: 'Ayutthaya', Ayuthia: 'Ayutthaya' },
  // /land/tr: historisch Adrianopel, Angora, Constantinopel, Smyrna.
  TR: { Adrianopel: 'Edirne', Angora: 'Ankara', Constantinopel: 'Istanbul', Smyrna: 'İzmir' },
  // /land/ua: hoofdstad Kiev; historisch Charkov, Dnjepropetrovsk, Kiew, Kiow, Lemberg, Lvov.
  UA: {
    Charkov: 'Charkiv',
    Dnjepropetrovsk: 'Dnipro',
    Kiew: 'Kiev',
    Kiow: 'Kiev',
    Kyiv: 'Kiev',
    Lemberg: 'Lviv',
    Lvov: 'Lviv',
  },
  // /land/vn: historisch Saigon (stad), zie Ho Chi Minhstad.
  VN: { Saigon: 'Ho Chi Minhstad' },
  // /land/za: historisch Pietersburg.
  ZA: { Pietersburg: 'Polokwane' },
};

/**
 * Names someone may type that the geocoder does not find as that city (it only searches its
 * Dutch and main names): the Taalunie name or an old name, with the name to search instead and
 * the country of the city. Checked against the geocoder on 2 December 2026: "Kiev" finds a
 * village in Russia, "Bombay" one in the United States, "Charkiv" and "Göteborg" nothing.
 */
export const SEARCH_NAMES: Readonly<Record<string, { search: string; countryCode: string }>> = {
  'alma-ata': { search: 'Almaty', countryCode: 'KZ' },
  bangalore: { search: 'Bengaluru', countryCode: 'IN' },
  bombay: { search: 'Mumbai', countryCode: 'IN' },
  breslau: { search: 'Wrocław', countryCode: 'PL' },
  charkiv: { search: 'Charkov', countryCode: 'UA' },
  göteborg: { search: 'Gotenburg', countryCode: 'SE' },
  kaboel: { search: 'Kabul', countryCode: 'AF' },
  kiev: { search: 'Kyiv', countryCode: 'UA' },
  leningrad: { search: 'Sint-Petersburg', countryCode: 'RU' },
  madras: { search: 'Chennai', countryCode: 'IN' },
  saigon: { search: 'Ho Chi Minhstad', countryCode: 'VN' },
};

/** The Dutch country name by code, or the given name for a code the list does not have. */
export function countryName(countryCode: string, fallback = ''): string {
  return COUNTRY_NAMES[countryCode.toUpperCase()] ?? fallback;
}

/** The Taalunie name of a city, given the name from the geocoder and its country. */
export function cityName(countryCode: string, name: string): string {
  return CITY_NAMES[countryCode.toUpperCase()]?.[name] ?? name;
}

/**
 * Country names as Visual Crossing writes them at the end of an address (in the language of
 * the country, sometimes in English), mapped to the code. Only used when the geocoder did not
 * know the city; anything not in this list shows no country.
 */
const LOCAL_COUNTRY_NAMES: Readonly<Record<string, string>> = {
  belgië: 'BE',
  belgique: 'BE',
  belgien: 'BE',
  belgium: 'BE',
  nederland: 'NL',
  netherlands: 'NL',
  deutschland: 'DE',
  germany: 'DE',
  france: 'FR',
  luxembourg: 'LU',
  lëtzebuerg: 'LU',
  luxemburg: 'LU',
  'united kingdom': 'GB',
  uk: 'GB',
  ireland: 'IE',
  italia: 'IT',
  italy: 'IT',
  españa: 'ES',
  spain: 'ES',
  portugal: 'PT',
  österreich: 'AT',
  austria: 'AT',
  schweiz: 'CH',
  suisse: 'CH',
  svizzera: 'CH',
  switzerland: 'CH',
  danmark: 'DK',
  sverige: 'SE',
  norge: 'NO',
  suomi: 'FI',
  polska: 'PL',
  česko: 'CZ',
  magyarország: 'HU',
  ελλάδα: 'GR',
  türkiye: 'TR',
  'united states': 'US',
  usa: 'US',
  canada: 'CA',
  australia: 'AU',
};

/** The Dutch country name for the last part of an address, or undefined when unknown. */
export function countryOfAddress(address: string): string | undefined {
  const parts = address.split(',').map((part) => part.trim());
  if (parts.length < 2) return undefined;
  const code = LOCAL_COUNTRY_NAMES[parts.at(-1)!.toLocaleLowerCase('nl')];
  return code ? COUNTRY_NAMES[code] : undefined;
}
