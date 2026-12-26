# MedRisk — web application (frontend)

React + TypeScript + Vite application of MedRisk. It is the working version of
the static prototype in `/prototype` (DIP-8) and uses the design system of
`/frontend/src/styles` (DIP-19).

| Task | What it adds |
|---|---|
| DIP-35 | The scaffold: build configuration, the typed API client, the mock adapter, the application shell with landmarks, navigation and the i18n table. |
| DIP-36 | The questionnaire: its questions, validation and progress; later the new look, one question per screen and the Russian and Kazakh languages. |
| DIP-37 | The risk report: every risk, the categories, the factor list and the disclaimer. |
| DIP-38 | The history, the charts and the comparison of the account page. |
| DIP-31 | The accounts: registration, sign-in, session and account deletion; the new start page, the questionnaire in three steps and the phone layout. |

## Requirements

- Node.js ≥ 20.19 (tested with Node 24.12) and npm ≥ 10.

## Getting started

```bash
cd frontend
npm install
cp .env.example .env.local     # optional, the defaults are enough for a first start
npm run dev                    # http://localhost:5173
```

The application starts in **mock mode** (called "demo mode" in the interface): the
risk values are fixed examples and no backend is needed. A notice under the header
says so on every page, so that example data can never be mistaken for a real
estimate. The accounts and the history of the demo work, but they are stored in the
`localStorage` of the browser only (the password as a salted PBKDF2 hash).

To use the real backend (FastAPI, task DIP-18) set in `.env.local`:

```
VITE_API_MODE=live
VITE_API_BASE_URL=http://127.0.0.1:8000
```

With an **empty** `VITE_API_BASE_URL` the application calls `/api` on its own origin.
The dev server forwards those requests to `http://127.0.0.1:8000`; behind nginx the
same build works without CORS.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts the development server. |
| `npm run dev:lab` | Starts the page of the test laboratory (FR-31), see `src/README.md`. |
| `npm run build` | Type-checks the project (`tsc -b`) and builds the production bundle in `dist/`. |
| `npm run preview` | Serves the built bundle. |
| `npm run typecheck` | Type-check only. |
| `npm run lint` | ESLint (flat configuration, `eslint.config.js`). |
| `npm test` | Runs the test suite once (Vitest + Testing Library). |
| `npm run test:watch` | Runs the tests in watch mode. |
| `npm run organs` | Builds the organs of the start page again. |
| `npm run api:types -- <openapi.json> -o src/api/schema.d.ts` | Generates the TypeScript types from the OpenAPI document, as soon as it is committed (DIP-18). |

## Accounts and the session (FR-05)

| Route | Who can open it |
|---|---|
| `/`, `/assessment`, `/labs`, `/report/:id`, `/login`, `/register` | everybody |
| `/app` | everybody; the reminder needs a sign-in |
| `/reminder` | where a notification leads: the questionnaire, after the sign-in |
| `/history`, `/history/labs`, `/account` | signed-in users; others are sent to `/login` and back afterwards |
| `/admin` | administrators (FR-08); in demo mode the account `admin@example.com` |

- `src/auth/sessionStore.ts` keeps the access token in `sessionStorage`: it survives
  a reload, but not the end of the tab. There is no refresh token; the token lives
  30 minutes (NFR-03).
- When the API answers 401 to a request with a token, the session ends and the shell
  says why. The answers of an unfinished questionnaire stay in memory, so the user can
  sign in again and send them.
- The result of a **guest** is not stored by the service. The report receives it with
  the navigation, and the browser keeps it for this tab only.
- The account is deleted on `/account`, with all its records (NFR-04).

## The app on the phone (FR-17)

| File | What it does |
|---|---|
| `public/manifest.webmanifest` | The name, the colours and the icons of the installed app. |
| `public/icon.svg` | The source of all icons. The PNG files are the same drawing: 192 and 512 px, one with a margin for Android (`maskable`), a full square for iOS (`apple-touch-icon`) and a white one for the status bar (`badge`). |
| `public/sw.js` | The service worker: shows the notifications and a page without a connection. It does not store the site or any data. |
| `src/device/` | The installation offer of the browser and the subscription of the device. |

