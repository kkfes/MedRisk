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
 * The port the user interface talks to.
 *
 * Everything in the application uses this interface, never `fetch` directly, so
 * that the mock adapter (no backend available yet) and the HTTP client (the real
 * FastAPI backend, DIP-18) are interchangeable.
 */
export interface MedRiskApi {
  /**
   * `mock` — the in-browser adapter with illustrative example data.
   * `live` — the HTTP client against the MedRisk REST API.
   * The user interface shows a visible notice in `mock` mode so that example
   * data is never mistaken for a real model output.
   */
  readonly mode: 'mock' | 'live'

  /**
   * Sends the code that a registration needs (FR-15). Fails with status 409 for a known
   * e-mail and with 502 when the letter cannot be sent.
   */
  requestRegistrationCode(email: string, language: LetterLanguage): Promise<RegistrationCodeSent>

  /**
   * Creates an account and signs in (FR-05). Fails with status 409 for a known e-mail and
   * with 401 for a wrong code.
   */
  register(credentials: Credentials, code?: string): Promise<AuthSession>

  /** Signs in (FR-05). Fails with status 401 for a wrong e-mail or password. */
  login(credentials: Credentials): Promise<AuthSession>

  /**
   * Sends a one-time code to the address (FR-15). Succeeds for an unknown address as
   * well. Fails with status 503 when the server sends no e-mail.
   */
  requestCode(email: string, language: LetterLanguage): Promise<void>

  /** Signs in with that code and confirms the address. Fails with status 401 for a wrong one. */
  loginWithCode(email: string, code: string): Promise<AuthSession>

  /** Sends a stored result to the confirmed address of the account (FR-15). */
  emailAssessment(id: string, language: LetterLanguage): Promise<void>

  /** Computes a new assessment (FR-01, FR-02). */
  createAssessment(input: AssessmentInput): Promise<AssessmentResult>

  /**
   * The estimates before and after a change of some answers (FR-19). Nothing is stored.
   * Fails with status 503 in the demo mode, which computes nothing.
   */
  whatIf(answers: AssessmentInput, change: WhatIfChange): Promise<WhatIfResult>

  /** All previous assessments, newest first (FR-06). */
  listAssessments(): Promise<AssessmentSummary[]>

  /** One assessment with its full result (FR-03, FR-04). */
  getAssessment(id: string): Promise<AssessmentResult>

  /** Deletes one assessment record (FR-06). */
  deleteAssessment(id: string): Promise<void>

  /** The saved laboratory reports with their values, the newest sample first (FR-14). */
  listLabReports(): Promise<LabReport[]>

  /** Saves a laboratory report. Fails with status 409 if the same one is already saved. */
  createLabReport(report: LabReportInput): Promise<LabReport>

  /** Replaces the values of a saved report, for example after a correction. */
  updateLabReport(id: string, report: LabReportInput): Promise<LabReport>

  /** Deletes one saved laboratory report. */
  deleteLabReport(id: string): Promise<void>

  /** Notes that the user has seen a report that a laboratory sent (FR-31). */
  markLabReportOpened(id: string): Promise<void>

  /** Whether a laboratory sends results to the account, and which ones are new (FR-31). */
  getLabConnection(): Promise<LabConnection>

  /** Records the consent of the user and creates the code for the laboratory. */
  connectLab(): Promise<LabConnection>

  /** Takes the consent back. Received reports stay. */
  disconnectLab(): Promise<void>

  /** The key with which a browser subscribes to the notifications of this server (FR-17). */
  getPushKey(): Promise<string>

  /** The devices of the account that get reminders. */
  listPushDevices(): Promise<PushDevice[]>

  /** Turns the reminder on for a device or changes it. */
  savePushDevice(device: PushDeviceInput): Promise<PushDevice>

  /** Turns the reminder off. */
  deletePushDevice(id: string): Promise<void>

  /**
   * Sends a notification at once. Fails with status 410 when the device no longer accepts
   * notifications and with 502 when the push service refused.
   */
  testPushDevice(id: string): Promise<void>

  /** The date of birth, from which the questionnaire fills in the age (FR-18). */
  getProfile(): Promise<Profile>

  /** Saves or, with `null`, removes the date of birth. */
  saveProfile(profile: Profile): Promise<Profile>

  /** Deletes the account with all its records (NFR-04, right to erasure). */
  deleteAccount(): Promise<void>

  /** Metadata of the current model (FR-09). */
  getCurrentModel(): Promise<ModelInfo>

  /** Accounts, newest first (FR-08). Fails with status 403 without administrator rights. */
  listUsers(query: AdminUserQuery): Promise<AdminUserPage>

  /** Closes or opens an account (FR-08). */
  setUserActive(id: string, active: boolean): Promise<AdminUser>

  /** The served and the older model versions (FR-08). */
  listModels(): Promise<AdminModel[]>
}
