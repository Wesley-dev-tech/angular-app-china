import type { AnimalKey, Element, ElementKey, Force, ForceKey } from './types.ts';

/**
 * The self-made data of the Chinese zodiac: five elements, two forces and twelve animals.
 * All texts are in Dutch, the characters in simplified Chinese with pinyin.
 */

export const ELEMENTS: Record<ElementKey, Element> = {
  wood: {
    key: 'wood',
    name: 'Hout',
    hanzi: '木',
    pinyin: 'mù',
    description: 'Hout staat voor groei, creativiteit en vrijgevigheid. Je wil vooruit en neemt anderen mee.',
  },
  fire: {
    key: 'fire',
    name: 'Vuur',
    hanzi: '火',
    pinyin: 'huǒ',
    description: 'Vuur staat voor passie, moed en enthousiasme. Je steekt anderen aan met je energie.',
  },
  earth: {
    key: 'earth',
    name: 'Aarde',
    hanzi: '土',
    pinyin: 'tǔ',
    description: 'Aarde staat voor stabiliteit, geduld en zorg. Op jou kan men bouwen.',
  },
  metal: {
    key: 'metal',
    name: 'Metaal',
    hanzi: '金',
    pinyin: 'jīn',
    description: 'Metaal staat voor wilskracht, discipline en rechtvaardigheid. Je houdt vol tot het af is.',
  },
  water: {
    key: 'water',
    name: 'Water',
    hanzi: '水',
    pinyin: 'shuǐ',
    description: 'Water staat voor wijsheid, intuïtie en soepelheid. Je vindt altijd een weg.',
  },
};

export const FORCES: Record<ForceKey, Force> = {
  yin: {
    key: 'yin',
    name: 'Yin',
    hanzi: '阴',
    pinyin: 'yīn',
    description: 'Yin is de rustige kracht: bedachtzaam, zacht en naar binnen gericht.',
  },
  yang: {
    key: 'yang',
    name: 'Yang',
    hanzi: '阳',
    pinyin: 'yáng',
    description: 'Yang is de actieve kracht: ondernemend, open en naar buiten gericht.',
  },
};

/** One animal as it is kept here; zodiac.ts turns it into the public `Animal`. */
export interface AnimalRecord {
  key: AnimalKey;
  name: string;
  hanzi: string;
  pinyin: string;
  emoji: string;
  element: ElementKey;
  force: ForceKey;
  traits: string[];
  luckyNumbers: number[];
  /** Characteristics of people born in this sign. */
  features: string[];
  /** Sayings in the style of a fortune cookie. */
  quotes: string[];
}

