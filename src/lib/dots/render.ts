import { DOT_R, LINE_W } from './geometry'
import type { Board, Stroke } from './strokes'

const COLORS = [
  { base: '#f2545b', light: '#ffa3a6', dark: '#bf3038' }, // red
  { base: '#3a86ff', light: '#9cc2ff', dark: '#1f5cc4' }, // blue
  { base: '#38b85a', light: '#97e6ac', dark: '#22833b' }, // green
  { base: '#ffc928', light: '#ffe995', dark: '#c98f00' }, // yellow
  { base: '#9b5de5', light: '#d2b2f7', dark: '#6c35b5' }, // purple
  { base: '#4b5563', light: '#9aa5b5', dark: '#272e39' }, // charcoal
  { base: '#ff8a3d', light: '#ffc59c', dark: '#c75a12' }, // orange
]

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, cell: number, alpha: number) {
  const { pts } = s
  const last = pts.length - 1
  // Smooth the pen path: average nearby points, then curve through the midpoints.
  const smooth = pts.map((p, i) => {
    if (i === 0 || i === last) return p
    const around = pts.slice(Math.max(0, i - 3), i + 4)
    return [0, 1].map((k) => around.reduce((sum, q) => sum + q[k], 0) / around.length)
  }).map(([x, y]) => [x * cell, y * cell])
  ctx.beginPath()
  ctx.moveTo(smooth[0][0], smooth[0][1])
  for (let i = 1; i < last; i++) {
    const [x, y] = smooth[i], [nx, ny] = smooth[i + 1]
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
  }
  ctx.lineTo(smooth[last][0], smooth[last][1])
  ctx.globalAlpha = alpha
  ctx.strokeStyle = COLORS[s.color].dark
  ctx.lineWidth = LINE_W * cell
  ctx.stroke()
  ctx.strokeStyle = COLORS[s.color].base
  ctx.lineWidth = LINE_W * cell - 4
  ctx.stroke()
  ctx.globalAlpha = 1
}

/** Draws the board; `cell` is the size of a square in CSS pixels. */
export function drawBoard(ctx: CanvasRenderingContext2D, board: Board, cell: number): void {
  const { n, dots } = board.puzzle
  ctx.clearRect(0, 0, n * cell, n * cell)
  ctx.lineCap = ctx.lineJoin = 'round'
  board.strokes.forEach((s) => drawStroke(ctx, s, cell, 1))
  if (board.current) drawStroke(ctx, board.current, cell, board.current.blocked ? 0.35 : 0.8)

  const r = DOT_R * cell
  for (const d of dots) {
    const x = d.x * cell, y = d.y * cell
    const { base, light, dark } = COLORS[d.color]
    const fill = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
    fill.addColorStop(0, light)
    fill.addColorStop(0.55, base)
    fill.addColorStop(1, dark)
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    ctx.beginPath()
    ctx.ellipse(x - r * 0.32, y - r * 0.38, r * 0.26, r * 0.16, -0.6, 0, Math.PI * 2)
    ctx.fill()
    if (board.strokes.some((s) => s.color === d.color)) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = cell * 0.05
      ctx.beginPath()
      ctx.arc(x, y, r * 0.55, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
}
