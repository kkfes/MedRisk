import { t } from '../i18n'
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
  LabConnection,
  LabReport,
  LabReportInput,
  LetterLanguage,
  ModelInfo,
  PushDevice,
  PushDeviceInput,
  Profile,
  RegistrationCodeSent,
  WhatIfChange,
  WhatIfResult,
} from './types'

/**
 * Error thrown by the HTTP client for every non-2xx answer of the API.
 * The status code is kept, so the user interface can distinguish a validation
 * error (400/422) from a missing authorisation (401) or a server error (5xx).
 */
export class ApiError extends Error {
  readonly status: number
  readonly details: string

  constructor(message: string, status: number, details = '') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

/** Options of the HTTP client. */
export interface HttpMedRiskApiOptions {
  /** Base URL of the API, for example `http://127.0.0.1:8000`. */
  baseUrl: string
  /** Injectable fetch, used by the tests. */
  fetchImpl?: typeof fetch
  /** Optional access token of the authenticated mode (FR-05). */
  getAccessToken?: () => string | null
  /** Called when the API rejects the access token, for example after it expired. */
  onUnauthorized?: () => void
}

/**
 * HTTP client of the MedRisk REST API.
 *
 * The endpoints follow the requirements specification (FR-02, FR-06, FR-09);
 * they are not yet verified against the committed OpenAPI document (DIP-18),
 * see the note at the top of `types.ts`. The authentication endpoints (FR-05)
 * follow the contract agreed with the backend in task DIP-31.
 */
export class HttpMedRiskApi implements MedRiskApi {
  readonly mode = 'live' as const

  private readonly baseUrl: string
  private readonly fetchImpl: typeof fetch
  private readonly getAccessToken?: () => string | null
  private readonly onUnauthorized?: () => void

