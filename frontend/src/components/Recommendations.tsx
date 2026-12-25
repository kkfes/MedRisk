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
import { t } from '../i18n'
import { useComplaints } from '../complaints/store'
import { urgencyOf } from '../complaints/symptoms'
import { knownRecommendations } from '../risk/firstSteps'
import { bodyMassIndex, raisedTargets } from '../risk/format'
import { ADVICE_SOURCES, EMERGENCY_SOURCES } from '../sources'
import { ComplaintsAlert } from './Complaints'
import { QUESTION_ICONS, TARGET_ICONS } from './icons'
import { Sources } from './Sources'

const ICONS: Record<RecommendationId, LucideIcon> = {
  pressure_urgent: Gauge,
  glucose_urgent: Droplet,
  glucose_very_low: Droplet,
  liver_urgent: TARGET_ICONS.fld,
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
  liver_outside: TARGET_ICONS.fld,
  pulse_outside: QUESTION_ICONS.pulse,
  underweight: Scale,
  raised_estimates: Stethoscope,
  routine_visit: Stethoscope,
}

/**
 * What the person can do (FR-16): what should not wait, what to change, which tests to
 * ask about and which doctor to see. The service chooses the recommendations by the
 * answers; an identifier this version of the site does not know is left out.
 */
export function Recommendations({ result }: { result: AssessmentResult }) {
  const known = knownRecommendations(result)
  const idsOf = (group: RecommendationGroup) =>
    known.filter((item) => item.group === group).map(({ id }) => id)
  const today = idsOf('today')
  const [complaints] = useComplaints()
  const urgency = urgencyOf(complaints)
  // Nobody with a complaint reads that no visit is needed.
  const doctor = idsOf('doctor').filter((id) => urgency === 'none' || id !== 'routine_visit')

  return (
    <section className="section" aria-labelledby="advice-title">
      <h2 id="advice-title">{t('advice.title')}</h2>
      <p>{t('advice.intro')}</p>

      {urgency === 'call' || urgency === 'today' ? (
        <div className="section">
          <ComplaintsAlert repeated />
        </div>
      ) : null}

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
            <AdviceList ids={doctor} result={result}>
              {urgency === 'unknown' ? (
                <li>
                  <Stethoscope aria-hidden="true" />
                  <div>
                    <h4>{t('complaints.advice_title')}</h4>
                    <p>{t('complaints.unknown_text')}</p>
                  </div>
                </li>
              ) : null}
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

      <div className="note advice-emergency">
        <PhoneCall aria-hidden="true" />
        <div>
          <p>{t('advice.emergency')}</p>
          <Sources ids={EMERGENCY_SOURCES} />
        </div>
      </div>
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
          <li key={id} id={`advice-${id}`}>
            <Icon aria-hidden="true" />
            <div>
              <h4>{t(`advice.${id}.title`)}</h4>
              <p>{t(`advice.${id}.text`, values)}</p>
              <Sources ids={ADVICE_SOURCES[id]} />
            </div>
          </li>
        )
      })}
      {children}
    </ul>
  )
}
