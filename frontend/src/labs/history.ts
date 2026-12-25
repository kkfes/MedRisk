import type { LabConditions, LabReport, LabReportInput, Sex } from '../api/types'
import { NO_CONDITIONS } from './conditions'
import {
  convertLimit,
  factorOf,
  interpret,
  otherRange,
  otherStatus,
  parseValue,
  type LabEntry,
  type LabStatus,
  type OtherResult,
} from './interpret'
import { ageAt, UNKNOWN_PERSON, type Person } from './person'
import { trimesterOf } from './pregnancy'
import { findReference } from './reference'
import type { LabState } from './store'
import { LAB_TESTS, type LabTestId, type Range } from './tests'

const isKnownTest = (id: string): id is LabTestId => LAB_TESTS.some((test) => test.id === id)

/** The values in the form of the API. A value that is no number is left out. */
export function toReportInput(
  { entries, others, sex, takenOn, conditions }: LabState,
  knownSex: Sex | '',
): LabReportInput {
  const { fasting, ill, medicines } = conditions
  // The answer may stay from before the person chose the other sex.
  const pregnancy = (sex || knownSex) === 'male' ? null : (conditions.pregnancy ?? null)
  return {
    taken_on: takenOn,
    sex: sex || knownSex || null,
    entries: entries
      .filter(({ value }) => parseValue(value) !== null)
      .map(({ testId, value, unit, printedRange }) => ({
        test_id: testId,
        value: value.trim().replace(',', '.'),
        unit,
        printed_range: printedRange ?? null,
      })),
    others: others
      .map((other) => ({ ...other, value: other.value.trim().replace(',', '.') }))
      .filter(({ value }) => /^(?:[<>≤≥]=?)?\d+(?:\.\d+)?$/.test(value))
      .map(({ name, value, unit, printedRange, sample }) => ({
        name,
        value,
        unit,
        printed_range: printedRange ?? null,
        sample,
      })),
    conditions:
      fasting || ill || medicines.length > 0 || pregnancy
        ? { fasting, ill, medicines, pregnancy }
        : null,
  }
}

/** A saved report as the lab page shows it. */
export function toLabState(report: LabReport): LabState {
  const state: LabState = {
    sex: report.sex ?? '',
    takenOn: report.taken_on,
    conditions: { ...NO_CONDITIONS, ...report.conditions },
    diseases: null,
    file: null,
    unread: [],
    saved: null,
    entries: report.entries.flatMap(({ test_id, value, unit, printed_range }) =>
      isKnownTest(test_id)
        ? [{ testId: test_id, value, unit, printedRange: printed_range ?? undefined }]
        : [],
    ),
    others: report.others.map(({ printed_range, ...other }) => ({
      ...other,
      printedRange: printed_range ?? undefined,
    })),
  }
  const content = JSON.stringify(toReportInput(state, ''))
  return { ...state, saved: { id: report.id, content, receivedFrom: report.received_from } }
}

/** One value of a test over time, in the unit of the newest report. */
export interface LabPoint {
  reportId: string
  takenOn: string
  /** `null` for a result such as "<0.25", which is no exact number. */
  value: number | null
  /** The value and the unit as the report prints them. */
  printed: { value: string; unit: string }
  /** The range that this report was judged by; laboratories differ. */
  range: Range | null
  status: LabStatus | null
  /** Taken during a pregnancy, which changes many values by itself (FR-29). */
  pregnant: boolean
}

export interface LabSeries {
  key: string
  /** Missing for a test that MedRisk does not know. */
  testId?: LabTestId
  name: string
  sample: OtherResult['sample']
  unit: string
  /** The oldest first. */
  points: LabPoint[]
}

/** The only sex that the reports name; an older report may lack it. */
function commonSex(reports: LabReport[]): Sex | '' {
  const named = new Set(reports.flatMap(({ sex }) => sex ?? []))
  return named.size === 1 ? [...named][0] : ''
}

/** Two sexes in one account: the reports may belong to different people. */
export function hasMixedSex(reports: LabReport[]): boolean {
  return new Set(reports.flatMap(({ sex }) => sex ?? [])).size > 1
}

export function entryStatus(
  entry: LabEntry,
  sex: Sex | '',
  age: number | null = null,
  fasting: LabConditions['fasting'] = null,
  pregnancy: LabConditions['pregnancy'] = null,
): LabStatus | null {
  const { status, diabetesRange } = interpret(entry, sex, age, fasting, pregnancy)
  // A value in the diabetes range counts even if the laboratory calls it normal.
  return status === 'normal' && diabetesRange ? 'high' : status
}

const pregnancyOf = (report: LabReport) => report.conditions?.pregnancy ?? null

/** The sample was taken during a pregnancy. */
export const isPregnant = (report: LabReport): boolean => trimesterOf(pregnancyOf(report)) !== null

/** Spelling, spaces and signs differ between two reports of one laboratory. */
function normalName(name: string): string {
  return name.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\d%#]+/gu, ' ').trim()
}