  constructor(options: HttpMedRiskApiOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '')
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis)
    this.getAccessToken = options.getAccessToken
    this.onUnauthorized = options.onUnauthorized
  }

  /** Absolute URL of an API path, for example `/api/v1/assessments`. */
  url(path: string): string {
    return `${this.baseUrl}${path}`
  }

  async requestRegistrationCode(
    email: string,
    language: LetterLanguage,
  ): Promise<RegistrationCodeSent> {
    return this.request('POST', '/api/v1/auth/register/code', { email, language }, false)
  }

  async register(credentials: Credentials, code?: string): Promise<AuthSession> {
    return this.request('POST', '/api/v1/auth/register', { ...credentials, code }, false)
  }

  async login(credentials: Credentials): Promise<AuthSession> {
    return this.request<AuthSession>('POST', '/api/v1/auth/login', credentials, false)
  }

  async requestCode(email: string, language: LetterLanguage): Promise<void> {
    await this.request('POST', '/api/v1/auth/code', { email, language }, false)
  }

  async loginWithCode(email: string, code: string): Promise<AuthSession> {
    return this.request<AuthSession>('POST', '/api/v1/auth/code/login', { email, code }, false)
  }

  async emailAssessment(id: string, language: LetterLanguage): Promise<void> {
    await this.request('POST', `/api/v1/assessments/${encodeURIComponent(id)}/email`, { language })
  }

  async createAssessment(input: AssessmentInput): Promise<AssessmentResult> {
    return this.request<AssessmentResult>('POST', '/api/v1/assessments', input)
  }

  async whatIf(answers: AssessmentInput, change: WhatIfChange): Promise<WhatIfResult> {
    return this.request<WhatIfResult>('POST', '/api/v1/assessments/what-if', { answers, change }, false)
  }

  async listAssessments(): Promise<AssessmentSummary[]> {
    return this.request<AssessmentSummary[]>('GET', '/api/v1/assessments')
  }

  async getAssessment(id: string): Promise<AssessmentResult> {
    return this.request<AssessmentResult>('GET', `/api/v1/assessments/${encodeURIComponent(id)}`)
  }

  async deleteAssessment(id: string): Promise<void> {
    await this.request<null>('DELETE', `/api/v1/assessments/${encodeURIComponent(id)}`)
  }

  async listLabReports(): Promise<LabReport[]> {
    return this.request<LabReport[]>('GET', '/api/v1/lab-reports')
  }

  async createLabReport(report: LabReportInput): Promise<LabReport> {
    return this.request<LabReport>('POST', '/api/v1/lab-reports', report)
  }

  async updateLabReport(id: string, report: LabReportInput): Promise<LabReport> {
    return this.request<LabReport>('PUT', `/api/v1/lab-reports/${encodeURIComponent(id)}`, report)
  }

  async deleteLabReport(id: string): Promise<void> {
    await this.request<null>('DELETE', `/api/v1/lab-reports/${encodeURIComponent(id)}`)
  }

  async markLabReportOpened(id: string): Promise<void> {
    await this.request<null>('POST', `/api/v1/lab-reports/${encodeURIComponent(id)}/opened`)
  }

  async getLabConnection(): Promise<LabConnection> {
    return this.request<LabConnection>('GET', '/api/v1/lab-connection')
  }

  async connectLab(): Promise<LabConnection> {
    return this.request<LabConnection>('POST', '/api/v1/lab-connection', { consent: true })
  }

  async disconnectLab(): Promise<void> {
    await this.request<null>('DELETE', '/api/v1/lab-connection')
  }

  async getPushKey(): Promise<string> {
    const { public_key } = await this.request<{ public_key: string }>('GET', '/api/v1/push/key')
    return public_key
  }

  async listPushDevices(): Promise<PushDevice[]> {
    return this.request<PushDevice[]>('GET', '/api/v1/push/subscriptions')
  }

  async savePushDevice(device: PushDeviceInput): Promise<PushDevice> {
    return this.request<PushDevice>('POST', '/api/v1/push/subscriptions', device)
  }

  async deletePushDevice(id: string): Promise<void> {
    await this.request<null>('DELETE', `/api/v1/push/subscriptions/${encodeURIComponent(id)}`)
  }

  async testPushDevice(id: string): Promise<void> {
    await this.request<null>('POST', `/api/v1/push/subscriptions/${encodeURIComponent(id)}/test`)
  }

  async getProfile(): Promise<Profile> {
    return this.request<Profile>('GET', '/api/v1/account/profile')
  }

  async saveProfile(profile: Profile): Promise<Profile> {
    return this.request<Profile>('PUT', '/api/v1/account/profile', profile)
  }

  async deleteAccount(): Promise<void> {
    await this.request<null>('DELETE', '/api/v1/account')
  }

  async getCurrentModel(): Promise<ModelInfo> {
    return this.request<ModelInfo>('GET', '/api/v1/models/current')
  }

  async listUsers({ search, limit, offset }: AdminUserQuery): Promise<AdminUserPage> {
    const query = new URLSearchParams({ search, limit: String(limit), offset: String(offset) })
    return this.request<AdminUserPage>('GET', `/api/v1/admin/users?${query}`)
  }

  async setUserActive(id: string, active: boolean): Promise<AdminUser> {
    const action = active ? 'activate' : 'deactivate'
    return this.request<AdminUser>('POST', `/api/v1/admin/users/${encodeURIComponent(id)}/${action}`)
  }

  async listModels(): Promise<AdminModel[]> {
    return this.request<AdminModel[]>('GET', '/api/v1/admin/models')
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    authenticated = true,
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
    const token = authenticated ? this.getAccessToken?.() : null
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    let response: Response
    try {
      response = await this.fetchImpl(this.url(path), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch (cause) {
      throw new ApiError(t('error.unreachable'), 0, String(cause))
    }

    if (response.status === 401 && token) {
      this.onUnauthorized?.()
    }
    if (!response.ok) {
      throw new ApiError(await this.readErrorMessage(response), response.status, await this.readBody(response))
    }

    if (response.status === 204) {
      return null as T
    }

    return (await response.json()) as T
  }

  private async readErrorMessage(response: Response): Promise<string> {
    if (response.status === 401) {
      return t('error.sign_in')
    }
    if (response.status === 403) {
      return t('error.forbidden')
    }
    if (response.status === 404) {
      return t('error.not_found')
    }
    if (response.status === 422 || response.status === 400) {
      return t('error.invalid')
    }
    if (response.status === 429) {
      const minutes = Math.ceil(Number(response.headers.get('Retry-After')) / 60)
      return minutes > 0
        ? t('error.too_many_minutes', { minutes })
        : t('error.too_many')
    }
    if (response.status >= 500) {
      return t('error.unavailable')
    }
    return t('error.other', { status: response.status })
  }

  private async readBody(response: Response): Promise<string> {
    try {
      return await response.text()
    } catch {
      return ''
    }
  }
}
