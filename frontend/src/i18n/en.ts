import { score2En } from './score2'
import { advice } from './advice'
import { briefEn } from './brief'
import { complaints } from './complaints'
import { conditions } from './conditions'
import { known } from './known'
import { doctorSheet } from './doctorSheet'
import { install } from './install'
import { labs } from './labs'
import { laboratory } from './laboratory'
import { links } from './links'
import { signs } from './signs'
import { urgent } from './urgent'
import { variation } from './variation'
import { screenings } from './screenings'
import { labsReference } from './labsReference'
import { sources } from './sources'
import { whatIf } from './whatIf'

/**
 * English translation table (FR-12).
 *
 * Every user-visible string of the application comes from this table or from its
 * counterparts in `ru.ts` and `kk.ts`, which have to have the same keys. The keys are
 * grouped by the screen that uses them.
 */
export const en = {
  ...briefEn,
  ...labs,
  ...labsReference,
  ...complaints,
  ...conditions,
  ...known,
  ...advice,
  ...install,
  ...laboratory,
  ...links,
  ...signs,
  ...whatIf,
  ...score2En,
  ...urgent,
  ...variation,
  ...screenings,
  ...sources,
  ...doctorSheet,

  /* ------------------------------------------------------------------ app */
  'app.name': 'MedRisk',
  'app.skip_to_content': 'Skip to the main content',
  'app.main_navigation': 'Main navigation',
  'app.footer_note':
    'MedRisk is a decision-support tool for a diploma project. It estimates risk and ' +
    'explains which factors contribute to it. It does not diagnose, does not prescribe ' +
    'and is not a substitute for a consultation with a doctor.',
  'app.mock_notice':
    'Demo mode: the risk values are fixed examples and are not calculated from your answers. ' +
    'Accounts and results are stored in this browser only.',
  'app.page_title': '{page} | MedRisk',
  'app.language': 'Language',
  'app.install_link': 'Install the app and turn on the reminder',

  /* ----------------------------------------------------------- api errors */
  'error.unreachable': 'The MedRisk service is not reachable. Please try again later.',
  'error.sign_in': 'Please sign in to see your assessments.',
  'error.forbidden': 'This action is not allowed for your account.',
  'error.not_found': 'The requested record was not found.',
  'error.invalid': 'Some of the values were not accepted. Please check your answers.',
  'error.too_many_minutes': 'Too many attempts. Please try again in {minutes} min.',
  'error.too_many': 'Too many attempts. Please try again later.',
  'error.unavailable': 'The MedRisk service is temporarily unavailable. Please try again later.',
  'error.other': 'The request failed (HTTP {status}).',
  'error.own_account': 'You cannot deactivate your own account.',
  'error.demo_insecure':
    'Demo accounts work on https or localhost only. You can continue as a guest.',

  /* ------------------------------------------------------------ navigation */
  'nav.home': 'Home',
  'nav.assessment': 'Assessment',
  'nav.labs': 'Lab results',
  'nav.history': 'History',
  'nav.admin': 'Admin',
  'nav.sign_in': 'Sign in',
  'nav.register': 'Create account',
  'nav.sign_out': 'Sign out',
  'nav.account': 'Your account, {email}',

  /* ------------------------------------------------- accounts and session */
  'auth.login_title': 'Sign in',
  'auth.login_intro': 'Open your saved assessments and follow how your risk changes.',
  'auth.login_submit': 'Sign in',
  'auth.login_other': 'No account yet?',
  'auth.login_failed': 'The e-mail or the password is wrong. Check both and try again.',
  'auth.deactivated': 'This account is deactivated. Contact the administrator.',
  'auth.register_title': 'Create an account',
  'auth.register_intro':
    'With an account your assessments are saved, so you can compare them over time.',
  'auth.register_submit': 'Create account',
  'auth.register_other': 'Already have an account?',
  'auth.email_taken': 'An account with this e-mail already exists. Sign in instead.',
  'auth.from_notice': 'Sign in to open this page.',
  'auth.email_label': 'E-mail',
  'auth.email_required': 'Enter your e-mail.',
  'auth.email_invalid': 'Enter an e-mail such as name@example.com.',
  'auth.password_label': 'Password',
  'auth.password_hint': 'At least {min} characters.',
  'auth.password_required': 'Enter your password.',
  'auth.password_short': 'Use at least {min} characters.',
  'auth.password_long': 'This password is too long. Use a shorter one.',
  'auth.password_show': 'Show password',
  'auth.password_hide': 'Hide password',
  'auth.submitting': 'One moment …',
  'auth.error': 'This did not work. Please try again.',
  'auth.guest': 'Continue without an account',
  'auth.demo_note':
    'Demo mode: the account exists in this browser only. Do not use a password you use elsewhere.',
  /* -------------------------------------------------------------- e-mail */
  'email.login_link': 'Sign in with a code from an e-mail',
  'email.password_link': 'Sign in with a password',
  'email.login_title': 'Sign in with a code',
  'email.login_intro': 'We send a code to the e-mail of your account. You do not need the password.',
  'email.get_code': 'Get a code',
  'email.sent': 'If there is an account for {email}, a code is on its way. It works for 10 minutes.',
  'email.check_spam': 'No letter? Look in the spam folder.',
  'email.code_label': 'Code from the letter',
  'email.code_invalid': 'Enter the 6 digits from the letter.',
  'email.code_wrong': 'This code is wrong or has expired. Check it or request a new one.',
  'email.code_submit': 'Confirm',
  'email.resend': 'Send a new code',
  'email.resent': 'A new code is on its way. The old one no longer works.',
  'email.other_address': 'Use another e-mail',
  'email.unavailable': 'This server cannot send e-mail now. Try again later.',
  'email.demo': 'The demo mode sends no e-mail. It works when the site runs with the server.',
  'email.send_result': 'Send to my e-mail',
  'email.sending': 'Sending …',
  'email.result_sent': 'The result was sent to {email}.',
  'email.register_intro':
    'We sent a code to {email}. The account is created when you enter it. The code works for 10 minutes.',
  'email.refused': 'We could not send a letter to this address. Check it or try again later.',
  'email.confirm_title': 'Confirm your e-mail',
  'email.confirm_intro':
    'The result is health data, so we first check that the address is yours. We sent a code ' +
    'to {email}.',

  'session.signed_out': 'You are signed out.',
  'session.expired': 'Your session has ended. Sign in again to continue.',
  'session.account_deleted': 'The account and all its records were deleted.',
  'session.dismiss': 'Dismiss',

  /* -------------------------------------------------------------- account */
  'account.title': 'Your account',
  'account.email': 'E-mail',
  'account.created': 'Created on',
  'account.sections': 'On this page',
  'account.count': 'Assessments made',
  'account.empty':
    'Make your first assessment. Your results, charts and comparisons will appear here.',
  'account.disclaimer':
    'The numbers are statistical estimates, not a diagnosis. Discuss questions about your ' +
    'health with a doctor.',
  'account.latest_title': 'Your latest result',
  'account.latest_since': 'Assessment of {date}, compared with the one before it, of {previous}.',
  'account.latest_first':
    'Assessment of {date}. After the next one you will see here what changed.',
  'account.all_records': 'All records: {count}',
  'change.up': '{points} pp higher',
  'change.down': '{points} pp lower',
  'change.same': 'no change',
  'change.new': 'not in the previous result',
  'chart.label': 'Line chart. {label}: {from} on {from_date}, {to} on {to_date}',
  'chart.one_point': 'The chart appears with the second value.',
  'chart.show_table': 'Show the values as a table',
  'compare.title': 'Compare two results',
  'compare.intro': 'Pick two assessments. The older one is always shown as “before”.',
  'compare.first': 'First assessment',
  'compare.second': 'Second assessment',
  'compare.other_model':
    'These results come from different versions of the model. Part of the difference can ' +
    'come from the model and not from your answers.',
  'compare.caption':
    'Before: {before}. After: {after}. The difference is in percentage points (pp).',
  'compare.disease': 'Disease',
  'compare.before': 'Before',
  'compare.after': 'After',
  'compare.difference': 'Difference',
  'compare.not_comparable': 'only one of the results has it',
  'compare.answers_title': 'Which answers changed',
  'compare.answers_same': 'All answers are the same.',
  'compare.drivers_title': 'What moved the estimate',
  'compare.raised': 'raised the estimate',
  'compare.lowered': 'lowered the estimate',
  'compare.driver_share': '{share} % of the largest change',
  'compare.unmatched':
    'Answered in only one of the two results: {list}. This can explain part of the difference.',
  'compare.note':
    'The difference shows only how the estimate reacted to other answers. It does not mean ' +
    'that a treatment helped or that a disease appeared or is gone.',
  'measure.title': 'Your measurements',
  'measure.intro':
    'The values from your questionnaires. The dashed lines are common limits for adults. ' +
    'Your doctor may set other ones for you.',
  'measure.bmi': 'Body mass index',
  'measure.limit.systolic_bp': 'Hypertension starts at {high}',
  'measure.limit.between': 'Usually from {low} to {high}',
  'measure.limit.up_to': 'Usually up to {high}',
  'measure.limit.from': 'Usually from {low}',
  'measure.skipped':
    'Not given yet: {list}. Enter it in the questionnaire and it appears here.',
  'measure.table': 'The measurements of every assessment, newest first.',

  /* ---------------------------------------------------------------- home */
  'home.title': 'Estimate your risk of disease',
  'home.intro':
    'Answer about 15 questions about your health. MedRisk estimates your risk of four common ' +
    'diseases and shows which of your answers raise or lower each one.',
  'home.start': 'Start the assessment',
  'home.history': 'View my assessment history',
  'home.example_title': 'Example report',
  'home.example_note': 'Made-up values that show what a report looks like.',
  'home.example_factors': 'What drives this result',
  'home.example_factor_pressure': 'Blood pressure',
  'home.example_factor_age': 'Age',
  'home.example_factor_bmi': 'Body mass index',
  'home.example_raises': 'raises the risk',
  'home.example_lowers': 'lowers the risk',
  'home.labs_title': 'Have lab results?',
  'home.labs_text':
    'Open the PDF from your laboratory and see which values are outside the normal range and what ' +
    'to do about them.',
  'home.labs_link': 'Check my lab results',
  'home.latest_title': 'Your latest result',
  'home.latest_date': 'Assessment of {date}',
  'home.latest_open': 'Open the report',
  'home.diseases_title': 'Which diseases MedRisk assesses',
  'home.diseases_intro':
    'One questionnaire, four separate estimates. Each has its own model, trained and tested ' +
    'on data from a large health survey.',
  'home.disease_cvd': 'Coronary disease, angina, heart attack, heart failure and stroke.',
  'home.disease_t2d': 'High blood sugar, also when nobody has diagnosed it yet.',
  'home.disease_ckd': 'Kidneys that filter the blood more slowly or let protein through.',
  'home.disease_fld': 'Too much fat in the liver, which often causes no symptoms for years.',
  'home.motion_stop': 'Stop the animation',
  'home.motion_start': 'Start the animation',
  'home.word_cvd': 'Heart',
  'home.word_t2d': 'Sugar',
  'home.word_ckd': 'Kidneys',
  'home.word_fld': 'Liver',
  'home.steps_title': 'How it works',
  'home.step_answer': 'Answer the questions',
  'home.step_answer_text':
    'Nine are about you and your lifestyle. Four are measurements, and you can skip any you ' +
    'do not know.',
  'home.step_read': 'Read your report',
  'home.step_read_text':
    'You see the risk of each disease, the answers that influenced it most, and what you can ' +
    'change, which tests to ask about and which doctor to see.',
  'home.step_follow': 'Follow the change',
  'home.step_follow_text':
    'With an account every result is saved, and a chart shows how your risk moves.',
  'home.model_title': 'Model information',
  'home.model_version': 'Model version',
  'home.model_trained_at': 'Training date',
  'home.model_datasets': 'Training data',
  'home.model_metrics': 'Evaluation metrics',
  'home.model_pending':
    'The trained model is not connected yet. The values below are placeholders.',
  'home.cannot_title': 'What this tool cannot tell you',
  'home.cannot_diagnosis':
    'It does not diagnose. A risk estimate is a probability, not a conclusion about your health.',
  'home.cannot_treatment':
    'It does not prescribe treatment or medicines. Its recommendations are general.',
  'home.cannot_help':
    'It shows where to seek help: with a family doctor, a therapist or an emergency service.',

  /* -------------------------------------------------------------- generic */
  'generic.back_home': 'Back to the start page',
  'generic.loading': 'Loading …',
  'generic.not_found_title': 'Page not found',
  'generic.not_found_text':
    'The address you opened does not exist. The pages of the application are listed in ' +
    'the navigation above.',

  /* ------------------------------------------------------- questionnaire */
  'questionnaire.title': 'Health questionnaire',
  'questionnaire.loading': 'Loading …',
  'questionnaire.prefilled': 'Filled in for you: {answers}.',
  'questionnaire.prefilled_change': 'Change these answers',
  'birth.title': 'Filling in the questionnaire',
  'birth.offer_title': 'Save typing your age every time',
  'birth.text':
    'Save your date of birth, and the questionnaire will fill in your age by itself. Sex ' +
    'and height come from your last assessment. Only you see the date.',
  'birth.label': 'Date of birth',
  'birth.save': 'Save the date',
  'birth.remove': 'Remove the date',
  'birth.error': 'Enter a date of birth for an age from {min} to {max} years.',
  'birth.saved': 'The date is saved. The questionnaire will fill in your age.',
  'birth.removed': 'The date is removed.',
  'questionnaire.progress_label': 'Questionnaire progress',
  'questionnaire.progress': 'Question {number} of {total}',
  'questionnaire.section_about': 'About you',
  'questionnaire.section_lifestyle': 'Lifestyle and history',
  'questionnaire.section_measurements': 'Measurements',
  'questionnaire.optional_text':
    'You can skip this one. Leave the field empty if you do not know the value, do not guess it.',
  'questionnaire.choice_hint': 'The next question opens after you tap an answer.',
  'questionnaire.liver_title': 'Do you know these values from a blood test?',
  'questionnaire.labs_link': 'Take the values from a PDF of my laboratory',
  'questionnaire.next': 'Continue',
  'questionnaire.skip': 'Skip',
  'questionnaire.back': 'Back',
  'questionnaire.session_expired':
    'Your session has ended, so this result cannot be saved. Your answers are still here: ' +
    'sign in again to save it, or calculate it without an account.',
  'questionnaire.submit': 'Calculate my risk',
  'questionnaire.submitting': 'Calculating …',
  'questionnaire.api_error':
    'The risk could not be calculated at the moment. Please try again in a few minutes.',

  /* ------------------------------------------------------ question labels */
  'question.age.label': 'Age',
  'question.age.title': 'How old are you?',
  'question.age.hint': 'From 18 to 90 years',
  'question.sex.label': 'Sex',
  'question.sex.title': 'What is your sex?',
  'question.height.label': 'Height',
  'question.height.title': 'How tall are you?',
  'question.height.hint': 'From 120 to 230 cm',
  'question.weight.label': 'Weight',
  'question.weight.title': 'How much do you weigh?',
  'question.weight.hint': 'From 30 to 250 kg, half a kilogram counts too',
  'question.systolic_bp.label': 'Systolic blood pressure',
  'question.systolic_bp.title': 'What is your upper blood pressure?',
  'question.systolic_bp.hint': 'The first of the two numbers, from 80 to 250 mmHg',
  'question.pulse.label': 'Resting pulse',
  'question.pulse.title': 'What is your pulse at rest?',
  'question.pulse.hint':
    'Beats per minute after five minutes of sitting, from 30 to 220. Blood pressure monitors ' +
    'show it too',
  'question.total_cholesterol.label': 'Total cholesterol',
  'question.total_cholesterol.title': 'What is your total cholesterol?',
  'question.total_cholesterol.hint': 'From 2 to 15 mmol/L',
  'question.hdl_cholesterol.label': 'HDL cholesterol',
  'question.hdl_cholesterol.title': 'What is your HDL cholesterol?',
  'question.hdl_cholesterol.hint': 'The “good” cholesterol, from 0.5 to 4 mmol/L',
  'question.fasting_glucose.label': 'Fasting glucose',
  'question.fasting_glucose.title': 'What is your blood sugar on an empty stomach?',
  'question.fasting_glucose.hint': 'From 2 to 30 mmol/L',
  'question.alt.label': 'ALT',
  'question.alt.title': 'What is your ALT?',
  'question.alt.hint': 'A liver value, in U/L',
  'question.ggt.label': 'GGT',
  'question.ggt.title': 'What is your GGT?',
  'question.ggt.hint': 'Another liver value, in U/L',
  'question.triglycerides.label': 'Triglycerides',
  'question.triglycerides.title': 'What are your triglycerides?',
  'question.triglycerides.hint': 'From 0.1 to 60 mmol/L',
  'question.smoking.label': 'Do you smoke?',
  'question.physical_activity.label':
    'Physical activity of at least 150 minutes per week?',
  'question.hypertension.label':
    'Have you been diagnosed with high blood pressure (hypertension)?',
  'question.diabetes.label': 'Have you been diagnosed with diabetes?',
  'question.gestational_diabetes.label':
    'Were you ever told that you had diabetes during a pregnancy? If you have never been ' +
    'pregnant, choose “No”.',
  'question.family_diabetes.label':
    'Does or did a parent, brother or sister of yours have diabetes?',
  'question.family_heart.label':
    'Did a parent, brother or sister of yours have a heart attack or angina before the age of ' +
    '50?',

  /* The same questions as a noun, for a list inside a sentence. */
  'input.smoking_status': 'Smoking',
  'input.physical_activity': 'Physical activity',
  'input.hypertension': 'Diagnosed hypertension',
  'input.diabetes': 'Diagnosed diabetes',
  'input.gestational_diabetes': 'Diabetes in a pregnancy',
  'input.family_diabetes': 'Diabetes in the family',
  'input.family_heart': 'Early heart disease in the family',
  'input.family_history': 'Family history',

  /* ---------------------------------------------------------- answer options */
  'option.sex.female': 'Female',
  'option.sex.male': 'Male',
  'option.smoking.no': 'No',
  'option.smoking.yes': 'Yes',
  'option.smoking.former': 'I used to, but I stopped',
  'option.yesno.no': 'No',
  'option.yesno.yes': 'Yes',

  /* ------------------------------------------------------------ validation */
  'validation.required': 'Enter a value for “{label}”.',
  'validation.number': 'Enter a number for “{label}”.',
  'validation.integer': 'Enter a whole number for “{label}”.',
  'validation.range': 'The value for “{label}” must be between {min} and {max} {unit}.',
  'validation.step': 'The value for “{label}” must be a multiple of {step}.',
  'validation.choice_required': 'Select one option for “{label}”.',

  /* ------------------------------------------------------------- report */
  'report.title': 'Your risk report',
  'report.loading': 'Loading the result …',
  'report.not_found':
    'The assessment could not be found. It may have been deleted.',
  'report.entered_title': 'What you entered',
  'report.risk_title': 'Estimated risk',
  'report.overview_title': 'Overall picture',
  'report.overview_raised':
    '{count} of {total} estimates are higher than for half of the survey participants. Start ' +
    'with these: {list}.',
  'report.overview_none':
    'None of the {total} estimates is higher than for half of the survey participants.',
  'report.overview_note':
    'Each disease is estimated on its own. There is no single number for all diseases, ' +
    'because one person can have several of them.',
  'report.risk_value_label': 'Estimated risk',
  'report.not_answered': 'not answered',
  'report.factors_title': 'What drives your risk',
  'report.factors_list': 'Factors that influence the estimate',
  'report.factors_intro':
    'Each row shows one factor. The longer the bar, the more it moved your estimate.',
  'report.factors_for': 'Factors: {risk}',
  'report.warnings_title': 'Read this estimate with care',
  'report.unused_inputs': 'The current model does not use these answers: {list}.',
  'report.imputed_inputs':
    'You skipped these answers: {list}. The estimates were made without them. With them the ' +
    'estimates are more exact.',
  'report.no_estimate': 'No percentage under 40',
  'report.no_kidney_estimate':
    'For people under 40 our kidney model was hardly better than chance, so we show no number. ' +
    'Tests show how your kidneys work: creatinine in blood and albumin in urine. Ask a family ' +
    'doctor about them, above all with diabetes or high blood pressure.',
  'report.lab_values': 'From your blood test: {list}.',
  'report.lab_t2d': 'This says more about diabetes than the estimate from your answers.',
  'report.lab_ckd':
    'This says more than the estimate, but a normal value does not rule out kidney disease. ' +
    'The early sign is albumin in urine.',
  'report.lab_link': 'Open the explanation of my results',
  'report.guest_note':
    'This result is not saved to an account. Sign in before your next assessment to keep a ' +
    'history.',
  'report.print': 'Print the report',
  'report.factor_increases': 'increases your risk',
  'report.factor_decreases': 'decreases your risk',
  'report.factor_share': '{share} % of the largest contribution in this estimate',
  'report.help_diagnosed':
    'If you already have a diagnosis (for example hypertension or diabetes), mention it — ' +
    'the estimate does not replace it.',
  'report.help_take_page':
    'Bring this page with you: the table of your answers and the factor list make the ' +
    'conversation easier.',
  'report.cannot_title': 'What this tool cannot tell you',
  'report.cannot_diagnosis':
    'It does not diagnose. The numbers are probabilities, not a conclusion about your health.',
  'report.cannot_treatment':
    'It does not prescribe treatment or medicines. Its recommendations are general and do not ' +
    'replace the advice of a doctor who knows you.',
  'report.new_assessment': 'Make another assessment',
  'report.history': 'Open the history',
  'report.model_version': 'Model version',
  'report.created_at': 'Date of the assessment',

  /* --------------------------------------------------------- risk levels */
  'risk.cvd': 'Cardiovascular disease',
  'risk.t2d': 'Type 2 diabetes',
  'risk.ckd': 'Chronic kidney disease',
  'risk.fld': 'Fatty liver disease',
  'risk_short.cvd': 'Heart and vessels',
  'risk_short.t2d': 'Diabetes',
  'risk_short.ckd': 'Kidneys',
  'risk_short.fld': 'Liver',
  'risk_category.low': 'Low risk',
  'risk_category.moderate': 'Moderate risk',
  'risk_category.high': 'High risk',
  'risk_category.very_high': 'Very high risk',

  /* -------------------------------------------------------------- units */
  'unit.years': 'years',
  'unit.cm': 'cm',
  'unit.kg': 'kg',
  'unit.bmi': 'kg/m²',
  'unit.mmhg': 'mmHg',
  'unit.mmol': 'mmol/L',
  'unit.bpm': 'beats/min',
  'unit.per_litre': 'U/L',

  /* ------------------------------------------------------------- history */
  'history.title': 'Risk history',
  'history.parts': 'Parts of the history',
  'history.part_risks': 'Risks',
  'history.part_labs': 'Lab results',
  'history.intro': 'Every assessment you made while signed in.',
  'history.charts': 'Charts and comparison',
  'history.loading': 'Loading the assessments …',
  'history.load_error': 'The assessments could not be loaded.',
  'history.delete_error': 'The record could not be deleted. Please try again.',
  'history.empty': 'There is no assessment yet.',
  'history.start': 'Make an assessment',
  'history.trend_title': 'Trend of your risk over time',
  'history.trend_intro': 'Each point is one assessment. Point at it or tap it to see the value.',
  'history.trend_models':
    'The dotted vertical line marks a new version of the model: a step there can come from ' +
    'the model and not from you.',
  'history.trend_table': 'The estimates of every assessment, newest first.',
  'history.trend_hint':
    'Make at least two assessments to see the trend of your risk over time.',
  'history.list_title': 'All assessments',
  'history.list_caption': 'The assessments of this account, newest first.',
  'history.column_date': 'Date',
  'history.model': 'Model {version}',
  'history.column_actions': 'Actions',
  'history.open_report': 'Open the report',
  'history.delete': 'Delete this record',
  'history.delete_confirm': 'Delete this record? It cannot be undone.',
  'history.delete_yes': 'Yes, delete the record',
  'history.delete_cancel': 'Cancel',
  'history.deleted': 'The record was deleted.',
  'history.account_title': 'Your data',
  'history.account_intro':
    'You can delete your account with all its assessments and lab results. This cannot be undone.',
  'history.delete_account': 'Delete my account',
  'history.delete_account_confirm':
    'Delete the account and all its records? This cannot be undone.',
  'history.delete_account_yes': 'Yes, delete the account',

  /* ------------------------------------------------------ administration */
  'admin.title': 'Administration',
  'admin.intro':
    'Accounts and model versions. The health data of the users is not shown here.',
  'admin.forbidden': 'This page is for administrators only.',
  'admin.loading': 'Loading …',
  'admin.error': 'This did not work. Please try again.',
  'admin.users_title': 'Accounts',
  'admin.search_label': 'Search by e-mail',
  'admin.search_submit': 'Search',
  'admin.users_caption': 'Accounts {from}–{to} of {total}, newest first.',
  'admin.users_empty': 'No account matches this search.',
  'admin.column_email': 'E-mail',
  'admin.column_created': 'Created on',
  'admin.column_assessments': 'Assessments',
  'admin.column_status': 'Status',
  'admin.column_actions': 'Actions',
  'admin.role_admin': 'administrator',
  'admin.active': 'Active',
  'admin.inactive': 'Deactivated',
  'admin.own_account': 'Your account',
  'admin.deactivate': 'Deactivate',
  'admin.deactivate_label': 'Deactivate {email}',
  'admin.activate': 'Activate',
  'admin.activate_label': 'Activate {email}',
  'admin.deactivate_confirm':
    'Deactivate this account? The user is signed out at once. The records are kept.',
  'admin.deactivate_yes': 'Yes, deactivate',
  'admin.cancel': 'Cancel',
  'admin.deactivated': '{email} is deactivated.',
  'admin.activated': '{email} is active again.',
  'admin.pages_label': 'Pages of the account list',
  'admin.previous': 'Newer accounts',
  'admin.next': 'Older accounts',
  'admin.models_title': 'Model versions',
  'admin.models_caption': 'The models the server uses now, then the older versions.',
  'admin.column_risk': 'Risk',
  'admin.column_version': 'Version',
  'admin.column_trained': 'Trained on',
  'admin.column_data': 'Training data',
  'admin.column_auc': 'ROC-AUC',
  'admin.column_brier': 'Brier score',
  'admin.column_results': 'Stored results',
  'admin.model_current': 'in use',
} as const

export type TranslationKey = keyof typeof en
