/**
 * MedRisk API contract types (frontend side).
 *
 * ---------------------------------------------------------------------------
 * PROVENANCE AND STATUS — provisional
 * ---------------------------------------------------------------------------
 * These types were written for DIP-35 from the requirements specification
 * (`docs/requirements/requirements-specification.md`, FR-01 … FR-13), because the
 * OpenAPI 3 document of the backend (task DIP-18) is not committed to the
 * repository yet. They therefore describe the *expected* shape of the payload,
 * not a verified contract.
 *
 * TODO(DIP-35): replace the hand-written types below with the generated ones as
 * soon as the OpenAPI document is available:
 *
 *     cd frontend
 *     npm run api:types -- ../src/openapi.json -o src/api/schema.d.ts
 *
 * and adapt `src/api/client.ts` to the generated `paths` definitions. The
 * endpoint paths used here already follow the requirements specification
 * (FR-02, FR-06, FR-09): `POST /api/v1/assessments`,
 * `GET /api/v1/assessments`, `GET /api/v1/assessments/{id}`,
 * `DELETE /api/v1/assessments/{id}`, `GET /api/v1/models/current`.
 * ---------------------------------------------------------------------------
 */

/** Sex as recorded by the questionnaire (FR-01). */
export type Sex = 'female' | 'male';

/** Smoking status as recorded by the questionnaire (FR-01). */
export type SmokingStatus = 'no' | 'yes' | 'former';

/** A yes/no answer as recorded by the questionnaire (FR-01). */
export type YesNo = 'yes' | 'no';

/**
 * The diseases whose risk the system estimates (FR-02): heart and vessels, diabetes,
 * chronic kidney disease and fatty liver disease.
 */
export type RiskTarget = 'cvd' | 't2d' | 'ckd' | 'fld';

/** Risk categories (FR-02). The order is the order of increasing risk. */
export type RiskCategory = 'low' | 'moderate' | 'high' | 'very_high';

/** Direction of a factor contribution (FR-04). */
export type FactorDirection = 'increases' | 'decreases';

/**
 * The questionnaire input (FR-01).
 *
 * The optional ones are the measurements that the participant may not know, and answers
 * that records of older versions of the questionnaire do not have.
 */
export interface AssessmentInput {
  /** Age in years, 18 … 90. */
  age: number;
  sex: Sex;
  /** Height in centimetres, 120 … 230. */
  height_cm: number;
  /** Weight in kilograms, 30 … 250. */
  weight_kg: number;
  /** Systolic blood pressure in mmHg, 80 … 250. Optional. */
  systolic_bp?: number;
  /** Resting pulse in beats per minute, 30 … 220. Optional. */
  pulse?: number;
  /** Total cholesterol in mmol/L, 2 … 15. Optional. */
  total_cholesterol?: number;
  /** HDL cholesterol in mmol/L, 0.5 … 4. Optional. */
  hdl_cholesterol?: number;
  /** Fasting glucose in mmol/L, 2 … 30. Optional. */
  fasting_glucose?: number;
  /** ALT in U/L, 1 … 20000. Optional. */
  alt?: number;
  /** GGT in U/L, 1 … 20000. Optional. */
  ggt?: number;
  /** Triglycerides in mmol/L, 0.1 … 60. Optional. */
  triglycerides?: number;
  smoking_status: SmokingStatus;
  /** At least 150 minutes of physical activity per week. */
  physical_activity_150min: YesNo;
  diagnosed_hypertension: YesNo;
  /** Missing in the records made before version 0.3.0 of the models. */
  diagnosed_diabetes?: YesNo;
  /** Diabetes in a pregnancy; women only. */
  gestational_diabetes?: YesNo;
  /** Diabetes of a parent, brother or sister. */
  family_diabetes?: YesNo;
  /** Heart attack or angina of a parent, brother or sister before the age of 50. */
  family_heart?: YesNo;
  /** Heart disease or diabetes in the family: only in records made before version 0.5.0. */
  family_history?: YesNo;
}

/** One risk estimate (FR-02, FR-03). */
export interface RiskEstimate {
  target: RiskTarget;
  /**
   * The model output, 0 … 1. No time horizon is attached to it: the public
   * datasets do not support a claim about a number of years.
   */
  probability: number;
  category: RiskCategory;
  /** Plain-language summary shown to the user (FR-03). */
  summary: string;
  /** Reasons to read this estimate with extra care. */
  warnings?: string[];
}

