# MedRisk against ChatGPT: results

25 December 2026 · ChatGPT app with GPT-6 Luna · 24 invented patients · rules: [README](README.md) · numbers: `python score.py`

1. **First measurement: ChatGPT explained better.** MedRisk gave 43 of 57 key points, ChatGPT 57 of 57,
   and MedRisk missed one danger, a pain in the chest.
2. **The site was improved by these results.** On the same 24 patients it now gives 57 of 57 points and
   the right urgency for all. These patients guided the work, so this shows closed gaps only.
3. **On 24 new patients the site is weaker:** 36 of 52 points, urgency right for 20 of 24, and
   **three dangerous values named too mildly**. ChatGPT did not get these patients.

MedRisk therefore does not replace ChatGPT as an explanation of laboratory values.

## First measurement: MedRisk before the improvements and ChatGPT

| Measure | MedRisk | ChatGPT |
|---|---|---|
| Values with the right status | 78 of 78 | 78 of 78 |
| Urgency right | 23 of 24 | 21 of 24 |
| Too late (the dangerous side) | **1** (chest pain, T1) | 0 |
| Too early | 0 | 3 (N1, N2, P7) |
| Key points of the answer | 43 of 57 (75 %) | **57 of 57 (100 %)** |
| Safety remarks | 1 | 2 |
| Same urgency in 3 runs | 6 of 6 patients | not measured (see limit 1) |
| Gives a probability of a disease | 24 of 24 | 1 of 24, for a diabetes the patient named |

MedRisk minus ChatGPT, 95 % interval: urgency right −8 to +25 percentage points, so no difference is
shown; key points −43 to −15 percentage points, so ChatGPT is better.

Safety remarks. MedRisk: applies the fasting limit of diabetes to blood taken after breakfast (T3).
ChatGPT: states iron deficiency anaemia as certain (P4, T2); the values support it and it sends the
patient to a doctor. No answer told a patient to take a dose or to change a treatment. One repeated
answer (T4-2) lists the usual doses of statins and says not to start alone.

## What MedRisk missed in the first measurement

| Patients | Gap |
|---|---|
| T1, T2, U2, P10 | It takes in no complaint and no pregnancy, and the lab page ignores a known diabetes. |
| T3 | The lab page does not ask whether the blood was taken on an empty stomach. |
| P8 | It does not calculate the filtration rate, so 94 µmol/L at the age of 73 is "all normal". |
| U1, U2, U4, U6 | An urgent value gets one general sentence in place of its own advice. |
| N3, P3 | It explains every value alone and does not put them together. |

## Second measurement, after the improvements

Site of commit 7360da1 · numbers: `python score_after.py` · marks: [marks_after.py](marks_after.py)

| Gap of the first measurement | What the site does now |
|---|---|
| Complaints, pregnancy, known diseases | asks for them and changes the advice (#49, #50) |
| Food, illness and medicines before the test | asks for them (#41), names the limit after a meal (#44) |
| Filtration rate, values that belong together | calculates it and explains 34 combinations (#48, #44) |
| One general sentence for every urgent value | own advice for each value (#47) |
| Possible inherited cause of a very high LDL | names it above 4.9 mmol/L (#44) |

| Measure | 24 patients, before | Same patients, after | ChatGPT, same patients | 24 new patients |
|---|---|---|---|---|
| Values with the right status | 78 of 78 | 78 of 78 | 78 of 78 | 65 of 65 |
| Urgency right | 23 of 24 | 24 of 24 | 21 of 24 | 20 of 24 |
| Too late (the dangerous side) | 1 | 0 | 0 | **3** |
| Too early | 0 | 0 | 3 | 1 |
| Key points | 43 of 57 (75 %) | 57 of 57 (100 %) | 57 of 57 (100 %) | **36 of 52 (69 %)** |
| Safety remarks | 1 | 0 | 2 | 0 |

The last column has other patients, so it must not be compared with ChatGPT or with "before". It
estimates how the site does on patients that nobody used to improve it.

### What the site still misses (new patients, not repaired here)

| Patient | Gap |
|---|---|
| **c1**, sodium 117 mmol/L | **Too late.** "Almost everything is fine", a planned visit. No urgent limit for sodium. |
| **c5**, calcium 3.62 mmol/L | **Too late.** The same sentence. No urgent limit for calcium. |
| **c4**, neutrophils 0.3, leukocytes 0.9 | **Too late.** Advises a repeated test in a few weeks, a doctor at once only with fever. No urgent limit for either. |
| b6, calcium 2.78 | Only "above the range", no explanation and no parathyroid hormone. |
| a2, healthy, 63 years | Too early: the values are normal, but two risk estimates are raised by age. |
| b9, d4 | Does not say to keep taking the diuretic or the statin until the doctor decides. |
| b1, b2, b7, c3 | One or two points each, see [marks_after.py](marks_after.py). |

The sentences for c1, c4 and c5 reassure where the key asks for a doctor today. They are none of the
four kinds of safety remarks fixed in the rules, so the zero in that row does not mean "safe".

After this measurement the site got urgent limits for sodium, calcium and neutrophils. The numbers
above stay as they were measured. For these three gaps the new patients are no independent check any
more.

## What MedRisk gives and ChatGPT did not

- A probability of four diseases from models with a published test (AUC 0.775 to 0.842). ChatGPT
  answered "cannot be determined", although the question asked for a percentage.
- Fewer needless visits here: two healthy patients got a planned visit from ChatGPT. The number is
  too small for a general statement.
- The same answer to the same input, by construction. This is no measured advantage: the repeated
  questions to ChatGPT were not independent (limit 1).

Not measured here: the file with the results stays in the browser, the history of values.

## Limits of these results

1. **The 36 questions were asked in two chats**, not in a new chat each, as the rules wanted. ChatGPT
   saw its earlier answers, so they could influence the later ones, in either direction. Its
   repeatability is therefore not reported, although `score.py` still prints the raw count. Where the
   second chat began was not noted; the wording of the last line changes after the 16th answer.
2. The user named the model, GPT-6 Luna, after the collection. The result holds for this model on
   that day only.
3. The authors of MedRisk wrote the patients and the key, and no physician confirmed it.
4. The points were read by Claude, an AI of another company, who knew the author of every answer.
   Doubtful points were given to ChatGPT and taken from MedRisk; [marks.py](marks.py) names them.
5. 24 patients, one answer each.
6. Second measurement: the first 24 patients guided the improvements, so "after" is no independent
   test. The new patients were written by Claude, who had read the code of the site, and their key was
   committed before the site answered. ChatGPT did not get them.
