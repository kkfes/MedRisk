import {
  ArrowRight,
  Cake,
  ChartSpline,
  ClipboardList,
  FlaskConical,
  Gauge,
  HeartHandshake,
  Pause,
  PillBottle,
  Play,
  Scale,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import cvdPicture from '../assets/organs/cvd.webp'
import ckdPicture from '../assets/organs/ckd.webp'
import fldPicture from '../assets/organs/fld.webp'
import t2dPicture from '../assets/organs/t2d.webp'
import { useApi } from '../api/ApiContext'
import type { AssessmentSummary, ModelInfo, RiskTarget } from '../api/types'
import { useSession } from '../auth/SessionContext'
import { ScreeningsTeaser } from '../components/ScreeningLinks'
import { RangeBar } from '../components/RangeBar'
import { RiskBadge, RiskRing } from '../components/RiskLevel'
import { useInView } from '../components/useInView'
import { formatNumber, t, type TranslationKey } from '../i18n'
import { metricName, serverText, unitText } from '../i18n/serverText'
import type { LabTestId, Range } from '../labs/tests'
import { RISK_TARGETS, riskTargetTitle, withoutWithheld } from '../risk/format'
import { formatDate } from '../risk/trend'
import { CellScene } from '../scene/CellScene'
import { useSceneSupport } from '../scene/useSceneSupport'
import { usePageTitle } from './usePageTitle'

const STEPS: Array<{ icon: LucideIcon; title: TranslationKey; text: TranslationKey }> = [
  { icon: ClipboardList, title: 'home.step_answer', text: 'home.step_answer_text' },
  { icon: Gauge, title: 'home.step_read', text: 'home.step_read_text' },
  { icon: ChartSpline, title: 'home.step_follow', text: 'home.step_follow_text' },
]

const LIMITS: Array<{ icon: LucideIcon; text: TranslationKey }> = [
  { icon: Stethoscope, text: 'home.cannot_diagnosis' },
  { icon: PillBottle, text: 'home.cannot_treatment' },
  { icon: HeartHandshake, text: 'home.cannot_help' },
]

/** The still pictures of the organs, taken from the moving cells. */
const ORGAN_PICTURES: Record<RiskTarget, string> = {
  cvd: cvdPicture,
  t2d: t2dPicture,
  ckd: ckdPicture,
  fld: fldPicture,
}

/** Made-up results next to the link to the lab page. */
const LAB_EXAMPLES: Array<{ id: LabTestId; value: number; unit: string; range: Range }> = [
  { id: 'glucose', value: 5.1, unit: 'mmol/L', range: { low: 3.9, high: 5.5 } },
  { id: 'ldl', value: 3.9, unit: 'mmol/L', range: { low: null, high: 3 } },
]

/**
 * The start page (FR-03): what the tool does, what a report looks like, what it
 * cannot do and the way into the questionnaire. It never promises a diagnosis.
 */
export function HomePage() {
  usePageTitle(t('nav.home'))

  return (
    <>
      <Story />

      <Steps />

      <section className="card labs-teaser" aria-labelledby="labs-title">
        <div>
          <span className="icon-tile icon-tile--blue" aria-hidden="true">
            <FlaskConical />
          </span>
          <h2 id="labs-title">{t('home.labs_title')}</h2>
          <p>{t('home.labs_text')}</p>
          <Link className="btn btn--secondary" to="/labs">
            {t('home.labs_link')}
          </Link>
        </div>
        <div className="labs-teaser__example">
          {LAB_EXAMPLES.map(({ id, value, unit, range }) => (
            <div key={id}>
              <p className="labs-teaser__value">
                <span>{t(`labs.${id}`)}</span>
                <strong>
                  {formatNumber(value)} {unitText(unit)}
                </strong>
              </p>
              <RangeBar value={value} range={range} />
            </div>
          ))}
          <p className="sheet__note">{t('home.example_note')}</p>
        </div>
      </section>

      <ScreeningsTeaser />

      <div className="columns">
        <section className="card" aria-labelledby="safety-title">
          <h2 id="safety-title">{t('home.cannot_title')}</h2>
          <ul className="icon-list">
            {LIMITS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon aria-hidden="true" />
                <span>{t(text)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="model-info-title">
          <h2 id="model-info-title">{t('home.model_title')}</h2>
          <ModelInfoBlock />
        </section>
      </div>
    </>
  )
}

/**
 * The first part of the page. The cells of `src/scene` take the shape of the
 * element with `data-cells` that is on the screen; a picture stands there
 * when the device or the reader does not want them to move.
 */
function Story() {
  const { session } = useSession()
  const root = useRef<HTMLDivElement>(null)
  const { possible, live, toggle, fail } = useSceneSupport()

  return (
    <div className={`story${live ? ' is-live' : ''}`} ref={root}>
      {live ? <CellScene root={root} onFail={fail} /> : null}

      <div className="opening" data-stage>
        <div className="opening__text">
          <h1 className="opening__title">{t('home.title')}</h1>
          <p className="opening__lead">{t('home.intro')}</p>
          <p className="actions">
            <Link className="btn btn--large" to="/assessment">
              {t('home.start')}
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="btn btn--large btn--secondary" to={session ? '/history' : '/register'}>
              {t(session ? 'home.history' : 'auth.register_title')}
            </Link>
          </p>
        </div>
        <div className="opening__organ" data-cells="cvd">
          {live ? null : <OrganPicture target="cvd" />}
        </div>
        {possible ? (
          <button className="opening__motion" type="button" onClick={toggle}>
            {live ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {t(live ? 'home.motion_stop' : 'home.motion_start')}
          </button>
        ) : null}
      </div>

      <section aria-labelledby="diseases-title">
        <div className="statement" data-stage>
          <div className="statement__screen">
            <div className="statement__cells" data-cells="cloud" />
            <h2 id="diseases-title">{t('home.diseases_title')}</h2>
            <p>{t('home.diseases_intro')}</p>
          </div>
        </div>
        <ul className="organs">
          {RISK_TARGETS.map((target) => {
            const word = t(`home.word_${target}`)
            const letters = { '--letters': word.length } as CSSProperties
            return (
              <li className={`organ organ--${target}`} key={target} data-stage>
                <div className="organ__back">
                  <p className="organ__word" style={letters} aria-hidden="true">
                    {word}
                  </p>
                  <div className="organ__cells" data-cells={target}>
                    {live ? null : <OrganPicture target={target} />}
                  </div>
                </div>
                <div className="organ__front">
                  <p className="organ__word organ__word--glass" style={letters} aria-hidden="true">
                    {word}
                  </p>
                  <div className="organ__text">
                    <h3>{riskTargetTitle(target)}</h3>
                    <p>{t(`home.disease_${target}`)}</p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {session ? <LatestResult key={session.user.id} /> : <ExampleReport />}
    </div>
  )
}

function OrganPicture({ target }: { target: RiskTarget }) {
  return (
    <img className="story__picture" src={ORGAN_PICTURES[target]} alt="" loading="lazy" decoding="async" />
  )
}

function Steps() {
  const [ref, seen] = useInView<HTMLOListElement>()
  return (
    <section className="section" aria-labelledby="steps-title">
      <h2 id="steps-title">{t('home.steps_title')}</h2>
      <ol className={`steps${seen ? '' : ' is-waiting'}`} ref={ref}>
        {STEPS.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <span className="icon-tile" aria-hidden="true">
              <Icon />
            </span>
            <h3>{t(title)}</h3>
            <p>{t(text)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The circles of a report. The cells read the share and the colour from the attributes. */
function OutcomeRisks({ risks }: { risks: AssessmentSummary['risks'] }) {
  return (
    <div className="outcome__risks" data-cells="rings">
      {risks.map(({ target, probability, category }) => (
        <div className="outcome__risk" key={target} data-share={probability} data-tone={category}>
          <RiskRing target={target} probability={probability} category={category} />
          <h3>{t(`risk_short.${target}`)}</h3>
          <RiskBadge category={category} />
        </div>
      ))}
    </div>
  )
}

const EXAMPLE_FACTORS: Array<{ icon: LucideIcon; name: TranslationKey; raises: boolean }> = [
  { icon: Gauge, name: 'home.example_factor_pressure', raises: true },
  { icon: Cake, name: 'home.example_factor_age', raises: true },
  { icon: Scale, name: 'home.example_factor_bmi', raises: false },
]

const EXAMPLE_RISKS: AssessmentSummary['risks'] = [
  { target: 'cvd', probability: 0.24, category: 'high' },
  { target: 't2d', probability: 0.08, category: 'low' },
  { target: 'ckd', probability: 0.1, category: 'moderate' },
  { target: 'fld', probability: 0.19, category: 'low' },
]

/** What a report looks like, with values that are marked as made up. */
function ExampleReport() {
  return (
    <section className="outcome" aria-labelledby="example-title">
      <h2 id="example-title">{t('home.example_title')}</h2>
      <p className="sheet__note">{t('home.example_note')}</p>
      <OutcomeRisks risks={EXAMPLE_RISKS} />
      <h3>{t('home.example_factors')}</h3>
      <ul className="sheet__factors outcome__factors">
        {EXAMPLE_FACTORS.map(({ icon: Icon, name, raises }) => (
          <li key={name}>
            <Icon aria-hidden="true" />
            <span>{t(name)}</span>
            <span className={raises ? 'is-up' : 'is-down'}>
              {raises ? <TrendingUp aria-hidden="true" /> : <TrendingDown aria-hidden="true" />}
              {t(raises ? 'home.example_raises' : 'home.example_lowers')}
            </span>
          </li>
        ))}
      </ul>
      <Link className="btn btn--large" to="/assessment">
        {t('home.start')}
        <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  )
}

/** The newest saved result; the example takes its place until there is one. */
function LatestResult() {
  const api = useApi()
  const [latest, setLatest] = useState<AssessmentSummary | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    api
      .listAssessments()
      .then((list) => {
        if (active) setLatest(list[0] ? withoutWithheld(list[0]) : null)
      })
      // The history page reports a failure; here the example is enough.
      .catch(() => {
        if (active) setLatest(null)
      })
    return () => {
      active = false
    }
  }, [api])

  if (latest === undefined) {
    return (
      <div className="outcome">
        <p className="loading">{t('generic.loading')}</p>
      </div>
    )
  }
  if (latest === null) {
    return <ExampleReport />
  }

  return (
    <section className="outcome" aria-labelledby="latest-title">
      <h2 id="latest-title">{t('home.latest_title')}</h2>
      <p className="sheet__note">{t('home.latest_date', { date: formatDate(latest.created_at) })}</p>
      <OutcomeRisks risks={latest.risks} />
      {/* The disclaimer is mandatory next to every result (NFR-06). */}
      <p>{t('home.cannot_diagnosis')}</p>
      <Link className="btn btn--large btn--secondary" to={`/report/${latest.id}`}>
        {t('home.latest_open')}
      </Link>
    </section>
  )
}

/**
 * The model information block (FR-09). It is loaded through the API adapter; in
 * mock mode it shows the placeholders of the mock adapter.
 */
function ModelInfoBlock() {
  const api = useApi()
  const [model, setModel] = useState<ModelInfo | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .getCurrentModel()
      .then((info) => {
        if (active) setModel(info)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : String(cause))
      })
    return () => {
      active = false
    }
  }, [api])

  if (error) {
    return <p className="field__error">{error}</p>
  }
  if (!model) {
    return <p className="loading">{t('generic.loading')}</p>
  }

  return (
    <>
      {api.mode === 'mock' ? <p className="notice">{t('home.model_pending')}</p> : null}
      <dl className="definition-list">
        <dt>{t('home.model_version')}</dt>
        <dd>{model.version}</dd>
        <dt>{t('home.model_trained_at')}</dt>
        <dd>{formatDate(model.trained_at)}</dd>
        <dt>{t('home.model_datasets')}</dt>
        <dd>{model.datasets.map(serverText).join(', ')}</dd>
        <dt>{t('home.model_metrics')}</dt>
        <dd>
          {Object.entries(model.metrics).map(([name, value]) => (
            <span className="metric" key={name}>
              {metricName(name, (target) => t(`risk_short.${target}`))}:{' '}
              {formatNumber(Math.round(value * 1000) / 1000)}
            </span>
          ))}
        </dd>
      </dl>
    </>
  )
}
