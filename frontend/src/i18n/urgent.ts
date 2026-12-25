/**
 * What to say about a value that should not wait (FR-27), for each test and side of the range.
 *
 * `why`: what makes the value dangerous, `do`: what to do today, `call`: the signs that need an
 * ambulance. The limits are in `labs/tests.ts` and `labs/reference.ts`, the sources in `URGENT_SOURCES` of `sources.ts`.
 * No text names a diagnosis as certain or tells anyone to start, stop or change a medicine that
 * a doctor prescribed.
 */
export const urgent = {
  'urgent.why': 'Why it should not wait',
  'urgent.do': 'What to do today',
  'urgent.call': 'Call an ambulance (103 in Kazakhstan)',

  'urgent.glucose.low.why':
    'Sugar this low is dangerous: it can lead to confusion, a seizure or loss of consciousness. ' +
    'Diabetes medicines, alcohol and a long time without food can cause it.',
  'urgent.glucose.low.do':
    'If you feel shaky, sweaty, very hungry or confused, drink a small glass of juice or another ' +
    'sugary drink now. If you have a glucose meter, measure again after 10 to 15 minutes. Once you ' +
    'feel better, eat something more filling, such as a sandwich. Then contact a doctor today, ' +
    'even if you feel well, and name the medicines you take.',
  'urgent.glucose.low.call':
    'If the person does not respond normally, has a seizure or is unconscious. Do not give them ' +
    'food or drink then, and lay them on their side.',

  'urgent.glucose.high.why':
    'Sugar this high takes water out of the body and can lead to life-threatening complications of ' +
    'diabetes. This also happens to people who do not know yet that they have diabetes.',
  'urgent.glucose.high.do':
    'Contact a doctor today, even if you only feel thirsty or tired. The sugar has to be measured ' +
    'again, and the blood or urine checked for ketones. If you already take diabetes medicines, do ' +
    'not skip them and do not change the dose on your own.',
  'urgent.glucose.high.call':
    'With vomiting, stomach pain, fast breathing, a fruity smell of the breath, drowsiness or ' +
    'confusion. Do not drive yourself.',

  'urgent.hemoglobin.low.why':
    'This is severe anaemia: the blood carries too little oxygen. Heavy or hidden bleeding, a ' +
    'long lack of iron or a disease of the bone marrow can be behind it.',
  'urgent.hemoglobin.low.do':
    'Contact a doctor today: the cause has to be found quickly, and some people need treatment in ' +
    'hospital or a blood transfusion. Say if you have heavy periods or black stools, or if you take ' +
    'aspirin, ibuprofen or blood thinners. Do not try to treat this with iron tablets on your own.',
  'urgent.hemoglobin.low.call':
    'With chest pain, shortness of breath at rest, fainting, heavy bleeding, or if you vomit blood.',

  'urgent.hemoglobin.high.why':
    'With so many red cells, blood clots form more easily. Too little water, smoking and diseases ' +
    'of the lungs or kidneys can raise the value, and sometimes a disease of the bone marrow.',
  'urgent.hemoglobin.high.do':
    'Contact a doctor today and ask how soon to repeat the blood count. Until then drink enough ' +
    'water and do not smoke. Mention headaches, blurred vision or itching after a bath. If one leg ' +
    'is swollen, warm and painful, see a doctor at once: it can be a clot.',
  'urgent.hemoglobin.high.call':
    'With chest pain, sudden shortness of breath, weakness or numbness on one side, or trouble ' +
    'speaking or seeing.',

  'urgent.platelets.low.why':
    'With so few platelets, bleeding starts easily and is hard to stop. Infections, medicines and ' +
    'diseases of the liver or blood can cause it. Sometimes the platelets only clump in the test ' +
    'tube and the real number is higher, but this has to be checked at once.',
  'urgent.platelets.low.do':
    'Contact a doctor today and ask to repeat the count in a tube with citrate, where platelets ' +
    'clump less. Until then do not take ibuprofen or aspirin as a painkiller, and avoid sports and ' +
    'work where you can get hurt. If a doctor prescribed you aspirin or a blood thinner, ask today ' +
    'whether to go on taking it.',
  'urgent.platelets.low.call':
    'If bleeding does not stop, you vomit blood, your stools are black or bloody, you have a severe ' +
    'headache, or you have hit your head.',

  'urgent.platelets.high.why':
    'With so many platelets, clots are more likely, and sometimes bleeding too. It can be a strong ' +
    'reaction to an infection, inflammation, blood loss or an operation, or a disease of the bone ' +
    'marrow.',
  'urgent.platelets.high.do':
    'Contact a doctor today. The count has to be repeated and the cause found, often with a blood ' +
    'specialist (haematologist). Do not start aspirin on your own: with so many platelets bleeding ' +
    'is possible as well.',
  'urgent.platelets.high.call':
    'With chest pain, weakness or numbness on one side, trouble speaking or seeing, or bleeding ' +
    'that does not stop.',

  'urgent.crp.high.why':
    'This is very strong inflammation. At such values the cause is most often a serious infection, ' +
    'less often another disease.',
  'urgent.crp.high.do':
    'See a doctor today, even without a fever, so that the source of the inflammation is found. ' +
    'Say what hurts, since when you have been ill and whether you had an operation or a wound.',
  'urgent.crp.high.call':
    'With fast breathing, confusion or slurred speech, pale, blue or blotchy skin, or a rash that ' +
    'does not fade when you press it. These can be signs of sepsis.',

  'urgent.alt.high.why':
    'The value is about 15 times the usual limit or more: many liver cells are being damaged right ' +
    'now. Viral hepatitis, medicines, above all too much paracetamol, and poor blood flow to the ' +
    'liver are typical causes.',
  'urgent.alt.high.do':
    'Contact a doctor today and ask about tests for bilirubin, blood clotting (INR) and hepatitis. ' +
    'Do not drink alcohol or take paracetamol until then. List all medicines, herbs and supplements ' +
    'of the last weeks, and say if you have eaten wild mushrooms.',
  'urgent.alt.high.call':
    'If the skin or eyes turn yellow, or with confusion, unusual sleepiness or bleeding. Also if ' +
    'you took more paracetamol than the leaflet allows, even if you feel well.',

  'urgent.ast.high.why':
    'The value is about 15 times the usual limit or more: many cells are being damaged right now, ' +
    'most often in the liver. Viral hepatitis, medicines, above all too much paracetamol, and poor ' +
    'blood flow to the liver are typical causes. Damage to muscles or the heart raises AST too.',
  'urgent.ast.high.do':
    'Contact a doctor today and ask about tests for ALT, bilirubin and blood clotting (INR). Do not ' +
    'drink alcohol or take paracetamol until then. List all medicines, herbs and supplements of the ' +
    'last weeks, and mention an injury, very hard training or wild mushrooms.',
  'urgent.ast.high.call':
    'With chest pain, if the skin or eyes turn yellow, or with confusion, unusual sleepiness or ' +
    'bleeding. Also if you took more paracetamol than the leaflet allows, even if you feel well.',

  'urgent.creatinine.high.why':
    'The kidneys clean the blood much worse than they should. This can be sudden, from an ' +
    'infection, loss of fluid, some medicines or blocked urine, or the result of a long kidney ' +
    'disease. Potassium can then rise to a level that is dangerous for the heart.',
  'urgent.creatinine.high.do':
    'Contact a doctor today, even if nothing hurts. Ask to check potassium and urine, and take ' +
    'earlier creatinine results with you: they show whether the change is new. Do not take ' +
    'ibuprofen or similar painkillers. If you take blood pressure or water tablets, ask today ' +
    'whether to go on taking them.',
  'urgent.creatinine.high.call':
    'If you pass almost no urine, or with shortness of breath, confusion, strong muscle weakness or ' +
    'an uneven heartbeat.',

  'urgent.urea.high.why':
    'So much waste stays in the blood when the kidneys work much worse or the body has lost a lot ' +
    'of fluid. Bleeding in the stomach raises urea as well.',
  'urgent.urea.high.do':
    'Contact a doctor today and ask to check creatinine and potassium. Say if you have had ' +
    'vomiting, diarrhoea or black stools, or if you pass less urine than usual. Do not take ' +
    'ibuprofen or similar painkillers.',
  'urgent.urea.high.call':
    'If you vomit blood or pass almost no urine, with black stools, shortness of breath or ' +
    'confusion.',

  'urgent.potassium.low.why':
    'Potassium this low can disturb the heart rhythm and weaken the muscles. Vomiting, diarrhoea, ' +
    'water tablets and laxatives taken for a long time are common causes.',
  'urgent.potassium.low.do':
    'Contact a doctor today: you need a repeat test and an ECG (a recording of the heart). At this ' +
    'level potassium is often given through a drip, so bananas or supplements are no replacement. ' +
    'If you take water tablets, ask today whether to go on taking them.',
  'urgent.potassium.low.call':
    'With an uneven or very fast heartbeat, fainting, strong muscle weakness or if you cannot move ' +
    'an arm or a leg.',

  'urgent.potassium.high.why':
    'So much potassium can disturb the heart rhythm and even stop the heart. Kidney disease, some ' +
    'blood pressure medicines and potassium supplements raise it. The value can be falsely high if ' +
    'the sample was damaged, but only a quick repeat test shows this.',
  'urgent.potassium.high.do':
    'Go to a hospital today, even if you feel well: you need an ECG (a recording of the heart) and ' +
    'a repeat test without delay. Take a list of your medicines with you and do not take potassium ' +
    'supplements. If you take blood pressure tablets, ask there whether to go on taking them.',
  'urgent.potassium.high.call':
    'With an uneven heartbeat, fainting, chest pain, strong muscle weakness or if you cannot move an arm ' +
    'or a leg.',

  'urgent.sodium.low.why':
    'Sodium this low lets water move into the cells, and the brain suffers first: confusion, ' +
    'seizures and loss of consciousness are possible. Water tablets, some medicines for ' +
    'depression or epilepsy, vomiting, diarrhoea, drinking far too much water and diseases of the ' +
    'heart, liver or hormones can cause it.',
  'urgent.sodium.low.do':
    'Contact a doctor today, even if you feel well: the test has to be repeated and the cause ' +
    'found. Do not try to correct it yourself with salt or a lot of water: sodium must rise ' +
    'slowly and under control. Take a list of your medicines with you. If you take water tablets ' +
    'or medicines for depression or epilepsy, ask today whether to go on taking them.',
  'urgent.sodium.low.call':
    'With confusion, unusual sleepiness, a seizure, repeated vomiting or fainting.',

  'urgent.sodium.high.why':
    'Sodium this high most often means that the body has lost a lot of water: from vomiting, ' +
    'diarrhoea, strong sweating, water tablets or drinking too little. It can harm the brain.',
  'urgent.sodium.high.do':
    'Contact a doctor today. Sodium has to come down slowly and under control, often with a drip, ' +
    'so do not try to bring it down quickly by drinking a lot at once. Say if you have had ' +
    'vomiting or diarrhoea, if you pass a lot of urine, and which medicines you take.',
  'urgent.sodium.high.call':
    'With confusion, unusual sleepiness, muscle twitching or a seizure, or if the person cannot ' +
    'drink.',

  'urgent.calcium.low.why':
    'Calcium this low can cause cramps and seizures and disturb the heart rhythm. Too little ' +
    'vitamin D or magnesium, kidney disease, an operation on the thyroid gland and some medicines ' +
    'can be behind it. With low albumin the value can look lower than it is, but this has to be ' +
    'checked at once.',
  'urgent.calcium.low.do':
    'Contact a doctor today and ask to repeat calcium with a correction for albumin, to check ' +
    'magnesium, the kidneys and parathyroid hormone, and to record an ECG. Say if you had an ' +
    'operation on the thyroid gland or take medicines for osteoporosis. Do not rely on calcium ' +
    'tablets alone.',
  'urgent.calcium.low.call':
    'With a seizure, painful cramps of the hands or feet that do not pass, trouble breathing, an ' +
    'uneven heartbeat or fainting.',

  'urgent.calcium.high.why':
    'Calcium this high can lead to loss of water, confusion and a disturbed heart rhythm. Most ' +
    'often the parathyroid glands or a tumour are behind it, less often medicines or too much ' +
    'vitamin D.',
  'urgent.calcium.high.do':
    'Contact a doctor today, even if you feel well: the cause has to be found quickly, and ' +
    'calcium often has to be lowered in hospital. Ask to repeat it with a correction for albumin ' +
    'and to check parathyroid hormone and the kidneys. Do not take calcium, vitamin D or vitamin ' +
    'A on your own. If a doctor prescribed them, or if you take water tablets or lithium, ask ' +
    'today whether to go on taking them.',
  'urgent.calcium.high.call':
    'With confusion, unusual sleepiness, an uneven heartbeat, fainting, or vomiting that does not ' +
    'let you drink.',

  'urgent.neutrophils.low.why':
    'Neutrophils are the cells that stop bacteria. With so few of them the body has almost no ' +
    'protection, and an infection can become dangerous within hours. A virus, some medicines, ' +
    'diseases of the immune system and of the bone marrow can cause it.',
  'urgent.neutrophils.low.do':
    'Contact a doctor today, even if you feel well, and ask how soon to repeat the blood count. ' +
    'Name all your medicines, above all those for the thyroid gland, epilepsy, mental illness, ' +
    'joints or cancer, and ask today whether to go on taking them. Measure your temperature, wash ' +
    'your hands often and stay away from people who are ill.',
  'urgent.neutrophils.low.call':
    'With a temperature of 38 °C or higher, chills, fast breathing or confusion. Do not wait ' +
    'until morning and say at once that you have very few neutrophils.',
} as const
