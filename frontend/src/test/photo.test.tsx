import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { MockMedRiskApi } from '../api/mock'
import { t } from '../i18n'
import { parseReport } from '../labs/parse'
import { findBoxes, slopeOf } from '../labs/photo/detect'
import type { Box, Picture } from '../labs/photo/image'
import { decode, readPicture, type Model } from '../labs/photo/readPicture'
import { repairText } from '../labs/photo/repair'
import type { PhotoAnswer } from '../labs/photo/worker'

const loadPicture = vi.hoisted(() => vi.fn())
const answers = vi.hoisted(() => ({ list: [] as unknown[], terminated: 0 }))
vi.mock('../labs/photo/loadPicture', () => ({ loadPicture, toPicture: vi.fn() }))
// jsdom has neither workers nor pictures: the worker answers what the test prepared.
vi.mock('../labs/photo/createWorker', () => ({
  createPhotoWorker: () => {
    const worker = {
      onmessage: null as ((event: { data: PhotoAnswer }) => void) | null,
      postMessage() {
        const answer = answers.list.shift() as PhotoAnswer
        queueMicrotask(() => worker.onmessage?.({ data: answer }))
      },
      terminate: () => (answers.terminated += 1),
    }
    return worker
  },
}))

const blank = (width: number, height: number): Picture => ({
  width, height, data: new Uint8ClampedArray(width * height * 4).fill(255),
})

describe('the repair of recognised text', () => {
  it.each([
    ['Эритроциты (RBC) 4,31 10%/n 3,80-5,10', 'Эритроциты (RBC) 4,31 10^/л 3,80-5,10'],
    ['Тромбоциты 230 10^9/π 165-396', 'Тромбоциты 230 10^9/л 165-396'],
    ['Лейкоциты 6.90TЫC/MКЛ', 'Лейкоциты 6.90 тыс/мкл'],
    ['Билирубин 9,8 MKMOLb/Л', 'Билирубин 9,8 мкмоль/л'],
    ['СОЭ 4 MM/4', 'СОЭ 4 мм/ч'],
    ['МCНС 339,0 r/π', 'MCHC 339,0 г/л'],
    ['Гемоглобин (HЬA1c) 6,7 %', 'Гемоглобин (HbA1c) 6,7 %'],
    ['Холестерин-LПНП 3,95', 'Холестерин-ЛПНП 3,95'],
    ['Глюкоза 7.3 ММОЛЫ/Л', 'Глюкоза 7.3 ммоль/л'],
    ['MCH 25.1 nr 27.0-34.0', 'MCH 25.1 пг 27.0-34.0'],
    ['GLUCOSE 99 mg/dL', 'GLUCOSE 99 mg/dL'],
  ])('turns "%s" into "%s"', (line, repaired) => {
    expect(repairText(line)).toBe(repaired)
  })
})

describe('the lines of a photo', () => {
  const read = (...lines: string[]) => parseReport(lines, true)

  it('does not take the range for a value that was not recognised', () => {
    expect(read('ЛПНП ммоль/л < 3,0')).toMatchObject({ entries: [], unread: ['ldl'] })
    expect(read('СРБ < 0,6 мг/л < 5,0').entries).toMatchObject([{ testId: 'crp', value: '0.6' }])
  })

  it('does not take a comment for the result of an unclear row', () => {
    const report = read('Холестерин ЛПНП ? ммоль/л < 3,00', 'Холестерин ЛПНП: цель 2,5 ммоль/л < 3,0')
    expect(report).toMatchObject({ entries: [], unread: ['ldl'] })
  })

  it('asks for a value whose decimal point was probably lost', () => {
    expect(read('Глюкоза 54 ммоль/л 3,3 - 5,5')).toMatchObject({ entries: [], unread: ['glucose'] })
    expect(read('Лимфоциты 294 % 19,0 - 37,0').others).toMatchObject([{ value: '' }])
    expect(read('Тромбоциты 230 10^9/л 165 - 396,2').entries).toMatchObject([{ value: '230' }])
  })

  it('reads the range behind a unit that was not recognised', () => {
    expect(read('Гемоглобин 108 rin 120-140').entries).toEqual([
      { testId: 'hemoglobin', value: '108', unit: 'g/L', printedRange: { low: 120, high: 140 } },
    ])
  })

  it('asks for a number that stands alone beside its test', () => {
    expect(read('AST 4')).toMatchObject({ entries: [], unread: ['ast'] })
  })
})