/** One explaining factor (FR-04). */
export interface FactorContribution {
  name: string;
  /** The risk the factor belongs to; without it the factor explains both. */
  target?: RiskTarget;
  direction: FactorDirection;
  /** Why the factor points this way, for example the value against the study average. */
  detail?: string | null;
  /** Relative magnitude, >= 0. The list is sorted by descending magnitude. */
  contribution: number;
}

/** The recommendations the service can give (FR-16). Their texts are in `src/i18n/advice.ts`. */
export type RecommendationId =
  | 'pressure_urgent'
  | 'glucose_urgent'
  | 'glucose_very_low'
  | 'liver_urgent'
  | 'quit_smoking'
  | 'move_more'
  | 'lose_weight'
  | 'less_salt'
  | 'eat_well'
  | 'measure_pressure'
  | 'diabetes_checks'
  | 'check_glucose'
  | 'glucose_raised'
  | 'lipids_outside'
  | 'check_lipids'
  | 'check_kidneys'
  | 'check_liver'
  | 'pressure_high'
  | 'pressure_low'
  | 'glucose_high'
  | 'glucose_low'
  | 'liver_outside'
  | 'pulse_outside'
  | 'underweight'
  | 'raised_estimates'
  | 'routine_visit';

/** What should not wait, what to change, which tests to ask about, which doctor to see. */
export type RecommendationGroup = 'today' | 'change' | 'tests' | 'doctor';

/** One recommendation. It follows from the answers, not from the factors (FR-16). */
export interface Recommendation {
  id: RecommendationId;
  group: RecommendationGroup;
}

/** The full result of one assessment (FR-02 … FR-04, FR-11). */
export interface AssessmentResult {
  id: string;
  /** ISO 8601 timestamp of the moment the assessment was computed. */
  created_at: string;
  /** Version of the model that produced the result (FR-11). */
  model_version: string;
  /** Both risks, cardiovascular disease and type 2 diabetes (FR-02). */
  risks: RiskEstimate[];
  /** At least five factors with direction and magnitude (FR-04). */
  factors: FactorContribution[];
  /** General advice; missing in the demo records of older versions of the site. */
  recommendations?: Recommendation[];
  /** The "this is not a diagnosis" text (FR-03, NFR-06). */
  disclaimer: string;
  /** The values that were submitted, echoed back for the "what you entered" block. */
  input: AssessmentInput;
  /** Answers the current model cannot use, as keys of `AssessmentInput`. */
  unused_inputs?: string[];
  /** Skipped answers: the estimates were made without them. */
  imputed_inputs?: string[];
}

/** An answer that a person can change, as a key of `AssessmentInput` (FR-19). */
export type WhatIfAnswer =
  | 'weight_kg'
  | 'systolic_bp'
  | 'smoking_status'
  | 'physical_activity_150min';

/** The changed answers; a missing one stays as it was. */
export type WhatIfChange = Partial<Pick<AssessmentInput, WhatIfAnswer>>;

/** The estimates before and after a change of the answers (FR-19). */
export interface WhatIfResult {
  /** The current model computes both sides, also for an older report. */
  model_version: string;
  risks: Array<{
    target: RiskTarget;
    before: RiskSummary;
    after: RiskSummary;
    /** The changeable answers that the model of this disease uses. */
    uses: WhatIfAnswer[];
  }>;
}

/** An estimate without its explanation. */
export interface RiskSummary {
  target: RiskTarget;
  probability: number;
  category: RiskCategory;
}

/** One row of the assessment history (FR-06). */
export interface AssessmentSummary {
  id: string;
  created_at: string;
  model_version: string;
  risks: Array<{
    target: RiskTarget;
    probability: number;
    category: RiskCategory;
  }>;
  /** The answers, for the charts of the measurements on the account page. */
  input: AssessmentInput;
}

/** The normal range printed in a laboratory report; a side without a limit is `null`. */
export interface LabRangeRecord {
  low: number | null;
  high: number | null;
}

/** How the test was taken; `null` is a question without an answer (FR-23). */
export interface LabConditions {
  fasting: 'yes' | 'no' | 'unknown' | null;
  ill: 'yes' | 'no' | 'unknown' | null;
  medicines: Array<
    'steroids' | 'diuretics' | 'ace_arb' | 'statins' | 'glucose_lowering' | 'iron' | 'biotin'
  >;
  /** The trimester on the day of the sample (FR-29). Missing in older reports. */
  pregnancy?: 'no' | 'first' | 'second' | 'third' | null;
}

