import type { SymptomId } from './symptoms'

/**
 * Finds urgent symptoms in the words of the person, in Russian, Kazakh and English at once,
 * because people write in another language than the one of the page.
 *
 * It compares word stems and understands no sentences: "no chest pain" is found as well. That
 * is on purpose. A false alarm can be taken back with one tap, a missed symptom cannot be
 * seen. Whatever is not found is called "not recognised", never harmless.
 *
 * The text has small letters, single spaces and no "ё".
 */

/**
 * One of the word stems at the start of a word. Without a look-behind: Safari before 16.4 does
 * not know it, and the whole site would stay empty there.
 */
const word = (stems: string) => `(?:^|[^\\p{L}\\p{N}])(?:${stems})`

const find = (source: string) => new RegExp(source, 'gu')

/** Both words in one sentence, in any order, at most `gap` characters apart. */
function near(first: string, second: string, gap = 40): RegExp[] {
  const between = `[^.!?;\\n]{0,${gap}}?`
  return [
    find(`${word(first)}\\p{L}*${between}${word(second)}\\p{L}*`),
    find(`${word(second)}\\p{L}*${between}${word(first)}\\p{L}*`),
  ]
}

const PAIN =
  'бол[иья]|болел|побал|заболел|давит|давле?ни[ея] в|давящ|сдавл|сжима|сжат|жмет|жжет|жжен|печет|колет|колит|' +
  'покалыва|колющ|ноет|ноющ|щемит|режет|тяжест|тяжело в|дискомфорт|спазм|' +
  'ауыр|ауру|қыс|шанш|сызда|күй|аши|ашы|' +
  'прихват|приступ|pain|ach|hurt|tight|sitting|weight|pressure|squeez|burn|heav|discomfort|crush'
/** "Not very strong" is taken out before, see `normalize`. */
const SEVERE =
  'сильн|остр|резк|внезапн|невыносим|нестерпим|невозможн|адск|дик|ужасн|страшн|жутк|кинжальн|' +
  'қатты|кенет|шыдатпа|шыдай алма|төзгісіз|' +
  'severe|sudden|unbearabl|excruciat|terribl|worst|intens|extrem|awful|sharp'
const HEAD = 'голов|бас(?:ым|ы|ымның|та)?(?!\\p{L})|head|migraine|мигрен'
const LIMB_OR_FACE = 'лиц|рук|ног|щек|губ|половин|сторон|бет|қол|аяқ|аяғ|жағ|жақ|face|arm|leg|hand|side|half'
const MOUTH = 'лиц|губ|язык|горл|глотк|гортан|бет|ерін|ерн|тіл|тамақ|тамағ|жұтқыншақ|face|lip|tongue|throat|mouth'
const BLOOD = 'кров|қан(?!т|д[аы]й|ш|а[тғ])|blood'