describe('the recognition', () => {
  it('counts a sign once that goes on over several steps', () => {
    // Four steps of the signs "nothing", "1", "2" and the space.
    const steps = [[0, 0.9, 0, 0], [0, 0.9, 0, 0], [1, 0, 0, 0], [0, 0.7, 0, 0]]
    const result = decode(new Float32Array(steps.flat()), 4, ['', '1', '2'])
    expect(result.text).toBe('11')
    expect(result.certainty).toBeCloseTo(0.8)
  })

  it('finds a line of text with its slope', () => {
    const [width, height] = [200, 100]
    const text = new Float32Array(width * height)
    for (let x = 20; x < 180; x += 1) {
      for (let y = 0; y < 8; y += 1) text[(40 + y + Math.round(x * 0.1)) * width + x] = 0.9
    }
    const [box, ...rest] = findBoxes(text, width, height, blank(400, 200))
    expect(rest).toEqual([])
    expect(Math.tan(box.angle as number)).toBeCloseTo(0.1, 2)
    expect(box.cx).toBeCloseTo(200, 0)
    expect(box.width).toBeGreaterThan(320)
  })

  it('follows a sheet that was photographed from the side', () => {
    const boxes = Array.from({ length: 10 }, (_, index): Box => ({
      cx: 500, cy: index * 100, width: 400, height: 20, angle: Math.atan(0.01 + index * 0.002),
    }))
    expect(slopeOf(boxes)(0)).toBeCloseTo(0.01)
    expect(slopeOf(boxes)(900)).toBeCloseTo(0.028)
    expect(slopeOf([])(900)).toBe(0)
  })

  it('joins a part of a number with the box beside it, or gives it room', () => {
    const [width, height] = [400, 200]
    const text = new Float32Array(width * height)
    const fill = (x: number, y: number, w: number, h: number) => {
      for (let row = y; row < y + h; row += 1) text.fill(0.9, row * width + x, row * width + x + w)
    }
    fill(20, 20, 60, 12)
    fill(20, 60, 60, 12)
    fill(20, 100, 60, 12)
    fill(90, 24, 4, 4)
    fill(300, 64, 4, 4)
    const boxes = findBoxes(text, width, height, blank(width, height))
    expect(boxes).toHaveLength(4)
    expect(boxes[0].cx + boxes[0].width / 2).toBeGreaterThan(94)
    expect(boxes[3].height).toBeCloseTo(boxes[1].height)
  })

  it('marks a number that is read in two ways', async () => {
    const characters = ['', '1', '4', '7']
    const readings = [[2], [2], [1, 2], [2]]
    const detection: Model = async (_, width, height) => {
      const data = new Float32Array(width * height)
      // Two short texts in one row.
      for (const from of [40, 400]) {
        for (let y = 100; y < 112; y += 1) data.fill(1, y * width + from, y * width + from + 24)
      }
      return { data, dims: [1, 1, height, width] }
    }
    const recognition: Model = async () => {
      const signs = readings.shift() as number[]
      const data = new Float32Array(signs.length * 5)
      signs.forEach((sign, step) => { data[step * 5 + sign] = 1 })
      return { data, dims: [1, signs.length, 5] }
    }
    const lines = await readPicture(blank(512, 256), { detection, recognition, characters })
    expect(lines).toEqual(['4 ?'])
  })
})

describe('a photo on the lab results page', () => {
  const photo = (name = 'photo.jpg') => new File(['x'], name, { type: 'image/jpeg' })
  const revoke = vi.fn()

  beforeEach(() => {
    answers.list = []
    answers.terminated = 0
    revoke.mockClear()
    loadPicture.mockReset().mockImplementation(async () => blank(2, 2))
    let count = 0
    Object.assign(URL, { createObjectURL: () => `blob:photo-${(count += 1)}`, revokeObjectURL: revoke })
  })
  afterEach(() => {
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })

  function renderPage() {
    render(
      <MemoryRouter initialEntries={['/labs']}>
        <AppShell api={new MockMedRiskApi()}>
          <AppRoutes />
        </AppShell>
      </MemoryRouter>,
    )
    return { user: userEvent.setup(), input: screen.getByLabelText(t('labs.file_label')) }
  }

  it('reads several pages, asks to compare and shows the photos', async () => {
    answers.list = [
      { lines: ['Глюкоза 5,4 ммоль/л 3,3 - 5,5'] },
      { lines: ['Креатинин ? мкмоль/л 44 - 80', 'АЛТ 24 Ед/л < 33'] },
    ]
    const { user, input } = renderPage()
    await user.upload(input, [photo('1.jpg'), photo('2.jpg')])
    expect(await screen.findByText(/^Tests found: 2\./)).toBeInTheDocument()
    expect(screen.getByText(t('labs.photo_check'))).toBeInTheDocument()
    expect(screen.getByText(/add them by hand: Creatinine/)).toBeInTheDocument()
    expect(screen.getAllByRole('img', { hidden: true, name: /^Photo of your report/ })).toHaveLength(2)
    expect(answers.terminated).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Remove all values' }))
    expect(screen.queryByText(t('labs.photo_check'))).toBeNull()
    expect(revoke).toHaveBeenCalledTimes(2)
  })

  it('says why a photo could not be read', async () => {
    answers.list = [{ failed: true }]
    const { user, input } = renderPage()
    await user.upload(input, photo())
    expect(await screen.findByRole('alert')).toHaveTextContent(t('labs.error_no_reader'))

    loadPicture.mockRejectedValue(new Error('unknown format'))
    await user.upload(input, photo('photo.heic'))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t('labs.error_not_picture')))

    await user.upload(input, Array.from({ length: 6 }, () => photo()))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t('labs.error_too_many')))
  })
})
