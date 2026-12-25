/**
 * The recommendations of the report (FR-16). The service decides which of them fit
 * (`src/app/services/recommendations.py`), the texts are here. They are general, name
 * no medicine and no diagnosis as certain. The sources of
 * every text are in `src/sources.ts` and stand under it in the report.
 */
export const advice = {
  'advice.title': 'What you can do',
  'advice.intro':
    'General recommendations for adults that follow from your answers and from the guidelines of ' +
    'medical organisations. If you are pregnant or have a chronic disease, ask your doctor first ' +
    'before you change your food, weight or training.',
  'advice.group_today': 'Contact a doctor today',
  'advice.group_change': 'What you can change yourself',
  'advice.group_tests': 'Which tests to ask about',
  'advice.group_doctor': 'Which doctor to see',
  'advice.emergency':
    'Chest pain, shortness of breath, sudden weakness or numbness on one side, trouble speaking ' +
    'or seeing: call an ambulance at once, in Kazakhstan 103.',

  'advice.pressure_urgent.title': 'Your upper blood pressure is 180 or more',
  'advice.pressure_urgent.text':
    'Rest for a few minutes and measure it again. If it is still that high, contact a doctor ' +
    'today, even if you feel well.',
  'advice.glucose_urgent.title': 'Your blood sugar is far above the normal range',
  'advice.glucose_urgent.text':
    'Check that you entered the value correctly. If it is right, contact a doctor today. With ' +
    'vomiting, drowsiness or confusion call an ambulance.',
  'advice.glucose_very_low.title': 'Your blood sugar is far below the normal range',
  'advice.glucose_very_low.text':
    'Check that you entered the value correctly. If you feel shaky, sweaty or confused now, take ' +
    'something sweet at once. Contact a doctor today.',

  'advice.liver_urgent.title': 'Your ALT is far above the normal range',
  'advice.liver_urgent.text':
    'Check that you entered the value correctly. If it is right, contact a doctor today. Do ' +
    'not drink alcohol or take paracetamol until then. If the skin or eyes turn yellow, or ' +
    'with confusion or bleeding, call an ambulance.',
  'advice.quit_smoking.title': 'Stop smoking',
  'advice.quit_smoking.text':
    'One year after the last cigarette the risk of coronary heart disease is about half that of ' +
    'a smoker. Set a date and tell your family. A family doctor can help you if it is hard alone.',
  'advice.move_more.title': 'Move more',
  'advice.move_more.text':
    'The goal is 150 to 300 minutes of brisk walking, cycling or swimming a week, for example 30 ' +
    'minutes on five days, and exercises for the muscles on two days. Some movement is ' +
    'better than none.',
  'advice.lose_weight.title': 'Lose some weight',
  'advice.lose_weight.text':
    'Your body mass index is {bmi}, the healthy range is 18.5 to 25. Already 5 % less weight, for ' +
    'you about {kilograms} kg, helps blood pressure, blood sugar and the liver. Half a kilogram to ' +
    'one kilogram a week is a good pace.',
  'advice.less_salt.title': 'Eat less salt and watch your blood pressure',
  'advice.less_salt.text':
    'Stay under 5 g of salt a day, about one teaspoon. Most of it hides in sausage, cheese, bread, ' +
    'sauces and ready meals. Measure your blood pressure at home and write it down. If a doctor ' +
    'treats your blood pressure, keep to the plan and do not change it on your own.',
  'advice.eat_well.title': 'Choose food that protects the heart, the vessels and the liver',
  'advice.eat_well.text':
    'Eat at least 400 g of vegetables and fruit a day, more whole grains, beans, nuts and fish, ' +
    'and less fatty meat, sweets and sweet drinks. With alcohol, the less the better, and none is ' +
    'best.',

  'advice.measure_pressure.title': 'Measure your blood pressure',
  'advice.measure_pressure.text':
    'You did not enter it, and high blood pressure often causes no symptoms. From the age of 40 it ' +
    'should be checked every year, before that at least every three years.',
  'advice.diabetes_checks.title': 'Do not miss the regular diabetes checks',
  'advice.diabetes_checks.text':
    'Ask your doctor when your next HbA1c test and the checks of the eyes, kidneys and feet are due.',
  'advice.check_glucose.title': 'Check your blood sugar',
  'advice.check_glucose.text':
    'Fasting glucose or HbA1c shows it. If the result is normal, repeating the test every three ' +
    'years is enough.',
  'advice.glucose_raised.title': 'Repeat the blood sugar test and ask about HbA1c',
  'advice.glucose_raised.text':
    'Your fasting glucose is above the normal range, but below the range of diabetes. If a second ' +
    'test confirms it, check it every year. Movement and a healthy weight help to lower it.',
  'advice.lipids_outside.title': 'Show your cholesterol to a doctor',
  'advice.lipids_outside.text':
    'At least one of your blood fats, cholesterol or triglycerides, is outside the general ' +
    'range. Ask for a full lipid profile with LDL cholesterol and which values are right for ' +
    'you.',
  'advice.check_lipids.title': 'Check your cholesterol',
  'advice.check_lipids.text':
    'Adults should have a lipid profile every four to six years. With heart disease, diabetes or ' +
    'high cholesterol in the family it is needed more often.',
  'advice.check_kidneys.title': 'Check your kidneys',
  'advice.check_kidneys.text':
    'Two tests belong together: creatinine in the blood with the filtration rate (eGFR), and ' +
    'albumin with creatinine in the urine. Kidney disease often causes no symptoms for a long time.',
  'advice.check_liver.title': 'Check your liver',
  'advice.check_liver.text':
    'Ask about the blood tests ALT, AST and platelets. With them and your age a doctor can tell ' +
    'whether the liver needs a closer examination.',

  'advice.pressure_high.title': 'Show your blood pressure to a doctor in the coming weeks',
  'advice.pressure_high.text':
    'Your upper value is 140 or more. One measurement proves little, so measure it at home in the ' +
    'morning and in the evening for a week and take the notes with you.',
  'advice.pressure_low.title': 'Your blood pressure is low',
  'advice.pressure_low.text':
    'For some people this is normal. If you often feel dizzy or faint, see a family doctor.',
  'advice.glucose_high.title': 'See a doctor about your blood sugar in the coming days',
  'advice.glucose_high.text':
    'Your fasting glucose is 7.0 mmol/L or more. Doctors use such a value to diagnose diabetes, ' +
    'but only after a second test confirms it. If you already have this diagnosis, show the value ' +
    'to your doctor.',
  'advice.glucose_low.title': 'Tell a doctor about the low blood sugar',
  'advice.glucose_low.text':
    'It can follow a long time without food or alcohol, or come from diabetes medicines. If you ' +
    'are treated for diabetes, tell your doctor soon.',
  'advice.liver_outside.title': 'Show your liver test results to a doctor',
  'advice.liver_outside.text':
    'ALT or GGT is above the general range. Fat in the liver, alcohol, medicines and viral ' +
    'hepatitis are common causes. Ask whether to repeat the test and what else to check.',
  'advice.pulse_outside.title': 'Tell a doctor about your resting pulse',
  'advice.pulse_outside.text':
    'In most adults it is between 60 and 100 beats per minute. Fit people often have a slower ' +
    'one, and coffee, worry or a fever make it faster. Measure it again after five minutes of ' +
    'rest. If it stays above 100 or below 50, see a family doctor. With chest pain, ' +
    'breathlessness or fainting call an ambulance.',
  'advice.underweight.title': 'Your weight is low for your height',
  'advice.underweight.text':
    'Your body mass index is {bmi}, the healthy range is 18.5 to 25. Do not lose weight. See a ' +
    'family doctor, sooner if you lost weight without wanting to.',
  'advice.raised_estimates.title': 'Discuss the raised estimates with a family doctor',
  'advice.raised_estimates.text':
    'Start with a family doctor or therapist and show this report. If it is needed, they will ' +
    'refer you to a specialist: {list}.',
  'advice.routine_visit.title': 'Show the report at your next routine visit',
  'advice.routine_visit.text':
    'None of your answers needs a separate visit. If something worries you, do not wait and see a ' +
    'family doctor.',

  'advice.specialist_cvd': 'cardiologist (heart and vessels)',
  'advice.specialist_t2d': 'endocrinologist (blood sugar)',
  'advice.specialist_ckd': 'nephrologist (kidneys)',
  'advice.specialist_fld': 'gastroenterologist (liver)',
} as const
