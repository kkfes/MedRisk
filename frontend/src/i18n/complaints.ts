/**
 * The complaints (FR-26), in the words a person would use. No text names a diagnosis or a
 * medicine. "Not recognised" never means that a complaint is harmless.
 */
export const complaints = {
  'complaints.title': 'Does anything bother you now?',
  'complaints.question': 'Pain, shortness of breath, weakness or anything else, today or in the last few days',
  'complaints.yes': 'Yes',
  'complaints.no': 'No',
  'complaints.why':
    'Neither lab results nor risk estimates show how you feel. Some symptoms need help at once, even when every value is normal.',
  'complaints.mark': 'Mark what you have',
  'complaints.text_label': 'Or describe it in your own words',
  'complaints.text_hint': 'For example: since the morning it presses in my chest when I walk.',
  'complaints.found':
    'We marked this by your words: {list}. If you do not have it, take the mark away.',
  'complaints.privacy': 'What you mark and write here is neither sent nor saved.',

  'complaints.chest_pain': 'Chest pain or pressure, also spreading to the arm, neck, jaw or back',
  'complaints.breathing': 'Hard to breathe, not enough air',
  'complaints.stroke':
    'Sudden weakness or numbness on one side, a drooping face, trouble speaking or seeing',
  'complaints.fainting': 'Fainting, a seizure or sudden confusion',
  'complaints.bleeding': 'Heavy bleeding, blood when you vomit or cough',
  'complaints.headache': 'A sudden very bad headache, or a headache with high fever and a stiff neck',
  'complaints.severe_pain': 'Severe pain in the belly or anywhere else',
  'complaints.allergy': 'Swelling of the face, lips, tongue or throat',
  'complaints.high_sugar': 'Strong thirst together with vomiting, drowsiness or a fruity smell of the breath',
  'complaints.self_harm': 'Thoughts of harming yourself or not wanting to live',
  'complaints.leg': 'One leg is swollen and hurts',
  'complaints.jaundice': 'Yellow skin or yellow whites of the eyes',
  'complaints.blood_urine': 'Blood in the urine',

  'complaints.call_title': 'Call an ambulance now',
  'complaints.call_text':
    'It can be dangerous to life, even if your lab results and estimates are good. Do not drive yourself.',
  'complaints.call_button': 'Call 103',
  'complaints.call_abroad': '103 is the number in Kazakhstan. In another country call the local emergency number.',
  'complaints.call_passed':
    'If it was within the last 24 hours and has passed, call all the same. If it was earlier, contact a doctor today.',
  'complaints.self_harm_title': 'You do not have to stay alone with this',
  'complaints.self_harm_text':
    'If you may harm yourself now, call 103. Tell somebody close to you and ask them to stay with you. The line 111 gives psychological support at any hour.',
  'complaints.self_harm_button': 'Call 111',
  'complaints.today_title': 'Contact a doctor today',
  'complaints.today_text':
    'Do not wait for a routine visit, even if your lab results and estimates are good. With chest pain or shortness of breath call 103.',
  'complaints.unknown_title': 'MedRisk cannot judge your complaint',
  'complaints.unknown_text':
    'This does not mean that it is harmless, and normal values do not rule out a disease. If it is strong, started suddenly or is getting worse, contact a doctor today. If you feel very unwell, call 103. Otherwise tell a family doctor about it in the coming days.',
  'complaints.unknown_rest':
    'MedRisk recognises only some symptoms. Tell the doctor everything that bothers you.',

  'complaints.verdict_call': 'Your symptoms are more important than these values',
  'complaints.verdict_unknown': 'These values do not explain how you feel',
  'complaints.verdict_call_text': 'Do not wait because of the lab results: call 103.',
  'complaints.verdict_self_harm_text': 'Please take care of yourself first: 103 or 111, at any hour.',
  'complaints.verdict_today_text': 'Contact a doctor today, whatever the lab results show.',
  'complaints.verdict_unknown_text': 'Show them to a doctor together with your complaint.',
  'complaints.verdict_none_text':
    'Lab results do not show how you feel. If something bothers you, answer the question above.',
  'complaints.estimates_text':
    'The estimates do not take your complaints into account. Follow the advice about them first.',
  'complaints.advice_title': 'Tell a doctor about your complaint',
  'complaints.not_in_letter': 'The letter does not contain your complaints.',
} as const
