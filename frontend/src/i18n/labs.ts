/**
 * The texts of the lab results page. `labs.<test>.low` and `.high` say what often
 * causes such a result and what to do next. They never name a medicine or a
 * diagnosis as certain; a side without its own text uses `labs.low_minor` or
 * `labs.high_minor`.
 */
export const labs = {
  'labs.title': 'Check your lab results',
  'labs.intro':
    'Choose the PDF from your laboratory or take a photo of the report, in Russian or English. ' +
    'MedRisk finds your blood tests, shows which values are outside the normal range and suggests ' +
    'what to do next.',
  'labs.privacy':
    'The file is read inside your browser and is not sent anywhere. The values are saved only if ' +
    'you press “Save”.',
  'labs.disclaimer':
    'This is general information, not a diagnosis. A single value outside the range is common in ' +
    'healthy people. Only a doctor who knows you can say what it means.',
  'labs.file_label': 'PDF or photo of your results',
  'labs.file_drop': 'Choose a PDF or photos, or drop them here',
  'labs.file_reading': 'Reading the file …',
  'labs.file_ready': 'The file is read: {name}',
  'labs.file_again': 'Choose another file',
  'labs.show_result': 'Show the result',
  'labs.file_done': 'Tests found: {count}. Compare the values with your report before you read on.',
  'labs.file_none':
    'No blood tests were recognised in this file. You can add your values by hand below.',
  'labs.file_unread': 'These values were not clear in the file, add them by hand: {list}.',
  'labs.error_too_large': 'This file is larger than 20 MB. Choose a smaller one.',
  'labs.error_locked':
    'This PDF is protected with a password. Save a copy without it, or add your values by hand.',
  'labs.error_not_pdf': 'This file could not be opened. Choose a PDF or a photo.',
  'labs.error_no_text': 'No text was found in this file. Add your values by hand below.',
  'labs.error_too_many': 'Choose up to 5 files of one report at a time.',
  'labs.error_not_picture':
    'This photo could not be opened. Save it as JPG or PNG, or add your values by hand.',
  'labs.error_no_reader':
    'The photo could not be read. Check your connection and try again, or add your values by hand.',
  'labs.photo_hint':
    'For a photo: lay the sheet flat in good light, keep it straight and fill the picture with it. ' +
    'You can choose several pages at once.',
  'labs.photo_reading': 'Reading the photo … {percent}%',
  'labs.photo_check':
    'These values were read from a photo, and a digit can be wrong. Compare every value with your ' +
    'report and correct it in the table below.',
  'labs.photo_show': 'Show the photo to compare',
  'labs.photo_alt': 'Photo of your report, page {number}',
  'labs.sex_needed': 'Some values cannot be compared yet: their normal range depends on your sex.',
  'labs.sex_choose': 'Select your sex',
  'labs.sex_label': 'Your sex, because some normal ranges depend on it',

  'labs.verdict_none': 'Everything is within the range',
  'labs.verdict_some': 'Most of your values are fine, a few need attention',
  'labs.verdict_many': 'Several values need attention',
  'labs.verdict_urgent': 'Some values should not wait',
  'labs.verdict_some_one': 'Most of your values are fine, one needs attention',
  'labs.verdict_many_one': 'One value needs attention',
  'labs.verdict_urgent_one': 'One value should not wait',
  'labs.verdict_none_text':
    'None of the values we could compare is outside its normal range. Keep the report and compare ' +
    'it with your next one.',
  'labs.count_normal': 'normal',
  'labs.summary_title': 'What stands out',
  'labs.summary_none': 'All {total} values are within their ranges.',
  'labs.summary_some': '{count} of {total} values are outside their range.',
  'labs.summary_one': '1 of {total} values is outside its range.',
  'labs.urgent_title': 'Contact a doctor today',
  'labs.urgent_text':
    'These values are far outside the range. Check that they match your report. If they do, ' +
    'contact a doctor today. If you feel very unwell, call an ambulance (103 in Kazakhstan). ' +
    'Press a value to read why it should not wait and what to do.',
  'labs.urgent_text_one':
    'This value is far outside the range. Check that it matches your report. If it does, ' +
    'contact a doctor today. If you feel very unwell, call an ambulance (103 in Kazakhstan). ' +
    'Press it to read why it should not wait and what to do.',
  'labs.urgent_advice':
    'Do not wait for a routine visit. Check the value against your report and contact a doctor today.',
  'labs.why': 'What it may mean',
  'labs.advice': 'What to do',
  'labs.your_value': 'Your value: {value} {unit}. Range: {range}.',
  'labs.low_minor':
    'MedRisk has no separate explanation for a value below the range of this test.',
  'labs.high_minor':
    'MedRisk has no separate explanation for a value above the range of this test.',
  'labs.minor_advice': 'Mention it at your next visit to the doctor.',
  'labs.diabetes_range':
    'Doctors use a value this high to diagnose diabetes, but only after a second test confirms ' +
    'it. If you do not have this diagnosis yet, see a doctor in the coming days.',

  'labs.position_normal': 'normal range',

  'labs.others_title': 'Other values outside the range',
  'labs.others_text':
    'MedRisk only compares these values with the normal range and has no explanation for them. ' +
    'Show them to a doctor.',
  'labs.others_note':
    'Tests without an explanation keep the name from your report. Results in words, such as ' +
    '"not detected", are not shown.',

  'labs.table_title': 'All values',
  'labs.table_caption': 'You can correct a value here. The result changes at once.',
  'labs.column_test': 'Test',
  'labs.column_value': 'Your value',
  'labs.column_range': 'Normal range',
  'labs.column_status': 'Result',
  'labs.column_actions': 'Actions',
  'labs.value_label': '{test}, value in {unit}',
  'labs.unit_label': '{test}, unit',
  'labs.range_between': '{low} to {high}',
  'labs.range_from': '{low} or more',
  'labs.range_to': 'up to {high}',
  'labs.range_needs_sex': 'Select your sex above',
  'labs.range_missing': 'not clear in the file',
  'labs.value_missing': 'not clear in the file',
  'labs.sample_urine': 'urine',
  'labs.sample_stool': 'stool',
  'labs.range_printed': 'from your report',
  'labs.range_general': 'general, for adults',
  'labs.status_low': 'Below the range',
  'labs.status_normal': 'Normal',
  'labs.status_high': 'Above the range',
  'labs.status_none': 'No result',
  'labs.remove': 'Remove',
  'labs.remove_label': 'Remove {test}',
  'labs.add_label': 'Add a test by hand',
  'labs.add_choose': 'Choose a test',
  'labs.clear': 'Remove all values',

  'labs.use_title': 'Use these values in your risk assessment',
  'labs.use_text':
    'Your values for {list} can go straight into the questionnaire. The risk report then says ' +
    'which of them the model used.',
  'labs.use_glucose':
    'The questionnaire asks for glucose on an empty stomach. If you ate before the test, clear ' +
    'that field.',
  'labs.use_button': 'Continue to the questionnaire',
  'labs.print': 'Print this page',

  'labs.save_title': 'Keep these results',
  'labs.save_text':
    'The values, the date and your answers about the test are saved in your account, not the file. Save your next report too, ' +
    'and you will see how every value changed. You can delete them at any time.',
  'labs.save_guest':
    'Sign in to save the values and see how they change from one report to the next. The values ' +
    'on this page stay while you sign in.',
  'labs.save_button': 'Save',
  'labs.save_changes': 'Save the changes',
  'labs.save_done': 'The results are saved in your account.',
  'labs.save_copy': 'You have already saved this report.',
  'labs.date_label': 'Date of the sample',
  'labs.date_hint':
    'The day the blood was taken. If the report shows it clearly, it is already filled in.',
  'labs.date_error': 'Enter the date of the sample, not later than today.',
  'labs.history_title': 'History of lab results',
  'labs.history_intro': 'Your saved reports and how every value changed between them.',
  'labs.history_open': 'Open the history',
  'labs.history_link': 'See the changes',
  'labs.history_loading': 'Loading your results …',
  'labs.history_error': 'The results could not be loaded.',
  'labs.history_empty': 'There are no saved results yet. Open a report and press “Save”.',
  'labs.history_add': 'Add a report',
  'labs.history_one': 'One report is saved. Add another one, and the changes will appear here.',
  'labs.history_note':
    'Small changes between two tests are normal. Laboratories use different methods and ranges, ' +
    'so every value is compared with the range of its own report. Discuss the changes with a ' +
    'doctor.',
  'labs.history_mixed': 'The reports name different sexes: check that all of them are yours.',
  'labs.history_nothing':
    'The saved reports have no test in common, so there is nothing to compare yet.',
  'labs.history_single':
    'Tests with only one exact value so far, not shown here: {count}. Open the report to see ' +
    'them.',
  'labs.group_attention': 'Need attention: {count}',
  'labs.group_returned': 'Back to normal: {count}',
  'labs.group_steady': 'Other values: {count}',
  'labs.change_left': 'Now outside the range',
  'labs.change_further': 'Further from the range than last time',
  'labs.change_outside': 'Still outside the range',
  'labs.change_closer': 'Still outside the range, but closer to it',
  'labs.change_returned': 'Back within the range',
  'labs.change_normal': 'Still within the range',
  'labs.change_unknown': 'No range to compare with',
  'labs.change_up': 'Up by {step}: it was {before} on {date}.',
  'labs.change_down': 'Down by {step}: it was {before} on {date}.',
  'labs.change_same': 'The same value as on {date}.',
  'labs.charts_title': 'How your lab results change',
  'labs.charts_intro':
    'The green area is the normal range of each report. Point at a value or tap it to see its ' +
    'date. The values that need attention come first.',
  'labs.charts_all': 'All values that can be compared: {count}',
  'labs.trend_range': 'normal range of each report',
  'labs.trend_values': 'All values',
  'labs.trend_norm': 'range {range}',
  'labs.reports_title': 'Saved reports',
  'labs.reports_caption':
    'Newest first. Open a report to read the explanations or to correct a value.',
  'labs.reports_values': 'Values',
  'labs.reports_outside': 'Outside the range',
  'labs.report_open': 'Open',
  'labs.report_delete_confirm': 'Delete this report? It cannot be undone.',
  'labs.report_delete_yes': 'Yes, delete',
  'labs.report_deleted': 'The report was deleted.',

  'labs.sources_title': 'Where the ranges come from',
  'labs.sources_text':
    'The range printed in your report always comes first, because every laboratory has its own. ' +
    'Without one, MedRisk uses general ranges for adults who are not pregnant. They do not fit ' +
    'children.',
  'labs.source_abim': 'Blood tests: American Board of Internal Medicine, January 2026',
  'labs.source_who': 'Haemoglobin: World Health Organization, 2024',
  'labs.source_nhs': 'Cholesterol: NHS and British Heart Foundation',
  'labs.source_ada': 'Glucose and HbA1c: American Diabetes Association',
  'labs.source_rcpath': 'Urgent values: The Royal College of Pathologists',

  'labs.glucose': 'Glucose',
  'labs.glucose.about':
    'Sugar in the blood, the main fuel of the body.',
  'labs.glucose.low':
    'Low blood sugar. It can follow a long time without food, alcohol, or diabetes medicines.',
  'labs.glucose.low_advice':
    'If you feel shaky, sweaty or confused, take something sweet now. Tell a doctor about this ' +
    'result, and soon if you are treated for diabetes.',
  'labs.glucose.high':
    'Raised blood sugar. Food before the test, stress or an illness can cause it, and so can ' +
    'prediabetes or diabetes.',
  'labs.glucose.high_advice':
    'Repeat the test on an empty stomach and ask about HbA1c. Fewer sweet drinks and sweets, ' +
    'regular walking and a healthy weight help to lower blood sugar.',
  'labs.hba1c': 'Glycated haemoglobin (HbA1c)',
  'labs.hba1c.about':
    'Shows your average blood sugar over the last two to three months.',
  'labs.hba1c.high':
    'Your average blood sugar of the last two to three months is raised. This can be prediabetes ' +
    'or diabetes.',
  'labs.hba1c.high_advice':
    'Show the result to a family doctor and ask whether to repeat it. Regular activity, fewer ' +
    'sweet and starchy foods, and a healthy weight help.',
  'labs.total_cholesterol': 'Total cholesterol',
  'labs.total_cholesterol.about':
    'All the cholesterol in the blood, the "good" and the "bad" together.',
  'labs.total_cholesterol.high':
    'Raised cholesterol. Over years it can narrow the blood vessels. Food, weight, family history ' +
    'and an underactive thyroid play a part.',
  'labs.total_cholesterol.high_advice':
    'Look at LDL and HDL too, they say more than the total. Replace fatty meat, butter and pastry ' +
    'with fish, nuts, vegetables and vegetable oil, move more, and discuss the result with a doctor.',
  'labs.ldl': 'LDL cholesterol',
  'labs.ldl.about':
    'The "bad" cholesterol that can settle in the walls of the vessels.',
  'labs.ldl.high':
    'Raised "bad" cholesterol, the part that settles in the walls of the vessels. With heart ' +
    'disease or diabetes doctors aim for lower values than the range shows.',
  'labs.ldl.high_advice':
    'Eat less fatty meat, butter and pastry and more vegetables, beans and whole grains, and do ' +
    'not smoke. Ask a doctor which value is right for you.',
  'labs.ldl.very_high':
    'A value this high can be inherited (familial hypercholesterolaemia). A doctor first rules ' +
    'out other causes, such as a slow thyroid, diabetes or a kidney disease. Tell the doctor if ' +
    'close relatives have high cholesterol or had a heart attack before the age of 60.',
  'labs.hdl': 'HDL cholesterol',
  'labs.hdl.about':
    'The "good" cholesterol that carries extra fat away from the vessels.',
  'labs.hdl.low':
    'Little "good" cholesterol. Smoking, little movement, extra weight and high triglycerides ' +
    'often go with it.',
  'labs.hdl.low_advice':
    'Regular activity, a healthy weight and not smoking help. Show the whole lipid profile to a ' +
    'doctor.',
  'labs.triglycerides': 'Triglycerides',
  'labs.triglycerides.about':
    'Fats in the blood that the body stores as energy.',
  'labs.triglycerides.high':
    'Raised blood fats. A meal before the test, alcohol, sweets, extra weight and diabetes raise ' +
    'them.',
  'labs.triglycerides.high_advice':
    'If you had eaten, repeat the test on an empty stomach. Cut down on alcohol, sweets and sweet ' +
    'drinks. See a doctor soon if the value is above 10 mmol/L (about 885 mg/dL).',
  'labs.hemoglobin': 'Haemoglobin',
  'labs.hemoglobin.about':
    'The protein in red blood cells that carries oxygen.',
  'labs.hemoglobin.low':
    'This is a sign of anaemia. The most common cause is a lack of iron, for example from heavy ' +
    'periods, little iron in the food or hidden bleeding.',
  'labs.hemoglobin.low_advice':
    'See a doctor to find the cause, and ask about ferritin. Do not start iron on your own. Meat, ' +
    'fish, beans and greens contain iron.',
  'labs.hemoglobin.high':
    'Smoking, too little water, life at high altitude and some lung diseases can raise it.',
  'labs.hemoglobin.high_advice': 'Drink enough water and repeat the test. If it stays high, see a doctor.',
  'labs.hematocrit': 'Haematocrit',
  'labs.hematocrit.about':
    'The share of the blood that is made of red cells.',
  'labs.hematocrit.low': 'A small share of red cells in the blood. It usually goes with anaemia.',
  'labs.hematocrit.low_advice': 'Look at haemoglobin as well, and discuss both with a doctor.',
  'labs.hematocrit.high':
    'Thick blood, most often from too little water, sometimes from smoking.',
  'labs.hematocrit.high_advice': 'Drink enough water and repeat the test. If it stays high, see a doctor.',
  'labs.erythrocytes': 'Red blood cells',
  'labs.erythrocytes.about':
    'The cells that carry oxygen through the body.',
  'labs.erythrocytes.low': 'Few red cells. It often goes with anaemia.',
  'labs.erythrocytes.low_advice': 'Look at haemoglobin as well, and discuss both with a doctor.',
  'labs.erythrocytes.high': 'Too little water, smoking or life at high altitude can raise it.',
  'labs.erythrocytes.high_advice': 'Repeat the test. If it stays high, see a doctor.',
  'labs.mcv': 'Average size of red cells (MCV)',
  'labs.mcv.about': 'Shows whether the red cells are small or large.',
  'labs.mcv.low':
    'The red cells are small. A lack of iron is the most common cause, an inherited trait a less ' +
    'common one.',
  'labs.mcv.low_advice':
    'Look at haemoglobin and ferritin too, and discuss them with a doctor. Do not start iron on ' +
    'your own.',
  'labs.mcv.high':
    'The red cells are large. A lack of vitamin B12 or folate, alcohol, liver or thyroid ' +
    'diseases and some medicines can cause it.',
  'labs.mcv.high_advice':
    'Ask a doctor whether to check vitamin B12, folate and TSH, and cut down on alcohol.',
  'labs.mch': 'Haemoglobin in one red cell (MCH)',
  'labs.mch.about': 'How much oxygen-carrying protein one red cell holds.',
  'labs.mch.low':
    'There is little haemoglobin in each red cell. A lack of iron is the most common cause. If ' +
    'ferritin is normal, doctors look for another one.',
  'labs.mch.low_advice': 'Look at haemoglobin, MCV and ferritin too, and discuss them with a doctor.',
  'labs.mch.high': 'It usually rises together with the size of the red cells (MCV).',
  'labs.mch.high_advice':
    'Look at MCV. If it is high too, ask a doctor about vitamin B12 and folate.',
  'labs.mchc': 'Haemoglobin concentration in red cells (MCHC)',
  'labs.mchc.about': 'How densely the red cells are filled with haemoglobin.',
  'labs.mchc.low': 'The red cells hold less haemoglobin than usual, often because of a lack of iron.',
  'labs.mchc.low_advice': 'Look at haemoglobin and ferritin too, and discuss them with a doctor.',
  'labs.mchc.high':
    'This can come from the blood sample itself. Some rare diseases of the red cells raise it ' +
    'too.',
  'labs.mchc.high_advice': 'Repeat the test. If it stays high, show both results to a doctor.',
  'labs.rdw': 'Variation in red cell size (RDW)',
  'labs.rdw.about': 'Shows how much the red cells differ in size.',
  'labs.rdw.low': 'The red cells are very equal in size. This is not a sign of a disease.',
  'labs.rdw.low_advice': 'You do not need to do anything about this value.',
  'labs.rdw.high':
    'The red cells differ in size more than usual. This often goes with a lack of iron, vitamin ' +
    'B12 or folate.',
  'labs.rdw.high_advice':
    'Look at haemoglobin and MCV too, and discuss them with a doctor.',
  'labs.leukocytes': 'White blood cells',
  'labs.leukocytes.about':
    'The cells that protect the body from infections.',
  'labs.leukocytes.low':
    'Few white cells. It happens after a viral infection and with some medicines, and some ' +
    'healthy people always have low values.',
  'labs.leukocytes.low_advice':
    'Repeat the test in a few weeks. With a fever, see a doctor at once.',
  'labs.leukocytes.high':
    'The body often reacts this way to an infection or inflammation. Stress, smoking and some ' +
    'medicines raise it too.',
  'labs.leukocytes.high_advice':
    'With a fever or pain, see a doctor now. Without complaints, repeat the test.',
  'labs.platelets': 'Platelets',
  'labs.platelets.about':
    'The small cells that stop bleeding.',
  'labs.platelets.low':
    'Few platelets, so blood may clot more slowly. Infections, medicines and liver disease can ' +
    'cause it, and sometimes the blood clumps in the test tube.',
  'labs.platelets.low_advice':
    'Repeat the test. If you bruise easily or your gums or nose bleed, see a doctor at once.',
  'labs.platelets.high': 'Often a reaction to inflammation, a lack of iron or an operation.',
  'labs.platelets.high_advice': 'Repeat the test in a few weeks and show both results to a doctor.',
  'labs.esr': 'Sedimentation rate (ESR)',
  'labs.esr.about':
    'How fast red cells settle in a tube, a general sign of inflammation.',
  'labs.esr.high':
    'A general sign of inflammation. It also rises with age, during a period and with anaemia, ' +
    'and does not show the cause.',
  'labs.esr.high_advice':
    'Without complaints, repeat it in a few months. With a fever, pain or weight loss, see a ' +
    'doctor.',
  'labs.crp': 'C-reactive protein (CRP)',
  'labs.crp.about':
    'A protein that rises quickly when there is inflammation.',
  'labs.crp.high': 'Inflammation in the body, for example from an infection.',
  'labs.crp.high_advice':
    'With a fever or if you feel ill, see a doctor now. Otherwise ask a doctor whether to ' +
    'repeat the test.',
  'labs.alt': 'ALT (liver)',
  'labs.alt.about':
    'An enzyme of the liver. It shows how the liver cells are doing.',
  'labs.alt.high':
    'Liver cells are irritated. Fat in the liver, alcohol, medicines, hard training and viral ' +
    'hepatitis are common causes.',
  'labs.alt.high_advice':
    'Avoid alcohol, make a list of your medicines and supplements and show it to a doctor with ' +
    'the result. Ask whether you need a hepatitis test.',
  'labs.ast': 'AST (liver and muscles)',
  'labs.ast.about':
    'An enzyme of the liver, the heart and the muscles.',
  'labs.ast.high':
    'It comes from the liver, the heart and the muscles. Hard training, alcohol and liver disease ' +
    'raise it.',
  'labs.ast.high_advice':
    'Avoid alcohol, look at ALT too and show both to a doctor. Mention hard training if you ' +
    'had any. With chest pain call an emergency service.',
  'labs.bilirubin': 'Total bilirubin',
  'labs.bilirubin.about':
    'A yellow substance from old red cells that the liver removes.',
  'labs.bilirubin.high':
    'A harmless inherited trait (Gilbert syndrome) and fasting often raise it slightly. Liver and ' +
    'bile duct diseases raise it more.',
  'labs.bilirubin.high_advice':
    'Ask a doctor about direct bilirubin and the liver tests. If your skin or eyes are yellow, ' +
    'see a doctor today.',
  'labs.total_protein': 'Total protein',
  'labs.total_protein.about':
    'All proteins in the blood. They reflect nutrition and the work of the liver.',
  'labs.total_protein.low': 'Poor nutrition, liver, kidney or bowel diseases can lower it.',
  'labs.total_protein.low_advice': 'Discuss it with a doctor, and mention any swelling or weight loss.',
  'labs.total_protein.high':
    'Too little water, an infection, inflammation or a blood disease can raise it.',
  'labs.total_protein.high_advice': 'Drink enough water and repeat the test. If it stays high, see a doctor.',
  'labs.creatinine': 'Creatinine (kidneys)',
  'labs.creatinine.about':
    'Waste from the muscles. It shows how well the kidneys filter.',
  'labs.creatinine.high':
    'The kidneys may filter more slowly. Large muscles, much meat, hard training and too little ' +
    'water raise it too.',
  'labs.creatinine.high_advice':
    'Drink normally, repeat the test and ask a doctor for the kidney filtration rate (eGFR). Do ' +
    'not take painkillers without advice until then.',
  'labs.urea': 'Urea (kidneys)',
  'labs.urea.about':
    'Waste from protein that the kidneys remove.',
  'labs.urea.high': 'Too little water, much protein in the food or slower kidneys can raise it.',
  'labs.urea.high_advice': 'Look at creatinine too, and show both to a doctor.',
  'labs.uric_acid': 'Uric acid',
  'labs.uric_acid.about':
    'Waste that can form crystals in the joints when there is too much.',
  'labs.uric_acid.high':
    'Much meat, seafood, beer and sweet drinks raise it, and so do extra weight and some ' +
    'medicines. It can lead to gout.',
  'labs.uric_acid.high_advice':
    'Cut down on alcohol, offal and sweet drinks and drink enough water. With a painful, swollen ' +
    'joint see a doctor.',
  'labs.potassium': 'Potassium',
  'labs.potassium.about':
    'A mineral that the heart and the muscles need.',
  'labs.potassium.low':
    'Vomiting, diarrhoea and some water tablets lower it. Potassium matters for the heart rhythm.',
  'labs.potassium.low_advice':
    'Show the result to a doctor within a few days, and sooner with weakness, cramps or an uneven ' +
    'heartbeat.',
  'labs.potassium.high':
    'The sample may have been damaged on the way, then the value is falsely high. Kidney ' +
    'disease and some blood pressure medicines raise it too.',
  'labs.potassium.high_advice':
    'Repeat the test within a few days and speak to a doctor, sooner with weakness or an uneven ' +
    'heartbeat.',
  'labs.iron': 'Iron',
  'labs.iron.about':
    'The iron in the blood on the day of the test.',
  'labs.iron.low': 'A possible lack of iron. The value changes much during the day.',
  'labs.iron.low_advice': 'Ask a doctor for a ferritin test, it shows the iron stores more reliably.',
  'labs.iron.high':
    'Iron taken shortly before the test can raise it, and so can a liver disease.',
  'labs.iron.high_advice': 'Do not take more iron, and show the result to a doctor.',
  'labs.ferritin': 'Ferritin (iron stores)',
  'labs.ferritin.about':
    'Shows how much iron the body has in store.',
  'labs.ferritin.low': 'Your iron stores are empty or nearly empty, even if haemoglobin is normal.',
  'labs.ferritin.low_advice':
    'See a doctor about the cause and the treatment. Meat, fish, beans and greens contain iron.',
  'labs.ferritin.high':
    'Inflammation, alcohol, extra weight, liver disease or too much iron in the body can raise ' +
    'it.',
  'labs.ferritin.high_advice': 'Do not take iron, and show the result to a doctor.',
  'labs.vitamin_d': 'Vitamin D',
  'labs.vitamin_d.about':
    'The vitamin for bones and muscles, made in the skin by sunlight.',
  'labs.vitamin_d.low': 'Low vitamin D is common, above all in winter and with little time in the sun.',
  'labs.vitamin_d.low_advice':
    'Ask a doctor whether you need vitamin D and how much. Oily fish and eggs contain some.',
  'labs.vitamin_d.high': 'High doses of supplements can cause it.',
  'labs.vitamin_d.high_advice': 'Ask a doctor whether to stop or reduce the supplement.',
  'labs.tsh': 'TSH (thyroid)',
  'labs.tsh.about':
    'The hormone that controls the thyroid gland.',
  'labs.tsh.low': 'The thyroid may work too fast. Too much thyroid medicine and biotin can do it too.',
  'labs.tsh.low_advice': 'Ask a doctor for a free T4 test and tell them which supplements you take.',
  'labs.tsh.high': 'The thyroid may work too slowly.',
  'labs.tsh.high_advice':
    'Repeat the test with free T4 and see a doctor. Tell them if you are or want to become pregnant.',
} as const
