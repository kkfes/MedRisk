import type { RecommendationId } from './api/types'
import type { TranslationKey } from './i18n'
import type { LabTestId, UrgentId } from './labs/tests'

/**
 * Where the explanations and the recommendations come from (FR-24).
 *
 * Every page was opened and compared with the text it stands under, on 25 December 2026.
 * After a change of a text in `i18n/labs*.ts`, `i18n/urgent*.ts` or `i18n/advice*.ts`, check that its sources
 * still support it, also after a change in `complaints/symptoms.ts`. A Kazakhstan protocol comes first where one covers the text. The
 * Kazakhstan protocol on hypertension (2019) is no longer in force, so the blood pressure
 * follows the European guideline of 2024.
 */
export interface Source {
  label: TranslationKey
  /** The language of the page behind the link. */
  language: 'en' | 'ru'
  url: string
}

const SOURCE_LIST = {
  kz_t2d: {
    label: 'source.kz_t2d',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D1%81%D0%B0%D1%85%D0%B0%D1%80%D0%BD%D1%8B%D0%B9-%D0%B4%D0%B8%D0%B0%D0%B1%D0%B5%D1%82-2-%D1%82%D0%B8%D0%BF%D0%B0-%D0%BA%D0%BF-%D1%80%D0%BA-2022/17275',
  },
  kz_prediabetes: {
    label: 'source.kz_prediabetes',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D0%BF%D1%80%D0%B5%D0%B4%D0%B8%D0%B0%D0%B1%D0%B5%D1%82-%D0%BA%D0%BF-%D1%80%D0%BA-2021/16619',
  },
  kz_lipids: {
    label: 'source.kz_lipids',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D0%B0%D1%82%D0%B5%D1%80%D0%BE%D0%B3%D0%B5%D0%BD%D0%BD%D1%8B%D0%B5-%D0%BD%D0%B0%D1%80%D1%83%D1%88%D0%B5%D0%BD%D0%B8%D1%8F-%D0%BB%D0%B8%D0%BF%D0%B8%D0%B4%D0%BD%D0%BE%D0%B3%D0%BE-%D0%BE%D0%B1%D0%BC%D0%B5%D0%BD%D0%B0-%D0%B4%D0%B8%D1%81%D0%BB%D0%B8%D0%BF%D0%B8%D0%B4%D0%B5%D0%BC%D0%B8%D0%B8-%D0%BA%D0%BF-%D1%80%D0%BA-2023/17807',
  },
  kz_anaemia: {
    label: 'source.kz_anaemia',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D0%B6%D0%B5%D0%BB%D0%B5%D0%B7%D0%BE%D0%B4%D0%B5%D1%84%D0%B8%D1%86%D0%B8%D1%82%D0%BD%D0%B0%D1%8F-%D0%B0%D0%BD%D0%B5%D0%BC%D0%B8%D1%8F-2017/15415',
  },
  kz_ckd: {
    label: 'source.kz_ckd',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D1%85%D1%80%D0%BE%D0%BD%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F-%D0%B1%D0%BE%D0%BB%D0%B5%D0%B7%D0%BD%D1%8C-%D0%BF%D0%BE%D1%87%D0%B5%D0%BA-%D1%83-%D0%B2%D0%B7%D1%80%D0%BE%D1%81%D0%BB%D1%8B%D1%85-%D0%BA%D0%BF-%D1%80%D0%BA-2023/17777',
  },
  kz_fatty_liver: {
    label: 'source.kz_fatty_liver',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D0%BD%D0%B5%D0%B0%D0%BB%D0%BA%D0%BE%D0%B3%D0%BE%D0%BB%D1%8C%D0%BD%D0%B0%D1%8F-%D0%B6%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D1%8F-%D0%B1%D0%BE%D0%BB%D0%B5%D0%B7%D0%BD%D1%8C-%D0%BF%D0%B5%D1%87%D0%B5%D0%BD%D0%B8-%D1%83-%D0%B2%D0%B7%D1%80%D0%BE%D1%81%D0%BB%D1%8B%D1%85/14501',
  },
  kz_hypothyroidism: {
    label: 'source.kz_hypothyroidism',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D0%B3%D0%B8%D0%BF%D0%BE%D1%82%D0%B8%D1%80%D0%B5%D0%BE%D0%B7-%D1%83-%D0%B2%D0%B7%D1%80%D0%BE%D1%81%D0%BB%D1%8B%D1%85-2017/15306',
  },
  kz_thyrotoxicosis: {
    label: 'source.kz_thyrotoxicosis',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D1%82%D0%B8%D1%80%D0%B5%D0%BE%D1%82%D0%BE%D0%BA%D1%81%D0%B8%D0%BA%D0%BE%D0%B7-%D1%83-%D0%B2%D0%B7%D1%80%D0%BE%D1%81%D0%BB%D1%8B%D1%85-2017/15317',
  },
  kz_obesity: {
    label: 'source.kz_obesity',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D0%BE%D0%B6%D0%B8%D1%80%D0%B5%D0%BD%D0%B8%D0%B5-%D1%83-%D0%B2%D0%B7%D1%80%D0%BE%D1%81%D0%BB%D1%8B%D1%85-%D0%BA%D0%BF-%D1%80%D0%BA-2023/17781',
  },
  ada: {
    label: 'source.ada',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183',
  },
  esc: {
    label: 'source.esc',
    language: 'en',
    url: 'https://academic.oup.com/eurheartj/article-lookup/doi/10.1093/eurheartj/ehae178',
  },
  kdigo: {
    label: 'source.kdigo',
    language: 'en',
    url: 'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf',
  },
  easl: {
    label: 'source.easl',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11299976',
  },
  rcpath: {
    label: 'source.rcpath',
    language: 'en',
    url: 'https://www.rcpath.org/asset/BB86B370-1545-4C5A-B5826A2C431934F5/',
  },
  who_haemoglobin: {
    label: 'source.who_haemoglobin',
    language: 'en',
    url: 'https://www.who.int/publications-detail-redirect/9789240088542',
  },
  who_activity: {
    label: 'source.who_activity',
    language: 'en',
    url: 'https://www.who.int/initiatives/behealthy/physical-activity',
  },
  who_activity_europe: {
    label: 'source.who_activity_europe',
    language: 'en',
    url: 'https://www.who.int/europe/news-room/fact-sheets/item/physical-activity',
  },
  who_diet: {
    label: 'source.who_diet',
    language: 'en',
    url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
  },
  who_diet_europe: {
    label: 'source.who_diet_europe',
    language: 'en',
    url: 'https://www.who.int/europe/news-room/fact-sheets/item/nutrition---maintaining-a-healthy-lifestyle',
  },
  who_tobacco: {
    label: 'source.who_tobacco',
    language: 'en',
    url: 'https://www.who.int/europe/news-room/fact-sheets/item/effects-of-tobacco-on-health',
  },
  cdc_weight: {
    label: 'source.cdc_weight',
    language: 'en',
    url: 'https://www.cdc.gov/healthy-weight-growth/losing-weight/',
  },
  cdc_cholesterol: {
    label: 'source.cdc_cholesterol',
    language: 'en',
    url: 'https://www.cdc.gov/cholesterol/testing/index.html',
  },
  niddk_liver: {
    label: 'source.niddk_liver',
    language: 'en',
    url: 'https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/treatment',
  },
  niddk_kidneys: {
    label: 'source.niddk_kidneys',
    language: 'en',
    url: 'https://www.niddk.nih.gov/health-information/kidney-disease/Keeping-kidneys-safe',
  },
  aha_pressure: {
    label: 'source.aha_pressure',
    language: 'en',
    url: 'https://www.heart.org/en/health-topics/high-blood-pressure/know-your-risk-factors-for-high-blood-pressure/what-are-the-symptoms-of-high-blood-pressure',
  },
  ata_biotin: {
    label: 'source.ata_biotin',
    language: 'en',
    url: 'https://www.thyroid.org/patient-thyroid-information/ct-for-patients/december-2018/vol-11-issue-12-p-3-4/',
  },
  lothian_diary: {
    label: 'source.lothian_diary',
    language: 'en',
    url: 'https://bloodpressureclinic.ed.ac.uk/sites/default/files/2025-05/NHS%20Lothian%20Home%20Blood%20Pressure%20Diary.pdf',
  },
  lothian_triglycerides: {
    label: 'source.lothian_triglycerides',
    language: 'en',
    url: 'https://bloodpressureclinic.ed.ac.uk/guidelines/hypertriglyceridaemia',
  },
  nhs_low_sugar: {
    label: 'source.nhs_low_sugar',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/',
  },
  nhs_high_sugar: {
    label: 'source.nhs_high_sugar',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/high-blood-sugar-hyperglycaemia/',
  },
  nhs_cholesterol: {
    label: 'source.nhs_cholesterol',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/high-cholesterol/cholesterol-levels/',
  },
  nhs_low_pressure: {
    label: 'source.nhs_low_pressure',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/low-blood-pressure-hypotension/',
  },
  nhs_malnutrition: {
    label: 'source.nhs_malnutrition',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/malnutrition/',
  },
  nhs_anaemia: {
    label: 'source.nhs_anaemia',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/iron-deficiency-anaemia',
  },
  nhs_red_cells: {
    label: 'source.nhs_red_cells',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/polycythaemia/',
  },
  nhs_gilbert: {
    label: 'source.nhs_gilbert',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/gilberts-syndrome/',
  },
  nhs_gout: {
    label: 'source.nhs_gout',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/gout/',
  },
  nhs_vitamin_d: {
    label: 'source.nhs_vitamin_d',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/',
  },
  highland_red_cells: {
    label: 'source.highland_red_cells',
    language: 'en',
    url: 'https://rightdecisions.scot.nhs.uk/tam-treatments-and-medicines-nhs-highland/therapeutic-guidelines/haematology/polycythaemia-erythrocytosis-guidelines',
  },
  borders_neutropenia: {
    label: 'source.borders_neutropenia',
    language: 'en',
    url: 'https://www.rightdecisions.scot.nhs.uk/borders-ref-help-toolkit/haematology/neutropenia',
  },
  bristol_potassium: {
    label: 'source.bristol_potassium',
    language: 'en',
    url: 'https://www.nbt.nhs.uk/sites/default/files/document/Hyperkalaemia%20in%20primary%20care%20v12.pdf',
  },
  aafp_large_cells: {
    label: 'source.aafp_large_cells',
    language: 'en',
    url: 'https://www.aafp.org/pubs/afp/issues/2009/0201/p203.html',
  },
  aafp_white_cells: {
    label: 'source.aafp_white_cells',
    language: 'en',
    url: 'https://www.aafp.org/pubs/afp/issues/2015/1201/p1004.html',
  },
  aafp_low_platelets: {
    label: 'source.aafp_low_platelets',
    language: 'en',
    url: 'https://www.aafp.org/pubs/afp/issues/2022/0900/thrombocytopenia.html',
  },
  aafp_high_platelets: {
    label: 'source.aafp_high_platelets',
    language: 'en',
    url: 'https://www.aafp.org/afp/2026/0400/thrombocytosis',
  },
  aafp_liver: {
    label: 'source.aafp_liver',
    language: 'en',
    url: 'https://www.aafp.org/pubs/afp/issues/2024/1200/elevated-liver-transaminase-levels.html',
  },
  aafp_potassium: {
    label: 'source.aafp_potassium',
    language: 'en',
    url: 'https://www.aafp.org/pubs/afp/issues/2023/0100/potassium-disorders-hypokalemia-hyperkalemia.html',
  },
  blood_count_errors: {
    label: 'source.blood_count_errors',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9057813/',
  },
  statpearls_esr: {
    label: 'source.statpearls_esr',
    language: 'en',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK557485',
  },
  statpearls_crp: {
    label: 'source.statpearls_crp',
    language: 'en',
    url: 'https://statpearls.com/point-of-care/18744',
  },
  statpearls_gilbert: {
    label: 'source.statpearls_gilbert',
    language: 'en',
    url: 'https://www.statpearls.com/point-of-care/22249',
  },
  cleveland_rdw: {
    label: 'source.cleveland_rdw',
    language: 'en',
    url: 'https://my.clevelandclinic.org/health/diagnostics/22980-rdw-blood-test',
  },
  cleveland_platelets: {
    label: 'source.cleveland_platelets',
    language: 'en',
    url: 'https://my.clevelandclinic.org/health/diseases/13350-thrombocytosis',
  },
  mayo_neutropenia: {
    label: 'source.mayo_neutropenia',
    language: 'en',
    url: 'https://www.mayoclinic.org/symptoms/neutropenia/basics/when-to-see-doctor/sym-20050854',
  },
  mayo_protein: {
    label: 'source.mayo_protein',
    language: 'en',
    url: 'https://www.mayoclinic.org/symptoms/high-blood-protein/basics/causes/sym-20050599',
  },
  medline_glucose: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/blood-glucose-test/',
  },
  medline_hba1c: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/',
  },
  medline_cholesterol: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/cholesterol-levels/',
  },
  medline_triglycerides: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/triglycerides-test/',
  },
  medline_hemoglobin: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/hemoglobin-test/',
  },
  medline_hematocrit: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/hematocrit-test/',
  },
  medline_erythrocytes: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/red-blood-cell-rbc-count/',
  },
  medline_indices: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/red-blood-cell-rbc-indices/',
  },
  medline_mcv: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/mcv-mean-corpuscular-volume/',
  },
  medline_leukocytes: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/white-blood-count-wbc/',
  },
  medline_platelets: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/platelet-tests/',
  },
  medline_esr: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/erythrocyte-sedimentation-rate-esr/',
  },
  medline_crp: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/c-reactive-protein-crp-test/',
  },
  medline_alt: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/alt-blood-test/',
  },
  medline_ast: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/ast-test/',
  },
  medline_bilirubin: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/bilirubin-blood-test/',
  },
  medline_total_protein: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/total-protein-and-albumin-globulin-a-g-ratio/',
  },
  medline_creatinine: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/creatinine-test/',
  },
  medline_urea: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/bun-blood-urea-nitrogen/',
  },
  medline_uric_acid: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/uric-acid-test/',
  },
  medline_potassium: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/potassium-blood-test/',
  },
  medline_iron: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/iron-tests/',
  },
  medline_ferritin: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/ferritin-blood-test/',
  },
  medline_vitamin_d: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/vitamin-d-test/',
  },
  medline_tsh: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/',
  },
  medline_hdl: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/hdlthegoodcholesterol.html',
  },
  medline_iron_deficiency: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/ency/article/000584.htm',
  },
  medline_iron_pills: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/ency/article/007478.htm',
  },
  medline_serum_iron: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/ency/article/003488.htm',
  },
  kz_pregnancy_diabetes: {
    label: 'source.kz_pregnancy_diabetes',
    language: 'ru',
    url: 'https://diseases.medelement.com/disease/%D1%81%D0%B0%D1%85%D0%B0%D1%80%D0%BD%D1%8B%D0%B9-%D0%B4%D0%B8%D0%B0%D0%B1%D0%B5%D1%82-%D0%BF%D1%80%D0%B8-%D0%B1%D0%B5%D1%80%D0%B5%D0%BC%D0%B5%D0%BD%D0%BD%D0%BE%D1%81%D1%82%D0%B8-%D0%B2-%D1%80%D0%BE%D0%B4%D0%B0%D1%85-%D0%B8-%D0%BF%D0%BE%D1%81%D0%BB%D0%B5%D1%80%D0%BE%D0%B4%D0%BE%D0%B2%D0%BE%D0%BC-%D0%BF%D0%B5%D1%80%D0%B8%D0%BE%D0%B4%D0%B5-%D0%BA%D0%BF-%D1%80%D0%BA-2024/18226',
  },
  ada_pregnancy: {
    label: 'source.ada_pregnancy',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690181',
  },
  ada_goals: {
    label: 'source.ada_goals',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690178',
  },
  esc_lipids: {
    label: 'source.esc_lipids',
    language: 'en',
    url: 'https://www.escardio.org/communities/councils/cardiology-practice/education/cardiopractice/lipidology-update-targets-and-timing-of-well-established-therapies/',
  },
  esc_risk_categories: {
    label: 'source.esc_risk_categories',
    language: 'en',
    url: 'https://iris.unisr.it/retrieve/b37cfbbe-c0b1-472e-a388-b0a611a8decc/ehaf190.pdf',
  },
  score2: {
    label: 'source.score2',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8248998',
  },
  heartscore: {
    label: 'source.heartscore',
    language: 'en',
    url: 'https://www.heartscore.org/en_GB/faq',
  },
  hee_inherited_cholesterol: {
    label: 'source.hee_inherited_cholesterol',
    language: 'en',
    url: 'https://www.genomicseducation.hee.nhs.uk/?p=9692',
  },
  pregnancy_creatinine: {
    label: 'source.pregnancy_creatinine',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6409397',
  },
  pregnancy_liver: {
    label: 'source.pregnancy_liver',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8928321',
  },
  pregnancy_white_cells: {
    label: 'source.pregnancy_white_cells',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8626574',
  },
  pregnancy_platelets: {
    label: 'source.pregnancy_platelets',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4950432',
  },
  pregnancy_thyroid: {
    label: 'source.pregnancy_thyroid',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7947825',
  },
  pregnancy_iron: {
    label: 'source.pregnancy_iron',
    language: 'en',
    url: 'https://www.rightdecisions.scot.nhs.uk/maternity-gynaecology-guidelines/maternity/antenatal-general/prevention-and-management-of-iron-deficiency-anaemia-in-pregnancy-and-the-puerperium-1195/',
  },
  pregnancy_changes: {
    label: 'source.pregnancy_changes',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6295771/',
  },
  pregnancy_lipids: {
    label: 'source.pregnancy_lipids',
    language: 'en',
    url: 'https://heartuk.org.uk/cholesterol/pregnancy-and-blood-fats',
  },
  nhs_preeclampsia: {
    label: 'source.nhs_preeclampsia',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/pre-eclampsia/symptoms',
  },
  mhra_pressure_pregnancy: {
    label: 'source.mhra_pressure_pregnancy',
    language: 'en',
    url: 'https://www.gov.uk/drug-safety-update/ace-inhibitors-and-angiotensin-ii-receptor-antagonists-not-for-use-in-pregnancy',
  },
  nhs_statins_pregnancy: {
    label: 'source.nhs_statins_pregnancy',
    language: 'en',
    url: 'https://www.nhs.uk/medicines/pravastatin/pregnancy-breastfeeding-and-fertility-while-taking-pravastatin',
  },
  diabetes_uk_hhs: {
    label: 'source.diabetes_uk_hhs',
    language: 'en',
    url: 'https://www.diabetes.org.uk/about-diabetes/complications/hyperosmolar-hyperglycaemic-state',
  },
  msd_anaemia: {
    label: 'source.msd_anaemia',
    language: 'en',
    url: 'https://www.msdmanuals.com/home/blood-disorders/anemia/overview-of-anemia',
  },
  msd_low_potassium: {
    label: 'source.msd_low_potassium',
    language: 'en',
    url: 'https://www.msdmanuals.com/home/kidney-disorders/electrolyte-balance/hypokalemia-low-level-of-potassium-in-the-blood',
  },
  msd_high_potassium: {
    label: 'source.msd_high_potassium',
    language: 'ru',
    url: 'https://www.msdmanuals.com/ru/home/%D0%B7%D0%B0%D0%B1%D0%BE%D0%BB%D0%B5%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F-%D0%BF%D0%BE%D1%87%D0%B5%D0%BA/%D1%8D%D0%BB%D0%B5%D0%BA%D1%82%D1%80%D0%BE%D0%BB%D0%B8%D1%82%D0%BD%D1%8B%D0%B9-%D0%B1%D0%B0%D0%BB%D0%B0%D0%BD%D1%81/%D0%B3%D0%B8%D0%BF%D0%B5%D1%80%D0%BA%D0%B0%D0%BB%D0%B8%D0%B5%D0%BC%D0%B8%D1%8F-%D0%B2%D1%8B%D1%81%D0%BE%D0%BA%D0%B8%D0%B9-%D1%83%D1%80%D0%BE%D0%B2%D0%B5%D0%BD%D1%8C-%D0%BA%D0%B0%D0%BB%D0%B8%D1%8F-%D0%B2-%D0%BA%D1%80%D0%BE%D0%B2%D0%B8',
  },
  msd_kidney_injury: {
    label: 'source.msd_kidney_injury',
    language: 'ru',
    url: 'https://www.msdmanuals.com/ru/home/%D0%B7%D0%B0%D0%B1%D0%BE%D0%BB%D0%B5%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F-%D0%BF%D0%BE%D1%87%D0%B5%D0%BA/%D0%BF%D0%BE%D1%87%D0%B5%D1%87%D0%BD%D0%B0%D1%8F-%D0%BD%D0%B5%D0%B4%D0%BE%D1%81%D1%82%D0%B0%D1%82%D0%BE%D1%87%D0%BD%D0%BE%D1%81%D1%82%D1%8C/%D0%BE%D1%81%D1%82%D1%80%D0%BE%D0%B5-%D0%BF%D0%BE%D0%B2%D1%80%D0%B5%D0%B6%D0%B4%D0%B5%D0%BD%D0%B8%D0%B5-%D0%BF%D0%BE%D1%87%D0%B5%D0%BA',
  },
  nhs_kidney_injury: {
    label: 'source.nhs_kidney_injury',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/acute-kidney-injury/',
  },
  ni_kidney_injury: {
    label: 'source.ni_kidney_injury',
    language: 'en',
    url: 'https://www.nidirect.gov.uk/conditions/acute-kidney-injury-aki',
  },
  nhs_sepsis: {
    label: 'source.nhs_sepsis',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/sepsis/',
  },
  crp_causes: {
    label: 'source.crp_causes',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5471098',
  },
  hse_liver: {
    label: 'source.hse_liver',
    language: 'en',
    url: 'https://hse.ie/eng/about/who/cspd/lsr/resources/the-abnormal-liver-chemistry-profile.pdf',
  },
  mayo_liver_failure: {
    label: 'source.mayo_liver_failure',
    language: 'en',
    url: 'https://www.mayoclinic.org/diseases-conditions/acute-liver-failure/symptoms-causes/syc-20352863',
  },
  norwich_low_platelets: {
    label: 'source.norwich_low_platelets',
    language: 'en',
    url: 'https://www.nnuh.nhs.uk/departments/haematology-department/non-malignant-haematology/immune-thrombocytopenia/',
  },
  norwich_high_platelets: {
    label: 'source.norwich_high_platelets',
    language: 'en',
    url: 'https://www.nnuh.nhs.uk/publication/download/thrombocytosis-advice-leaflet-h-a005-v9',
  },
  kz_ambulance: {
    label: 'source.kz_ambulance',
    language: 'ru',
    url: 'https://zakon.uchet.kz/rus/docs/V2000021713',
  },
  kz_111: {
    label: 'source.kz_111',
    language: 'ru',
    url: 'https://www.gov.kz/situations/677/1457?lang=ru',
  },
  medline_emergency: {
    label: 'source.medline',
    language: 'en',
    url: 'https://medlineplus.gov/ency/patientinstructions/000593.htm',
  },
  nhs_chest_pain: {
    label: 'source.nhs_chest_pain',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/chest-pain/',
  },
  nhs_stroke: {
    label: 'source.nhs_stroke',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/stroke/symptoms/',
  },
  nhs_dvt: {
    label: 'source.nhs_dvt',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/',
  },
  nhs_jaundice: {
    label: 'source.nhs_jaundice',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/jaundice/',
  },
  nhs_blood_urine: {
    label: 'source.nhs_blood_urine',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/blood-in-urine/',
  },
  nhs_suicidal: {
    label: 'source.nhs_suicidal',
    language: 'en',
    url: 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts/',
  },
  bsg_iron: {
    label: 'source.bsg_iron',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8515119',
  },
  bsg_liver: {
    label: 'source.bsg_liver',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5754852',
  },
  nice_thyroid: {
    label: 'source.nice_thyroid',
    language: 'en',
    url: 'https://www.nice.org.uk/guidance/NG145/chapter/Recommendations',
  },
  nice_parathyroid: {
    label: 'source.nice_parathyroid',
    language: 'en',
    url: 'https://www.nice.org.uk/guidance/ng132/chapter/Recommendations',
  },
  nhs_ulcer: {
    label: 'source.nhs_ulcer',
    language: 'en',
    url: 'https://www.nhs.uk/conditions/stomach-ulcer/',
  },
  pancytopenia_review: {
    label: 'source.pancytopenia_review',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4764024',
  },
  leicester_pancytopenia: {
    label: 'source.leicester_pancytopenia',
    language: 'en',
    url: 'https://www.uhleicester.nhs.uk/wp-content/uploads/2026/07/Pancytopenia.pdf',
  },
  urea_creatinine: {
    label: 'source.urea_creatinine',
    language: 'en',
    url: 'https://acutecaretesting.org/en/articles/urea-and-creatinine-concentration-the-urea-creatinine-ratio',
  },
  msd_metabolic: {
    label: 'source.msd_metabolic',
    language: 'en',
    url: 'https://www.msdmanuals.com/professional/multimedia/table/criteria-often-used-for-diagnosis-of-metabolic-syndrome',
  },
  esr_crp: {
    label: 'source.esr_crp',
    language: 'en',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4653962',
  },
  statpearls_calcium: {
    label: 'source.statpearls_calcium',
    language: 'en',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK430912/',
  },
  nbt_low_sodium: {
    label: 'source.nbt_low_sodium',
    language: 'en',
    url: 'https://www.nbt.nhs.uk/sites/default/files/Hyponatraemia%20in%20Primary%20Care.pdf',
  },
  patient_low_sodium: {
    label: 'source.patient_low_sodium',
    language: 'en',
    url: 'https://patient.info/doctor/hyponatraemia',
  },
  msd_high_sodium: {
    label: 'source.msd_high_sodium',
    language: 'en',
    url: 'https://www.msdmanuals.com/home/hormonal-and-metabolic-disorders/electrolyte-balance/hypernatremia-high-level-of-sodium-in-the-blood',
  },
  uhnm_low_calcium: {
    label: 'source.uhnm_low_calcium',
    language: 'en',
    url: 'https://www.uhnm.nhs.uk/media/koofxpjm/primary-care-hypocalcaemia-guidance-v1-1.pdf',
  },
  patient_low_calcium: {
    label: 'source.patient_low_calcium',
    language: 'en',
    url: 'https://patient.info/doctor/hypocalcaemia',
  },
  nbt_high_calcium: {
    label: 'source.nbt_high_calcium',
    language: 'en',
    url: 'https://www.nbt.nhs.uk/sites/default/files/document/Hypercalcaemia%20in%20primary%20care.pdf',
  },
  norwich_neutropenia: {
    label: 'source.norwich_neutropenia',
    language: 'en',
    url: 'https://www.nnuh.nhs.uk/publication/download/neutropenia-in-adult-patients-guidance-sheet-h-a011-v9',
  },
  healthdirect_neutropenia: {
    label: 'source.healthdirect_neutropenia',
    language: 'en',
    url: 'https://www.healthdirect.gov.au/neutropenia',
  },
  healthdirect_pulse: {
    label: 'source.healthdirect_pulse',
    language: 'en',
    url: 'https://www.healthdirect.gov.au/resting-heart-rate',
  },
} satisfies Record<string, Source>

