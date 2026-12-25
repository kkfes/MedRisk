/** The texts that tell a real change of a lab value from normal fluctuation (FR-22). */
export const variation = {
  'variation.real': 'Probably a real change.',
  'variation.real_text':
    'The difference is larger than the usual fluctuation of this test. It does not show the ' +
    'cause: ask your doctor what it means for you.',
  'variation.chance': 'This difference may be chance.',
  'variation.chance_text': 'Results of a healthy person also differ this much from test to test.',
  'variation.drift': 'A slow change is adding up.',
  'variation.drift_text':
    'The last step is small, but since your first result ({date}) the change is larger than the ' +
    'usual fluctuation. Show all the values to your doctor.',
  'variation.still_outside':
    'This is only about the difference. The value itself is outside the range, so it still ' +
    'needs attention.',
  'variation.not_judged': 'This is only about the difference, not about whether the value is normal.',
  'variation.numbers_up': 'Rise: {percent} %. Usual fluctuation: up to {limit} %.',
  'variation.numbers_down': 'Fall: {percent} %. Usual fluctuation: up to {limit} %.',
  'variation.no_data':
    'MedRisk has no published data on how much this test usually fluctuates, so it does not say ' +
    'whether the change is real.',
  'variation.method_title': 'How MedRisk tells a real change from chance',
  'variation.method_text':
    'Lab values fluctuate even when nothing changes in the body. Studies measured how much, by ' +
    'testing the same healthy people many times. From this MedRisk calculates the reference ' +
    'change value: the largest difference that chance explains in 95 of 100 cases. So if nothing ' +
    'changed, about 5 of 100 comparisons still look like a real change.',
  'variation.method_error':
    'The error of the measurement counts too. Reports do not state it, so MedRisk assumes half of ' +
    'the natural fluctuation, but at least 2 %. The 2 % is our own assumption.',
  'variation.method_limits':
    'The data come from healthy adults. With an illness, in pregnancy, after a new medicine, or when ' +
    'the two tests were made in different laboratories or not under the same conditions, values can ' +
    'differ more. No physician has reviewed these texts yet.',
  'variation.source_eflm': 'EFLM Biological Variation Database, the European database of these studies',
  'variation.source_table': 'The values used here: table of Bio-Rad from the EFLM database, December 2026',
  'variation.source_error': 'Measurement error and reference change value: Ricós et al., 2015',
  'variation.source_iron':
    'Example of the same calculation for rises and falls: serum iron, European study EuBIVAS',
}
