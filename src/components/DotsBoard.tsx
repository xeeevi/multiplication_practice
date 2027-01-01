import { useEffect, useRef, type PointerEvent } from 'react'
import type { Board } from '../lib/dots/strokes'
import { beginStroke, endStroke, extendStroke, isWon } from '../lib/dots/strokes'
import { drawBoard } from '../lib/dots/render'
import { sounds, unlockSound } from '../lib/dots/sound'

interface Props {
  /** Changed in place while drawing. Pass a new `version` after changing it from outside. */
  board: Board
  version: number
  onWin: () => void
}

/** Height kept free for the bars above and below the board. */
const CHROME_HEIGHT = 230

export function DotsBoard({ board, version, onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef<number | null>(null)
  const { n } = board.puzzle

  function redraw() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) drawBoard(ctx, board, canvas.clientWidth / n)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const fit = () => {
      const size = Math.max(260, Math.min(canvas.parentElement!.clientWidth, window.innerHeight - CHROME_HEIGHT))
      const scale = window.devicePixelRatio || 1
      canvas.style.width = canvas.style.height = `${size}px`
      canvas.width = canvas.height = Math.round(size * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      drawBoard(ctx, board, size / n)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [board, n, version])

  function toBoard(e: { clientX: number; clientY: number }): [number, number] {
    const rect = canvasRef.current!.getBoundingClientRect()
    return [((e.clientX - rect.left) * n) / rect.width, ((e.clientY - rect.top) * n) / rect.height]
  }

  function handleDown(e: PointerEvent<HTMLCanvasElement>) {
    // One finger draws at a time; a resting palm must not restart the line.
    if (isWon(board) || board.current) return
    unlockSound()
    const result = beginStroke(board, ...toBoard(e))
    if (result === 'start') {
      pointer.current = e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (result === 'erase') sounds.cut()
    redraw()
  }

  function handleMove(e: PointerEvent<HTMLCanvasElement>) {
    if (!board.current || e.pointerId !== pointer.current) return
    // All the points since the last frame. Some browsers give an empty list.
    const points = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const p of points.length ? points : [e.nativeEvent]) {
      const { color } = board.current
      const result = extendStroke(board, ...toBoard(p))
      if (result === 'cut') sounds.cut()
      if (result === 'blocked') sounds.blocked()
      if (result === 'done') {
        if (isWon(board)) { sounds.win(); onWin() } else sounds.done(color)
        break
      }
    }
    redraw()
  }

  function handleUp(e: PointerEvent<HTMLCanvasElement>) {
    if (e.pointerId !== pointer.current) return
    pointer.current = null
    endStroke(board)
    redraw()
  }

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      className="mx-auto block touch-none select-none rounded-[28px] bg-[#fffdf7] shadow-[0_6px_0_#e0d5c8]"
    />
  )
}
