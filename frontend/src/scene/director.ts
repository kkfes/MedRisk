import cvd from '../assets/organs/cvd.bin?url'
import ckd from '../assets/organs/ckd.bin?url'
import fld from '../assets/organs/fld.bin?url'
import t2d from '../assets/organs/t2d.bin?url'
import { buildCloud, buildRings, hex, type Colour, type RingPlace } from './cells'
import { CellRenderer, type Place } from './renderer'
import { positionAt, type Stop } from './timeline'

const ORGAN_FILES: Record<string, string> = { cvd, t2d, ckd, fld }

/** The colour behind each shape; the first and the last leave the page as it is. */
const TINTS: Record<string, Colour> = {
  cvd: hex(0xffc9d3),
  t2d: hex(0xb9dbff),
  ckd: hex(0xdccafa),
  fld: hex(0xfbdcab),
}

const INTRO_SECONDS = 2.2
const MAX_DENSITY = 2

/**
 * Leads the cells through the start page. The page only marks the places: an
 * element with `data-cells="cvd"` is the box in which the heart stands, and its
 * `data-stage` section says for how long. The layout stays plain CSS, and the
 * cells follow it on every screen.
 */
export class Director {
  private readonly root: HTMLElement
  private readonly tint: HTMLElement
  private readonly renderer: CellRenderer
  private readonly fail: () => void
  private readonly cleanUp: Array<() => void> = []
  private slots: HTMLElement[] = []
  private stops: Stop[] = []
  private ringsKey = ''
  private frameId = 0
  private last = 0
  private time = 0
  private intro = 0
  private shown = 0
  private density = Math.min(MAX_DENSITY, window.devicePixelRatio || 1)
  private slowness = 0
  private readonly pointer = { x: -9999, y: -9999, strength: 0, target: 0, leanX: 0, leanY: 0 }

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, tint: HTMLElement, fail: () => void) {
    this.root = root
    this.tint = tint
    this.fail = fail
    this.renderer = new CellRenderer(canvas)

    const listen = <K extends keyof WindowEventMap>(
      type: K,
      handler: (event: WindowEventMap[K]) => void,
    ) => {
      window.addEventListener(type, handler, { passive: true })
      this.cleanUp.push(() => window.removeEventListener(type, handler))
    }
    listen('pointermove', (event) => {
      // A finger scrolls the page and does not hover over the cells.
      if (event.pointerType !== 'mouse') return
      this.pointer.x = event.clientX
      this.pointer.y = event.clientY
      this.pointer.target = 1
    })
    const leave = () => {
      this.pointer.target = 0
    }
    document.documentElement.addEventListener('pointerleave', leave)
    this.cleanUp.push(() => document.documentElement.removeEventListener('pointerleave', leave))

    const lost = (event: Event) => {
      event.preventDefault()
      this.fail()
    }
    canvas.addEventListener('webglcontextlost', lost)
    this.cleanUp.push(() => canvas.removeEventListener('webglcontextlost', lost))

    const observer = new ResizeObserver(() => this.measure())
    observer.observe(root)
    observer.observe(canvas)
    this.cleanUp.push(() => observer.disconnect())

    // Nothing is drawn while the reader is further down the page.
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(this.frameId)
      if (entry.isIntersecting) {
        this.last = 0
        this.frameId = requestAnimationFrame(this.step)
      } else {
        this.renderer.clear()
      }
    })
    visible.observe(root)
    this.cleanUp.push(() => visible.disconnect())

    this.measure()
    // Somebody who comes back to the middle of the page does not wait for the opening.
    if (window.scrollY > window.innerHeight / 2) this.intro = 1
    void this.load()
  }

  dispose(): void {
    cancelAnimationFrame(this.frameId)
    this.cleanUp.forEach((undo) => undo())
    this.cleanUp.length = 0
    this.renderer.dispose()
  }

  /** The heart is on the first screen, so it comes before the others. */
  private async load(): Promise<void> {
    const load = async (name: string) => {
      const response = await fetch(ORGAN_FILES[name])
      if (!response.ok) throw new Error(`The shape ${name} was not loaded.`)
      const cells = await response.arrayBuffer()
      if (this.cleanUp.length > 0) this.renderer.setShape(name, cells)
    }
    try {
      await load('cvd')
      await Promise.all(['t2d', 'ckd', 'fld'].map(load))
    } catch {
      if (this.cleanUp.length > 0) this.fail()
    }
  }

  private measure(): void {
    const width = this.root.clientWidth
    const height = window.innerHeight
    this.renderer.resize(width, height, this.density)
    this.renderer.setShape('cloud', buildCloud(width / height))
    this.slots = [...this.root.querySelectorAll<HTMLElement>('[data-cells]')]
    this.stops = this.slots.map((slot, index) => {
      const stage = slot.closest<HTMLElement>('[data-stage]')
      const box = (stage ?? slot).getBoundingClientRect()
      const top = box.top + window.scrollY
      if (box.height > height * 1.2 && slot.dataset.cells !== 'rings') {
        return { from: top, to: top + box.height - height }
      }
      const slotBox = slot.getBoundingClientRect()
      // The report is complete as soon as its circles are well on the screen.
      const line = slot.dataset.cells === 'rings' ? 0.6 : 0.5
      const middle = slotBox.top + window.scrollY + slotBox.height / 2 - height * line
      return index === 0 ? { from: 0, to: 0 } : { from: middle, to: middle }
    })
  }

  private place(slot: HTMLElement): Place {
    const box = slot.getBoundingClientRect()
    const name = slot.dataset.cells
    const flat = name === 'rings' || name === 'cloud'
    const sway = name === 't2d' ? 0.75 : 0.42
    return {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      scale: Math.min(box.width, box.height) / 2,
      yaw: flat ? 0 : Math.sin(this.time * 0.45) * sway + this.pointer.leanX * 0.35,
      pitch: flat ? 0 : 0.1 + Math.sin(this.time * 0.31) * 0.08 + this.pointer.leanY * 0.2,
    }
  }

  /** Reads the circles of the report from the page and builds them when they changed. */
  private updateRings(slot: HTMLElement): void {
    const box = slot.getBoundingClientRect()
    const scale = Math.min(box.width, box.height) / 2
    const rings = [...slot.querySelectorAll<HTMLElement>('[data-share]')].map((element) => {
      const ring = (element.querySelector('.ring') ?? element).getBoundingClientRect()
      return {
        x: (ring.left + ring.width / 2 - box.left - box.width / 2) / scale,
        y: -(ring.top + ring.height / 2 - box.top - box.height / 2) / scale,
        // The drawn circle has a radius of 52 in a box of 120.
        radius: (ring.width * (52 / 120)) / scale,
        share: Number(element.dataset.share),
        tone: element.dataset.tone ?? 'low',
      }
    })
    const key = rings
      .map((ring) => [ring.x, ring.y, ring.radius, ring.share].map((v) => v.toFixed(3)) + ring.tone)
      .join()
    if (key === this.ringsKey || rings.length === 0) return
    this.ringsKey = key
    const styles = getComputedStyle(this.root)
    const places: RingPlace[] = rings.map(({ tone, ...ring }) => {
      const value = styles.getPropertyValue(`--color-fill-${tone.replace('_', '-')}`).trim()
      return { ...ring, colour: hex(parseInt(value.slice(1), 16) || 0) }
    })
    this.renderer.setShape('rings', buildRings(places))
  }

  /** Draws less sharply on a slow device and gives up when that is not enough. */
  private watchSpeed(seconds: number): void {
    this.slowness = Math.max(0, this.slowness + (seconds > 1 / 28 ? 1 : -0.5))
    if (this.slowness < 45) return
    this.slowness = 0
    if (this.density > 1) {
      this.density = Math.max(1, this.density - 0.5)
      this.measure()
    } else {
      this.fail()
    }
  }

  private readonly step = (now: number): void => {
    this.frameId = requestAnimationFrame(this.step)
    const elapsed = this.last === 0 ? 1 / 60 : (now - this.last) / 1000
    this.last = now
    // A tab that was in the background is not a slow device.
    if (elapsed < 0.4) this.watchSpeed(elapsed)
    const seconds = Math.min(elapsed, 0.1)
    this.time += seconds
    this.render(seconds)
  }

  private render(seconds: number): void {
    if (this.slots.length === 0 || !this.renderer.has('cvd')) return
    const { index, progress } = positionAt(this.stops, window.scrollY)
    // The shapes follow the scroll position softly, the boxes exactly.
    const target = index + progress
    this.shown += (target - this.shown) * (1 - Math.exp(-seconds * 11))
    if (Math.abs(target - this.shown) > 1.2 || Math.abs(target - this.shown) < 0.0005) {
      this.shown = target
    }

    const pointer = this.pointer
    const ease = 1 - Math.exp(-seconds * 6)
    pointer.strength += (pointer.target - pointer.strength) * ease
    const leanX = pointer.target ? (pointer.x / window.innerWidth) * 2 - 1 : 0
    const leanY = pointer.target ? (pointer.y / window.innerHeight) * 2 - 1 : 0
    pointer.leanX += (leanX - pointer.leanX) * ease
    pointer.leanY += (leanY - pointer.leanY) * ease

    const first = Math.min(this.slots.length - 1, Math.floor(this.shown))
    const second = Math.min(this.slots.length - 1, first + 1)
    const nameOf = (at: number) => this.slots[at].dataset.cells ?? 'cloud'
    for (const at of [first, second]) {
      if (nameOf(at) === 'rings') this.updateRings(this.slots[at])
    }
    const ready = (name: string) => (this.renderer.has(name) ? name : 'cloud')
    // The circles belong to the text around them, so they form in their final place.
    const pace = nameOf(second) === 'rings' ? 0.8 : 1
    const travel = Math.min(1, Math.max(0, (target - first) / pace))
    this.paintTint(nameOf(first), nameOf(second), first, this.shown - first)

    this.intro = Math.min(1, this.intro + seconds / INTRO_SECONDS)
    const opening = this.intro < 1 && first === 0
    const fromPlace = this.place(this.slots[first])
    // The heart gathers close to its place, so that the text next to it stays free.
    if (opening) fromPlace.scale *= 0.3
    this.renderer.draw({
      from: opening ? 'cloud' : ready(nameOf(first)),
      to: opening ? 'cvd' : ready(nameOf(second)),
      progress: opening ? this.intro : this.shown - first,
      fromPlace,
      toPlace: this.place(this.slots[opening ? first : second]),
      travel: opening ? this.intro : travel,
      time: this.time,
      pointer,
      beating: 'cvd',
    })
  }

  private paintTint(from: string, to: string, first: number, progress: number): void {
    // The heart of the first screen stands on the gradient of the site.
    const a = first === 0 ? undefined : TINTS[from]
    const b = TINTS[to]
    const colour = a ?? b
    if (!colour) {
      this.tint.style.opacity = '0'
      return
    }
    const other = b ?? colour
    const mixed = colour.map((v, i) => Math.round((v + (other[i] - v) * progress) * 255))
    this.tint.style.backgroundColor = `rgb(${mixed.join(' ')})`
    this.tint.style.opacity = String((a ? 1 - progress : 0) + (b ? progress : 0))
  }
}
