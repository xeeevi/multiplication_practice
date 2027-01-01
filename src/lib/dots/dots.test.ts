import { describe, it, expect } from 'vitest'
import { countSolutions } from './solver'
import { generate, levelSpec, START_STAGE, STAGES, twist } from './generator'
import type { Difficulty, Puzzle } from './types'
import { beginStroke, clearStrokes, endStroke, extendStroke, isWon, newBoard } from './strokes'
import type { Board } from './strokes'
import { levelPoints } from './scoring'

// Repeatable random numbers, so a failure can be reproduced.
function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Pt = [number, number]

// Draws one line and lifts the pen; returns the last thing that happened.
function draw(b: Board, [first, ...rest]: Pt[]): string {
  beginStroke(b, ...first)
  let result = ''
  for (const p of rest) result = extendStroke(b, ...p) || result
  endStroke(b)
  return result
}

const puzzle = (n: number, ...pairs: [Pt, Pt][]): Puzzle => ({
  n,
  solution: [],
  dots: pairs.flatMap((pair, color) => pair.map(([x, y]) => ({ x, y, color }))),
})

/**
 * Independent check of the solver: tries every way to fill the squares with lines and groups
 * them by how each line passes the other dots (the rays it crosses above them).
 */
function bruteForceRoutes({ n, dots }: Puzzle): number {
  const owner = new Array<boolean>(n * n).fill(false)
  const cell = (i: number) => (dots[i].y - 0.5) * n + dots[i].x - 0.5
  dots.forEach((_, i) => { owner[cell(i)] = true })
  const found = new Set<string>()
  const words: number[][] = []
  const order = dots.map((_, i) => i)
  const line = (a: number) => {
    if (a === dots.length) { found.add(JSON.stringify(words)); return }
    const go = (c: number, word: number[]) => {
      const row = Math.floor(c / n), col = c % n
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const r = row + dr, k = col + dc
        if (r < 0 || k < 0 || r >= n || k >= n) continue
        let next = word
        for (const i of dc > 0 ? order : [...order].reverse()) {
          if (!dc || i === a || i === a + 1) continue
          if (Math.min(col, k) !== dots[i].x - 0.5 || row >= dots[i].y - 0.5) continue
          const mark = dc * (i + 1)
          next = next[next.length - 1] === -mark ? next.slice(0, -1) : [...next, mark]
        }
        const to = r * n + k
        if (to === cell(a + 1)) { words.push(next); line(a + 2); words.pop(); continue }
        if (owner[to]) continue
        owner[to] = true; go(to, next); owner[to] = false
      }
    }
    go(cell(a), [])
  }
  line(0)
  return found.size
}

describe('solver', () => {
  it('finds one way to join a single pair', () => {
    expect(countSolutions(puzzle(4, [[0.5, 0.5], [3.5, 3.5]]), 9)).toBe(1)
  })

  it('finds both ways round when a line can pass on either side', () => {
    expect(countSolutions(puzzle(5, [[0.5, 2.5], [4.5, 2.5]], [[2.5, 1.5], [2.5, 3.5]]), 9)).toBe(2)
  })

  it('finds none when the lines would have to cross', () => {
    expect(countSolutions(puzzle(3, [[0.5, 0.5], [2.5, 2.5]], [[2.5, 0.5], [0.5, 2.5]]), 9)).toBe(0)
  })
})

describe('levels', () => {
  const PER_STAGE = 10

  it.each(STAGES.map((spec, stage) => ({ stage, ...spec })))(
    'stage $stage: one solution, drawable, and not obvious',
    (spec) => {
      const rand = rng(spec.stage + 1)
      for (let i = 0; i < PER_STAGE; i++) {
        const p = generate(spec, rand)
        expect(p.dots).toHaveLength(spec.colors * 2)
        expect(countSolutions(p, 3)).toBe(1)
        if (spec.n <= 5) expect(bruteForceRoutes(p)).toBe(1)

        const squares = p.solution.map((l) => l.map(([x, y]) => (y - 0.5) * p.n + x - 0.5))
        expect(twist(p.n, squares)).toBeGreaterThanOrEqual(spec.twist)

        const b = newBoard(p)
        p.solution.forEach((line, k) => {
          expect(isWon(b)).toBe(false)
          expect(draw(b, line)).toBe('done')
          expect(b.strokes).toHaveLength(k + 1)
        })
        expect(isWon(b)).toBe(true)
      }
    },
    20_000,
  )

  it('measures only the winding that the other lines force', () => {
    // Squares of a 4 × 4 board, numbered row by row.
    const dip = [0, 4, 5, 6, 7, 3]
    expect(twist(4, [dip])).toBe(0)
    // With dots in the way the dip is the shortest line, so it is still not a surprise.
    expect(twist(4, [dip, [1, 2]])).toBe(0)
    // The second line (1 to 9) would go straight down, but must go round the end of the first.
    expect(twist(4, [[4, 5, 6], [1, 2, 3, 7, 11, 10, 9]])).toBe(4)
  })

  it('gets harder, and later difficulties start further on', () => {
    expect(START_STAGE.easy).toBeLessThan(START_STAGE.medium)
    expect(START_STAGE.medium).toBeLessThan(START_STAGE.hard)
    for (const d of ['easy', 'medium', 'hard'] as Difficulty[]) {
      expect(levelSpec(d, 1)).toBe(START_STAGE[d])
      expect(levelSpec(d, 5)).toBeGreaterThan(levelSpec(d, 1))
      expect(levelSpec(d, 999)).toBe(STAGES.length - 1)
    }
  })
})

