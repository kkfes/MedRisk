import {
  Bean,
  Candy,
  Cigarette,
  ClipboardPlus,
  Droplet,
  Droplets,
  FileText,
  Footprints,
  Gauge,
  PhoneCall,
  Salad,
  Scale,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react'
import type { AssessmentResult, RecommendationGroup, RecommendationId } from '../api/types'
import { t, type TranslationKey } from '../i18n'
import { bodyMassIndex, raisedTargets } from '../risk/format'
import { TARGET_ICONS } from './icons'

const ICONS: Record<RecommendationId, LucideIcon> = {
  pressure_urgent: Gauge,
  glucose_urgent: Droplet,
  glucose_very_low: Droplet,
  quit_smoking: Cigarette,
  move_more: Footprints,
  lose_weight: Scale,
  less_salt: Gauge,
  eat_well: Salad,
  measure_pressure: Gauge,
  diabetes_checks: Candy,
  check_glucose: Droplet,
  glucose_raised: Droplet,
  lipids_outside: Droplets,
  check_lipids: Droplets,
  check_kidneys: Bean,
  check_liver: TARGET_ICONS.fld,
  pressure_high: Gauge,
  pressure_low: Gauge,
  glucose_high: Droplet,
  glucose_low: Droplet,
  underweight: Scale,
  raised_estimates: Stethoscope,
  routine_visit: Stethoscope,
}

const SOURCES: Array<[TranslationKey, string]> = [
  [
    'advice.source_who_activity',
    'https://www.who.int/europe/news-room/fact-sheets/item/physical-activity',
  ],
  [
    'advice.source_who_diet',
    'https://www.who.int/europe/news-room/fact-sheets/item/nutrition---maintaining-a-healthy-lifestyle',
  ],
  [
    'advice.source_who_tobacco',
    'https://www.who.int/europe/news-room/fact-sheets/item/effects-of-tobacco-on-health',
  ],
  ['advice.source_cdc_weight', 'https://www.cdc.gov/healthy-weight-growth/losing-weight/'],
  ['advice.source_cdc_cholesterol', 'https://www.cdc.gov/cholesterol/testing/index.html'],
  ['advice.source_esc', 'https://academic.oup.com/eurheartj/article/45/44/4682/7823549'],
  [
    'advice.source_aha',
    'https://www.heart.org/en/health-topics/high-blood-pressure/know-your-risk-factors-for-high-blood-pressure/what-are-the-symptoms-of-high-blood-pressure',
  ],
  ['advice.source_nhs', 'https://www.nhs.uk/conditions/low-blood-pressure-hypotension/'],
  ['advice.source_ada', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183'],
  [
    'advice.source_kdigo',
    'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf',
  ],
  ['advice.source_easl', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11519095/'],
]

/**
 * What the person can do (FR-16): what should not wait, what to change, which tests to
 * ask about and which doctor to see. The service chooses the recommendations by the
 * answers; an identifier this version of the site does not know is left out.
 */
export function Recommendations({ result }: { result: AssessmentResult }) {
  const known = (result.recommendations ?? []).filter(({ id }) => id in ICONS)
  const idsOf = (group: RecommendationGroup) =>
    known.filter((item) => item.group === group).map(({ id }) => id)
  const today = idsOf('today')

  return (
    <section className="section" aria-labelledby="advice-title">
      <h2 id="advice-title">{t('advice.title')}</h2>
      <p>{t('advice.intro')}</p>

      {today.length > 0 ? (
        <div className="card advice-today">
          <h3>{t('advice.group_today')}</h3>
          <AdviceList ids={today} result={result} />
        </div>
      ) : null}

      <div className="risk-grid">
        <Group group="change" ids={idsOf('change')} result={result} />
        <div className="advice-column">
          <Group group="tests" ids={idsOf('tests')} result={result} />
          <div className="card">
            <h3>{t('advice.group_doctor')}</h3>
            <AdviceList ids={idsOf('doctor')} result={result}>
              <li>
                <ClipboardPlus aria-hidden="true" />
                <span>{t('report.help_diagnosed')}</span>
              </li>
              <li>
                <FileText aria-hidden="true" />
                <span>{t('report.help_take_page')}</span>
              </li>
            </AdviceList>
          </div>
        </div>
      </div>

      <p className="note advice-emergency">
        <PhoneCall aria-hidden="true" />
        <span>{t('advice.emergency')}</span>
      </p>

      <details className="advice-sources">
        <summary>{t('advice.sources')}</summary>
        <ul>
          {SOURCES.map(([key, url]) => (
            <li key={key}>
              <a href={url} target="_blank" rel="noreferrer">
                {t(key)}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}

/** A card of recommendations; without any there is no card. */
function Group({
  group,
  ids,
  result,
}: {
  group: 'change' | 'tests'
  ids: RecommendationId[]
  result: AssessmentResult
}) {
  if (ids.length === 0) return null
  return (
    <div className="card">
      <h3>{t(`advice.group_${group}`)}</h3>
      <AdviceList ids={ids} result={result} />
    </div>
  )
}

function AdviceList({
  ids,
  result,
  children,
}: {
  ids: RecommendationId[]
  result: AssessmentResult
  children?: React.ReactNode
}) {
  const { input, risks } = result
  const values = {
    bmi: Math.round(bodyMassIndex(input) * 10) / 10,
    kilograms: Math.round(input.weight_kg * 0.05),
    list: raisedTargets(risks)
      .map((target) => t(`advice.specialist_${target}`))
      .join(', '),
  }
  return (
    <ul className="icon-list">
      {ids.map((id) => {
        const Icon = ICONS[id]
        return (
          <li key={id}>
            <Icon aria-hidden="true" />
            <div>
              <h4>{t(`advice.${id}.title`)}</h4>
              <p>{t(`advice.${id}.text`, values)}</p>
            </div>
          </li>
        )
      })}
      {children}
    </ul>
  )
}
