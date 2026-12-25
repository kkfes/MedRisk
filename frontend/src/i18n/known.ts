/**
 * The texts on a pregnancy and on diseases that the person already has (FR-29).
 *
 * `known.<rule>` follows `labs/diseases.ts`, `pregnancy.<finding>` follows
 * `labs/pregnancy.ts`. No text may advise to stop or change a medicine alone.
 */
export const known = {
  'known.title': 'About you',
  'known.intro': 'A pregnancy and diseases you already have change what a value means.',
  'known.diseases': 'Has a doctor already diagnosed any of these?',
  'known.diseases_hint': 'These answers are used only on this page and are not saved.',
  'known.from_questionnaire':
    'Filled in from your risk questionnaire. Change it if these are the results of someone else.',
  'known.disease_diabetes': 'Diabetes',
  'known.disease_hypertension': 'High blood pressure (hypertension)',
  'known.disease_heart':
    'Disease of the heart or vessels: a heart attack, stroke, angina or a stent',
  'known.disease_kidneys': 'Chronic kidney disease',
  'known.disease_thyroid': 'Thyroid disease',
  'known.affected': 'Your diagnosis matters for: {list}. The details are below.',
  'known.note_title': 'With your diagnosis',
  'known.normal_title': 'Within the general range, but your goal may differ',
  'known.diabetes_glucose_low':
    'With diabetes this counts as low blood sugar. If you feel shaky, sweaty or confused now, ' +
    'take about 15 g of fast sugar, such as juice or glucose tablets, and measure again after 15 ' +
    'minutes. Tell the doctor who treats you about this result soon: the treatment may need a ' +
    'change. Do not change it on your own.',
  'known.diabetes_glucose_high':
    'You already have diabetes, so this is no new diagnosis, and the general range is not your ' +
    'goal. For many adults the goal before a meal is 4.4 to 7.2 mmol/L (80 to 130 mg/dL). Your ' +
    'doctor may have set another one.',
  'known.diabetes_glucose_high_advice':
    'Compare the value with your own goal. If it is often above the goal, show your results to ' +
    'the doctor who treats you. Do not change the medicines on your own.',
  'known.diabetes_hba1c_above':
    'You already have diabetes, so this is no new diagnosis. For many adults the goal is below 7 ' +
    '%, and the value is not below it. For older people and with some diseases the doctor may set ' +
    'a higher goal.',
  'known.diabetes_hba1c_above_advice':
    'Show the result to the doctor who treats you and ask whether the treatment should change. ' +
    'Until then do not change it on your own.',
  'known.diabetes_hba1c_goal':
    'You already have diabetes, so the general range is not your goal. For many adults the goal ' +
    'is below 7 %, and your value is below it.',
  'known.diabetes_hba1c_goal_advice':
    'Go on with the treatment as agreed, and ask your doctor which goal is yours and when to ' +
    'repeat the test.',
  'known.diabetes_hba1c_normal':
    'You already have diabetes. A value in the general range is a good result, but it does not ' +
    'mean that the diabetes is gone. Do not stop the treatment on your own.',
  'known.heart_ldl':
    'After a heart attack or a stroke and with narrowed vessels doctors aim for LDL below 1.4 ' +
    'mmol/L (55 mg/dL), much lower than the general range. Your value is not below it. Ask your ' +
    'doctor about your goal.',
  'known.kidneys_ldl':
    'With chronic kidney disease the risk for the heart is higher, so doctors often aim for LDL ' +
    'below 1.8 mmol/L (70 mg/dL), and lower still when the kidneys work badly. Ask your doctor ' +
    'about your goal.',
  'known.diabetes_ldl':
    'With diabetes the goal for LDL is lower than the general range: below 2.6 mmol/L (100 mg/dL) ' +
    'for some people, and below 1.8 (70 mg/dL) or less for many others. It depends on your age, ' +
    'on how long you have had diabetes and on other diseases. Ask your doctor about your goal.',
  'known.kidneys_filter':
    'With chronic kidney disease this value is often raised. What matters is whether it has grown ' +
    'since your earlier tests.',
  'known.kidneys_filter_advice':
    'Compare it with your earlier results and show both to the doctor who treats your kidneys. If ' +
    'it has grown clearly, do it in the coming days. Do not take painkillers without advice.',
  'known.risk_filter':
    'Diabetes and high blood pressure can harm the kidneys over time, so do not put this result ' +
    'aside. Ask your doctor for the filtration rate (eGFR) and a urine test for albumin.',
  'known.kidneys_potassium':
    'With chronic kidney disease the body removes potassium more slowly, so the value is less ' +
    'likely to be a mistake of the sample. Contact the doctor who treats your kidneys today or ' +
    'tomorrow, and at once with weakness or an uneven heartbeat.',
  'known.kidneys_hemoglobin':
    'Chronic kidney disease can itself cause anaemia. Tell the doctor who treats your kidneys ' +
    'about this value: it can be treated, but the iron stores have to be checked first.',
  'known.thyroid_tsh':
    'You already have a thyroid disease, so this value mostly shows how the treatment works. Show ' +
    'it to the doctor who treats you: the dose may need a change. Do not change it on your own.',
  'pregnancy.question': 'Were you pregnant on the day of the test?',
  'pregnancy.hint':
    'You do not have to answer. If you save the results, the answer is saved with them, so that ' +
    'the history uses the right ranges. It is deleted together with the report.',
  'pregnancy.skip': 'No answer',
  'pregnancy.no': 'No',
  'pregnancy.first': '1st trimester (up to week 13)',
  'pregnancy.second': '2nd trimester (weeks 14 to 27)',
  'pregnancy.third': '3rd trimester (from week 28)',
  'pregnancy.used':
    'The page now uses ranges for pregnancy where reliable ones exist. The ranges in your report ' +
    'are mostly meant for people who are not pregnant.',
  'pregnancy.medicines':
    'You marked medicines that are not recommended in pregnancy: blood pressure medicines ending ' +
    'in “-pril” or “-sartan”, or statins. If you are pregnant now, call your doctor today and ask ' +
    'what to take instead.',
  'pregnancy.range_own': 'for pregnancy',
  'pregnancy.range_usual': 'ordinary, also holds in pregnancy',
  'pregnancy.range_not': 'ordinary, not for pregnancy',
  'pregnancy.range_none': 'no reliable range for pregnancy',
  'pregnancy.not_judged': 'Not judged',
  'pregnancy.verdict_none': 'The values we could judge are within the range',
  'pregnancy.verdict_none_text':
    'The other values cannot be judged in a pregnancy. Read below ' +
    'which ones, and show them to your doctor.',
  'pregnancy.unjudged_title': 'Not judged because of the pregnancy',
  'pregnancy.unjudged_text':
    'Pregnancy changes these values, and we found no reliable range for them. MedRisk therefore ' +
    'calls them neither normal nor raised: {list}.',
  'pregnancy.unjudged_outside':
    'Outside the ordinary range: {list}. This may be due to the pregnancy or to something else. ' +
    'Show these values in the coming days to the doctor who looks after your pregnancy.',
  'pregnancy.unjudged_glucose':
    'Glucose after a meal cannot be compared with the limits for pregnancy, they are meant for an ' +
    'empty stomach. Ask your doctor about a repeated test.',
  'pregnancy.unjudged_hba1c':
    'HbA1c is a little lower in pregnancy, so a low value does not rule out high blood sugar.',
  'pregnancy.unjudged_lipids':
    'Cholesterol and triglycerides rise in pregnancy. They are better checked two to three months ' +
    'after the birth, or later if you breastfeed.',
  'pregnancy.warning':
    'Get medical help at once with a severe headache, blurred vision or flashing lights, pain ' +
    'below the ribs, vomiting or sudden swelling of the face, hands or feet: these can be signs ' +
    'of pre-eclampsia.',
  'pregnancy.glucose':
    'In pregnancy the limit on an empty stomach is lower than usual. From 5.1 mmol/L (92 mg/dL) ' +
    'this can be gestational diabetes, high blood sugar that appears in pregnancy. If you had ' +
    'diabetes before, the usual goal in pregnancy is below 5.3 mmol/L (95 mg/dL).',
  'pregnancy.glucose_advice':
    'Show the result in the coming days to the doctor who looks after your pregnancy. The doctor ' +
    'decides whether to repeat the test. If you ate before the test, say so.',
  'pregnancy.diabetes':
    'Doctors use a value this high to diagnose diabetes, also in pregnancy. If you already have ' +
    'diabetes, it is above the goal for pregnancy.',
  'pregnancy.diabetes_advice':
    'Contact the doctor who looks after your pregnancy today or tomorrow. High blood sugar in ' +
    'pregnancy needs treatment, and it can be treated.',
  'pregnancy.hemoglobin':
    'The value is below the limit for this trimester, so this is a sign of anaemia. In pregnancy ' +
    'the most common cause is a lack of iron: the body needs more of it.',
  'pregnancy.hemoglobin_advice':
    'Show the result in the coming days to the doctor who looks after your pregnancy and ask ' +
    'about ferritin. Do not choose an iron product on your own.',
  'pregnancy.creatinine':
    'In pregnancy the kidneys filter more, so creatinine falls. A value above 77 µmol/L (0.87 ' +
    'mg/dL) is not normal then, even if the report calls it normal.',
  'pregnancy.creatinine_advice':
    'Contact the doctor who looks after your pregnancy today or tomorrow. The doctor will check ' +
    'the blood pressure and the urine. The formula for eGFR does not work in pregnancy.',
  'pregnancy.liver':
    'In pregnancy the liver values are the same or a little lower than usual, so even a small ' +
    'rise needs an explanation. The cause can be harmless, but it can also be a complication of ' +
    'the pregnancy.',
  'pregnancy.liver_advice':
    'Contact the doctor who looks after your pregnancy today or tomorrow. Mention itching, above ' +
    'all of the palms and soles.',
  'pregnancy.platelets':
    'Platelets fall a little in about one pregnancy in ten, most often without harm. A value ' +
    'below 100 is rare and needs a closer look.',
  'pregnancy.platelets_advice':
    'Show the result to the doctor who looks after your pregnancy in the coming days, and today ' +
    'if the value is below 100 or you bleed or bruise easily.',
  'pregnancy.tsh_low':
    'A hormone of the pregnancy lowers TSH, above all in the first trimester. A value below 0.1 ' +
    'is low also for pregnancy.',
  'pregnancy.tsh_high':
    'The thyroid may work too slowly. In pregnancy this matters more, because the hormones are ' +
    'needed for the child too.',
  'pregnancy.tsh_advice':
    'Show the result in the coming days to the doctor who looks after your pregnancy and ask ' +
    'about free T4. If you take thyroid medicine, the dose may need a change; do not change it on ' +
    'your own.',
  'pregnancy.ferritin':
    'The iron stores are low for a pregnancy: from 30 ng/mL they count as sufficient. A lack of ' +
    'iron can come before anaemia.',
  'pregnancy.ferritin_advice':
    'Show the result to the doctor who looks after your pregnancy and ask whether you need iron ' +
    'and how much.',
  'pregnancy.no_assessment':
    'The risk questionnaire is not meant for pregnancy: its models learned from adults who were ' +
    'not pregnant. The values are therefore not taken over.',
  'pregnancy.signs':
    'Reports from a pregnancy are left out here: these rules are meant for people who are not ' +
    'pregnant.',
  'pregnancy.variation':
    'One of the two results is from a pregnancy, which changes many values by itself. MedRisk ' +
    'therefore does not say whether the change is chance.',
  'pregnancy.sheet': 'Pregnant on {date}: {trimester}',
} as const
