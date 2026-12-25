import { FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AssessmentInput, RiskTarget } from '../api/types'
import { formatNumber, t, type TranslationKey } from '../i18n'
import { unitText } from '../i18n/serverText'
import { interpret } from '../labs/interpret'
import { useLabs } from '../labs/store'
import { labTest, type LabTestId } from '../labs/tests'

/** The blood tests that answer the question about a disease better than the questionnaire. */
const EVIDENCE: Partial<Record<RiskTarget, { tests: LabTestId[]; text: TranslationKey }>> = {
  t2d: { tests: ['hba1c', 'glucose'], text: 'report.lab_t2d' },
  ckd: { tests: ['creatinine'], text: 'report.lab_ckd' },
}

/**
 * The results from the laboratory page beside the estimate of their disease. A measured value
 * goes before an estimate from the answers, so it stands above its explanation.
 */
export function LabEvidence({ target, input }: { target: RiskTarget; input: AssessmentInput }) {
  const [{ entries, sex, conditions }] = useLabs()
  const evidence = EVIDENCE[target]
  // The values can belong to somebody else, for example to a parent.
  if (!evidence || (sex && sex !== input.sex)) return null
  // With the diagnosis the tests show the treatment, and the report already says so.
  if (target === 't2d' && input.diagnosed_diabetes === 'yes') return null

  const values = evidence.tests.flatMap((testId) => {
    const entry = entries.find((item) => item.testId === testId)
    if (!entry) return []
    const { status } = interpret(
      entry,
      input.sex,
      input.age,
      conditions.fasting,
      conditions.pregnancy,
    )
    const value = `${t(`labs.${testId}`)} ${formatNumber(entry.value)} ${unitText(
      entry.unit || labTest(testId).units[0].label,
    )}`
    return status ? `${value} (${t(`labs.status_${status}`).toLowerCase()})` : value
  })
  if (values.length === 0) return null

  return (
    <div className="note" role="note">
      <FlaskConical aria-hidden="true" />
      <div>
        <p>
          <strong>{t('report.lab_values', { list: values.join(', ') })}</strong> {t(evidence.text)}
        </p>
        <Link to="/labs">{t('report.lab_link')}</Link>
      </div>
    </div>
  )
}
