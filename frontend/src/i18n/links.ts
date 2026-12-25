/**
 * The texts of the block "What your values say together" (FR-28). A text says what a combination
 * looks like, never that somebody has a disease. The rules and sources are in `labs/links.ts`.
 */
export const links = {
  'links.title': 'What your values say together',
  'links.intro':
    'Some values explain each other. MedRisk looked for combinations that medical guidelines ' +
    'describe. This is a hint for the talk with a doctor and not a diagnosis.',
  'links.verdict_none_text':
    'Each value is within its normal range, but together some of them say more. Read the ' +
    'explanation below.',
  'links.calculated': 'calculated from creatinine, age and sex',

  'links.cells_low.title': 'Several kinds of blood cells are low',
  'links.cells_low.text':
    'The bone marrow makes all blood cells. When two or more kinds are low at once, one common ' +
    'cause is likely: a lack of vitamin B12 or folate, a medicine, an enlarged spleen or, less ' +
    'often, a disease of the bone marrow.',
  'links.cells_low.advice':
    'Show the report to a doctor in the coming days and name all your medicines. Ask about a ' +
    'blood smear, vitamin B12 and folate. With a fever or bleeding, get medical help at once.',

  'links.iron_anaemia.title': 'Low haemoglobin together with empty iron stores',
  'links.iron_anaemia.text':
    'Ferritin shows the iron stores, and haemoglobin is built from iron. When both are low, it ' +
    'looks like anaemia from a lack of iron. The lack itself has a cause: heavy periods, little ' +
    'iron in the food, poor absorption or hidden bleeding.',
  'links.iron_anaemia.advice':
    'See a family doctor to confirm this and to find the cause. For men and for women after the ' +
    'menopause doctors usually check the stomach and the bowel too. Do not start iron on your ' +
    'own.',

  'links.iron_likely.title': 'Low haemoglobin with small, pale red cells',
  'links.iron_likely.text':
    'This combination is most often caused by a lack of iron. Less often it is an inherited trait ' +
    'or a long inflammation. The report has no ferritin, the value that tells them apart.',
  'links.iron_likely.advice':
    'Ask a doctor for a ferritin test and, if it is low, for the cause. Do not start iron before ' +
    'the test.',

  'links.iron_stores.title': 'Iron stores are low, but there is no anaemia yet',
  'links.iron_stores.text':
    'Haemoglobin is still normal, so the body has enough iron for now. Low ferritin shows that ' +
    'the stores are running out. Doctors call this iron deficiency without anaemia.',
  'links.iron_stores.advice':
    'Show the result to a doctor, ask about the cause and when to repeat the blood count. Tell ' +
    'them about heavy periods, stomach complaints and your diet. Do not start iron on your own.',

  'links.inflammation_anaemia.title': 'Low haemoglobin together with inflammation',
  'links.inflammation_anaemia.text':
    'A long inflammation can lower haemoglobin even when the body has iron. It also raises ' +
    'ferritin, so a ferritin that is not low does not rule out a lack of iron here.',
  'links.inflammation_anaemia.advice':
    'Show the values to a doctor together. Ask about transferrin saturation, which helps to find ' +
    'a lack of iron during an inflammation, and about the cause of the inflammation.',

  'links.small_cells.title': 'Small red cells, although iron stores are not low',
  'links.small_cells.text':
    'A lack of iron is the usual cause of small red cells, but ferritin does not point to it ' +
    'here. An inherited trait of haemoglobin, such as thalassaemia, can look like this.',
  'links.small_cells.advice':
    'Do not take iron because of this result. Ask a doctor whether you need a haemoglobin test ' +
    '(electrophoresis), and say if relatives have the same values.',

  'links.small_cells_alone.title': 'Small red cells without anaemia',
  'links.small_cells_alone.text':
    'Haemoglobin is normal, so there is no anaemia now, and ferritin does not point to a lack of ' +
    'iron. An inherited trait of haemoglobin, such as thalassaemia, can look like this.',
  'links.small_cells_alone.advice':
    'Do not take iron because of this result. Show it to a doctor at a planned visit, ask whether ' +
    'you need a haemoglobin test (electrophoresis), and say if relatives have the same values.',

  'links.large_cells.title': 'Large red cells together with a low blood value',
  'links.large_cells.text':
    'Large red cells with low haemoglobin or low vitamin B12 often mean that the cells lack ' +
    'vitamin B12 or folate while they grow. Alcohol, some medicines, liver disease and a slow ' +
    'thyroid can cause the same picture.',
  'links.large_cells.advice':
    'See a doctor and ask about vitamin B12, folate and TSH if they are not in the report. Say ' +
    'how much alcohol you drink and which medicines you take.',

  'links.kidneys_potassium.title': 'Slower kidneys together with raised potassium',
  'links.kidneys_potassium.text':
    'The kidneys remove potassium from the body. When they filter slowly, it can build up, and ' +
    'too much of it disturbs the heart rhythm. Together these values matter more than each one ' +
    'alone.',
  'links.kidneys_potassium.advice':
    'Contact a doctor within a day or two and ask to repeat both tests. Name all your medicines: ' +
    'some for blood pressure and some painkillers raise potassium. With weakness or an uneven ' +
    'heartbeat, get medical help at once.',

  'links.kidneys_anaemia.title': 'Slower kidneys together with low haemoglobin',
  'links.kidneys_anaemia.text':
    'The kidneys also give the signal to make red blood cells. When they have worked slowly for a ' +
    'long time, haemoglobin can fall. The two values can have separate causes too.',
  'links.kidneys_anaemia.advice':
    'Show both values to a doctor. Ask about ferritin, about albumin in the urine and when to ' +
    'repeat creatinine. Do not start iron on your own.',

  'links.kidneys_urea.title': 'Creatinine and urea both point to the kidneys',
  'links.kidneys_urea.text':
    'The kidneys remove both substances. When both build up, slower filtration is more likely ' +
    'than a cause that has nothing to do with the kidneys, such as much meat. It can be ' +
    'short-lived, for example with too little water, or last.',
  'links.kidneys_urea.advice':
    'Show both values to a doctor in the coming days. Ask when to repeat them and about albumin ' +
    'in the urine. Do not take painkillers without advice until then.',

  'links.kidneys_age.title': 'Creatinine is normal, but the filtration rate is low',
  'links.kidneys_age.text':
    'With age the same creatinine stands for slower kidneys. With your age and sex the filtration ' +
    'rate is below 60. One such result can be temporary. If it lasts for 3 months, it can be a ' +
    'sign of chronic kidney disease.',
  'links.kidneys_age.advice':
    'Show it to a doctor and ask to repeat creatinine and to check the urine for albumin. Do not ' +
    'take painkillers without advice until then.',

  'links.urea_bleeding.title': 'Raised urea and low haemoglobin with normal creatinine',
  'links.urea_bleeding.text':
    'Normal creatinine speaks against the kidneys as the cause of the raised urea. Too little ' +
    'water or much protein can raise it. Together with low haemoglobin doctors also think of ' +
    'bleeding in the stomach or bowel.',
  'links.urea_bleeding.advice':
    'Show the values to a doctor in the coming days. Call an emergency service if your stool is ' +
    'black and sticky or you vomit blood.',

  'links.urea_alone.title': 'Urea is raised, but creatinine is normal',
  'links.urea_alone.text':
    'When the kidneys are the cause, creatinine usually rises too. Urea alone rises more often ' +
    'from too little water, much protein in the food or an illness that wears the body down.',
  'links.urea_alone.advice':
    'Drink normally, repeat both tests and show them to a doctor. Tell them if your stool was ' +
    'black.',

  'links.liver_bilirubin.title': 'Liver enzymes and bilirubin are raised together',
  'links.liver_bilirubin.text':
    'Raised enzymes show that liver cells are irritated. Bilirubin rises when the liver or the ' +
    'bile ducts do not remove it well. Together they call for a check sooner than a raised enzyme ' +
    'alone.',
  'links.liver_bilirubin.advice':
    'See a doctor in the coming days, avoid alcohol and bring a list of your medicines and ' +
    'supplements. If your skin or eyes are yellow, go today.',

  'links.liver_bile.title': 'Two values point to the flow of bile',
  'links.liver_bile.text':
    'Alkaline phosphatase also comes from bone, but GGT does not. When both are raised, the ' +
    'source is more likely the liver, and the bile may flow poorly.',
  'links.liver_bile.advice':
    'Show the values to a doctor in the coming days and ask whether you need an ultrasound of the ' +
    'liver and bile ducts. If your skin or eyes are yellow, go today.',

  'links.liver_fat.title': 'Raised ALT together with raised sugar or blood fats',
  'links.liver_fat.text':
    'These values often go together when fat collects in the liver, above all with extra weight. ' +
    'Viral hepatitis, alcohol and medicines raise ALT as well, so the cause has to be checked.',
  'links.liver_fat.advice':
    'Ask a doctor about an ultrasound of the liver and a hepatitis test. Avoid alcohol. A ' +
    'healthier weight, more movement and fewer sweets help the liver, the sugar and the fats at ' +
    'once.',

  'links.alp_alone.title': 'Alkaline phosphatase is raised, but GGT is normal',
  'links.alp_alone.text':
    'Alkaline phosphatase comes from the liver and from bone. A normal GGT speaks for bone or ' +
    'another source outside the liver. A lack of vitamin D is a common cause, a healing fracture ' +
    'another one.',
  'links.alp_alone.advice':
    'Show it to a doctor and ask about vitamin D and calcium. Mention bone pain or a recent ' +
    'fracture.',

  'links.ast_alone.title': 'AST is raised, but ALT is normal',
  'links.ast_alone.text':
    'ALT comes mainly from the liver, AST also from the muscles and the heart. When only AST is ' +
    'raised, the source can be a muscle, for example after hard training or an injury.',
  'links.ast_alone.advice':
    'Repeat both tests after a few days without hard training and tell a doctor about muscle ' +
    'pain. With chest pain call an emergency service.',

  'links.bilirubin_anaemia.title': 'Raised bilirubin together with low haemoglobin',
  'links.bilirubin_anaemia.text':
    'Bilirubin is made from old red cells. When it rises while haemoglobin is low and the liver ' +
    'enzymes give no reason, red cells may be breaking down too fast. Doctors call this ' +
    'haemolysis.',
  'links.bilirubin_anaemia.advice':
    'See a doctor in the coming days and ask about reticulocytes, LDH and haptoglobin. With ' +
    'yellow skin or marked weakness, go today.',

  'links.bilirubin_alone.title': 'Only bilirubin is raised, ALT and haemoglobin are normal',
  'links.bilirubin_alone.text':
    'When the other values are normal, this is most often Gilbert syndrome, a harmless inherited ' +
    'trait. Bilirubin then rises more with hunger or an illness.',
  'links.bilirubin_alone.advice':
    'Ask a doctor to repeat it together with direct bilirubin and a blood count to confirm this. ' +
    'If your skin or eyes are yellow, see a doctor today.',

  'links.sugar_anaemia.title': 'Low haemoglobin can make HbA1c wrong',
  'links.sugar_anaemia.text':
    'HbA1c measures sugar on the haemoglobin of the red cells. With anaemia it can be too high or ' +
    'too low, so here it says little about your blood sugar, whether it is raised or normal.',
  'links.sugar_anaemia.advice':
    'Ask a doctor to judge your blood sugar by glucose in the blood and to repeat HbA1c when ' +
    'haemoglobin is normal again.',

  'links.sugar_both.title': 'Glucose and HbA1c are both in the range of diabetes',
  'links.sugar_both.text':
    'One shows the blood sugar of the day, the other the average of two to three months. If ' +
    'glucose was taken on an empty stomach, two different tests that reach the limit confirm each ' +
    'other. Only a doctor can make the diagnosis.',
  'links.sugar_both.advice':
    'If you do not have this diagnosis yet, see a family doctor or an endocrinologist in the ' +
    'coming days and bring the report. With great thirst, vomiting or drowsiness, go today.',

  'links.sugar_apart.title': 'Glucose and HbA1c do not agree',
  'links.sugar_apart.text':
    'Only one of the two values is in the range of diabetes. That happens: glucose shows one day, ' +
    'HbA1c the average of two to three months. One value alone does not settle the question.',
  'links.sugar_apart.advice':
    'Ask a doctor to repeat the test that is in the range of diabetes. If you had eaten before ' +
    'the test, say so.',

  'links.metabolic.title': 'Several signs of one metabolic pattern',
  'links.metabolic.text':
    'High triglycerides, low HDL and raised glucose often occur together. With a large waist and ' +
    'raised blood pressure they are the five signs of metabolic syndrome, and doctors speak of it ' +
    'from three signs. It raises the risk for the heart and of diabetes.',
  'links.metabolic.advice':
    'Measure your waist and your blood pressure and show them to a doctor with these values. More ' +
    'movement, less extra weight and fewer sweets act on all of them at once.',

  'links.thyroid_slow.title': 'TSH is high and free T4 is low',
  'links.thyroid_slow.text':
    'The brain asks for more thyroid hormone (high TSH), but the gland does not make enough (low ' +
    'free T4). Together this looks like an underactive thyroid. It can also raise cholesterol.',
  'links.thyroid_slow.advice':
    'See a family doctor or an endocrinologist in the coming days. Tell them if you are pregnant ' +
    'or plan to be. Do not take iodine or hormones on your own.',

  'links.thyroid_slow_early.title': 'TSH is high, but free T4 is still normal',
  'links.thyroid_slow_early.text':
    'The thyroid needs a stronger signal, yet it still makes enough hormone. Doctors call this a ' +
    'subclinical, that is a hidden, change. Often it is watched and not treated at once.',
  'links.thyroid_slow_early.advice':
    'Ask a doctor when to repeat TSH and free T4, usually after about 3 months. Do not wait if ' +
    'you are pregnant or plan to be.',

  'links.thyroid_fast.title': 'TSH is low and the thyroid hormones are high',
  'links.thyroid_fast.text':
    'The gland makes much hormone, and the brain turns its signal down (low TSH). Together this ' +
    'looks like an overactive thyroid. It can make the heart beat fast or unevenly.',
  'links.thyroid_fast.advice':
    'See a family doctor or an endocrinologist in the coming days and name all medicines and ' +
    'supplements, above all biotin. With a very fast or uneven heartbeat, get medical help at ' +
    'once.',

  'links.thyroid_fast_early.title': 'TSH is low, but the thyroid hormones are normal',
  'links.thyroid_fast_early.text':
    'The brain already turns its signal down, while free T4 and free T3 are still within the ' +
    'range. This can be a hidden change of the thyroid. A medicine or another illness can cause ' +
    'it for a time too.',
  'links.thyroid_fast_early.advice':
    'Ask a doctor when to repeat the three tests, and name your medicines and supplements. With a ' +
    'fast or uneven heartbeat, do not wait.',

  'links.thyroid_cholesterol.title': 'Raised cholesterol together with high TSH',
  'links.thyroid_cholesterol.text':
    'An underactive thyroid can raise cholesterol, and a high TSH is a hint of it. So the thyroid ' +
    'may be a part of the reason for the cholesterol.',
  'links.thyroid_cholesterol.advice':
    'Ask a doctor for free T4 and to look at both results together. If the thyroid is the reason, ' +
    'cholesterol can fall when it is treated.',

  'links.inflammation.title': 'CRP and white cells are raised together',
  'links.inflammation.text':
    'Both react when the body fights an infection or another inflammation. Together they make it ' +
    'more likely than one raised value alone. They do not show where it is.',
  'links.inflammation.advice':
    'With a fever, pain or if you feel ill, see a doctor now. Without complaints, repeat both in ' +
    'a few weeks. If they stay high, a doctor should look for the cause.',

  'links.esr_alone.title': 'ESR is raised, but CRP is normal',
  'links.esr_alone.text':
    'CRP reacts to an inflammation faster than ESR. When it is normal, a raised ESR often has ' +
    'another reason: age, anaemia or extra weight. Less often a disease is behind it, so it ' +
    'should not be forgotten.',
  'links.esr_alone.advice':
    'Without complaints, repeat both in a few months. See a doctor sooner with weight loss, a ' +
    'long fever or pain.',

  'links.calcium_parathyroid.title': 'Calcium is high, but parathyroid hormone is not low',
  'links.calcium_parathyroid.text':
    'This hormone raises calcium, so with high calcium it should fall. When it does not, the ' +
    'small glands beside the thyroid (parathyroid glands) may be too active.',
  'links.calcium_parathyroid.advice':
    'Ask a doctor to repeat calcium with a correction for albumin and, if it stays high, for a ' +
    'referral to an endocrinologist. Do not take calcium or vitamin D without advice until then.',

  'links.calcium_albumin.title': 'Low calcium together with low albumin',
  'links.calcium_albumin.text':
    'Almost half of the calcium in the blood is bound to protein, mainly albumin. When albumin is ' +
    'low, total calcium looks low too, even if the free part, the one that counts, is normal.',
  'links.calcium_albumin.advice':
    'Ask a doctor to correct calcium for albumin or to measure ionised calcium, and to find out ' +
    'why albumin is low. With cramps or tingling around the mouth or in the fingers, do not wait.',
} as const
