import { HeartHandshake, Lightbulb, Link2 } from 'lucide-react'
import { formatNumber, t } from '../i18n'
import { unitText } from '../i18n/serverText'
import { LINK_SOURCES, type LabLink, type LinkValue } from '../labs/links'
import { LAB_TESTS, type LabTestId } from '../labs/tests'
import { LabStatusBadge } from './LabStatusBadge'
import { Sources } from './Sources'

/** What several values of one report say together, a hint for the talk with a doctor (FR-28). */
export function LabLinks({ links }: { links: LabLink[] }) {
  if (links.length === 0) return null
  return (
    <section className="section lab-links" aria-labelledby="links-title">
      <h2 id="links-title">{t('links.title')}</h2>
      <p>{t('links.intro')}</p>
      <div className="risk-grid">
        {links.map((link) => (
          <LinkCard key={link.id} link={link} />
        ))}
      </div>
    </section>
  )
}

function LinkCard({ link: { id, values, urgent } }: { link: LabLink }) {
  const titleId = `link-${id}`
  return (
    <article className="card finding" aria-labelledby={titleId}>
      <h3 id={titleId}>{t(`links.${id}.title`)}</h3>
      <ul className="lab-links__values">
        {values.map((value) => (
          <li key={value.test}>
            <span>
              {testName(value.test)}
              {value.calculated ? (
                <span className="labs-source">{t('links.calculated')}</span>
              ) : null}
            </span>
            <strong>
              {formatNumber(value.value)} {unitText(value.unit)}
            </strong>
            <LabStatusBadge status={value.status} />
          </li>
        ))}
      </ul>
      <div className="finding__text">
        <Link2 aria-hidden="true" />
        <div>
          <h4>{t('labs.why')}</h4>
          <p>{t(`links.${id}.text`)}</p>
        </div>
      </div>
      <div className="finding__text">
        {urgent ? <HeartHandshake aria-hidden="true" /> : <Lightbulb aria-hidden="true" />}
        <div>
          <h4>{t('labs.advice')}</h4>
          {/* "In the coming days" would contradict a value that should not wait. */}
          <p>{t(urgent ? 'labs.urgent_advice' : `links.${id}.advice`)}</p>
        </div>
      </div>
      <Sources ids={LINK_SOURCES[id]} />
    </article>
  )
}

const isExplained = (test: LinkValue['test']): test is LabTestId =>
  LAB_TESTS.some(({ id }) => id === test)

function testName(test: LinkValue['test']): string {
  return isExplained(test) ? t(`labs.${test}`) : t(`labs.ref.${test}`)
}