/** A recognised test keeps its series when another laboratory, or the person, names it differently. */
function otherKey(other: OtherResult, all: OtherResult[]): string {
  const id = (result: OtherResult) => {
    const known = findReference(result)
    return known && `${known.test.id}|${known.unit.label}`
  }
  const known = id(other)
  // Two results of one report under the same test: only their names tell them apart.
  if (known && all.filter((result) => id(result) === known).length === 1) return known
  // Values in different units of an unknown test cannot be compared.
  return [other.sample, normalName(other.name), other.unit.toLowerCase()].join('|')
}

/**
 * Every test with its values over time, in the order of the site and then of the reports.
 * `person` is the owner of the account: some general ranges depend on the age.
 */
export function buildSeries(reports: LabReport[], person: Person = UNKNOWN_PERSON): LabSeries[] {
  const ordered = [...reports].sort(
    (a, b) => a.taken_on.localeCompare(b.taken_on) || a.created_at.localeCompare(b.created_at),
  )
  const sharedSex = commonSex(reports)
  const known = new Map<LabTestId, Array<{ report: LabReport; entry: LabEntry; sex: Sex | '' }>>()
  const others = new Map<string, LabSeries>()

  for (const report of ordered) {
    const state = toLabState(report)
    for (const entry of state.entries) {
      const rows = known.get(entry.testId) ?? []
      known.set(entry.testId, [...rows, { report, entry, sex: report.sex ?? sharedSex }])
    }
    for (const other of state.others) {
      const key = otherKey(other, state.others)
      const sex = report.sex ?? sharedSex
      const points = others.get(key)?.points ?? []
      points.push({
        reportId: report.id,
        takenOn: report.taken_on,
        value: parseValue(other.value),
        printed: { value: other.value, unit: other.unit },
        range: otherRange(other, sex, pregnancyOf(report)),
        status: otherStatus(other, sex, pregnancyOf(report)),
        pregnant: isPregnant(report),
      })
      others.set(key, { key, name: other.name, sample: other.sample, unit: other.unit, points })
    }
  }

  const knownSeries = LAB_TESTS.flatMap(({ id }): LabSeries[] => {
    const rows = known.get(id)
    if (!rows) return []
    const { unit } = rows[rows.length - 1].entry
    const target = factorOf(rows[rows.length - 1].entry)
    return [
      {
        key: id,
        testId: id,
        name: id,
        sample: 'blood',
        unit,
        points: rows.map(({ report, entry, sex }) => {
          const factor = target / factorOf(entry)
          const age = ageAt(person, sex, report.taken_on)
          const fasting = report.conditions?.fasting ?? null
          const pregnancy = pregnancyOf(report)
          const { range } = interpret(entry, sex, age, fasting, pregnancy)
          return {
            reportId: report.id,
            takenOn: report.taken_on,
            value: convertLimit(parseValue(entry.value), factor),
            printed: { value: entry.value, unit: entry.unit },
            range: range && {
              low: convertLimit(range.low, factor),
              high: convertLimit(range.high, factor),
            },
            status: entryStatus(entry, sex, age, fasting, pregnancy),
            pregnant: isPregnant(report),
          }
        }),
      },
    ]
  })
  return [...knownSeries, ...others.values()]
}

/** The points that a chart and a comparison can use. */
export function exactPoints(series: LabSeries): Array<LabPoint & { value: number }> {
  return series.points.filter((point): point is LabPoint & { value: number } => point.value !== null)
}

export type LabChange = 'left' | 'further' | 'outside' | 'closer' | 'returned' | 'normal' | 'unknown'

/** How far outside its own range a value lies: 1 is the limit itself. */
function distance({ value, range, status }: LabPoint & { value: number }): number | null {
  const limit = status === 'high' ? range?.high : range?.low
  if (!limit || !value) return null
  return status === 'high' ? value / limit : limit / value
}

export interface ComparedSeries {
  series: LabSeries
  change: LabChange
}

/**
 * What the newest value means next to the one before. The range decides it, because a
 * larger number is good for one test and bad for another.
 */
export function compareLast(points: Array<LabPoint & { value: number }>): LabChange {
  const [before, last] = points.slice(-2)
  if (!before?.status || !last?.status) return 'unknown'
  if (last.status === 'normal') return before.status === 'normal' ? 'normal' : 'returned'
  if (before.status === 'normal') return 'left'
  const [from, to] = [distance(before), distance(last)]
  if (before.status !== last.status || from === null || to === null) return 'outside'
  // Less than 3 % is within the error of the measurement.
  return to > from * 1.03 ? 'further' : to < from / 1.03 ? 'closer' : 'outside'
}

/** What a person should look at first stands first. */
const CHANGE_ORDER: LabChange[] = [
  'left', 'further', 'outside', 'closer', 'returned', 'normal', 'unknown',
]

/** The tests with at least two exact values, those that need attention first. */
export function comparedSeries(series: LabSeries[]): ComparedSeries[] {
  return series
    .filter((entry) => exactPoints(entry).length > 1)
    .map((entry) => ({ series: entry, change: compareLast(exactPoints(entry)) }))
    .sort((a, b) => CHANGE_ORDER.indexOf(a.change) - CHANGE_ORDER.indexOf(b.change))
}

/** The difference without the noise of the subtraction, 5.1 - 6.42 = -1.3200000000000003. */
export function difference(from: number, to: number): number {
  const decimals = (value: number) => String(value).split('.')[1]?.length ?? 0
  return Number((to - from).toFixed(Math.max(decimals(from), decimals(to))))
}
