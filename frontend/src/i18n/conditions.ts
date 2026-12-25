import type { EffectKey } from '../labs/conditions'

/**
 * The questions about the day of the test and what the answers may have changed.
 * `conditions.<cause>.<test>` follows the source of the rule in `labs/conditions.ts`.
 * No text may advise to stop, skip or change a medicine.
 */
const effects = {
  'conditions.food.glucose':
    'You had eaten before the test, and food raises blood sugar. The normal range is meant for an ' +
    'empty stomach. After a meal doctors speak of diabetes only from 11.1 mmol/L (200 mg/dL). ' +
    'Repeat the test after at least 8 hours without food.',
  'conditions.food.triglycerides':
    'You had eaten before the test. Usual meals raise triglycerides by about 0.3 mmol/L ' +
    '(26 mg/dL) on average. Food may explain a value just above the range, but hardly a very ' +
    'high one.',
  'conditions.illness.glucose':
    'An illness can raise blood sugar for a time. Repeat the test when you are well again. HbA1c ' +
    'does not depend on a short illness.',
  'conditions.illness.leukocytes':
    'Infections and inflammation are the most common reasons for many white blood cells. Check ' +
    'after you recover that the value is back to normal.',
  'conditions.illness.platelets':
    'An infection can raise the number of platelets, sometimes for up to two months. Check after ' +
    'you recover that the value is back to normal.',
  'conditions.illness.crp':
    'An infection raises this protein within two days. It falls quickly after you recover, so a ' +
    'repeated test shows whether the illness was the reason.',
  'conditions.illness.esr':
    'An infection raises ESR, and it can take weeks or even months to return to normal. A test ' +
    'soon after an illness can still be high.',
  'conditions.illness.ferritin':
    'Ferritin rises with inflammation and can hide a lack of iron. The value may look better ' +
    'than your iron stores are. Repeat the test when you are well again.',
  'conditions.illness.iron':
    'Iron in the blood falls with inflammation, even when the stores are full. Repeat the test ' +
    'when you are well again, together with ferritin.',
  'conditions.illness.total_cholesterol':
    'Cholesterol is slightly lower during an illness, even a cold. Your usual value may be ' +
    'higher. Repeat the test when you are well again.',
  'conditions.illness.hdl':
    'HDL can be slightly lower during an illness, even a cold. Repeat the test when you are well ' +
    'again.',
  'conditions.steroids.glucose':
    'Steroid hormones raise blood sugar. Show the result to the doctor who prescribed them.',
  'conditions.steroids.leukocytes':
    'Steroid hormones raise the number of white blood cells, also without an infection. Remind ' +
    'the doctor that you take them.',
  'conditions.diuretics.potassium':
    'Many water tablets lower potassium. Show the result to the doctor who prescribed them ' +
    'within the next few days.',
  'conditions.diuretics.uric_acid':
    'Some water tablets (thiazides) raise uric acid. Show the result to the doctor who ' +
    'prescribed them.',
  'conditions.ace_arb.potassium':
    'These blood pressure medicines can raise potassium. Show the result to the doctor who ' +
    'prescribed them within the next few days.',
  'conditions.ace_arb.creatinine':
    'Creatinine often rises when these blood pressure medicines are started. The doctor compares ' +
    'it with the value before the treatment, so show both results.',
  'conditions.statins.ldl':
    'Statins lower LDL. The normal value shows the effect of the treatment, without it LDL would ' +
    'probably be higher. Ask your doctor which value is your goal.',
  'conditions.glucose_lowering.glucose':
    'You take medicines that lower blood sugar. The normal value shows the effect of the ' +
    'treatment and does not mean that the diabetes is gone.',
  'conditions.glucose_lowering.hba1c':
    'You take medicines that lower blood sugar. The normal value shows the effect of the ' +
    'treatment and does not mean that the diabetes is gone.',
  'conditions.iron.iron':
    'This value depends on how recently you took iron, so it says little about your stores. Ask ' +
    'a doctor about ferritin.',
  'conditions.biotin.tsh':
    'High doses of biotin (5 mg a day or more) can make TSH look lower than it is. Tell the ' +
    'laboratory and the doctor about it, and ask how to prepare for a repeated test.',
} satisfies Record<EffectKey, string>

export const conditions = {
  'conditions.title': 'How was the test taken?',
  'conditions.intro':
    'Food, an illness and medicines can change a result. Answer, and MedRisk will mark the values ' +
    'that this may concern.',
  'conditions.fasting': 'Was the test taken on an empty stomach?',
  'conditions.fasting_hint': 'Nothing but water for at least 8 hours.',
  'conditions.ill':
    'Did you have a cold, a fever or another infection at the time or in the two weeks before?',
  'conditions.answer_yes': 'Yes',
  'conditions.answer_no': 'No',
  'conditions.answer_unknown': 'I don’t remember',
  'conditions.medicines': 'Did you take any of these before the test?',
  'conditions.medicines_hint':
    'Do not stop or skip a medicine because of a test without your doctor.',
  'conditions.medicine_steroids': 'Steroid hormones (prednisolone, dexamethasone)',
  'conditions.medicine_diuretics': 'Water tablets (hydrochlorothiazide, indapamide, furosemide)',
  'conditions.medicine_ace_arb':
    'For blood pressure: names ending in “-pril” or “-sartan” (enalapril, losartan)',
  'conditions.medicine_statins': 'Statins for cholesterol (atorvastatin, rosuvastatin)',
  'conditions.medicine_glucose_lowering': 'For diabetes (metformin, insulin and others)',
  'conditions.medicine_iron': 'Iron',
  'conditions.medicine_biotin': 'Biotin (vitamin B7), often in products for hair and nails',
  'conditions.affected': 'This may have changed: {list}. The details are below.',
  'conditions.not_affected': 'None of the reasons that MedRisk checks applies to your values.',
  'conditions.may_explain': 'What may have changed the result',
  'conditions.may_explain_note':
    'This is a possible reason, not a proven one. Do not ignore the result.',
  'conditions.source': 'Source: {name}',
  'conditions.hidden_title': 'Normal, but read with care',
  'conditions.hidden_text':
    'These values are within the range, but the conditions of the test may have made them look ' +
    'better than they are.',
  'conditions.use_not_fasting':
    'Glucose is left out: the questionnaire needs a value on an empty stomach.',
  ...effects,
} as const
