import { Baby, Stethoscope } from 'lucide-react'
import type { LabConditions, Sex } from '../api/types'
import { t } from '../i18n'
import { DISEASES, relevantDiseases, type Disease, type DiseaseNote } from '../labs/diseases'
import type { LabStatus } from '../labs/interpret'
import { asksPregnancy, PREGNANCY_RANGES, TRIMESTERS, trimesterOf } from '../labs/pregnancy'
import type { LabTestId } from '../labs/tests'
import type { SourceId } from '../sources'
import { Sources } from './Sources'

type PregnancyAnswer = NonNullable<LabConditions['pregnancy']> | null

const PREGNANCY_ANSWERS: PregnancyAnswer[] = [null, 'no', ...TRIMESTERS]

const LIPIDS: LabTestId[] = ['total_cholesterol', 'ldl', 'hdl', 'triglycerides']

/** Asks about a pregnancy and about diseases that change what the entered values mean (FR-29). */
export function LabKnown({
  tests,
  sex,
  age,
  pregnancy,
  diseases,
  isFromQuestionnaire,
  medicines,
  affected,
  onPregnancy,
  onDiseases,
}: {
  tests: LabTestId[]
  sex: Sex | ''
  age: number | null
  pregnancy: PregnancyAnswer
  diseases: Disease[]
  isFromQuestionnaire: boolean
  medicines: LabConditions['medicines']
  /** The names of the tests that a known disease matters for. */
  affected: string[]
  onPregnancy: (answer: PregnancyAnswer) => void
  onDiseases: (diseases: Disease[]) => void
}) {
  const asked = relevantDiseases(tests)
  const hasPregnancy = pregnancy !== null || asksPregnancy(sex, age)
  if (asked.length === 0 && !hasPregnancy) return null
  const isPregnant = trimesterOf(pregnancy) !== null
  const hasRiskyMedicine = medicines.includes('ace_arb') || medicines.includes('statins')

  return (
    <section className="card section lab-conditions" aria-labelledby="lab-known-title">
      <h2 id="lab-known-title">{t('known.title')}</h2>
      <p>{t('known.intro')}</p>
      {hasPregnancy ? (
        <fieldset className="choice-group" aria-describedby="lab-pregnancy-hint">
          <legend className="choice-group__legend">{t('pregnancy.question')}</legend>
          <p className="field__hint" id="lab-pregnancy-hint">
            {t('pregnancy.hint')}
          </p>
          <div className="choice-group__options">
            {PREGNANCY_ANSWERS.map((answer) => (
              <label className="choice" key={answer ?? 'skip'}>
                <input
                  type="radio"
                  name="lab-pregnancy"
                  checked={pregnancy === answer}
                  onChange={() => onPregnancy(answer)}
                />
                {t(`pregnancy.${answer ?? 'skip'}`)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {asked.length > 0 ? (
        <fieldset className="choice-group" aria-describedby="lab-diseases-hint">
          <legend className="choice-group__legend">{t('known.diseases')}</legend>
          <p className="field__hint" id="lab-diseases-hint">
            {t('known.diseases_hint')}
            {isFromQuestionnaire ? ` ${t('known.from_questionnaire')}` : ''}
          </p>
          <div className="choice-group__options">
            {asked.map((disease) => (
              <label className="choice" key={disease}>
                <input
                  type="checkbox"
                  checked={diseases.includes(disease)}
                  onChange={(event) =>
                    onDiseases(
                      DISEASES.filter((id) =>
                        id === disease ? event.target.checked : diseases.includes(id),
                      ),
                    )
                  }
                />
                {t(`known.disease_${disease}`)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div role="status">
        {isPregnant && hasRiskyMedicine ? (
          <div className="disclaimer-top">
            <p>{t('pregnancy.medicines')}</p>
            <Sources ids={['mhra_pressure_pregnancy', 'nhs_statins_pregnancy']} />
          </div>
        ) : null}
        {isPregnant ? <p className="notice">{t('pregnancy.used')}</p> : null}
        {affected.length > 0 ? (
          <p className="notice">{t('known.affected', { list: affected.join(', ') })}</p>
        ) : null}
      </div>
      {isPregnant ? (
        <Sources ids={tests.flatMap((test): SourceId[] => PREGNANCY_RANGES[test]?.sources ?? [])} />
      ) : null}
    </section>
  )
}

/** Values within the general range for which a known disease can mean a lower goal. */
export function NormalNotes({ items }: { items: Array<{ name: string; note: DiseaseNote }> }) {
  if (items.length === 0) return null
  return (
    <section className="card section lab-hidden" aria-labelledby="lab-notes-title">
      <h2 id="lab-notes-title">
        <Stethoscope aria-hidden="true" /> {t('known.normal_title')}
      </h2>
      {items.map(({ name, note }) => (
        <div key={name}>
          <h3>{name}</h3>
          <p>{t(`known.${note.id}`)}</p>
          <Sources ids={note.sources} />
        </div>
      ))}
    </section>
  )
}

const isOutside = ({ usualStatus }: { usualStatus: LabStatus | null }) => usualStatus !== 'normal'

/** The values without a reliable range for pregnancy, those outside the ordinary one by name. */
export function PregnancyUnjudged({
  rows,
  others,
}: {
  rows: Array<{ testId: LabTestId; usualStatus: LabStatus | null }>
  others: Array<{ name: string; usualStatus: LabStatus | null }>
}) {
  if (rows.length + others.length === 0) return null
  // Glucose has a range, but only for an empty stomach.
  const hasGlucose = rows.some(({ testId }) => testId === 'glucose')
  const unjudged = [
    ...rows
      .filter(({ testId }) => testId !== 'glucose')
      .map(({ testId, usualStatus }) => ({ name: t(`labs.${testId}`), usualStatus })),
    ...others,
  ]
  const outside = unjudged.filter(isOutside)
  const names = (list: typeof unjudged) => list.map(({ name }) => name).join(', ')
  const has = (tests: LabTestId[]) => rows.some(({ testId }) => tests.includes(testId))
  return (
    <section className="card section lab-hidden" aria-labelledby="lab-unjudged-title">
      <h2 id="lab-unjudged-title">
        <Baby aria-hidden="true" /> {t('pregnancy.unjudged_title')}
      </h2>
      {outside.length > 0 ? (
        <p className="notice">{t('pregnancy.unjudged_outside', { list: names(outside) })}</p>
      ) : null}
      {unjudged.length > 0 ? (
        <p>{t('pregnancy.unjudged_text', { list: names(unjudged) })}</p>
      ) : null}
      {hasGlucose ? <p>{t('pregnancy.unjudged_glucose')}</p> : null}
      {has(['hba1c']) ? <p>{t('pregnancy.unjudged_hba1c')}</p> : null}
      {has(LIPIDS) ? <p>{t('pregnancy.unjudged_lipids')}</p> : null}
      <Sources
        ids={[
          ...(unjudged.length > 0 ? (['pregnancy_changes'] as const) : []),
          ...(hasGlucose ? (['kz_pregnancy_diabetes'] as const) : []),
          ...(has(['hba1c']) ? (['ada_pregnancy'] as const) : []),
          ...(has(LIPIDS) ? (['pregnancy_lipids'] as const) : []),
        ]}
      />
    </section>
  )
}
