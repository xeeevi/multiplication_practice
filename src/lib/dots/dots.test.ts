// public/dots.html is the connect-the-dots game, copied from its own project (connect-the-dots).
// Every level's built-in solution, drawn through the game's own stroke rules, must win.
import { describe, it, expect } from 'vitest'
import html from '../../../public/dots.html?raw'

interface Dot { x: number; y: number; color: number }
interface Path { a: number; b: number; cells: [number, number][] }
interface Puzzle { n: number; dots: Dot[]; paths: Path[] }
interface Stroke { b: number }
interface Game { strokes: Stroke[] }
interface Logic {
  generate: (level: number) => Puzzle
  newGame: (puzzle: Puzzle) => Game
  beginStroke: (g: Game, x: number, y: number) => string
  extendStroke: (g: Game, x: number, y: number) => string
  isWon: (g: Game) => boolean
}

const start = html.indexOf('\n', html.indexOf('// ===== LOGIC START'))
const code = html.slice(start, html.indexOf('// ===== LOGIC END'))
// The logic block is plain JS with no DOM; run it and pick out its functions.
const L = new Function(
  `${code}; return { generate, newGame, beginStroke, extendStroke, isWon };`,
)() as Logic

function solve(level: number): Game {
  const puzzle = L.generate(level)
  const g = L.newGame(puzzle)
  for (const p of puzzle.paths) {
    const a = puzzle.dots[p.a], b = puzzle.dots[p.b]
    expect(L.beginStroke(g, a.x, a.y)).toBe('start')
    const pen = [...p.cells.map(([c, r]) => [(c + 0.5) / 3, (r + 0.5) / 3]), [b.x, b.y]]
    let result = ''
    for (const [x, y] of pen) {
      result = L.extendStroke(g, x, y)
      if (result === 'done') break
      expect(result).toBe('')
    }
    expect(result).toBe('done')
    expect(g.strokes[g.strokes.length - 1].b).toBe(p.b)
  }
  return g
}

describe('connect the dots', () => {
  it('solves levels 1–200 with their built-in solutions', () => {
    for (let level = 1; level <= 200; level++) expect(L.isWon(solve(level))).toBe(true)
  })

  it('gives the same puzzle for the same level', () => {
    expect(JSON.stringify(L.generate(42))).toBe(JSON.stringify(L.generate(42)))
  })
})
