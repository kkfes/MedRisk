/**
 * The texts of the block "What the comparison shows" (FR-20). A text says "can be a sign",
 * never that somebody has a disease, and names no medicine. The rules are in `labs/signs.ts`.
 */
export const signs = {
  'signs.title': 'What the comparison of your results shows',
  'signs.intro':
    'MedRisk compared your saved reports by the rules of medical guidelines and looked for ' +
    'changes that last. This is not a diagnosis: only a doctor can say what a change means.',
  'signs.none':
    'No lasting changes were found that the guidelines treat as a sign of a chronic disease. ' +
    'This does not rule out a disease. If something bothers you, see a doctor.',
  'signs.compared': 'Compared: {list}.',
  'signs.nothing_compared':
    'There is nothing to compare here yet. The same tests are needed in two reports from ' +
    'different days: creatinine, glucose or HbA1c, LDL cholesterol, TSH, ALT or AST, haemoglobin.',
  'signs.topic_kidneys': 'kidneys',
  'signs.topic_sugar': 'blood sugar',
  'signs.topic_cholesterol': 'cholesterol',
  'signs.topic_thyroid': 'thyroid',
  'signs.topic_liver': 'liver',
  'signs.topic_blood': 'haemoglobin',
  'signs.mixed':
    'The reports name different sexes, so they may belong to different people. MedRisk does not ' +
    'look for lasting changes in them.',
  'signs.need_birth_date':
    'To compare how your kidneys work, MedRisk needs your age. Enter your date of birth in the account.',
  'signs.need_birth_date_link': 'Enter the date of birth',
  'signs.need_sex':
    'To compare how your kidneys work, MedRisk needs your sex. Open a saved report below, enter ' +
    'the sex and save the changes.',
  'signs.egfr': 'Kidney filtration rate (eGFR)',
  'signs.calculated': 'calculated from creatinine',
  'signs.known':
    'If a doctor already knows about it and treats you, simply show them the new results.',
  'signs.sources': 'Source of the rule',
  'signs.account_some': 'Changes in your lab results to show to a doctor: {count}.',
  'signs.account_link': 'See what changed',

  'signs.kidneys_lasting.title': 'The kidneys have filtered slowly for 3 months or longer',
  'signs.kidneys_lasting.text':
    'The filtration rate stays below 60. When this lasts for at least 3 months, it can be a sign ' +
    'of chronic kidney disease, which often causes no complaints for years.',
  'signs.kidneys_lasting.advice':
    'See a general practitioner or a kidney doctor (nephrologist). Ask for creatinine again and ' +
    'for albumin in the urine. Do not take painkillers without advice until then.',
  'signs.kidneys_fall.title': 'The kidneys filter noticeably slower than before',
  'signs.kidneys_fall.text':
    'The filtration rate fell by more than 20% between the last two reports. That is more than ' +
    'the usual variation. Too little water, hard training, much meat or a medicine can cause it, ' +
    'and so can a kidney disease.',
  'signs.kidneys_fall.advice':
    'Show both reports to a doctor soon, name all your medicines and ask when to repeat the test.',
  'signs.kidneys_check.title': 'The kidney filtration rate is below 60',
  'signs.kidneys_check.text':
    'It is too early to speak of a lasting change: the low value has not been seen for 3 months ' +
    'yet. It can be temporary, for example after an illness or with too little water.',
  'signs.kidneys_check.advice':
    'Show the result to a doctor and ask when to repeat the test. Another report after 3 months ' +
    'will show whether the change lasts.',
  'signs.diabetes.title': 'Blood sugar is in the diabetes range again',
  'signs.diabetes.text':
    'Two or more results are at or above the limit that doctors use for diabetes: 6.5% for HbA1c, ' +
    '7.0 mmol/L (126 mg/dL) for glucose on an empty stomach. One such result can be chance, a ' +
    'repeated one can be a sign of diabetes.',
  'signs.diabetes.advice':
    'See a general practitioner or an endocrinologist within the next days and take the reports. ' +
    'Say so if you had eaten before the glucose test: then its limit is different.',
  'signs.prediabetes.title': 'Blood sugar stays slightly raised',
  'signs.prediabetes.text':
    'Two or more results are above normal but below the diabetes range: from 5.7% for HbA1c or ' +
    'from 5.6 mmol/L (100 mg/dL) for glucose on an empty stomach. This can be a sign of ' +
    'prediabetes, when the risk of diabetes is higher.',
  'signs.prediabetes.advice':
    'Discuss it at your next visit to a doctor and check blood sugar every year. More movement ' +
    'and a lower weight, if it is raised, reduce the risk.',
  'signs.cholesterol.title': 'LDL cholesterol stays very high',
  'signs.cholesterol.text':
    'Two or more results are at 4.9 mmol/L (190 mg/dL) or higher. Food alone rarely explains ' +
    'this. It can be a sign of an inherited cholesterol disorder.',
  'signs.cholesterol.advice':
    'See a general practitioner or a heart doctor (cardiologist). Tell them about heart attacks ' +
    'and strokes at a young age in your family.',
  'signs.thyroid_slow.title': 'TSH has been above the range for 3 months or longer',
  'signs.thyroid_slow.text':
    'TSH rises when the thyroid makes too few hormones. When it stays high for 3 months, it can ' +
    'be a sign of an underactive thyroid (hypothyroidism).',
  'signs.thyroid_slow.advice':
    'See a general practitioner or an endocrinologist and ask for a free T4 test. If you are ' +
    'pregnant or want to be, do not put it off.',
  'signs.thyroid_fast.title': 'TSH has been very low for 3 months or longer',
  'signs.thyroid_fast.text':
    'TSH stays below 0.1. It can be a sign that the thyroid works too fast (hyperthyroidism). Too ' +
    'high a dose of thyroid hormones and biotin supplements can do it too.',
  'signs.thyroid_fast.advice':
    'See an endocrinologist, name your medicines and supplements and ask for free T4 and T3 ' +
    'tests. With an uneven or very fast heartbeat do not put it off.',
  'signs.liver.title': 'Liver enzymes stay raised',
  'signs.liver.text':
    'ALT or AST lies above the range in two or more reports in a row. It can be a sign of a ' +
    'lasting liver disease, for example fatty liver or viral hepatitis. Alcohol, medicines and ' +
    'hard training raise these enzymes too.',
  'signs.liver.advice':
    'See a doctor to look for the cause instead of only repeating the test. Name all your ' +
    'medicines and supplements and ask about tests for hepatitis. Avoid alcohol.',
  'signs.anaemia.title': 'Haemoglobin stays low',
  'signs.anaemia.text':
    'Haemoglobin lies below the range in two or more reports in a row. It can be a sign of ' +
    'anaemia. Often iron is missing, sometimes because of a hidden loss of blood or a chronic disease.',
  'signs.anaemia.advice':
    'See a general practitioner to find the cause and ask for a ferritin test. Do not start iron ' +
    'on your own before that.',
} as const