Notifications need the live mode and an https address or `localhost`.

## The start page

The first part of the start page is one scene (`src/scene`). 8000 cells form the heart, fly apart,
and form the heart, a glucose molecule, the kidneys and the liver one after the other. At the end
they lie down as the circles of the report. The reader moves through it by scrolling.

| File | What it does |
|---|---|
| `scripts/build-organs.ts` | Describes every organ with formulas (signed distance functions) and spreads the cells over its surface. No 3D model of somebody else is used. `npm run organs` writes `src/assets/organs/*.bin`; run it only after a change of a shape. |
| `src/scene/cells.ts` | The format of a cell, the cloud around the text and the circles of the report. |
| `src/scene/renderer.ts` | Draws all cells with one call of WebGL 2, without a library. |
| `src/scene/director.ts` | Decides which shape is shown. The page marks a place with `data-cells="cvd"`; the cells follow that box, so the layout is plain CSS (`src/styles/home.css`). |
| `src/scene/timeline.ts` | The scroll position as "shape 2 and 40 % of the way to shape 3". |

Still pictures of the organs (`src/assets/organs/*.webp`) take the place of the cells when animations are
switched off in the system, when the reader presses "Stop the animation", without WebGL 2 or a
graphics card, and when the device stays slow at the lowest sharpness. The pictures are taken from
the scene, so a changed shape needs a new picture. The numbers of the report are always text of the page.

## The questionnaire

The questions of FR-01 (15 screens, 16 for women) are defined as data in `src/questionnaire/questions.ts`:
the question, the hint, the range and whether the question is required.
The form (`src/pages/QuestionnairePage.tsx`) and the validation
(`src/questionnaire/validation.ts`) both read that list, so a question cannot
appear in the form without its rule.

| Group | Questions | Rule |
|---|---|---|
| Required (10, 11 for women) | age, sex, height, weight, smoking, physical activity, diagnosed hypertension, diagnosed diabetes, diabetes in a pregnancy (women only), diabetes in the family, early heart disease in the family | a value is required |
| Optional (8) | systolic blood pressure and resting pulse on one screen, total cholesterol, HDL cholesterol, fasting glucose, and ALT, GGT and triglycerides on one screen | may stay empty |

The ranges are the ones of the prototype (DIP-8): age 18–90 years, height
120–230 cm, weight 30–250 kg (step 0.5), systolic blood pressure 80–250 mmHg,
total cholesterol 2–15 mmol/L, HDL cholesterol 0.5–4 mmol/L, fasting glucose
2–30 mmol/L. Added later: pulse 30–220 beats/min, ALT and GGT 1–20,000 U/L, triglycerides
0.1–60 mmol/L.

For a signed-in person `src/questionnaire/prefill.ts` fills in the age from the saved date of birth, and
sex and height from the last assessment of somebody of that age (FR-18). The form then opens on the first
question without an answer.

Behaviour of the form:

- every field has a real `<label>`; the error message is linked to the field
  with `aria-describedby`, and the field is marked with `aria-invalid`;
- the form asks one question per screen (`STEPS` in `questions.ts`). A question is checked when
  the user leaves it, and after a failed check the focus moves to the field;
- a click on an answer opens the next question; with the keyboard "Continue" does it;
- an optional measurement can be skipped;
- the progress bar and the text next to it say "Question 5 of 12";
- the answers are sent to the API adapter; the button is disabled while the
  request is running (`aria-busy` on the form).

## The lab results

`/labs` reads a PDF from a laboratory or photos of the report (FR-14). The file is read in the browser and never
sent. A signed-in user can save the values with the date of the sample; `/history/labs` then shows
how every test changed. Without a press on "Save" nothing leaves the browser.