export type SourceId = keyof typeof SOURCE_LIST

export const SOURCES: Record<SourceId, Source> = SOURCE_LIST

/** The texts `labs.<test>.low` and `.high` with their advice. A side without a text has no entry. */
export const LAB_SOURCES: Record<LabTestId, { low?: SourceId[]; high?: SourceId[] }> = {
  glucose: {
    low: ['nhs_low_sugar', 'medline_glucose'],
    high: ['kz_prediabetes', 'kz_t2d', 'nhs_high_sugar'],
  },
  hba1c: { high: ['kz_t2d', 'kz_prediabetes', 'nhs_high_sugar', 'medline_hba1c'] },
  total_cholesterol: { high: ['kz_lipids', 'kz_hypothyroidism', 'medline_cholesterol'] },
  ldl: { high: ['kz_lipids', 'medline_cholesterol'] },
  hdl: { low: ['kz_lipids', 'medline_hdl'] },
  triglycerides: { high: ['kz_lipids', 'lothian_triglycerides', 'medline_triglycerides'] },
  hemoglobin: {
    low: ['kz_anaemia', 'nhs_anaemia', 'medline_iron_deficiency', 'medline_iron_pills'],
    high: ['nhs_red_cells', 'highland_red_cells', 'medline_hemoglobin'],
  },
  hematocrit: {
    low: ['medline_hematocrit'],
    high: ['nhs_red_cells', 'highland_red_cells', 'medline_hematocrit'],
  },
  erythrocytes: {
    low: ['medline_erythrocytes'],
    high: ['nhs_red_cells', 'highland_red_cells', 'medline_erythrocytes'],
  },
  mcv: {
    low: ['kz_anaemia', 'medline_mcv', 'medline_iron_pills'],
    high: ['aafp_large_cells', 'medline_mcv'],
  },
  mch: { low: ['kz_anaemia', 'medline_indices'], high: ['aafp_large_cells', 'medline_indices'] },
  mchc: {
    low: ['kz_anaemia', 'medline_indices'],
    high: ['blood_count_errors', 'medline_indices'],
  },
  rdw: { low: ['cleveland_rdw'], high: ['cleveland_rdw'] },
  leukocytes: {
    low: ['borders_neutropenia', 'mayo_neutropenia', 'medline_leukocytes'],
    high: ['aafp_white_cells', 'medline_leukocytes'],
  },
  platelets: {
    low: ['aafp_low_platelets', 'medline_platelets'],
    high: ['cleveland_platelets', 'aafp_high_platelets'],
  },
  esr: { high: ['statpearls_esr', 'medline_esr'] },
  crp: { high: ['statpearls_crp', 'medline_crp'] },
  alt: { high: ['kz_fatty_liver', 'aafp_liver', 'medline_alt'] },
  ast: { high: ['aafp_liver', 'medline_ast', 'aha_pressure'] },
  bilirubin: { high: ['nhs_gilbert', 'statpearls_gilbert', 'medline_bilirubin'] },
  total_protein: { low: ['medline_total_protein'], high: ['mayo_protein'] },
  creatinine: { high: ['kz_ckd', 'niddk_kidneys', 'medline_creatinine'] },
  urea: { high: ['kz_ckd', 'medline_urea'] },
  uric_acid: { high: ['nhs_gout', 'medline_uric_acid'] },
  potassium: {
    low: ['aafp_potassium', 'medline_potassium'],
    high: ['aafp_potassium', 'bristol_potassium', 'medline_potassium'],
  },
  iron: {
    low: ['kz_anaemia', 'medline_iron'],
    high: ['medline_serum_iron', 'medline_iron', 'medline_iron_pills'],
  },
  ferritin: {
    low: ['kz_anaemia', 'nhs_anaemia', 'medline_ferritin'],
    high: ['medline_ferritin', 'medline_iron_pills'],
  },
  vitamin_d: {
    low: ['nhs_vitamin_d', 'medline_vitamin_d'],
    high: ['nhs_vitamin_d', 'medline_vitamin_d'],
  },
  tsh: {
    low: ['kz_thyrotoxicosis', 'ata_biotin', 'medline_tsh'],
    high: ['kz_hypothyroidism', 'medline_tsh'],
  },
}

