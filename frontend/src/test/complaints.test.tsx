import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { EXAMPLE_RECORDS } from '../api/mock'
import {
  findSymptoms,
  NO_COMPLAINTS,
  SYMPTOMS,
  symptomsOf,
  toggleSymptom,
  urgencyOf,
  type Complaints,
  type SymptomId,
} from '../complaints/symptoms'
import { dictionaries, setLocale, t } from '../i18n'
import { signedInMock } from './signedIn'

/** How people may write it: in three languages, with mistakes, short and long. */
const PHRASES: Record<SymptomId, string[]> = {
  chest_pain: [
    'сердечный приступ', 'сердце прихватило',
    'боль в груди', 'Давит в груди, когда иду', 'сжимает грудь', 'Жжёт за грудиной', 'сердце болит',
    'колет сердце', 'болит в области сердца', 'тяжесть в груди', 'болит левая рука',
    'боль отдаёт в челюсть', 'кеудем ауырады', 'жүрегім шаншып тұр', 'кеудемді қысып тұр',
    'chest pain', 'My chest hurts', 'tightness in my chest', 'pressing pain in the chest',
  ],
  breathing: [
    'дышать больно', 'I can not breathe',
    'одышка', 'отдышка при ходьбе', 'трудно дышать', 'не могу вдохнуть', 'не хватает воздуха',
    'задыхаюсь', 'тяжело дышать', 'ентігіп жүрмін', 'тыныс алу қиын', 'ауа жетпейді',
    'тыныс ала алмаймын', 'short of breath', "can't breathe", 'trouble breathing',
  ],
  stroke: [
    'рука не двигается', 'рот перекосило', 'язык заплетается', 'перестал видеть одним глазом',
    'онемела рука', 'немеет половина лица', 'слабость в правой руке', 'перекосило лицо', 'речь невнятная',
    'не могу говорить', 'пропало зрение на один глаз', 'қолым ұйып қалды', 'бетім қисайып кетті',
    'сөйлей алмай қалдым', 'my face is drooping', 'numb left arm', 'slurred speech',
  ],
  fainting: [
    'темнеет в глазах и падаю',
    'упал в обморок', 'потеряла сознание', 'были судороги', 'спутанность сознания', 'есімнен тандым',
    'талып қалдым', 'I fainted', 'passed out twice', 'had a seizure',
  ],
  bleeding: [
    'кровь изо рта',
    'кровотечение не останавливается', 'рвота с кровью', 'кашляю кровью', 'қан құстым',
    'жөтелгенде қан шығады', 'coughing up blood', 'heavy bleeding',
  ],
  headache: [
    'резко заболела голова', 'голова раскалывается', 'очень сильная головная боль',
    'басым қатты ауырады', 'worst headache of my life', 'sudden headache',
  ],
  severe_pain: [
    'режет живот нестерпимо',
    'сильная боль в животе', 'живот болит невыносимо', 'острая боль в боку', 'ішім қатты ауырады',
    'severe stomach pain',
  ],
  allergy: ['отёк лица', 'опухли губы', 'распухло горло', 'тілім ісіп кетті', 'my lips are swollen'],
  high_sugar: ['запах ацетона изо рта', 'fruity breath'],
  self_harm: [
    'жить не хочу', 'нет смысла жить', 'лучше бы меня не было',
    'не хочу жить', 'не хочу больше жить', 'думаю о самоубийстве', 'хочу умереть', 'өлгім келеді',
    'I want to die', 'thinking about suicide',
  ],
  leg: ['отекла левая нога', 'опухла голень', 'бір аяғым ісіп кетті', 'swollen leg'],
  jaundice: ['пожелтели глаза', 'желтуха', 'көзім сарғайды', 'yellow eyes'],
  blood_urine: [
    'моча цвета крови', 'писаю кровью','кровь в моче', 'моча красная', 'моча с кровью', 'зәрімде қан бар', 'blood in my urine'],
}

const HARMLESS_LOOKING = [
  'Болит колено', 'насморк', 'плохо сплю', 'сдавал кровь и мочу', 'болит спина', 'чешется кожа',
  'устаю к вечеру', 'не сильно болит горло', 'тізем ауырады', 'ұйқым нашар', 'қанттан қорқамын',
  'my knee hurts', 'runny nose', 'судороги ног по ночам', 'набрал вес',
]

const said = (text: string): Complaints => ({ ...NO_COMPLAINTS, answer: 'yes', text })

afterEach(() => {
  setLocale('en')
  localStorage.clear()
})

