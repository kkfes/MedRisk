import type { AssessmentSummary } from '../api/types'
import { QUESTION_ICONS } from '../components/icons'
import { LineChart } from '../components/LineChart'
import { ValuesTable } from '../components/ValuesTable'
import { formatNumber, t, type TranslationKey } from '../i18n'
import type { Range } from '../labs/tests'
import { MEASURES, measurePoints, type MeasureId } from '../risk/trend'

const UNITS: Record<MeasureId, TranslationKey> = {
  weight: 'unit.kg',
  bmi: 'unit.bmi',
  systolic_bp: 'unit.mmhg',
  pulse: 'unit.bpm',
  total_cholesterol: 'unit.mmol',
  hdl_cholesterol: 'unit.mmol',
  fasting_glucose: 'unit.mmol',
  alt: 'unit.per_litre',
  ggt: 'unit.per_litre',
  triglycerides: 'unit.mmol',
}

function measureTitle(id: MeasureId): string {
  return t(id === 'bmi' ? 'measure.bmi' : `question.${id}.label`)
}

/** What the dashed lines of the chart mean, in words. */
function limitText(id: MeasureId, range: Range | null): string | null {
  if (!range) return null
  const { low, high } = range
  if (id === 'systolic_bp') return t('measure.limit.systolic_bp', { high: high ?? 0 })
  if (low !== null && high !== null) return t('measure.limit.between', { low, high })
  return high !== null
    ? t('measure.limit.up_to', { high })
    : t('measure.limit.from', { low: low ?? 0 })
}

/** The measurements of the questionnaires over time: weight, pressure, blood values. */
export function MeasureCharts({ assessments }: { assessments: AssessmentSummary[] }) {
  const latest = assessments[0].input
  const given = MEASURES.map((measure) => ({
    measure,
    points: measurePoints(assessments, measure),
  })).filter(({ points }) => points.length > 0)
  const withUnit = (id: MeasureId) => (value: number) => `${formatNumber(value)} ${t(UNITS[id])}`

  return (
    <section className="section" aria-labelledby="measures-title">
      <h2 id="measures-title">{t('measure.title')}</h2>
      <p>{t('measure.intro')}</p>
      <div className="chart-grid">
        {given.map(({ measure, points }) => {
          const Icon = QUESTION_ICONS[measure.question]
          const range = measure.range(latest)
          const text = limitText(measure.id, range)
          return (
            <article className="card chart-card" key={measure.id}>
              <h3>
                <Icon aria-hidden="true" />
                {measureTitle(measure.id)}
              </h3>
              <LineChart
                label={measureTitle(measure.id)}
                points={points}
                format={withUnit(measure.id)}
                limits={[range?.low, range?.high].filter((limit) => typeof limit === 'number')}
              />
              {text ? <p className="chart-card__limit">{text}</p> : null}
            </article>
          )
        })}
      </div>
      {given.length < MEASURES.length ? (
        <p className="sheet__note">
          {t('measure.skipped', {
            list: MEASURES.filter((measure) => !given.some((entry) => entry.measure === measure))
              .map(({ id }) => measureTitle(id))
              .join(', '),
          })}
        </p>
      ) : null}
      {assessments.length > 1 ? (
        <ValuesTable
          caption={t('measure.table')}
          assessments={assessments}
          columns={given.map(({ measure }) => ({
            id: measure.id,
            label: measureTitle(measure.id),
            value: (entry) => {
              const value = measure.value(entry.input)
              return value === undefined ? null : withUnit(measure.id)(value)
            },
          }))}
        />
      ) : null}
    </section>
  )
}