/** The text for glucose and HbA1c in the range of diabetes. */
export const DIABETES_RANGE_SOURCES: SourceId[] = ['kz_t2d', 'ada']

/** The text for LDL at which doctors think of an inherited cause. */
export const INHERITED_LDL_SOURCES: SourceId[] = ['hee_inherited_cholesterol']

/**
 * The limits at which a doctor should see a result the same day, and the texts in
 * `i18n/urgent*.ts` (FR-27). The source of the limit comes first.
 */
export const URGENT_SOURCES: Record<UrgentId, SourceId[]> = {
  'glucose.low': ['rcpath', 'nhs_low_sugar'],
  'glucose.high': ['rcpath', 'nhs_high_sugar', 'diabetes_uk_hhs'],
  'hemoglobin.low': ['who_haemoglobin', 'rcpath', 'msd_anaemia', 'nhs_anaemia'],
  'hemoglobin.high': ['rcpath', 'nhs_red_cells', 'highland_red_cells', 'aha_pressure'],
  'platelets.low': ['rcpath', 'aafp_low_platelets', 'norwich_low_platelets'],
  'platelets.high': ['rcpath', 'cleveland_platelets', 'norwich_high_platelets', 'aha_pressure'],
  'crp.high': ['rcpath', 'crp_causes', 'nhs_sepsis'],
  'alt.high': ['rcpath', 'hse_liver', 'mayo_liver_failure'],
  'ast.high': ['rcpath', 'hse_liver', 'mayo_liver_failure', 'aha_pressure'],
  'creatinine.high': ['rcpath', 'msd_kidney_injury', 'nhs_kidney_injury', 'ni_kidney_injury'],
  'urea.high': ['rcpath', 'urea_creatinine', 'nhs_kidney_injury', 'ni_kidney_injury'],
  'potassium.low': ['rcpath', 'aafp_potassium', 'msd_low_potassium'],
  'potassium.high': ['rcpath', 'msd_high_potassium', 'aafp_potassium', 'bristol_potassium'],
  'sodium.low': ['rcpath', 'nbt_low_sodium', 'patient_low_sodium'],
  'sodium.high': ['rcpath', 'msd_high_sodium'],
  'calcium.low': ['uhnm_low_calcium', 'patient_low_calcium'],
  'calcium.high': ['rcpath', 'nbt_high_calcium'],
  'neutrophils.low': ['rcpath', 'norwich_neutropenia', 'healthdirect_neutropenia', 'nhs_sepsis'],
}

