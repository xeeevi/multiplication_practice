// Tests the logic block of public/dots.html, the connect-the-dots game: every level's built-in
// solution, drawn through the game's own stroke rules, must win, and each rule holds on a small board.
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
  endStroke: (g: Game) => void
  isWon: (g: Game) => boolean
}

const start = html.indexOf('\n', html.indexOf('// ===== LOGIC START'))
const code = html.slice(start, html.indexOf('// ===== LOGIC END'))
// The logic block is plain JS with no DOM; run it and pick out its functions.
const L = new Function(
  `${code}; return { generate, newGame, beginStroke, extendStroke, endStroke, isWon };`,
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
    expect(g.strokes.length).toBe(puzzle.paths.indexOf(p) + 1) // removed no earlier line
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

describe('drawing rules', () => {
  // Colour 0 along the top, colour 1 along the third row.
  const board: Puzzle = {
    n: 4,
    paths: [],
    dots: [
      { x: 0.5, y: 0.5, color: 0 },
      { x: 3.5, y: 0.5, color: 0 },
      { x: 0.5, y: 2.5, color: 1 },
      { x: 3.5, y: 2.5, color: 1 },
    ],
  }

  // Draws one line and lifts the pen; returns the last thing that happened.
  function draw(g: Game, [first, ...rest]: [number, number][]): string {
    L.beginStroke(g, ...first)
    let result = ''
    for (const p of rest) result = L.extendStroke(g, ...p) || result
    L.endStroke(g)
    return result
  }

  it('joins two dots of the same colour', () => {
    const g = L.newGame(board)
    expect(draw(g, [[0.5, 0.5], [3.5, 0.5]])).toBe('done')
    expect(g.strokes).toHaveLength(1)
  })

  it('discards a line that is lifted away from a dot', () => {
    const g = L.newGame(board)
    draw(g, [[0.5, 0.5], [2, 1.5]])
    expect(g.strokes).toHaveLength(0)
  })

  it('removes an existing line that a new one runs into', () => {
    const g = L.newGame(board)
    draw(g, [[0.5, 0.5], [3.5, 0.5]])
    expect(draw(g, [[0.5, 2.5], [2, 2.5], [2, 0.2]])).toBe('cut')
    expect(g.strokes).toHaveLength(0)
  })

  it("stops at another colour's dot and discards the line on lift", () => {
    const g = L.newGame(board)
    expect(draw(g, [[0.5, 0.5], [0.5, 2.5]])).toBe('blocked')
    expect(g.strokes).toHaveLength(0)
  })

  it('ends at the first own-colour dot it reaches', () => {
    const g = L.newGame({ ...board, dots: [...board.dots, { x: 2.5, y: 0.5, color: 0 }] })
    draw(g, [[0.5, 0.5], [3.5, 0.5]])
    expect(g.strokes.map((s) => s.b)).toEqual([4])
  })

  it('erases a tapped line', () => {
    const g = L.newGame(board)
    draw(g, [[0.5, 0.5], [3.5, 0.5]])
    expect(L.beginStroke(g, 2, 0.5)).toBe('erase')
    expect(g.strokes).toHaveLength(0)
  })

  it('wins only when every colour is joined', () => {
    const g = L.newGame(board)
    draw(g, [[0.5, 0.5], [3.5, 0.5]])
    expect(L.isWon(g)).toBe(false)
    draw(g, [[0.5, 2.5], [3.5, 2.5]])
    expect(L.isWon(g)).toBe(true)
  })
})