describe('the complaints (FR-26)', () => {
  it.each(Object.entries(PHRASES))('recognises %s in the words of the person', (id, phrases) => {
    for (const phrase of phrases) expect(Object.keys(findSymptoms(phrase)), phrase).toContain(id)
  })

  it('recognises its own names of the symptoms in every language', () => {
    for (const dictionary of Object.values(dictionaries)) {
      for (const { id } of SYMPTOMS) {
        const name = dictionary[`complaints.${id}`]
        expect(Object.keys(findSymptoms(name)), name).toContain(id)
      }
    }
  })

  it.each(HARMLESS_LOOKING)('does not recognise "%s", and does not call it harmless', (phrase) => {
    expect(findSymptoms(phrase)).toEqual({})
    expect(urgencyOf(said(phrase))).toBe('unknown')
  })

  it('takes the most urgent symptom, and a "yes" without details is not a "no"', () => {
    expect(urgencyOf(NO_COMPLAINTS)).toBe('none')
    expect(urgencyOf({ ...NO_COMPLAINTS, answer: 'no' })).toBe('none')
    expect(urgencyOf(said(''))).toBe('unknown')
    expect(urgencyOf({ ...said(''), ticked: ['leg'] })).toBe('today')
    expect(urgencyOf({ ...said(''), ticked: ['leg', 'chest_pain'] })).toBe('call')
  })

  it('lets the person take back what the text only seemed to say, until the words change', () => {
    const denied = said('нет боли в груди')
    expect(urgencyOf(denied)).toBe('call')
    const takenBack = toggleSymptom(denied, 'chest_pain', false)
    expect(urgencyOf(takenBack)).toBe('unknown')
    expect(urgencyOf({ ...takenBack, text: 'нет боли в груди, чешется кожа' })).toBe('unknown')
    expect(urgencyOf({ ...takenBack, text: 'нет боли в груди. Уже сильно давит в груди' })).toBe('call')
    expect(symptomsOf(toggleSymptom(takenBack, 'chest_pain', true)).marked).toHaveLength(1)
  })

  async function open(path: string) {
    const mock = await signedInMock()
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppShell api={mock.api} session={mock.session}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    return userEvent.setup()
  }

  async function addNormalValue(user: ReturnType<typeof userEvent.setup>) {
    await user.selectOptions(screen.getByLabelText(t('labs.add_label')), 'glucose')
    await user.type(screen.getByRole('textbox', { name: /^Glucose/ }), '5')
  }

  const card = () => within(screen.getByRole('region', { name: t('complaints.title') }))

  it('asks for an ambulance with chest pain although every value is normal', async () => {
    const user = await open('/labs')
    await addNormalValue(user)
    expect(screen.getByRole('heading', { name: t('labs.verdict_none') })).toBeInTheDocument()
    expect(screen.getByText(t('complaints.verdict_none_text'))).toBeInTheDocument()

    await user.click(card().getByLabelText('Yes'))
    await user.type(card().getByRole('textbox'), 'давит в груди')
    expect(card().getAllByRole('alert')[0]).toHaveTextContent(t('complaints.call_title'))
    expect(card().getByRole('link', { name: t('complaints.call_button') })).toHaveAttribute('href', 'tel:103')
    expect(card().getByLabelText(t('complaints.chest_pain'))).toBeChecked()
    expect(screen.queryByRole('heading', { name: t('labs.verdict_none') })).toBeNull()
    expect(screen.getByRole('heading', { name: t('complaints.verdict_call') })).toBeInTheDocument()

    await user.click(card().getByLabelText('No'))
    expect(card().queryByRole('alert')).toBeNull()
    expect(screen.getByRole('heading', { name: t('labs.verdict_none') })).toBeInTheDocument()
  })

  it('does not say that all is well with a complaint it does not recognise', async () => {
    const user = await open('/labs')
    await addNormalValue(user)
    await user.click(card().getByLabelText('Yes'))
    await user.type(card().getByRole('textbox'), 'my knee hurts')
    expect(card().getByRole('status')).toHaveTextContent(t('complaints.unknown_text'))
    expect(screen.queryByRole('heading', { name: t('labs.verdict_none') })).toBeNull()
    expect(screen.getByRole('heading', { name: t('complaints.verdict_unknown') })).toBeInTheDocument()
  })

  it('answers thoughts of self-harm in their own words', async () => {
    const user = await open('/labs')
    await user.click(card().getByLabelText('Yes'))
    await user.click(card().getByLabelText(t('complaints.self_harm')))
    const group = card().getByRole('group', { name: t('complaints.self_harm_title') })
    expect(card().queryByText(t('complaints.call_title'))).toBeNull()
    expect(within(group).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'tel:103', 'tel:111',
    ])
  })

  it('changes the advice of the report and keeps the complaint for the sheet', async () => {
    const user = await open(`/report/${EXAMPLE_RECORDS[0].id}`)
    await screen.findByRole('heading', { name: t('advice.title') })
    await user.click(card().getByLabelText('Yes'))
    expect(screen.getByRole('heading', { name: t('complaints.advice_title') })).toBeInTheDocument()
    await user.click(card().getByLabelText(t('complaints.chest_pain')))
    const advice = within(screen.getByRole('region', { name: t('advice.title') }))
    expect(advice.getByRole('heading', { name: t('complaints.call_title') })).toBeInTheDocument()
    expect(advice.queryByRole('heading', { name: t('advice.routine_visit.title') })).toBeNull()
    expect(screen.getByText(t('complaints.estimates_text'))).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: t('doctor.open') }))
    expect(await screen.findByLabelText(t('doctor.note_label'))).toHaveValue(t('complaints.chest_pain'))
    expect(screen.getByRole('heading', { name: t('complaints.call_title') })).toBeInTheDocument()

    // The next person on this computer starts without it.
    await user.click(screen.getByRole('button', { name: t('nav.sign_out') }))
    await user.click(screen.getByRole('link', { name: t('nav.labs') }))
    expect(card().getByLabelText('Yes')).not.toBeChecked()
  })
})
