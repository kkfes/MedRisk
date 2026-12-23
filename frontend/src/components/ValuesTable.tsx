import type { AssessmentSummary } from '../api/types'
import { t } from '../i18n'
import { formatDateTime } from '../risk/trend'

/** The values of a group of charts as a table, the newest assessment first. */
export function ValuesTable({
  caption,
  assessments,
  columns,
}: {
  caption: string
  assessments: AssessmentSummary[]
  columns: Array<{ id: string; label: string; value: (entry: AssessmentSummary) => string | null }>
}) {
  return (
    <details className="values">
      <summary>{t('chart.show_table')}</summary>
      <div className="values__scroll" tabIndex={0} role="region" aria-label={caption}>
        <table className="result-table">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{t('history.column_date')}</th>
              {columns.map(({ id, label }) => (
                <th scope="col" key={id}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assessments.map((entry) => (
              <tr key={entry.id}>
                <th scope="row">{formatDateTime(entry.created_at)}</th>
                {columns.map(({ id, value }) => (
                  <td key={id}>{value(entry) ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
