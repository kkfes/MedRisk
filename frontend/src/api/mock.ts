import { t } from '../i18n'
import { ApiError } from './client'
import type { MedRiskApi } from './port'
import type {
  AdminModel,
  AdminUser,
  AdminUserPage,
  AdminUserQuery,
  AssessmentInput,
  AssessmentResult,
  AssessmentSummary,
  AuthSession,
  Credentials,
  FactorContribution,
  LabConnection,
  LabReport,
  LabReportInput,
  ModelInfo,
  Profile,
  PushDevice,
  Recommendation,
  RegistrationCodeSent,
  RiskCategory,
  RiskEstimate,
  RiskTarget,
  UserAccount,
  WhatIfResult,
} from './types'

/**
 * The mock adapter.
 *
 * ---------------------------------------------------------------------------
 * IMPORTANT — this adapter produces ILLUSTRATIVE EXAMPLE DATA, not medical
 * output. It is used while the FastAPI backend (DIP-18) is not deployed and
 * while the model (DIP-22 … DIP-30) is not trained. The values are fixed
 * constants: the mock never computes a risk from the answers, so nothing it
 * returns can be mistaken for a real estimate. The user interface shows a
 * visible notice in mock mode (see `src/App.tsx`).
 * ---------------------------------------------------------------------------
 */

/** The text shown on every result produced by the mock adapter. */
export const MOCK_DISCLAIMER =
  'Illustrative example produced by the mock adapter. These values are fixed examples ' +
  'and are not calculated from your answers. This is not a diagnosis and not medical advice.'

const EXAMPLE_RISKS: Array<{ target: RiskTarget; name: string; probability: number }> = [
  { target: 'cvd', name: 'cardiovascular', probability: 0.12 },
  { target: 't2d', name: 'type 2 diabetes', probability: 0.08 },
  { target: 'ckd', name: 'kidney disease', probability: 0.06 },
  { target: 'fld', name: 'fatty liver', probability: 0.24 },
]

const EXAMPLE_FACTORS: FactorContribution[] = [
  { name: 'Example factor: age', direction: 'increases', contribution: 0.31 },
  { name: 'Example factor: systolic blood pressure', direction: 'increases', contribution: 0.24 },
  { name: 'Example factor: total cholesterol', direction: 'increases', contribution: 0.19 },
  { name: 'Example factor: family history', direction: 'increases', contribution: 0.12 },
  { name: 'Example factor: physical activity', direction: 'decreases', contribution: 0.08 },
  { name: 'Example factor: smoking status', direction: 'increases', contribution: 0.06 },
]

/** Fixed like everything else here, so only advice that is true for every adult. */
const EXAMPLE_RECOMMENDATIONS: Recommendation[] = [
  { id: 'eat_well', group: 'change' },
  { id: 'check_glucose', group: 'tests' },
  { id: 'check_lipids', group: 'tests' },
  { id: 'raised_estimates', group: 'doctor' },
]

const EXAMPLE_INPUT: AssessmentInput = {
  age: 52,
  sex: 'female',
  height_cm: 165,
  weight_kg: 70,
  systolic_bp: 142,
  pulse: 72,
  total_cholesterol: 5.9,
  hdl_cholesterol: 1.1,
  fasting_glucose: 6.4,
  smoking_status: 'former',
  physical_activity_150min: 'no',
  diagnosed_hypertension: 'yes',
  diagnosed_diabetes: 'no',
  gestational_diabetes: 'no',
  family_diabetes: 'yes',
  family_heart: 'no',
}

function riskCategory(probability: number): RiskCategory {
  if (probability < 0.1) return 'low'
  if (probability < 0.2) return 'moderate'
  if (probability < 0.3) return 'high'
  return 'very_high'
}