/** The values of one laboratory report that the user saves (FR-14). */
export interface LabReportInput {
  /** The day the sample was taken, `YYYY-MM-DD`. */
  taken_on: string;
  sex: Sex | null;
  entries: Array<{
    test_id: string;
    value: string;
    unit: string;
    printed_range: LabRangeRecord | null;
  }>;
  /** Results of tests without rules of their own, as the report prints them. */
  others: Array<{
    name: string;
    value: string;
    unit: string;
    printed_range: LabRangeRecord | null;
    sample: 'blood' | 'urine' | 'stool';
  }>;
  /** How the test was taken; missing in reports saved before the question existed. */
  conditions?: LabConditions | null;
}

/** A saved laboratory report (FR-14). */
export interface LabReport extends LabReportInput {
  id: string;
  created_at: string;
  /** The laboratory that sent the values (FR-31); missing for values that the user entered. */
  received_from?: 'test_lab' | null;
  /** It came from a laboratory and was not opened yet. */
  is_new?: boolean;
}

/** The connection of the account with the laboratory (FR-31). */
export interface LabConnection {
  /** `false` when the server works with no laboratory. */
  available: boolean;
  /** Eight digits that the user tells the laboratory, `null` while nothing is connected. */
  code: string | null;
  consented_at: string | null;
  /** Ids of the received reports that were not opened, the last received first. */
  new_reports: string[];
}

/** Metadata of the current model (FR-09). */
export interface ModelInfo {
  version: string;
  /** Date of the last training run, ISO 8601. */
  trained_at: string;
  /** Names of the public datasets the model was trained on. */
  datasets: string[];
  /** Headline evaluation metrics, for example `{ "cvd_auc": 0.78 }`. */
  metrics: Record<string, number>;
}

/** The answers of the sign-in and the registration form (FR-05). */
export interface Credentials {
  email: string;
  password: string;
}

/** The account of a registered user (FR-05). */
export interface UserAccount {
  id: string;
  email: string;
  /** `admin` opens the administration page (FR-08). */
  role?: 'user' | 'admin';
  /** A code sent to the address was entered: results can be sent there (FR-15). */
  email_confirmed?: boolean;
  created_at: string;
}

/** What the questionnaire can fill in by itself (FR-18). */
export interface Profile {
  /** `YYYY-MM-DD`, or `null` when the person did not give it. */
  birth_date: string | null;
}

/** The answer to the first step of a registration (FR-15). */
export interface RegistrationCodeSent {
  /** False when the server sends no e-mail: the account can be created at once. */
  code_required: boolean;
}

/** The languages of the letters. */
export type LetterLanguage = 'en' | 'ru' | 'kk';

/** After how many months a reminder comes (FR-17). */
export type ReminderInterval = 1 | 3 | 6;

/** The device that wants reminders: the address and the keys come from the browser. */
export interface PushDeviceInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  interval_months: ReminderInterval;
  language: LetterLanguage;
}

/** A device with the reminder turned on. */
export interface PushDevice {
  id: string;
  endpoint: string;
  interval_months: ReminderInterval;
  language: LetterLanguage;
  next_reminder_at: string;
}

/** The answer to a successful sign-in or registration (FR-05, NFR-03). */
export interface AuthSession {
  access_token: string;
  token_type: string;
  /** Lifetime of the token in seconds, at most 30 minutes (NFR-03). */
  expires_in: number;
  user: UserAccount;
}

/** An account as an administrator sees it (FR-08): no health data. */
export interface AdminUser {
  id: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
  is_active: boolean;
  /** Number of stored assessments. */
  assessments: number;
}

/** One page of the account list (FR-08). */
export interface AdminUserPage {
  /** Accounts that match the search, over all pages. */
  total: number;
  items: AdminUser[];
}

/** The search and the page of the account list. */
export interface AdminUserQuery {
  search: string;
  limit: number;
  offset: number;
}

/** A model version with its measured quality (FR-08, NFR-08). */
export interface AdminModel {
  version: string;
  target: RiskTarget;
  algorithm: string;
  training_data: string;
  trained_at: string;
  /** Measured values; an interval is a pair. */
  metrics: Record<string, number | [number, number]>;
  is_current: boolean;
  /** Number of stored results that this version produced. */
  results: number;
}
