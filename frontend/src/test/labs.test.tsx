/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { choose, next, skipToLast, typeAnswer } from './answers'
import { MockMedRiskApi } from '../api/mock'
import { t } from '../i18n'
import { en } from '../i18n/en'
import { interpret, isInheritedLdlPossible, otherStatus, questionnaireAnswers, type LabEntry, urgentId } from '../labs/interpret'
import { parseReport } from '../labs/parse'
import { FileError, readPdfLines, toLines } from '../labs/readPdf'
import { LAB_TESTS } from '../labs/tests'

// jsdom has no workers: the library then reads the file in the same thread.
vi.mock('../labs/pdfWorker', async () => {
  await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs')
  return { createPdfWorker: () => null }
})

const PDF = readFileSync('src/test/fixtures/lab-report.pdf')
const pdfFile = (content: BlobPart = new Uint8Array(PDF)) =>
  new File([content], 'report.pdf', { type: 'application/pdf' })

const read = (...lines: string[]) => parseReport(lines)
const only = (...lines: string[]) => read(...lines).entries.map((entry) => [entry.testId, entry.value, entry.unit])

describe('the lines of a laboratory report', () => {
  it.each([
    ['Глюкоза 5,4 ммоль/л 3,3 - 5,5', 'glucose', '5.4', 'mmol/L', { low: 3.3, high: 5.5 }],
    ['Глюкоза (сыворотка) 5,4 3,3–5,5 ммоль/л', 'glucose', '5.4', 'mmol/L', { low: 3.3, high: 5.5 }],
    ['Глюкоза, ммоль/л 5,4 от 3,3 до 5,5', 'glucose', '5.4', 'mmol/L', { low: 3.3, high: 5.5 }],
    ['3 Глюкоза 5.4 N (3.3-5.5) ммоль / л', 'glucose', '5.4', 'mmol/L', { low: 3.3, high: 5.5 }],
    ['Glucose, fasting 95 mg/dL 70 - 99', 'glucose', '95', 'mg/dL', { low: 70, high: 99 }],
    ['Лейкоциты (WBC) 6,2 10*9/л 4,0-9,0', 'leukocytes', '6.2', '10⁹/L', { low: 4, high: 9 }],
    // Rows of the example reports that laboratories publish.
    ['Гемоглобин 11.0* г/дл 11.7 – 15.5', 'hemoglobin', '11.0', 'g/dL', { low: 11.7, high: 15.5 }],
    ['PLT (тромбоциты) 240,00 х109 /л 180,00 - 320,00', 'platelets', '240.00', '10⁹/L', { low: 180, high: 320 }],
    ['Лейкоциты (WBC): 5,24 ×10⁹/л', 'leukocytes', '5.24', '10⁹/L', undefined],
    ['WHITE BLOOD CELL COUNT 8.1 3.8-10.8 Thousand/uL MI', 'leukocytes', '8.1', '10⁹/L', { low: 3.8, high: 10.8 }],
    ['HDL CHOLESTEROL 70 > OR = 46 mg/dL MI', 'hdl', '70', 'mg/dL', { low: 46, high: null }],
    ['TSH 1.45 mIU/L 01', 'tsh', '1.45', 'mIU/L', undefined],
    ['Лейкоциты 6,2 10 9 /л 4,0-9,0', 'leukocytes', '6.2', '10⁹/L', { low: 4, high: 9 }],
    ['Лейкоциты 6,2 х10⁹/л 4,0-9,0', 'leukocytes', '6.2', '10⁹/L', { low: 4, high: 9 }],
    ['WBC 6.2 10^3/uL 4.0-10.0', 'leukocytes', '6.2', '10⁹/L', { low: 4, high: 10 }],
    ['Тромбоциты 210 тыс/мкл 150-400', 'platelets', '210', '10⁹/L', { low: 150, high: 400 }],
    ['Эритроциты 4,8 10^12/л 3,9 - 5,1', 'erythrocytes', '4.8', '10¹²/L', { low: 3.9, high: 5.1 }],
    ['Hemoglobin 13.9 g/dL 12.0 - 16.0', 'hemoglobin', '13.9', 'g/dL', { low: 12, high: 16 }],
    ['Гликированный гемоглобин HbA1c 5,6 % < 6,0', 'hba1c', '5.6', '%', { low: null, high: 6 }],
    ['ТТГ 2,1 мкМЕ/мл 0,4 - 4,0', 'tsh', '2.1', 'mIU/L', { low: 0.4, high: 4 }],
    ['25(OH)D, витамин Д 32 нг/мл 30-100', 'vitamin_d', '32', 'ng/mL', { low: 30, high: 100 }],
    ['25-OH Vitamin D 32 ng/mL 30-100', 'vitamin_d', '32', 'ng/mL', { low: 30, high: 100 }],
    ['С-реактивный белок < 0,6 мг/л < 5,0', 'crp', '0.6', 'mg/L', { low: null, high: 5 }],
    ['ЛПНП прямой метод 2,9 ммоль/л < 3,0', 'ldl', '2.9', 'mmol/L', { low: null, high: 3 }],
    ['Мочевая кислота 310 мкмоль/л 150-350', 'uric_acid', '310', 'µmol/L', { low: 150, high: 350 }],
  ])('reads "%s"', (line, testId, value, unit, printedRange) => {
    expect(read(line).entries).toEqual([{ testId, value, unit, printedRange }])
  })

  it('takes the only unit that fits when none is printed', () => {
    expect(only('Гемоглобин 145 130-160')).toEqual([['hemoglobin', '145', 'g/L']])
    expect(only('Гемоглобин 14,5 13,0-16,0')).toEqual([['hemoglobin', '14.5', 'g/dL']])
    // 45 can be ng/mL or nmol/L.
    expect(read('Витамин D 45')).toMatchObject({ entries: [], unread: ['vitamin_d'] })
  })

  it.each([
    ['Витамин D 25 нг/мл дефицит < 20, недостаточность 20 - 30'],
    ['Витамин D 25 нг/мл < 20 дефицит', '20 - 30 недостаточность'],
    ['Гемоглобин 125 г/л М: 130 - 160 Ж: 120 - 140'],
    ['Гемоглобин 125 г/л 130 - 160', 'Ж: 120 - 140'],
    // The step beside the value is not the normal one.
    ['желательный', 'Холестерин общий 5,9 5,2 - 6,2 - ммоль/л', 'пограничный'],
    ['Холестерин общий 5,9 5,2 - 6,2 ммоль/л'],
  ])('does not take one step of a scale for the normal range: "%s"', (...lines) => {
    const { entries } = read(...lines)
    expect(entries).toHaveLength(1)
    expect(entries[0].printedRange).toBeUndefined()
  })

  it.each([
    'Билирубин прямой 2,1 мкмоль/л < 5,0',
    'Холестерин не-ЛПВП 3,1 ммоль/л < 3,8',
    'Холестерин ЛПОНП 0,6 ммоль/л < 1,0',
    'СКФ по креатинину 95 мл/мин/1,73 м2 > 90',
    'Глюкоза через 2 часа после нагрузки 7,1 ммоль/л < 7,8',
    'Коэффициент атерогенности 2,8 < 3,0',
    'UREA NITROGEN (BUN) 13 7-25 mg/dL 01',
    'Дельта-гемоглобин (Delta-He) 3,4 %',
    'Антитела к тромбоцитам 12 Ед/л < 20',
    'Общая железосвязывающая способность 60 мкмоль/л 45-77',
  ])('leaves out a different test: "%s"', (line) => {
    expect(read(line)).toMatchObject({ entries: [], unread: [] })
  })

  it('reads a name that is broken over several lines', () => {
    const hdl = [['hdl', '1.2', 'mmol/L']]
    expect(only('Холестерин липопротеинов', '1,2 ммоль/л 1,0-2,1', 'высокой плотности')).toEqual(hdl)
    expect(only('Холестерин липопротеинов высокой', 'плотности 1,2 ммоль/л > 1,0')).toEqual(hdl)
    expect(only('Холестерин липопротеинов 1,2 ммоль/л > 1,0', 'высокой плотности')).toEqual(hdl)
    expect(only('Билирубин 2,1 мкмоль/л < 5', 'прямой')).toEqual([])
    expect(only('Средняя концентрация', 'гемоглобина 130 г/л 120-140')).toEqual([])
  })

  it('reads every row of a blood count, also with a name that ends under the value', () => {
    // The layout of a report that a user sent: 9 tests, of which only 4 were shown.
    const report = read(
      'Гематокрит 36.0 % 35.0 - 45.0',
      'Гемоглобин 11.7 г/дл 11.7 - 15.5',
      'Эритроциты 4.24 мнл/мкл 3.80 - 5.10',
      'MCV (ср.объем эритр) 84.9 фл 81.0 - 100.0',
      'RDW (шир.распред. 13.8 % 11.6 - 14.8',
      'эритр)',
      'MCH (ср. содер. Hb в 27.6 пг',
      'эр.) 27.0 - 34.0',
      'MCHC (ср. конц. Hb в 32.5 г/дл 32.0 - 36.0',
      'эр.)',
      'Тромбоциты 326 тыс/мкл 150 - 400',
      'Лейкоциты 6.90 тыс/мкл 4.50 - 11.00',
    )
    expect(report).toMatchObject({ unread: [], others: [] })
    expect(report.entries).toHaveLength(9)
    expect(report.entries).toContainEqual({
      testId: 'mch', value: '27.6', unit: 'pg', printedRange: { low: 27, high: 34 },
    })
    expect(report.entries).toContainEqual({
      testId: 'rdw', value: '13.8', unit: '%', printedRange: { low: 11.6, high: 14.8 },
    })
  })

  it.each([
    [['Лимфоциты, % 28* % 19.0 – 37.0'], 'Лимфоциты', '28', '%', { low: 19, high: 37 }],
    [['Кальций общий 2,50 ммоль/л 2,20 - 2,65'], 'Кальций общий', '2.50', 'mmol/L', { low: 2.2, high: 2.65 }],
    [['Витамин В12 (цианокобаламин) 500 пг/мл'], 'Витамин В12 (цианокобаламин)', '500', 'пг/мл', undefined],
    [['СКФ, CKD-EPI 118,02 мл/мин/1,73 м2 > 60,00'], 'СКФ, CKD-EPI', '118.02', 'мл/мин/1.73 м2', { low: 60, high: null }],
    [['анти-ТПО < 0,25 МЕ/мл < 5,61'], 'анти-ТПО', '<0.25', 'МЕ/мл', { low: null, high: 5.61 }],
    [['Гетерогенность эритроцитов (RDW-SD) 44,8 фл 35,3 - 48,7'], 'Гетерогенность эритроцитов (RDW-SD)', '44.8', 'fL', { low: 35.3, high: 48.7 }],
    [['Сегментоядерные', '54 % 47 – 72', 'нейтрофилы'], 'Сегментоядерные нейтрофилы', '54', '%', { low: 47, high: 72 }],
    // The name holds a number, or a column with an older result: do not guess.
    [['CA 125 20,3 Ед/мл 0 - 35'], 'CA 125', '', 'Ед/мл', { low: 0, high: 35 }],
  ])('shows an unknown test as printed: %j', (lines, name, value, unit, printedRange) => {
    expect(read(...lines)).toEqual({
      entries: [], unread: [], sex: '', takenOn: '', others: [{ name, value, unit, printedRange, sample: 'blood' }],
    })
  })

  it.each([
    'Дата рождения: 01.01.2000 (24 г.) Пол: М',
    'тел.: 8 727 100 - 200',
    'Возраст: 35 лет 18 - 60',
    'Стр. 2 из 11',
    'Target for non-HDL cholesterol is 30 mg/dL higher than',
    'Концентрация белка выше 400 нг/мл у мужчин и выше 200 нг/мл у женщин',
    '20 - 30 нг/мл недостаточность',
    'ABSOLUTE BLASTS DNR 0 cells/uL',
  ])('takes no result from "%s"', (line) => {
    expect(read(line)).toMatchObject({ entries: [], others: [] })
  })

  it('keeps the results of urine apart, and a repeated test with another value', () => {
    const report = read(
      'Глюкоза 5,0 ммоль/л 3,9 - 5,5', 'Глюкоза после нагрузки 7,1 ммоль/л < 7,8',
      'Общий анализ мочи', 'Эритроциты 1,0 кл/мкл < 16,0', 'AMPHETAMINES 1000 ng/mL',
    )
    expect(report.entries).toHaveLength(1)
    expect(report.others).toMatchObject([
      { name: 'Глюкоза после нагрузки', value: '7.1', sample: 'blood' },
      { name: 'Эритроциты', value: '1.0', sample: 'urine' },
    ])
  })

  it('skips urine and goes on with the next blood section', () => {
    expect(
      only('Общий анализ мочи', 'Глюкоза 1,5 ммоль/л 0-0,8', 'Биохимия крови', 'Глюкоза 5,0 ммоль/л'),
    ).toEqual([['glucose', '5.0', 'mmol/L']])
  })

  it('reports a recognised test with a value that makes no sense', () => {
    expect(read('Глюкоза 540 ммоль/л 3,3-5,5')).toMatchObject({ entries: [], unread: ['glucose'] })
    expect(read('Глюкоза норма 3,3-5,5 ммоль/л')).toMatchObject({ entries: [], unread: ['glucose'] })
  })

  it('tells the number of a row from a value that begins its line', () => {
    expect(only('16 мм/ч < 20', 'СОЭ (по Вестергену)')).toEqual([['esr', '16', 'mm/h']])
    expect(only('326 тыс/мкл 150 - 400', 'Тромбоциты')).toEqual([['platelets', '326', '10⁹/L']])
    expect(only('16 Глюкоза 5,4 ммоль/л')).toEqual([['glucose', '5.4', 'mmol/L']])
  })

  it('finds the sex of the person', () => {
    expect(read('Пациент: Образец', 'Пол: Ж').sex).toBe('female')
    expect(read('Пол мужской').sex).toBe('male')
    expect(read('Глюкоза 5').sex).toBe('')
  })
})