| File | What it does |
|---|---|
| `src/labs/readPdf.ts` | The text lines of the PDF, with pdf.js. A scan has no text: its pages are drawn and read like photos. |
| `src/labs/readReport.ts` | Takes the chosen files, up to 5, and gives the lines of all pages. |
| `src/labs/photo/` | Recognises the text of a photo, see below. |
| `src/labs/parse.ts` | Finds the test, the value, the unit and the printed range in a line. What is not clear is reported as unread, never guessed. A test without its own rules is shown with the name and the range of the report, and without an explanation. |
| `src/labs/tests.ts` | The 29 tests with their units, general ranges, urgent limits and sources. |
| `src/labs/reference.ts` | 34 more tests with a general range and its source, but without an explanation. Used when the report prints no range and in the list of tests to type in. A test is recognised by name and unit; the file says which tests are left out and why. |
| `src/labs/person.ts` | Sex and date of birth of the signed-in person: some ranges depend on the sex, the one of ESR also on the age. |
| `src/labs/interpret.ts` | Compares a value with its range. The printed range wins over the general one. |
| `src/labs/conditions.ts` | What food, an infection and medicines may have done to a result (FR-23), one rule with a source for each. A rule applies only to the results it can explain, and never to an urgent one. |
| `src/labs/takenOn.ts` | Finds the date of the sample. A date that can be read in two ways, or two different dates, leave the field empty. |
| `src/labs/history.ts` | Puts the values of a test from several reports into one unit and compares the last two. The range of the report decides, not the direction of the change. A test of `reference.ts` keeps its series under another name, unknown tests are matched by name and unit; "<0.25" is listed but not compared. |
| `src/labs/variation.ts` | Tells a real change from normal fluctuation, see below. |
| `src/i18n/labs.ts`, `labs.ru.ts` | What a test shows, what a value may mean and what to do, in plain words. No text names a medicine to take. No physician has reviewed the texts yet. |
| `src/i18n/urgent.ts`, `urgent.ru.ts`, `urgent.kk.ts` | The own text of each urgent value (FR-27): why it should not wait, what to do today, when to call an ambulance. It replaces the usual text. Sodium, total calcium and neutrophils have their limits in `reference.ts`. A new urgent limit needs a text here and sources in `URGENT_SOURCES`; a test fails without them. |
| `src/sources.ts` | The sources under every explanation and recommendation (FR-24), Kazakhstan protocols first. Their names are in `src/i18n/sources*.ts`. After a change of a text, check that its sources still support it. |

### The brief result (FR-30)

After an upload the page starts with `src/components/LabSummary.tsx`: the verdict, how soon to see a
doctor, the values outside their range (at most six, the others are counted), what several values say
together and what may distort them. Everything links to the explanation further down, which stays as it
was. An urgent value and an urgent complaint are always in it.

`src/labs/pace.ts` holds how soon each value should be seen. It adds no medical rule, it repeats what the
advice of the cards says ("today", "today or tomorrow", "in the coming days"). **After a change of such an
advice, change `pace.ts` too.** `src/test/brief.test.tsx` compares the texts of the combinations and of a
pregnancy with it; the few rules for single values it can only check at their limits.

### Signs of a chronic disease

With two or more saved reports `/history/labs` starts with "What the comparison of your results shows"
(FR-20, `src/labs/signs.ts`, `src/components/LabSigns.tsx`, texts in `src/i18n/signs*.ts`). It looks for
changes that one report cannot show, names the values they rest on, says what they may mean and which
doctor to see, and links the source. It is a reason to see a doctor and never a diagnosis.

| Sign | Rule | Source |
|---|---|---|
| Kidneys filter slowly | eGFR below 60 in every report of the last 3 months or longer | KDIGO 2024; protocol No. 195 (2023) of the Ministry of Health of Kazakhstan |
| Kidneys filter slower than before | eGFR fell by more than 20 % since the report before and is now below 90 | KDIGO 2024, practice point 2.1.3 |
| Check the kidneys again | eGFR below 60, but not yet for 3 months | KDIGO 2024, practice point 1.1.3.2 |
| Diabetes range | two or more results: HbA1c from 6.5 %, glucose from 7.0 mmol/L | ADA 2026; protocol No. 158 (2022) of the Ministry of Health of Kazakhstan |
| Prediabetes range | two or more results: HbA1c from 5.7 %, glucose from 5.6 mmol/L | ADA 2026 |
| Very high LDL cholesterol | two or more results from 4.9 mmol/L | AHA/ACC 2018; NICE CG71 (two measurements) |
| TSH high | above the range for 3 months or longer | NICE NG145 |
| TSH very low | below 0.1 mIU/L for 3 months or longer | NICE NG145 |
| Liver enzymes | ALT or AST above the range in two or more reports | British Society of Gastroenterology 2018 |
| Low haemoglobin | below the range in two or more reports | British Society of Gastroenterology 2021 |