export const FINDERS: Record<SymptomId, RegExp[]> = {
  chest_pain: [
    ...near('груд|серд|кеуде|көкірег|көкірек|төс|жүре[кг]|chest|heart|breastbone', PAIN),
    find(`${word('стенокард|инфаркт|heart attack')}\\p{L}*`),
    ...near('отда[ею]т|боль ид[её]т|иррадиир|радиир|spread|radiat|тарал|беріл', 'рук|челюст|лопатк|ше[юяие]|arm|jaw|neck|қол|жақ|мойын'),
    ...near('лев[а-я]+ рук|left arm|jaw|сол қол', 'бол[иья]|ноет|немеет|онем|pain|hurt|numb|ach|ауыр|ұйы'),
  ],
  breathing: [
    find(`${word('о[тд]*[ыи]шк|задых|удуш|ентік|ентіг|тұншы|breathless|choking|suffocat|short(?:ness)? of breath|out of breath')}\\p{L}*`),
    ...near('дыш|дыха|вдох|breath', 'трудн|тяж|не мог|сложн|затрудн|плох|сбива|не получ|больно|trouble|difficult|hard|can.?t|cannot|can not|struggl|unable'),
    ...near('возду[хш]', 'не хват|нехват|мало'),
    ...near('тыныс|дем', 'ала алма|қиын|тары|жетпе|қысыл|ауыр'),
    ...near('ауа', 'жетпе|жетіспе'),
  ],
  stroke: [
    find(`${word('инсульт|паралич|парализ|паралик|stroke|paraly[sz]|шал бол')}\\p{L}*`),
    ...near('онем|неме|слаб|ослаб|перекос|перекош|асимметр|не слуша|не поднима|не двига|не чувству|отня[лт]|отказ|обвис|опусти|ұйы|жансыз|әлсіз|әлсіре|қисай|көтере алма|қозғалт|numb|weak|droop|can.?t move|can.?t lift', `${LIMB_OR_FACE}|рот|рта|mouth`),
    ...near('реч|язык|говор|сөйле|speech|speak|talk', 'невнят|наруш|заплет|трудн|не мог|путан|пропал|ала алма|алма|қиын|бұзыл|slur|trouble|difficult|can.?t|cannot|unable'),
    find(`${word('тілі?м? (?:күрмел|байлан)|slurred')}\\p{L}*`),
    ...near('зрени|глаз|вид[еи]|көз|көру|sight|vision|eye', 'пропал|потер|исчез|внезапн|резко|двоит|не вид|ослеп|перестал|көрмей|кенет|нашар|lost|loss|sudden|double|blind'),
  ],
  fainting: [
    find(`${word('обморо|сознани|спутан|эпилеп|сандыра|талып|талма|тырыс|конвульс|unconscious|faint|passed out|passing out|black(?:ed)? out|blackout|seizure|convuls|confus|epilep')}\\p{L}*`),
    find(`${word('отключил|темнеет в глаз|потемнело в глаз|көзім қарауыт')}\\p{L}*`),
    find(`${word('судорог')}(?!\\p{L}*[^.!?;\\n]{0,20}(?:ног|икр))\\p{L}*`),
    ...near('ес(?:і|ім|інен|імнен|тен|імді|ін)(?!\\p{L})', 'тан|жоғалт|ауыс|кет'),
  ],
  bleeding: [
    find(`${word('кровотеч|bleeding|haemorrhag|hemorrhag')}\\p{L}*`),
    ...near(BLOOD, 'рвот|рвет|вырвал|тошн|кашл|кашел|мокрот|харка|құс|жөтел|қақыры|vomit|cough|throw|threw|phlegm|sputum', 25),
    ...near(BLOOD, 'не остан|хлещ|тоқтама|won.?t stop|not stop', 25),
    ...near(BLOOD, 'изо рта|из рта|горлом|ауыздан|аузымнан|from (?:my )?mouth', 15),
    ...near('қан', 'кетіп|кетуде|кету'),
  ],
  headache: [
    ...near(HEAD, SEVERE),
    ...near(HEAD, 'раскалыва|разрыва|взрыва|лопа|жарыл|splitting|explod|thunderclap'),
    ...near('температур|жар|лихорад|қызу|fever', 'затыл|ше[яюие]|желке|мойын|stiff neck|neck'),
  ],
  severe_pain: [
    ...near(SEVERE, 'бол[иья]|болел|боле[вт]|резь|рези|режет|скрутил|крутит|колик|ауыр|ауру|шанш|pain|ach|hurt|cramp', 25),
    find(`${word('умираю от боли|не могу терпеть|острый живот|аппендицит|appendicitis|соқырішек|agony')}`),
  ],
  allergy: [
    ...near('отек|отеч|опух|распух|раздул|припух|ісін|ісік|ісіп|домбық|swell|swollen|puffy|closing up', MOUTH),
    find(`${word('анафилак|квинке|anaphyla')}\\p{L}*`),
  ],
  high_sugar: [...near('ацетон|фрукт|груш|жеміс|acetone|fruity', 'рот|рта|дыхан|запах|пахн|ауыз|аузы|иіс|breath|smell')],
  self_harm: [
    find(`${word('суицид|самоуби|suicid|self.?harm|kill myself|hurt(?:ing)? myself|harm(?:ing)? (?:myself|yourself)|not want(?:ing)? to live|end(?:ing)? my life|want to die|don.?t want to live|no reason to live|better off dead')}\\p{L}*`),
    find(`${word('покончить с (?:собой|жизнью)|(?:не хо[чт]\\p{L}*|нет желания|нежелани\\p{L}*) (?:больше )?жить|жить (?:больше )?не хо[чт]|(?:нет смысла|незачем|зачем) жить|меня не было|не хочется (?:больше )?жить|хо[чт]\\p{L}* умереть|хочется умереть|уби(?:ть|ю) себя|наврежу себе|навредить себе|вред себе|себе вред|(?:по)?рез(?:ать|ал\\p{L}*|жу) (?:себя|вены)|вскры\\p{L}* вены')}`),
    find(`${word('өз.?өзі\\p{L}* (?:қол|зиян)|өзіме (?:зиян|қол)|өлгім кел|өлгісі кел|өмір сүргім келме')}\\p{L}*`),
  ],
  leg: [
    ...near('отек|отеч|опух|распух|раздул|припух|ісін|ісік|ісіп|swell|swollen', 'ног[аеу](?!\\p{L})|голен|икр[аыеу](?!\\p{L})|бедр|аяқ|аяғ|балтыр|leg(?!\\p{L})|calf|thigh'),
    find(`${word('тромбоз|тромб(?!о)|blood clot|dvt')}\\p{L}*`),
  ],
  jaundice: [
    find(`${word('желтух|jaundice|сары ауру')}\\p{L}*`),
    ...near('желт|пожелт|сарғ|сары|yellow', 'глаз|кож|склер|белк|лиц|көз|тері|бет|eye|skin'),
  ],
  blood_urine: [
    find(`${word('кров\\p{L}* (?:в|с|при) (?:моч|туалет)')}\\p{L}*`),
    find(`${word('моч\\p{L}* (?:с|со|цвета) (?:примесью )?кров')}\\p{L}*`),
    ...near('красн|розов|қызыл|red|pink', 'моч[аиеу]|зәр|несеп|urine|pee(?!\\p{L})', 20),
    find(`${word('(?:зәр|несеп|несеб)\\p{L}*д[еа]\\p{L}* қан|қан аралас (?:зәр|несеп)')}\\p{L}*`),
    ...near(BLOOD, 'писа|мочусь|мочеисп', 15),
    ...near('blood', 'urine|pee(?!\\p{L})|peeing|urinat', 15),
  ],
}