describe('drawing rules', () => {
  // Colour 0 along the top, colour 1 along the third row.
  const p = puzzle(4, [[0.5, 0.5], [3.5, 0.5]], [[0.5, 2.5], [3.5, 2.5]])
  const top: Pt[] = [[0.5, 0.5], [3.5, 0.5]]

  it('joins two dots of the same colour', () => {
    const b = newBoard(p)
    expect(draw(b, top)).toBe('done')
    expect(b.strokes).toHaveLength(1)
  })

  it('discards a line that is lifted away from a dot', () => {
    const b = newBoard(p)
    draw(b, [[0.5, 0.5], [2, 1.2]])
    expect(b.strokes).toHaveLength(0)
  })

  it('removes an existing line that a new one runs into', () => {
    const b = newBoard(p)
    draw(b, top)
    expect(draw(b, [[0.5, 2.5], [2, 2.5], [2, 0.5]])).toBe('cut')
    expect(b.strokes).toHaveLength(0)
    expect(b.clean).toBe(false)
  })

  it("stops at another colour's dot and discards the line on lift", () => {
    const b = newBoard(p)
    expect(draw(b, [[0.5, 0.5], [0.5, 2.5]])).toBe('blocked')
    expect(b.strokes).toHaveLength(0)
  })

  it('slides round a dot that the pen only brushes', () => {
    const b = newBoard(puzzle(5, [[0.5, 0.5], [4.5, 0.5]], [[2.5, 1.5], [2.5, 4.5]]))
    expect(draw(b, [[0.5, 0.5], [2.5, 0.95], [4.5, 0.5]])).toBe('done')
    const nearest = Math.min(...b.strokes[0].pts.map(([x, y]) => Math.hypot(x - 2.5, y - 1.5)))
    expect(nearest).toBeGreaterThan(0.7)
  })

  it('never squeezes between two dots that touch at a corner', () => {
    const b = newBoard(puzzle(4, [[0.5, 0.5], [3.5, 3.5]], [[2.5, 1.5], [1.5, 2.5]]))
    expect(draw(b, [[0.5, 0.5], [3.5, 3.5]])).toBe('blocked')
  })

  it('erases a tapped line', () => {
    const b = newBoard(p)
    draw(b, top)
    expect(beginStroke(b, 2, 0.5)).toBe('erase')
    expect(b.strokes).toHaveLength(0)
    expect(b.clean).toBe(false)
  })

  it('starting again from a joined dot replaces its line', () => {
    const b = newBoard(p)
    draw(b, top)
    draw(b, top)
    expect(b.strokes).toHaveLength(1)
    expect(b.clean).toBe(false)
  })

  it('clearing removes every line, and only counts against the bonus if there was one', () => {
    const b = newBoard(p)
    clearStrokes(b)
    expect(b.clean).toBe(true)
    draw(b, top)
    clearStrokes(b)
    expect(b.strokes).toHaveLength(0)
    expect(b.clean).toBe(false)
  })

  it('wins only when every colour is joined', () => {
    const b = newBoard(p)
    draw(b, top)
    expect(isWon(b)).toBe(false)
    draw(b, [[0.5, 2.5], [3.5, 2.5]])
    expect(isWon(b)).toBe(true)
  })
})

describe('points', () => {
  it('are higher for harder levels, with half as much again for a clean solve', () => {
    expect(levelPoints(0, false)).toBe(10)
    expect(levelPoints(0, true)).toBe(15)
    expect(levelPoints(7, false)).toBe(80)
    expect(levelPoints(7, true)).toBe(120)
  })
})