What is our choice and not the wording of a guideline:

- Only the newest results without a break count. A value that is normal again ends the sign.
- Two results are asked for also where the guideline acts on one (liver, haemoglobin, LDL, prediabetes),
  because the page of a single report already explains one value.
- "Below 90" in the second rule: a fall within the normal range is not shown.
- The Kazakh protocol for diabetes starts raised fasting glucose at 6.1 mmol/L, ADA at 5.6. The site
  uses 5.6 here as in the rest of its texts.
- The eGFR that the laboratory printed wins. Without it the site calculates it from creatinine, sex and
  the date of birth of the account (CKD-EPI 2021). A printed and a calculated rate are not compared for
  the fall of 20 %, because the formulas can differ.
- Glucose measured after a meal (FR-23) counts only from 11.1 mmol/L, because the other limits are for an
  empty stomach.
- Reports with two different sexes are not compared. Two reports of one day count once.

The rules are for adults who are not pregnant. No physician has reviewed the rules and texts yet, and
they were tried on made-up reports only. Everything is calculated in the browser.

The page of one report starts with an overall verdict and a ring with the number of normal values. Every value
outside its range gets a card with a bar that shows where it lies (`src/components/RangeBar.tsx`).

Total and HDL cholesterol, triglycerides, glucose, ALT and GGT can be taken over into the questionnaire. Glucose stays out
when the person had eaten before the test.

### What several values say together (FR-28)

`/labs` explains every value alone and then, in "What your values say together", what values of the same
report mean in combination (`src/labs/links.ts`, `src/components/LabLinks.tsx`, texts in
`src/i18n/links*.ts`). The block needs one report; the comparison of reports is the section above. It says
what a combination looks like and never that somebody has a disease. "High" and "low" mean outside the
range of the report, or outside the general one when the report prints none.

| Topic | Combinations | Sources |
|---|---|---|
| Blood | two or more of haemoglobin, white cells and platelets low; low haemoglobin with low ferritin, with small cells and no ferritin, with raised CRP and ferritin that is not low; low ferritin with normal haemoglobin; small cells with ferritin that is not low, with low and with normal haemoglobin; large cells with low haemoglobin or vitamin B12 | protocol of Kazakhstan on iron deficiency anaemia (2017), BSG 2021, AAFP 2009, a review and Leicester 2026 for several kinds of cells |
| Kidneys | high creatinine or eGFR below 60 with high potassium, low haemoglobin or high urea; normal creatinine with eGFR below 60; high urea with normal creatinine, with and without low haemoglobin | protocol of Kazakhstan on chronic kidney disease (2023), KDIGO 2024, AAFP 2023, Acute Care Testing, NHS |
| Liver | ALT or AST with bilirubin; ALP with GGT; ALT with triglycerides, glucose or HbA1c; ALP, AST or bilirubin alone; bilirubin with low haemoglobin | BSG 2018, AAFP 2024, protocol of Kazakhstan on fatty liver disease (2015), NHS |
| Sugar and fats | glucose and HbA1c both in the range of diabetes, or only one of them; HbA1c with low haemoglobin; two or more of high triglycerides, low HDL, high glucose | ADA 2026, protocol of Kazakhstan on type 2 diabetes (2022), MSD Manual |
| Thyroid | TSH with free T4 and free T3; high TSH with high cholesterol | protocols of Kazakhstan on hypothyroidism and thyrotoxicosis (2017), NICE NG145 |
| Inflammation | CRP with white cells; high ESR with normal CRP | AAFP 2015, StatPearls, Australian Prescriber 2015 |
| Calcium | high calcium with parathyroid hormone that is not low; low calcium with low albumin | NICE NG132, StatPearls |

The exact links are in `LINK_SOURCES`; every page was opened on 25 December 2026. Our choices:

- One card for the blood and one for the kidneys, the most telling combination, so that the page does not
  explain one low haemoglobin three times.