function exampleResult(
  id: string,
  createdAt: string,
  input: AssessmentInput = EXAMPLE_INPUT,
  probabilities: number[] = EXAMPLE_RISKS.map((risk) => risk.probability),
): AssessmentResult {
  const risks: RiskEstimate[] = EXAMPLE_RISKS.map(({ target, name }, index) => ({
    target,
    probability: probabilities[index],
    category: riskCategory(probabilities[index]),
    summary:
      `Example summary: the ${name} risk is shown at ${Math.round(probabilities[index] * 100)} %. ` +
      'In the real service this sentence is generated from the model output.',
  }))
  return {
    id,
    created_at: createdAt,
    model_version: 'mock-illustrative-1.0',
    risks,
    factors: EXAMPLE_FACTORS,
    recommendations: EXAMPLE_RECOMMENDATIONS,
    disclaimer: MOCK_DISCLAIMER,
    input,
  }
}

/** Two example records for the tests of the history and the trend view (FR-07). */
export const EXAMPLE_RECORDS: AssessmentResult[] = [
  exampleResult('mock-assessment-1', '2026-01-12T09:30:00.000Z', EXAMPLE_INPUT, [0.07, 0.04, 0.03, 0.18]),
  exampleResult('mock-assessment-2', '2026-06-04T09:30:00.000Z', EXAMPLE_INPUT, [0.09, 0.05, 0.03, 0.15]),
]

const EXAMPLE_MODEL: ModelInfo = {
  version: 'mock-illustrative-1.0',
  trained_at: '2026-01-01T00:00:00.000Z',
  datasets: ['example dataset A (illustrative)', 'example dataset B (illustrative)'],
  metrics: Object.fromEntries(EXAMPLE_RISKS.map(({ target }) => [`${target}_auc`, 0])),
}

/** An account of the demo mode, with its records. */
interface DemoAccount {
  user: UserAccount
  salt: string
  passwordHash: string
  results: AssessmentResult[]
  /** Missing in the accounts made before the reports could be saved. */
  labReports?: LabReport[]
  birthDate?: string | null
  deactivated?: boolean
}

/** The demo account with this e-mail opens the administration page. */
export const DEMO_ADMIN_EMAIL = 'admin@example.com'

const STORAGE_KEY = 'medrisk.demo.accounts'
const TOKEN_LIFETIME_SECONDS = 30 * 60

export interface MockMedRiskApiOptions {
  getAccessToken?: () => string | null
  onUnauthorized?: () => void
  /** Where the demo accounts are kept; without it they live in memory only. */
  storage?: Storage | null
  /** Records that every new account starts with, used by the tests. */
  seed?: AssessmentResult[]
}

/**
 * The demo adapter: accounts and a history that work without a backend, with
 * illustrative risk values.
 *
 * The accounts are stored in this browser only and nothing is sent to a server.
 * The password is stored as a salted PBKDF2 hash. This is a demonstration, not
 * an access control: whoever can open the browser storage can read the records.
 */
export class MockMedRiskApi implements MedRiskApi {
  readonly mode = 'mock' as const

  private accounts: DemoAccount[]
  private readonly options: MockMedRiskApiOptions

  constructor(options: MockMedRiskApiOptions = {}) {
    this.options = options
    this.accounts = this.load()
  }

  async requestRegistrationCode(email: string): Promise<RegistrationCodeSent> {
    if (this.accounts.some((account) => account.user.email === normalizeEmail(email))) {
      throw new ApiError(t('auth.email_taken'), 409)
    }
    return { code_required: false }
  }

  async register({ email, password }: Credentials): Promise<AuthSession> {
    const address = normalizeEmail(email)
    if (this.accounts.some((account) => account.user.email === address)) {
      throw new ApiError(t('auth.email_taken'), 409)
    }
    const salt = randomId()
    const account: DemoAccount = {
      user: {
        id: randomId(),
        email: address,
        role: address === DEMO_ADMIN_EMAIL ? 'admin' : 'user',
        created_at: new Date().toISOString(),
      },
      salt,
      passwordHash: await hashPassword(password, salt),
      results: [...(this.options.seed ?? [])],
    }
    this.accounts = [...this.accounts, account]
    this.save()
    return authSession(account)
  }

  async login({ email, password }: Credentials): Promise<AuthSession> {
    const address = normalizeEmail(email)
    const account = this.accounts.find((entry) => entry.user.email === address)
    if (!account || (await hashPassword(password, account.salt)) !== account.passwordHash) {
      throw new ApiError(t('auth.login_failed'), 401)
    }
    if (account.deactivated) {
      throw new ApiError(t('error.forbidden'), 403)
    }
    return authSession(account)
  }