describe('the comparison with the range', () => {
  const entry = (testId: LabEntry['testId'], value: string, unit: string): LabEntry => ({ testId, value, unit })

  it('counts a limit as normal and prefers the printed range', () => {
    const glucose = entry('glucose', '5.5', 'mmol/L')
    expect(interpret(glucose, '').status).toBe('normal')
    expect(interpret({ ...glucose, value: '5,6' }, '').status).toBe('high')
    expect(interpret({ ...glucose, value: '5.6', printedRange: { low: 3.9, high: 6.1 } }, '').status).toBe('normal')
  })

  it('uses the unit and the sex', () => {
    const hemoglobin = entry('hemoglobin', '12.5', 'g/dL')
    expect(interpret(hemoglobin, 'female')).toMatchObject({ status: 'normal', range: { low: 12, high: 16 } })
    expect(interpret(hemoglobin, 'male').status).toBe('low')
    expect(interpret(hemoglobin, '').status).toBeNull()
  })

  it('takes the side of an urgent value from its own limit, in every unit', () => {
    expect(urgentId(entry('potassium', '2.5', 'mmol/L'))).toBe('potassium.low')
    expect(urgentId(entry('potassium', '2.6', 'mmol/L'))).toBeNull()
    expect(urgentId(entry('creatinine', '4.1', 'mg/dL'))).toBe('creatinine.high')
    expect(urgentId(entry('platelets', '1000', '10⁹/L'))).toBe('platelets.high')
    expect(urgentId(entry('crp', '', 'mg/L'))).toBeNull()
  })

  it('marks urgent values and the diabetes range, whatever the printed range is', () => {
    const printedRange = { low: 0, high: 100 }
    expect(interpret({ ...entry('potassium', '6.5', 'mmol/L'), printedRange }, '').urgent).toBe(true)
    expect(interpret(entry('potassium', '6.4', 'mmol/L'), '').urgent).toBe(false)
    expect(interpret({ ...entry('hba1c', '6.5', '%'), printedRange }, '').diabetesRange).toBe(true)
    expect(interpret(entry('glucose', '126.2', 'mg/dL'), '').diabetesRange).toBe(true)
  })

  it('thinks of an inherited cause only above the limit for LDL, in every unit', () => {
    expect(isInheritedLdlPossible(entry('ldl', '4.9', 'mmol/L'))).toBe(false)
    expect(isInheritedLdlPossible(entry('ldl', '5', 'mmol/L'))).toBe(true)
    expect(isInheritedLdlPossible(entry('ldl', '190', 'mg/dL'))).toBe(true)
    expect(isInheritedLdlPossible(entry('total_cholesterol', '8', 'mmol/L'))).toBe(false)
  })

  it('judges an unknown test only by its printed range', () => {
    const other = { name: 'X', unit: '', sample: 'blood' } as const
    const range = { low: 2, high: 5 }
    expect(otherStatus({ ...other, value: '6', printedRange: range })).toBe('high')
    expect(otherStatus({ ...other, value: '6' })).toBeNull()
    expect(otherStatus({ ...other, value: '', printedRange: range })).toBeNull()
    expect(otherStatus({ ...other, value: '<4', printedRange: range })).toBeNull()
    expect(otherStatus({ ...other, value: '<4', printedRange: { low: null, high: 5 } })).toBe('normal')
    expect(otherStatus({ ...other, value: '>90', printedRange: { low: 60, high: null } })).toBe('normal')
  })

  it('gives no result for an unfinished number', () => {
    for (const value of ['', '5.', 'abc', '-3']) {
      expect(interpret(entry('glucose', value, 'mmol/L'), '').status).toBeNull()
    }
  })

  it('converts the values for the questionnaire and leaves out what it would reject', () => {
    expect(
      questionnaireAnswers([
        entry('glucose', '100', 'mg/dL'),
        entry('hdl', '1,234', 'mmol/L'),
        entry('total_cholesterol', '1.5', 'mmol/L'),
        entry('hemoglobin', '140', 'g/L'),
      ]),
    ).toEqual({ fasting_glucose: '5.55', hdl_cholesterol: '1.23' })
  })

  it('takes the liver values too, GGT from the results without an explanation', () => {
    const ggt = (value: string, unit = 'U/L') => ({ name: 'GGT', value, unit, sample: 'blood' as const })
    const entries = [entry('alt', '34', 'U/L'), entry('triglycerides', '150', 'mg/dL')]
    expect(questionnaireAnswers(entries, null, [ggt('28,5')])).toEqual({
      alt: '34',
      triglycerides: '1.69',
      ggt: '28.5',
    })
    expect(questionnaireAnswers([], null, [ggt('<3')])).toEqual({})
    expect(questionnaireAnswers([], null, [ggt('28', 'mmol/L')])).toEqual({})
  })

  it('has a name for every test, and advice wherever it explains a result', () => {
    for (const { id } of LAB_TESTS) {
      expect(en).toHaveProperty([`labs.${id}`])
      for (const side of ['low', 'high']) {
        expect(`labs.${id}.${side}` in en).toBe(`labs.${id}.${side}_advice` in en)
      }
    }
  })
})