/** In the order of the cycle: the rat is first, the pig is last. */
export const ANIMALS: readonly AnimalRecord[] = [
  {
    key: 'rat',
    name: 'Rat',
    hanzi: '鼠',
    pinyin: 'shǔ',
    emoji: '🐀',
    element: 'water',
    force: 'yang',
    traits: ['slim', 'vindingrijk', 'charmant', 'spaarzaam'],
    luckyNumbers: [2, 3],
    features: [
      'Ratten zien kansen waar anderen alleen problemen zien.',
      'Een Rat is een geboren netwerker en vergeet zelden een gezicht.',
      'Ratten sparen graag en zijn zelden onvoorbereid.',
    ],
    quotes: [
      'Wie als eerste opstaat, kiest de beste korrel.',
      'Een kleine stap vandaag is een volle voorraadkast morgen.',
      'Slimheid opent deuren die kracht gesloten houdt.',
    ],
  },
  {
    key: 'ox',
    name: 'Os',
    hanzi: '牛',
    pinyin: 'niú',
    emoji: '🐂',
    element: 'earth',
    force: 'yin',
    traits: ['betrouwbaar', 'geduldig', 'sterk', 'vastberaden'],
    luckyNumbers: [1, 4],
    features: [
      'Ossen werken rustig door tot het werk echt af is.',
      'Een Os belooft weinig, maar houdt altijd woord.',
      'Ossen houden van vaste gewoontes en een opgeruimd huis.',
    ],
    quotes: [
      'De akker wordt voor na voor geploegd, niet in één ruk.',
      'Geduld draagt de zwaarste last het verst.',
      'Wie traag en zeker stapt, struikelt niet.',
    ],
  },
  {
    key: 'tiger',
    name: 'Tijger',
    hanzi: '虎',
    pinyin: 'hǔ',
    emoji: '🐅',
    element: 'wood',
    force: 'yang',
    traits: ['moedig', 'zelfzeker', 'gepassioneerd', 'onvoorspelbaar'],
    luckyNumbers: [1, 3, 4],
    features: [
      'Tijgers nemen graag de leiding en schrikken niet van risico.',
      'Een Tijger komt op voor wie zwakker staat.',
      'Tijgers vervelen zich snel en zoeken altijd een nieuwe uitdaging.',
    ],
    quotes: [
      'Wie de berg niet op durft, ziet het dal nooit van boven.',
      'Moed is geen gebrek aan angst, maar een stap vooruit.',
      'Een tijger vraagt de weg niet, hij maakt er een.',
    ],
  },
  {
    key: 'rabbit',
    name: 'Konijn',
    hanzi: '兔',
    pinyin: 'tù',
    emoji: '🐇',
    element: 'wood',
    force: 'yin',
    traits: ['vriendelijk', 'elegant', 'voorzichtig', 'diplomatisch'],
    luckyNumbers: [3, 4, 6],
    features: [
      'Konijnen vermijden ruzie en zoeken altijd de harmonie.',
      'Een Konijn heeft oog voor mooie dingen en een warm huis.',
      'Konijnen luisteren goed en geven doordacht advies.',
    ],
    quotes: [
      'Een zacht woord opent ook de zwaarste poort.',
      'Wie rustig luistert, hoort wat anderen missen.',
      'Het slimme konijn heeft drie uitgangen in zijn hol.',
    ],
  },
  {
    key: 'dragon',
    name: 'Draak',
    hanzi: '龙',
    pinyin: 'lóng',
    emoji: '🐉',
    element: 'earth',
    force: 'yang',
    traits: ['krachtig', 'ambitieus', 'charismatisch', 'gul'],
    luckyNumbers: [1, 6, 7],
    features: [
      'Draken dromen groot en krijgen anderen mee in hun plan.',
      'De Draak is het enige fabeldier van de dierenriem en geldt als geluksbrenger.',
      'Draken stellen hoge eisen, vooral aan zichzelf.',
    ],
    quotes: [
      'Een draak wacht niet op wind, hij maakt de storm.',
      'Wie groot droomt, moet ook hoog durven vliegen.',
      'Geluk volgt wie zijn vleugels gebruikt.',
    ],
  },
  {
    key: 'snake',
    name: 'Slang',
    hanzi: '蛇',
    pinyin: 'shé',
    emoji: '🐍',
    element: 'fire',
    force: 'yin',
    traits: ['wijs', 'intuïtief', 'mysterieus', 'elegant'],
    luckyNumbers: [2, 8, 9],
    features: [
      'Slangen denken eerst lang na en handelen dan in één keer.',
      'Een Slang vertrouwt op zijn intuïtie en zit er zelden naast.',
      'Slangen houden hun plannen graag voor zichzelf tot ze klaar zijn.',
    ],
    quotes: [
      'Wie stil is, hoort het gras groeien.',
      'Wijsheid komt van kijken, niet van haasten.',
      'Een slang die vervelt, laat het oude zonder spijt achter.',
    ],
  },
  {
    key: 'horse',
    name: 'Paard',
    hanzi: '马',
    pinyin: 'mǎ',
    emoji: '🐎',
    element: 'fire',
    force: 'yang',
    traits: ['energiek', 'vrij', 'vrolijk', 'ongeduldig'],
    luckyNumbers: [2, 3, 7],
    features: [
      'Paarden hebben ruimte nodig en houden niet van strakke regels.',
      'Een Paard brengt leven in elk gezelschap.',
      'Paarden beginnen vol vuur en leren onderweg volhouden.',
    ],
    quotes: [
      'Een paard leert de weg kennen door hem te lopen.',
      'Wie vrij wil galopperen, moet eerst de poort openen.',
      'Verre reizen tonen de kracht van het paard.',
    ],
  },
  {
    key: 'goat',
    name: 'Geit',
    hanzi: '羊',
    pinyin: 'yáng',
    emoji: '🐐',
    element: 'earth',
    force: 'yin',
    traits: ['zachtaardig', 'creatief', 'meelevend', 'bescheiden'],
    luckyNumbers: [2, 7],
    features: [
      'Geiten hebben een artistieke kant en veel verbeelding.',
      'Een Geit voelt snel aan hoe het met anderen gaat.',
      'Geiten werken het liefst samen in een rustige sfeer.',
    ],
    quotes: [
      'Zachtheid slijt de hardste steen.',
      'Wie deelt van zijn weide, eet nooit alleen.',
      'Een rustig hart vindt overal groen gras.',
    ],
  },
  {
    key: 'monkey',
    name: 'Aap',
    hanzi: '猴',
    pinyin: 'hóu',
    emoji: '🐒',
    element: 'metal',
    force: 'yang',
    traits: ['speels', 'nieuwsgierig', 'gevat', 'handig'],
    luckyNumbers: [4, 9],
    features: [
      'Apen lossen problemen op met humor en een slimme omweg.',
      'Een Aap leert snel en wil alles zelf uitproberen.',
      'Apen zijn graag het middelpunt van het gezelschap.',
    ],
    quotes: [
      'Wie van tak naar tak springt, kent het hele bos.',
      'Een lach is de kortste weg tussen twee mensen.',
      'Nieuwsgierigheid is de sleutel van elke deur.',
    ],
  },
  {
    key: 'rooster',
    name: 'Haan',
    hanzi: '鸡',
    pinyin: 'jī',
    emoji: '🐓',
    element: 'metal',
    force: 'yin',
    traits: ['eerlijk', 'ijverig', 'punctueel', 'trots'],
    luckyNumbers: [5, 7, 8],
    features: [
      'Hanen zeggen waar het op staat en houden van orde.',
      'Een Haan is vroeg uit de veren en plant zijn dag tot in detail.',
      'Hanen zien er graag verzorgd uit en vallen op.',
    ],
    quotes: [
      'De haan die kraait, wekt het hele dorp.',
      'Wie de dag vroeg groet, heeft de zon aan zijn kant.',
      'Eerlijke woorden zijn kort, maar dragen ver.',
    ],
  },
  {
    key: 'dog',
    name: 'Hond',
    hanzi: '狗',
    pinyin: 'gǒu',
    emoji: '🐕',
    element: 'earth',
    force: 'yang',
    traits: ['trouw', 'eerlijk', 'beschermend', 'rechtvaardig'],
    luckyNumbers: [3, 4, 9],
    features: [
      'Honden zijn trouw aan hun vrienden, in goede en slechte dagen.',
      'Een Hond heeft een sterk gevoel voor wat eerlijk is.',
      'Honden maken zich snel zorgen, vooral om anderen.',
    ],
    quotes: [
      'Een trouwe vriend is meer waard dan een volle beurs.',
      'Wie waakt over anderen, slaapt zelf met een gerust hart.',
      'Vertrouwen groeit traag, maar wortelt diep.',
    ],
  },
  {
    key: 'pig',
    name: 'Varken',
    hanzi: '猪',
    pinyin: 'zhū',
    emoji: '🐖',
    element: 'water',
    force: 'yin',
    traits: ['gul', 'oprecht', 'levensgenieter', 'verdraagzaam'],
    luckyNumbers: [2, 5, 8],
    features: [
      'Varkens genieten van lekker eten en goed gezelschap.',
      'Een Varken gelooft in het goede van de mens.',
      'Varkens maken af waar ze aan beginnen, zonder veel lawaai.',
    ],
    quotes: [
      'Een gul hart heeft altijd een volle tafel.',
      'Wie tevreden is, is rijker dan de keizer.',
      'Geluk klopt aan bij wie de deur open laat.',
    ],
  },
];

export const ANIMAL_KEYS: readonly AnimalKey[] = ANIMALS.map((a) => a.key);
