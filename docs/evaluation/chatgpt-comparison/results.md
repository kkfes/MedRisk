# MedRisk against ChatGPT: results

25 December 2026 · ChatGPT app with GPT-6 Luna · 24 invented patients · rules: [README](README.md) · numbers: `python score.py`

**ChatGPT explains better. MedRisk does not replace it as an explanation of laboratory values.**
On the status of the values both are perfect. On urgency the difference is within chance.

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

## What MedRisk misses

| Patients | Gap |
|---|---|
| T1, T2, U2, P10 | It takes in no complaint and no pregnancy, and the lab page ignores a known diabetes. |
| T3 | The lab page does not ask whether the blood was taken on an empty stomach. |
| P8 | It does not calculate the filtration rate, so 94 µmol/L at the age of 73 is "all normal". |
| U1, U2, U4, U6 | An urgent value gets one general sentence in place of its own advice. |
| N3, P3 | It explains every value alone and does not put them together. |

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