/**
 * The last two only say to whom the report should be shown. They make no medical statement,
 * so they have no source.
 */
export const ADVICE_SOURCES: Record<RecommendationId, SourceId[]> = {
  pressure_urgent: ['aha_pressure'],
  glucose_urgent: ['rcpath', 'nhs_high_sugar'],
  glucose_very_low: ['rcpath', 'nhs_low_sugar'],
  liver_urgent: ['rcpath', 'hse_liver', 'mayo_liver_failure'],
  quit_smoking: ['who_tobacco'],
  move_more: ['who_activity', 'who_activity_europe'],
  lose_weight: ['kz_obesity', 'cdc_weight', 'niddk_liver'],
  less_salt: ['who_diet', 'esc'],
  eat_well: ['who_diet', 'who_diet_europe', 'easl'],
  measure_pressure: ['esc', 'aha_pressure'],
  diabetes_checks: ['kz_t2d'],
  check_glucose: ['kz_prediabetes', 'ada'],
  glucose_raised: ['kz_prediabetes', 'ada'],
  lipids_outside: ['kz_lipids', 'nhs_cholesterol', 'medline_triglycerides'],
  check_lipids: ['cdc_cholesterol'],
  check_kidneys: ['kz_ckd', 'kdigo'],
  check_liver: ['easl'],
  pressure_high: ['esc', 'lothian_diary'],
  pressure_low: ['nhs_low_pressure'],
  glucose_high: ['kz_t2d', 'ada'],
  glucose_low: ['nhs_low_sugar'],
  liver_outside: ['kz_fatty_liver', 'aafp_liver', 'medline_alt'],
  pulse_outside: ['healthdirect_pulse'],
  underweight: ['who_diet_europe', 'nhs_malnutrition'],
  raised_estimates: [],
  routine_visit: [],
}

export const EMERGENCY_SOURCES: SourceId[] = ['aha_pressure']

/** The sources of the block on the risk within ten years (FR-32). */
export const SCORE2_SOURCES: SourceId[] = ['kz_lipids', 'esc_risk_categories', 'score2', 'heartscore']