  /** The demo mode has no server, so it says that instead of pretending to send a letter. */
  async requestCode(): Promise<void> {
    throw new ApiError(t('email.demo'), 503)
  }

  async loginWithCode(): Promise<AuthSession> {
    throw new ApiError(t('email.demo'), 503)
  }

  async emailAssessment(): Promise<void> {
    throw new ApiError(t('email.demo'), 503)
  }

  async createAssessment(input: AssessmentInput): Promise<AssessmentResult> {
    const account = this.options.getAccessToken?.() ? this.requireAccount() : null
    const created = exampleResult(
      randomId(),
      new Date().toISOString(),
      input,
    )
    // The result of a guest is not stored, as in the real service (NFR-04).
    if (account) {
      account.results = [created, ...account.results]
      this.save()
    }
    return created
  }

  /** The demo mode never computes a risk, so it cannot say how one would change. */
  async whatIf(): Promise<WhatIfResult> {
    throw new ApiError(t('what_if.demo'), 503)
  }

  async listAssessments(): Promise<AssessmentSummary[]> {
    // FR-06: the assessments are returned with the newest first.
    return [...this.requireAccount().results]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((result) => ({
        id: result.id,
        created_at: result.created_at,
        model_version: result.model_version,
        risks: result.risks.map(({ target, probability, category }) => ({
          target,
          probability,
          category,
        })),
        input: result.input,
      }))
  }

  async getAssessment(id: string): Promise<AssessmentResult> {
    const found = this.requireAccount().results.find((result) => result.id === id)
    if (!found) {
      throw new ApiError(t('error.not_found'), 404)
    }
    return found
  }

  async deleteAssessment(id: string): Promise<void> {
    const account = this.requireAccount()
    account.results = account.results.filter((result) => result.id !== id)
    this.save()
  }

  async listLabReports(): Promise<LabReport[]> {
    return [...(this.requireAccount().labReports ?? [])].sort(
      (a, b) => b.taken_on.localeCompare(a.taken_on) || b.created_at.localeCompare(a.created_at),
    )
  }

  async createLabReport(report: LabReportInput): Promise<LabReport> {
    const account = this.requireAccount()
    this.refuseCopy(account, report)
    const created = { ...report, id: randomId(), created_at: new Date().toISOString() }
    account.labReports = [...(account.labReports ?? []), created]
    this.save()
    return created
  }

  async updateLabReport(id: string, report: LabReportInput): Promise<LabReport> {
    const account = this.requireAccount()
    const current = account.labReports?.find((entry) => entry.id === id)
    if (!current) {
      throw new ApiError(t('error.not_found'), 404)
    }
    this.refuseCopy(account, report, id)
    const updated = { ...current, ...report }
    account.labReports = account.labReports?.map((entry) => (entry === current ? updated : entry))
    this.save()
    return updated
  }

  async deleteLabReport(id: string): Promise<void> {
    const account = this.requireAccount()
    account.labReports = account.labReports?.filter((report) => report.id !== id)
    this.save()
  }

  async markLabReportOpened(): Promise<void> {}

  /** A laboratory can reach only a server, so the demo mode does not offer the connection. */
  async getLabConnection(): Promise<LabConnection> {
    return { available: false, code: null, consented_at: null, new_reports: [] }
  }

  async connectLab(): Promise<LabConnection> {
    throw new ApiError(t('error.unavailable'), 503)
  }

  async disconnectLab(): Promise<void> {}

  private refuseCopy(account: DemoAccount, report: LabReportInput, exceptId?: string): void {
    const content = ({ taken_on, entries, others }: LabReportInput) =>
      JSON.stringify([taken_on, entries, others])
    const isCopy = account.labReports?.some(
      (entry) => entry.id !== exceptId && content(entry) === content(report),
    )
    if (isCopy) {
      throw new ApiError(t('labs.save_copy'), 409)
    }
  }

  /** Only a server can send notifications, so the demo mode does not offer them. */
  async getPushKey(): Promise<string> {
    throw new ApiError(t('remind.demo'), 503)
  }