describe('the PDF reader', () => {
  it('reads the example report', async () => {
    const report = parseReport(await readPdfLines(pdfFile()))
    expect(report.sex).toBe('female')
    expect(report.takenOn).toBe('2026-12-12')
    expect(report.unread).toEqual([])
    expect(Object.fromEntries(report.entries.map(({ testId, value }) => [testId, value]))).toEqual({
      hemoglobin: '108', hematocrit: '38.2', erythrocytes: '4.31', leukocytes: '6.4',
      platelets: '265', esr: '12', glucose: '7.3', hba1c: '6.7', total_cholesterol: '6.42',
      hdl: '1.08', ldl: '4.31', triglycerides: '2.10', alt: '24', creatinine: '71',
      mch: '25.1', bilirubin: '9.8', vitamin_d: '17.4', crp: '0.6',
    })
    expect(report.entries.every((entry) => entry.printedRange)).toBe(true)
  })

  it('reads a text once that is printed twice to look bold', () => {
    const piece = (text: string, x: number, y = 600) => ({ text, x, y, right: x + 10, height: 8 })
    expect(toLines([piece('ALT', 41), piece('24', 210), piece('24', 210.3), piece('24', 300)])).toEqual([
      'ALT 24 24',
    ])
  })

  it('says that a file is not a PDF', async () => {
    await expect(readPdfLines(pdfFile('hello'))).rejects.toEqual(new FileError('not_pdf'))
  })
})

