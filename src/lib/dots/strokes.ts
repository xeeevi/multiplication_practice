// The drawing rules. A board is changed in place, because it follows the pen.
import type { Puzzle } from './types'
import { DOT_GAP, DOT_R, LINE_GAP, LINE_W, WALL_GAP } from './geometry'

/** Pen movement is checked in steps this long. */
const STEP = 0.05
/** The pen can start this far from the middle of a dot. */
const GRAB = DOT_R * 1.2
/** A line joins its second dot when it gets this close. */
const JOIN = DOT_R + LINE_W / 4
/** The pen can go this far into a dot's space and the line slides round it instead of stopping. */
const SLIDE = 0.25
/** A stopped line goes on when the pen comes back this close to its end. */
const RESUME = 0.45

export interface Stroke {
  color: number
  /** The dot it must reach. */
  to: number
  pts: [number, number][]
  blocked: boolean
}

export interface Board {
  puzzle: Puzzle
  /** Finished lines, at most one per colour. */
  strokes: Stroke[]
  current: Stroke | null
  /** False once a finished line has been removed. */
  clean: boolean
}

export const newBoard = (puzzle: Puzzle): Board => ({ puzzle, strokes: [], current: null, clean: true })

const near = (s: Stroke, x: number, y: number, gap: number) =>
  s.pts.some(([px, py]) => Math.hypot(px - x, py - y) < gap)

/** Keeps the lines that pass the test; returns whether any was removed. */
function keep(b: Board, test: (s: Stroke) => boolean): boolean {
  const kept = b.strokes.filter(test)
  if (kept.length === b.strokes.length) return false
  b.strokes = kept
  b.clean = false
  return true
}

export function clearStrokes(b: Board): void {
  b.current = null
  keep(b, () => false)
}

/** Pen down: on a dot starts its line (again), on a line erases it. */
export function beginStroke(b: Board, x: number, y: number): 'start' | 'erase' | '' {
  const { dots } = b.puzzle
  const from = dots.findIndex((d) => Math.hypot(d.x - x, d.y - y) < GRAB)
  if (from >= 0) {
    const { color } = dots[from]
    keep(b, (s) => s.color !== color)
    // A colour's two dots are 2k and 2k + 1.
    b.current = { color, to: from ^ 1, pts: [[dots[from].x, dots[from].y]], blocked: false }
    return 'start'
  }
  const tapped = b.strokes.find((s) => near(s, x, y, LINE_W / 2))
  if (!tapped) return ''
  keep(b, (s) => s !== tapped)
  return 'erase'
}

/** Moves a point that is just inside another colour's dot space to its edge; null if too deep. */
function slide({ dots }: Puzzle, color: number, x: number, y: number): [number, number] | null {
  for (const d of dots) {
    const dist = Math.hypot(x - d.x, y - d.y)
    if (d.color === color || dist >= DOT_GAP) continue
    if (dist < DOT_GAP - SLIDE) return null
    x = d.x + ((x - d.x) * DOT_GAP) / dist
    y = d.y + ((y - d.y) * DOT_GAP) / dist
  }
  // Sliding off one dot can push into another: then there is no room here.
  const fits = dots.every((d) => d.color === color || Math.hypot(x - d.x, y - d.y) > DOT_GAP - 1e-6)
  return fits ? [x, y] : null
}

/**
 * Pen move. 'done': reached its dot. 'blocked': stopped by another colour's dot.
 * 'cut': removed a line it ran into.
 */
export function extendStroke(b: Board, x: number, y: number): 'done' | 'blocked' | 'cut' | '' {
  const s = b.current
  if (!s) return ''
  const inside = (v: number) => Math.max(WALL_GAP, Math.min(b.puzzle.n - WALL_GAP, v))
  x = inside(x)
  y = inside(y)
  const [fromX, fromY] = s.pts[s.pts.length - 1]
  const length = Math.hypot(x - fromX, y - fromY)
  if (s.blocked && length > RESUME) return ''
  s.blocked = false

  const target = b.puzzle.dots[s.to]
  const steps = Math.ceil(length / STEP)
  let cut = false
  for (let i = 1; i <= steps; i++) {
    const p = slide(b.puzzle, s.color, fromX + ((x - fromX) * i) / steps, fromY + ((y - fromY) * i) / steps)
    if (!p) { s.blocked = true; return 'blocked' }
    cut = keep(b, (o) => !near(o, p[0], p[1], LINE_GAP)) || cut
    s.pts.push(p)
    if (Math.hypot(target.x - p[0], target.y - p[1]) < JOIN) {
      s.pts.push([target.x, target.y])
      b.strokes.push(s)
      b.current = null
      return 'done'
    }
  }
  return cut ? 'cut' : ''
}

/** Pen up: a line that has not reached its dot is discarded. */
export function endStroke(b: Board): void {
  b.current = null
}

export const isWon = (b: Board): boolean => b.strokes.length * 2 === b.puzzle.dots.length