  async listPushDevices(): Promise<PushDevice[]> {
    return []
  }

  async savePushDevice(): Promise<PushDevice> {
    throw new ApiError(t('remind.demo'), 503)
  }

  async deletePushDevice(): Promise<void> {
    throw new ApiError(t('remind.demo'), 503)
  }

  async testPushDevice(): Promise<void> {
    throw new ApiError(t('remind.demo'), 503)
  }

  async getProfile(): Promise<Profile> {
    return { birth_date: this.requireAccount().birthDate ?? null }
  }

  async saveProfile({ birth_date }: Profile): Promise<Profile> {
    this.requireAccount().birthDate = birth_date
    this.save()
    return { birth_date }
  }

  async deleteAccount(): Promise<void> {
    const account = this.requireAccount()
    this.accounts = this.accounts.filter((entry) => entry !== account)
    this.save()
  }

  async getCurrentModel(): Promise<ModelInfo> {
    return EXAMPLE_MODEL
  }

  async listUsers({ search, limit, offset }: AdminUserQuery): Promise<AdminUserPage> {
    this.requireAdmin()
    const found = this.accounts
      .filter((account) => account.user.email.includes(normalizeEmail(search)))
      .sort((a, b) => b.user.created_at.localeCompare(a.user.created_at))
    return { total: found.length, items: found.slice(offset, offset + limit).map(adminUser) }
  }

  async setUserActive(id: string, active: boolean): Promise<AdminUser> {
    const admin = this.requireAdmin()
    const account = this.accounts.find((entry) => entry.user.id === id)
    if (!account) {
      throw new ApiError(t('error.not_found'), 404)
    }
    if (account === admin && !active) {
      throw new ApiError(t('error.own_account'), 409)
    }
    account.deactivated = !active
    this.save()
    return adminUser(account)
  }

  async listModels(): Promise<AdminModel[]> {
    this.requireAdmin()
    const results = this.accounts.reduce((sum, account) => sum + account.results.length, 0)
    return EXAMPLE_RISKS.map(({ target }) => ({
      version: EXAMPLE_MODEL.version,
      target,
      algorithm: 'example',
      training_data: EXAMPLE_MODEL.datasets.join(', '),
      trained_at: EXAMPLE_MODEL.trained_at,
      metrics: { roc_auc: 0, brier: 0 },
      is_current: true,
      results,
    }))
  }

  private requireAdmin(): DemoAccount {
    const account = this.requireAccount()
    if (account.user.role !== 'admin') {
      throw new ApiError(t('error.forbidden'), 403)
    }
    return account
  }

  private requireAccount(): DemoAccount {
    const token = this.options.getAccessToken?.() ?? null
    const account = this.accounts.find(
      (entry) => demoToken(entry) === token && !entry.deactivated,
    )
    if (!account) {
      if (token) {
        this.options.onUnauthorized?.()
      }
      throw new ApiError(t('error.sign_in'), 401)
    }
    return account
  }

  private load(): DemoAccount[] {
    try {
      const stored: unknown = JSON.parse(this.options.storage?.getItem(STORAGE_KEY) ?? '[]')
      return Array.isArray(stored) ? (stored as DemoAccount[]) : []
    } catch {
      return []
    }
  }

  private save(): void {
    this.options.storage?.setItem(STORAGE_KEY, JSON.stringify(this.accounts))
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function demoToken(account: DemoAccount): string {
  return `demo-${account.user.id}`
}

function adminUser({ user, deactivated, results }: DemoAccount): AdminUser {
  return {
    ...user,
    role: user.role ?? 'user',
    is_active: !deactivated,
    assessments: results.length,
  }
}

function authSession(account: DemoAccount): AuthSession {
  return {
    access_token: demoToken(account),
    token_type: 'bearer',
    expires_in: TOKEN_LIFETIME_SECONDS,
    user: account.user,
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function randomId(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)))
}

async function hashPassword(password: string, salt: string): Promise<string> {
  // The browser offers crypto.subtle on https and on localhost only.
  if (!crypto.subtle) {
    throw new Error(t('error.demo_insecure'))
  }
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100_000 },
    key,
    256,
  )
  return toHex(new Uint8Array(bits))
}
