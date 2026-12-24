/** Letters that look the same in both alphabets, the Latin one first. */
const TWINS: Array<[string, string]> = [
  ['A', 'А'], ['B', 'В'], ['C', 'С'], ['E', 'Е'], ['H', 'Н'], ['K', 'К'], ['M', 'М'], ['O', 'О'],
  ['P', 'Р'], ['T', 'Т'], ['X', 'Х'], ['Y', 'У'], ['a', 'а'], ['c', 'с'], ['e', 'е'], ['o', 'о'],
  ['p', 'р'], ['x', 'х'], ['y', 'у'],
]
const LATIN = new Map(TWINS.map(([latin, cyrillic]) => [cyrillic, latin]))
const CYRILLIC = new Map(TWINS)
/** Abbreviations of only such letters that reports print in Latin. */
const LATIN_NAMES = new Set(['HCT', 'MCH', 'MCHC', 'PCT', 'PT', 'TTC', 'CK', 'CEA', 'TPO'])

/** What the letters of a Russian unit are mistaken for. */
const UNIT_LETTERS: Record<string, string> = {
  a: 'а', b: 'ь', c: 'с', d: 'д', e: 'е', g: 'г', h: 'н', k: 'к', l: 'л', m: 'м', n: 'л', o: 'о',
  p: 'р', r: 'г', t: 'т', y: 'у', π: 'л', γ: 'г', 4: 'ч',
}
const RUSSIAN_UNIT =
  /^(?:(?:мк|м|н|п)?(?:моль|г)\/(?:л|дл|мл)|(?:тыс|млн|мнл)\.?\/мкл|(?:мк|м)?ме\/(?:л|мл)|ед\/(?:л|мл)|мм\/(?:ч|час))$/
const ENGLISH_UNIT =
  /^(?:(?:[munpμ]|mc)?(?:mol|g|u|iu)\/(?:l|dl|ml)|(?:thousand|million|cells)\/ul|mm\/(?:h|hr))$/i

const replaceAll = (word: string, letters: Map<string, string>) =>
  [...word].map((letter) => letters.get(letter) ?? letter).join('')

/** One alphabet for a word: "МCV" is printed "MCV", "LПНП" is printed "ЛПНП". */
function repairWord(word: string): string {
  const latin = replaceAll(word, LATIN)
  if (LATIN_NAMES.has(latin)) return latin
  const cyrillic = replaceAll(word, CYRILLIC)
  if (!/[а-яё]/i.test(latin)) return latin
  if (!/[a-z]/i.test(cyrillic)) return cyrillic
  return /^L(?=П|НП)/.test(cyrillic) ? `Л${cyrillic.slice(1)}` : word
}

/** The small power in "10⁹/л" is often lost; the parser then takes the only one that fits. */
function repairPower(unit: string): string | null {
  const match = unit.match(/^[xхX×*]?10(\D?.{0,3})\/(.*)$/i)
  if (!match) return null
  const power = match[1].replace(/\D/g, '')
  const volume = match[2].toLowerCase()
  if (/^[лlnπ]?$/.test(volume)) return `10^${power === '9' || power === '12' ? power : ''}/л`
  if (/^(?:мкл|мкπ|mkl|ul)$/.test(volume) && (power === '3' || power === '6')) return `10^${power}/мкл`
  return null
}

function repairUnit(unit: string): string {
  const power = repairPower(unit)
  if (power) return power
  if (ENGLISH_UNIT.test(unit)) return unit
  const russian = [...unit.toLowerCase()].map((letter) => UNIT_LETTERS[letter] ?? letter).join('').replace('лы/', 'ль/')
  return RUSSIAN_UNIT.test(russian) ? russian : unit
}

/**
 * Repairs what the recognition of a photo typically confuses: letters of the two
 * alphabets and units. It never changes a digit of a value.
 */
export function repairText(line: string): string {
  return (
    line
      .normalize('NFKC')
      // The value may touch its unit: "4.80тыс/мкл", "11.7г/дл".
      .replace(/(\d)(?=\p{L}{1,5}\/\p{L})/gu, '$1 ')
      .replace(/(?<!\p{L})[НH][ЬьbB6][АA][1lIі][сcСC](?!\p{L})/gu, 'HbA1c')
      .replace(/(?<!\p{L})[НH][ЬьbB](?!\p{L})/gu, 'Hb')
      .replace(/(?<=\d\S? )n[rг](?= |$)/g, 'пг')
      .replace(/\S+\/\S*/g, repairUnit)
      .replace(/\p{L}+/gu, repairWord)
  )
}