- The eGFR of the laboratory wins. Without it the page calculates it (CKD-EPI 2021) when sex and age are known.
- After a meal, triglycerides are left out and glucose counts only in the range of diabetes. With biotin
  the thyroid values are left out, because biotin imitates an overactive thyroid in the test.
- With low haemoglobin HbA1c is not used to speak of diabetes.
- One rule for a single value came from the comparison with ChatGPT: LDL above 4.9 mmol/L (Simon Broome
  criteria, NHS England) also gets a sentence on a possible inherited cause and on the relatives.
- When one value of a card is urgent, its advice is replaced by the request to contact a doctor today.
- Nothing is shown for a person under 18 when the age is known.

No physician has reviewed the rules and texts yet.

### Real change or chance (FR-22)

Every card of `/history/labs` says whether the last change is larger than the test fluctuates in one
healthy person. The limit is the reference change value with the log-normal formula, at 95 % in both
directions:

    sigma = sqrt(ln(1 + CVi² + CVa²)),  up = exp(1.96 · √2 · sigma) - 1,  down = 1 - exp(-1.96 · √2 · sigma)

- `CVi`, the within-subject biological variation, comes from the EFLM Biological Variation Database, read
  from the [table of Bio-Rad](https://www.bio-rad.com/sites/default/files/2025-02/biological-variation-Q-1680.pdf)
  (state of the database on 9 December 2026). 28 of the 29 tests have a value; the sedimentation rate has none.
- `CVa`, the error of the measurement, is not in a report. We assume half of `CVi`
  ([Ricós 2015](https://www.degruyterbrill.com/document/doi/10.1515/cclm-2014-1142/html)), but at least 2 %. The 2 % is
  our own choice.
- The formula was checked against the limits for serum iron of
  [EuBIVAS](https://www.degruyterbrill.com/document/doi/10.1515/cclm-2022-1091/html).

Limits: the data come from healthy adults; two laboratories can differ more than one laboratory; the
variation of iron is larger in women under 50 than the value used; with many tests in a report about one in
twenty looks changed by chance. If the last step is small but the change since the first report is not, the
card says so.

### How the test was taken (FR-23)

Below the verdict the page asks about food, an infection and medicines, but only about what can change one of
the entered tests. The answers add a reason with its source to the cards, and list normal values that may
look better than they are, for example ferritin during an infection. The two weeks in the question about an
infection are our choice: the sources give no common period. Effects without an opened source are left out,
also likely ones. No physician has reviewed the rules or the texts yet.

### A pregnancy and known diseases (FR-29)

After the verdict the page asks women up to 55 whether they were pregnant on the day of the test, and
everybody about diseases that matter for the entered tests. Diabetes and high blood pressure are filled in
from the risk questionnaire. The rules are in `src/labs/pregnancy.ts` and `src/labs/diseases.ts`, the
questions in `src/components/LabKnown.tsx`, the texts in `src/i18n/known*.ts`.

In a pregnancy the range of the report is not used, because a laboratory mostly prints the one for people who
are not pregnant:

| Test | In a pregnancy | Source |
| --- | --- | --- |
| Haemoglobin | from 110, 105, 110 g/L in the three trimesters | WHO 2024 |
| Glucose on an empty stomach | up to 5.0 mmol/L, from 5.1 possible gestational diabetes | Kazakhstan protocol No. 214 of 2024 |
| Creatinine | up to 77 µmol/L | systematic review, 2019 |
| ALT, AST, bilirubin | own upper limits for each trimester | review, 2022; the same table at York Hospitals |
| White blood cells | up to 15.0, from 5.7 (first trimester from 4.0) | 24,318 pregnant women, 2021 |
| Platelets | from 150, with a text of its own | review, 2015 |
| TSH | 0.1 to 4.0 mIU/L | American Thyroid Association 2017, as quoted in a review of 2020 |
| Ferritin | from 30 ng/mL | NHS Scotland |
| Potassium, CRP, iron, vitamin D, amylase, ionised calcium | the ordinary range | review, 2018 |
| Everything else | no verdict: "no reliable range for pregnancy" | |

A value without a verdict is still named when it lies outside the ordinary range, with the advice to show it.
Urgent limits always apply and keep their own advice (FR-27); for the liver, creatinine and platelets the warning
signs of pre-eclampsia are added. Our own choices: one limit for creatinine instead of three; the ordinary upper limit
for haemoglobin and platelets; the ages 12 to 55; no range for the weeks after a birth.

Several values together (FR-28): in a pregnancy no combination is shown, because their sources describe people
who are not pregnant and the formula for eGFR does not hold. With a known disease the combinations that would call
it new are left out (diabetes: glucose with HbA1c, the metabolic pattern; kidneys: creatinine with urea or a low
eGFR; thyroid: TSH with free T4 or T3); the card of each value then speaks about the known disease.

What is stored: the answer about the pregnancy goes into `conditions` of the saved report, because without it the
history would judge the values wrongly. It is saved only with "Save", is not taken over to the next report, and is
deleted with the report. The database holds it unencrypted, like the other health answers. The diseases named on
this page are not saved. Reports from a pregnancy take no part in the signs of a disease (FR-20) and in the
verdict on chance (FR-22), and their values do not go into the risk questionnaire: the models learned from adults
who were not pregnant.

No physician has reviewed the ranges, rules or texts yet, and no native speaker has read the Kazakh.

### Photos

Two small open models of PaddleOCR ([`src/labs/photo/models`](src/labs/photo/models/README.md)) run in a
web worker with ONNX Runtime: one finds the lines of text, the other reads them. The site loads them
(about 25 MB with the runtime) only when somebody chooses a photo. A page takes 10 to 15 seconds.

A wrong value is worse than a missing one, so every number is read twice from two cuts. If the two
differ, or if the decimal point, the unit and range, or the value itself seem lost, the person is
asked to type the value in. The page also shows the photo and asks to compare every value.

Checked on 24 December 2026 with 20 pages of example reports from Invitro, DNKOM and Quest and our own
made-up report. The pages were turned into photos by a script (tilt, perspective, shadow, blur, noise),
so **no photo of a real phone was tried yet**. Compared with the text of the PDF:

| Pictures | Values of known tests read correctly | Read wrongly |
| --- | --- | --- |
| 40 like a photo of 8 or 12 megapixels | 374 of 390 (96 %) | 0 |
| 20 like a picture compressed by a messenger (960 x 1280) | 154 of 195 (79 %) | 3 |

The other values were left for the person to type in. Tesseract was tried first and read only about
half of the values, mostly because of table lines and coloured cells.

`src/test/fixtures/lab-report.pdf` is a made-up report for the tests and the demonstration.

## The risk report

`src/pages/ReportPage.tsx` shows the result of one assessment (FR-03, FR-04):

- the **disclaimer** of the API response at the top of the screen (mandatory on
  every result screen, NFR-06);
- the **brief result** (FR-30, `src/components/ReportSummary.tsx`): what is urgent, every estimate in one
  line, the factor that raises each raised estimate most, and where to start (`src/risk/firstSteps.ts`:
  every value that a doctor should see, two changes, one test). There is no single
  number for all diseases, because the models give no basis for one;
- the block **“What you entered”** — the answers of the questionnaire, with the
  same labels as the form; an optional measurement that was not answered is
  shown as “not answered”;
- **every risk** (heart and vessels, diabetes, kidneys, liver): the numeric value
  in a ring that fills to the percentage, the category with its symbol **and** its text label, and the
  plain-language summary of the API. HbA1c, glucose and creatinine from the lab page stand above it
  (`src/components/LabEvidence.tsx`), because a measured value says more than the estimate. Below 40 years the
  kidneys get no percentage (`isWithheld` in `src/risk/format.ts`, the same rule as in the service);
- the **risk within ten years** (FR-32, `src/components/TenYearRisk.tsx`) after the card of the heart: the
  European scale SCORE2 for countries of high risk, calculated in the browser from the answers
  (`src/risk/score2.ts`). A number is shown for ages 40 to 69 without diabetes and with systolic pressure,
  total cholesterol and HDL; otherwise the block says what is missing. SCORE2-OP for 70 and more is left
  out: we could not reproduce the example for smokers in its paper. The questionnaire does not ask about
  an earlier heart attack or stroke, so the block says whom the number does not fit. The letters and
  the sheet for the doctor do not contain it;
- the **warnings** of the API, the answers the model did not use and the skipped
  measurements it replaced with a typical value;
- the **factor list**, one per risk when the API names the risk of a factor: every factor with its direction (a word and a symbol, never
  a colour alone) and its magnitude as a share of the largest contribution,
  sorted by the size of the contribution (FR-04);
- the **recommendations** (FR-16, `src/components/Recommendations.tsx`): what should not wait, what
  to change, which tests to ask about, which doctor to see, each with its sources. The service chooses
  them (`src/app/services/recommendations.py`), the texts are in `src/i18n/advice.ts` and
  `advice.ru.ts`. The demo mode shows a fixed list;
- the block **“What this tool cannot tell you”** — it does not diagnose and does not prescribe
  treatment or medicines.

The formatting rules live in `src/risk/format.ts` (symbols, badge classes,
percentages, the sorting), the list of the answers in `src/risk/describeInput.ts`.

## The complaints (FR-26)

The lab page and the report ask "Does anything bother you now?" (`src/components/Complaints.tsx`). The
person marks symptoms or describes them in words. An urgent symptom gives the advice to call 103 or to
contact a doctor the same day, whatever the lab results and the estimates say, and the pages no longer
sound as if all is well. The sheet for the doctor takes the complaints over.

- `src/complaints/symptoms.ts` holds the 13 symptoms with their urgency and sources: the Kazakh order
  on emergency care, MedlinePlus and the NHS. The texts are in `src/i18n/complaints*.ts`.
- `src/complaints/words.ts` looks for word stems in Russian, Kazakh and English. It understands no
  sentences: "no chest pain" is found too, and the person can take the mark away. We prefer a false
  alarm to a missed symptom.
- **A complaint that is not recognised is never called harmless.** The page says that it cannot judge it
  and when to get help. The list of words cannot be complete; `src/test/complaints.test.tsx` holds the
  phrases it was tried with, all of them made up by us.
- The complaints stay in the memory of the tab. They are neither sent nor stored, and signing out
  removes them, so the rules are in the browser and not on the server like those of FR-16. The letter
  with the result does not contain them, and the page says so.

What is our choice and not the wording of a source: chest pain asks for an ambulance also when it comes
and goes, where the NHS sends to a family doctor; the rule of 24 hours for symptoms that have passed is
given by the NHS for a stroke, and we use it for all of them. No physician has reviewed the list, the
rules or the texts.

## The free screenings in Kazakhstan (FR-21)

`/screenings` shows by year of birth and sex what a polyclinic checks for free, this year and later.
The report, the start page and the account page link to it. The rules are data in
`src/screenings/rules.ts`, with the order they come from; the texts are in `src/i18n/screenings*.ts`.
The rules change about once a year (the last time in July 2026): compare them with the
[page of gov.kz](https://www.gov.kz/situations/331/858?lang=ru), then change the list and the dates in `RULES`.
A saved date of birth is filled in; what a person enters on the page is not stored.

## The sheet for the doctor (FR-25)

`/doctor` puts the saved records of a signed-in user on one A4 page: the lab results outside their
range or back within it, the risk factors, the estimates and questions to ask. The user chooses the
questions, adds their own words and downloads the PDF. Links lead there from the report, the history
of lab results and the account page.

- `src/doctor/sheet.ts` chooses the content. The page and the PDF show the same object, so they
  cannot differ. The change of a result comes from `src/labs/history.ts`, the changes over several
  reports from `src/labs/signs.ts` (FR-20), and whether a change is larger than normal fluctuation
  from `src/labs/variation.ts` (FR-22).
- `src/doctor/questions.ts` turns results and recommendations (FR-16) into questions, the most
  important first; six are marked at the start. A test that is already saved is not asked for.
- `src/doctor/pdf.ts` writes the file in the browser with pdfmake, which is loaded at the click. It
  tries layouts from roomy to dense until the text fits on one page. The table has room for eight
  results; the others outside their range follow in a line below it.
- The name, the complaints and the own questions go into the file only.
- `src/doctor/fonts/` holds the font of the PDF and says how it was cut.

## The history and the account page

`src/pages/HistoryPage.tsx` is the list of all assessments (FR-06): the date, every risk with its
number and category, the model version, a link to the report and the deletion of a single record
after a confirmation.

`src/pages/AccountPage.tsx` shows what the records say together. Its sections are in `src/account/`:

| Section | What it shows |
|---|---|
| `LatestResult` | the last estimates and their change since the assessment before |
| `RiskCharts` | one line chart per disease (FR-07); with less than two assessments a hint |
| `Comparison` | any two records: the estimates, the answers that differ, what moved each estimate |
| `MeasureCharts` | weight, body mass index, blood pressure, pulse and blood values from the questionnaires |
| `LabCharts` | up to four saved lab values over time (FR-14), those that need attention first; all of them are on `/history/labs` |

- `src/components/LineChart.tsx` draws one value over time as an inline SVG. The points stand at
  their real distance in time. The same values are under "Show the values as a table".
- The causes of a difference come from the stored factor contributions. The models add them up, so
  they can be subtracted within one model version. Between two versions the page says that the
  model changed and names no cause; on the charts a dotted vertical line marks the new version.
- A change has a neutral colour and a sentence says that it does not prove that a treatment helped.

The calculations are pure functions in `src/risk/trend.ts` and `src/risk/compare.ts`.

## The languages (FR-12)

| File | What it does |
|---|---|
| `src/i18n/index.ts` | The current language, `t()`, numbers and ages. The first visit takes the language of the browser, the choice is kept in `localStorage`. |
| `src/i18n/en.ts`, `ru.ts`, `kk.ts` | The texts. TypeScript refuses a translation with a missing key. The texts of the lab page and the recommendations are in `labs*.ts` and `advice*.ts`. |
| `src/i18n/serverText.ts` | Recognises the sentences that the service sends in English (factors, summaries, warnings, units); their words are in `serverText.ru.ts` and `serverText.kk.ts`. |

The service and its database stay in English, so a saved report can be read in every language.
`tests/unit/test_site_texts.py` fails when the service gets a sentence that the site does not know;
it says how to write the list `src/test/fixtures/server-texts.json` again. An unknown sentence is
shown in English.

Kazakh endings follow the word before them, so a Kazakh text never puts an ending directly after a
placeholder; a test checks it. Another language needs the same four files as `kk`, an entry in
`LOCALES` and `dictionaries` in `index.ts` and in `WORDS` in `serverText.ts`, and its letters in
`src/app/services/letters.py`.

## The API layer

```
src/api/types.ts     the contract types
src/api/port.ts      the interface MedRiskApi that the screens use
src/api/client.ts    HttpMedRiskApi — the REST client
src/api/mock.ts      MockMedRiskApi — demo accounts and illustrative risk values, no backend
src/api/index.ts     createApi() — picks the adapter from VITE_API_MODE
```

The screens never call `fetch` themselves; they use `MedRiskApi` from
`useApi()`. That keeps the mock adapter and the real client interchangeable.

> **Provisional contract.** The OpenAPI document of the backend is not committed
> yet (task DIP-18). The types in `src/api/types.ts` were therefore written from
> the requirements specification (`docs/requirements/requirements-specification.md`,
> FR-01 … FR-13) and describe the *expected* payload, not a verified contract.
> As soon as the OpenAPI document is available, the types are regenerated with
> `npm run api:types` and the client is adapted to the generated definitions.

## Accessibility

The application follows WCAG 2.1 AA:

- every form field gets a real `<label>` (implemented in DIP-36);
- the focus ring is never removed (`:focus-visible` in `components.css`);
- no state is shown by colour alone — the risk levels carry a text label and a
  symbol;
- the skip link, the landmarks (`header`, `nav`, `main`, `footer`) and the
  `lang` attribute, which follows the chosen language, are part of the shell;
- under `prefers-reduced-motion` nothing moves, and the scene of the start page has a button that stops it;
- the text colours are the tokens of the design system, whose contrast ratios
  are measured in `docs/design/design-system.md` §2.

## Safety

MedRisk estimates a risk, it does not diagnose. Every result screen carries the
"this is not a diagnosis" disclaimer (FR-03, NFR-06), and the mock adapter
labels all of its values as illustrative examples.
