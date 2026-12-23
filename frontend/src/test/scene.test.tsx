import { readFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShell } from '../App'
import { MockMedRiskApi } from '../api/mock'
import { CELL_BYTES, CELL_COUNT, POSITION_RANGE, buildRings, packCells } from '../scene/cells'
import { positionAt } from '../scene/timeline'

function renderHome() {
  return render(
    <MemoryRouter>
      <AppShell api={new MockMedRiskApi()}>
        <AppRoutes />
      </AppShell>
    </MemoryRouter>,
  ).container
}

afterEach(() => vi.unstubAllGlobals())

describe('the start page without the moving cells', () => {
  it('shows a picture of every organ when there is no WebGL', () => {
    const page = renderHome()
    expect(page.querySelector('canvas')).toBeNull()
    expect(page.querySelectorAll('.organ img')).toHaveLength(4)
  })

  it('shows the pictures when the graphics cannot start', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {})
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const page = renderHome()
    expect(page.querySelector('canvas')).toBeNull()
    expect(page.querySelectorAll('.organ img')).toHaveLength(4)
  })

  it('does not move for people who switched animations off', () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockClear()
    vi.stubGlobal('WebGL2RenderingContext', class {})
    const matchMedia = window.matchMedia
    vi.stubGlobal('matchMedia', (query: string) => ({ ...matchMedia(query), matches: true }))
    expect(renderHome().querySelectorAll('.organ img')).toHaveLength(4)
    expect(getContext).not.toHaveBeenCalled()
  })
})

describe('the way through the page', () => {
  const stops = [
    { from: 0, to: 0 },
    { from: 1000, to: 1500 },
    { from: 2500, to: 2500 },
  ]

  it.each([
    [-50, 0, 0],
    [0, 0, 0],
    [250, 0, 0.25],
    [1000, 1, 0],
    [1500, 1, 0],
    [2000, 1, 0.5],
    [2500, 2, 0],
    [9000, 2, 0],
  ])('at %i pixels shows shape %i and %f of the way', (scroll, index, progress) => {
    expect(positionAt(stops, scroll)).toEqual({ index, progress })
  })
})

describe('the cells', () => {
  it.each(['cvd', 't2d', 'ckd', 'fld'])('has a complete file for %s', (organ) => {
    const file = readFileSync(`src/assets/organs/${organ}.bin`)
    expect(file.byteLength).toBe(CELL_COUNT * CELL_BYTES)
  })

  it('keeps the position of a cell', () => {
    const cells = packCells(1, () => ({
      position: [1, -0.5, 0.25],
      radius: 0.01,
      normal: [0, 0, 1],
      shade: 1,
      colour: [1, 0, 0],
    }))
    const x = (new DataView(cells).getInt16(0, true) / 32767) * POSITION_RANGE
    expect(x).toBeCloseTo(1, 3)
  })

  it('fills a circle clockwise from the top up to its share', () => {
    const count = 4000
    const view = new DataView(
      buildRings([{ x: 0, y: 0, radius: 1, share: 0.25, colour: [1, 0, 0] }], count),
    )
    let filled = 0
    for (let index = 0; index < count; index += 1) {
      const at = index * CELL_BYTES
      if (view.getUint8(at + 13) !== 0) continue
      filled += 1
      // A quarter of the circle lies at the top right.
      expect(view.getInt16(at, true)).toBeGreaterThanOrEqual(0)
      expect(view.getInt16(at + 2, true)).toBeGreaterThanOrEqual(0)
    }
    expect(filled / count).toBeCloseTo(0.25, 1)
  })
})