describe('the lab results page', () => {
  function renderPage() {
    const user = userEvent.setup()
    const api = new MockMedRiskApi()
    const createAssessment = vi.spyOn(api, 'createAssessment')
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={api}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    return { user, createAssessment }
  }

  it('shows what is outside the range with advice, and fills the questionnaire', async () => {
    const { user, createAssessment } = renderPage()
    await user.upload(screen.getByLabelText('PDF or photo of your results'), pdfFile())

    expect(await screen.findByText('9 of 20 values are outside their range.')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Several values need attention' }),
    ).toBeInTheDocument()
    // Tests that MedRisk does not know stand in the table too.
    expect(screen.getByRole('row', { name: /^Билирубин прямой 2.1 µmol\/L up to 5/ })).toHaveTextContent('Normal')
    expect(screen.getByRole('row', { name: /^Глюкоза \(urine\) 0 mmol\/L/ })).toBeInTheDocument()
    const glucose = screen.getByRole('article', { name: 'Glucose' })
    expect(glucose).toHaveTextContent('Above the range')
    expect(glucose).toHaveTextContent('Your value: 7.3 mmol/L. Range: 3.9 to 6.1.')
    expect(glucose).toHaveTextContent(t('labs.diabetes_range'))
    expect(glucose).toHaveTextContent(t('labs.glucose.high_advice'))
    expect(screen.queryByRole('article', { name: 'Creatinine (kidneys)' })).toBeNull()
    expect(screen.getByLabelText('Female')).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Continue to the questionnaire' }))
    await typeAnswer(user, 'age', '52')
    await next(user)
    expect(screen.getByLabelText('Female')).toBeChecked()
    await next(user)
    await typeAnswer(user, 'height', '165')
    await next(user)
    await typeAnswer(user, 'weight', '70')
    await next(user)
    for (const id of ['smoking', 'physical_activity', 'hypertension', 'diabetes', 'gestational_diabetes', 'family_diabetes', 'family_heart'] as const) {
      await choose(user, id, 'no')
    }
    await skipToLast(user)
    await user.click(screen.getByRole('button', { name: 'Calculate my risk' }))
    expect(createAssessment).toHaveBeenCalledWith(
      expect.objectContaining({ total_cholesterol: 6.42, hdl_cholesterol: 1.08, fasting_glucose: 7.3 }),
    )
  })

  it('moves the focus together with the result, not a moment later', async () => {
    const { user } = renderPage()
    // The file is read in the background, so React can delay everything that is not a layout effect.
    const seen = new Promise<[Element | null, Element | null]>((resolve) => {
      new MutationObserver((_changes, observer) => {
        const result = screen.queryByText(/^Tests found: 20\./)
        if (result) {
          observer.disconnect()
          resolve([result.closest('p'), document.activeElement])
        }
      }).observe(document.body, { childList: true, subtree: true })
    })

    await user.upload(screen.getByLabelText('PDF or photo of your results'), pdfFile())

    const [result, focused] = await seen
    expect(focused).toBe(result)
  })

  it('moves to the result after every upload and says beside the file that it is read', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
    const { user } = renderPage()
    const input = screen.getByLabelText('PDF or photo of your results')
    await user.upload(input, pdfFile())

    const result = (await screen.findByText(/^Tests found: 20\./)).closest('p')
    expect(result).toHaveFocus()
    expect(scroll.mock.instances).toEqual([result])
    expect(screen.getByText('The file is read: report.pdf')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show the result' }))
    expect(scroll).toHaveBeenCalledTimes(2)
    await user.upload(input, pdfFile())
    await vi.waitFor(() => expect(scroll).toHaveBeenCalledTimes(3))

    await user.click(screen.getByRole('button', { name: 'Remove all values' }))
    expect(screen.queryByRole('button', { name: 'Show the result' })).toBeNull()
    scroll.mockRestore()
  })

  it('works by hand: a typed value is judged at once and can be removed', async () => {
    const { user } = renderPage()
    await user.selectOptions(screen.getByLabelText('Add a test by hand'), 'Haemoglobin')
    const row = screen.getByRole('row', { name: /^Haemoglobin/ })
    await user.type(within(row).getByRole('textbox'), '75')
    expect(row).toHaveTextContent('Select your sex above')
    await user.click(screen.getByRole('button', { name: 'Select your sex' }))
    expect(screen.getByLabelText('Female')).toHaveFocus()
    await user.click(screen.getByLabelText('Male'))
    expect(screen.queryByRole('button', { name: 'Select your sex' })).toBeNull()
    expect(row).toHaveTextContent('Below the range')
    expect(screen.getByRole('alert')).toHaveTextContent('Contact a doctor today')
    const card = screen.getByRole('article', { name: 'Haemoglobin' })
    for (const part of ['why', 'do', 'call'] as const) {
      expect(card).toHaveTextContent(t(`urgent.hemoglobin.low.${part}`))
    }
    expect(card).not.toHaveTextContent(t('labs.hemoglobin.low_advice'))
    await user.click(within(row).getByRole('button', { name: 'Remove Haemoglobin' }))
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('does not wait for the sex to report an urgent value, and links to its advice', async () => {
    const { user } = renderPage()
    await user.selectOptions(screen.getByLabelText('Add a test by hand'), 'Haemoglobin')
    await user.type(screen.getByRole('textbox', { name: /^Haemoglobin/ }), '75')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Haemoglobin: 75 g/L')
    expect(within(alert).getByRole('link', { name: 'Haemoglobin' })).toHaveAttribute('href', '#finding-hemoglobin')
    expect(document.querySelector('#finding-hemoglobin')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Haemoglobin' })).toHaveTextContent('Below the range')
  })

  it('gives an urgent glucose no advice that allows to wait', async () => {
    const { user } = renderPage()
    await user.selectOptions(screen.getByLabelText('Add a test by hand'), 'Glucose')
    await user.type(screen.getByRole('textbox', { name: /^Glucose/ }), '28')
    const card = screen.getByRole('article', { name: 'Glucose' })
    expect(card).toHaveTextContent(t('urgent.glucose.high.do'))
    expect(card).not.toHaveTextContent(t('labs.diabetes_range'))
    expect(card).not.toHaveTextContent(t('labs.glucose.high'))
  })

  it('explains why a file could not be read', async () => {
    const { user } = renderPage()
    await user.upload(screen.getByLabelText('PDF or photo of your results'), pdfFile('hello'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PDF or a photo.')
    expect(screen.queryByRole('button', { name: 'Show the result' })).toBeNull()
  })
})
