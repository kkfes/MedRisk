import { useEffect, useRef, type RefObject } from 'react'
import { Director } from './director'

/** The moving cells. `onFail` is called when the device cannot show them. */
export function CellScene({
  root,
  onFail,
}: {
  root: RefObject<HTMLElement | null>
  onFail: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const tint = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!root.current || !canvas.current || !tint.current) return
    try {
      const director = new Director(root.current, canvas.current, tint.current, onFail)
      return () => director.dispose()
    } catch {
      onFail()
    }
  }, [root, onFail])

  return (
    <>
      <div className="story__tint" ref={tint} aria-hidden="true" />
      <canvas className="story__cells" ref={canvas} aria-hidden="true" />
    </>
  )
}
