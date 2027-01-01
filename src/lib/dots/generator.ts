import type { Difficulty, Dot, Puzzle } from './types'
import { countSolutions } from './solver'

export interface StageSpec {
  /** The board is n × n squares. */
  n: number
  colors: number
  /** How much the lines must wind round each other: see twist(). */
  twist: number
}

/** From easiest to hardest. */
export const STAGES: StageSpec[] = [
  { n: 4, colors: 2, twist: 2 },
  { n: 4, colors: 3, twist: 2 },
  { n: 5, colors: 3, twist: 4 },
  { n: 5, colors: 4, twist: 6 },
  { n: 5, colors: 3, twist: 8 },
  { n: 6, colors: 4, twist: 8 },
  { n: 6, colors: 5, twist: 10 },
  { n: 6, colors: 4, twist: 14 },
  { n: 7, colors: 5, twist: 14 },
  { n: 7, colors: 6, twist: 14 },
  { n: 7, colors: 4, twist: 18 },
  { n: 7, colors: 5, twist: 18 },
  { n: 7, colors: 6, twist: 18 },
]

export const START_STAGE: Record<Difficulty, number> = { easy: 0, medium: 4, hard: 8 }
const LEVELS_PER_STAGE = 2
/** Share of the squares that the first lines must use. Emptier boards have more than one solution. */
const MIN_FILL = 0.8
/** Changes to try on one board before starting from a new one. */
const MAX_CHANGES = 400

/** A line as the squares it goes through, numbered row by row. */
type Line = number[]

/** The stage (index into STAGES) of a level, counting levels from 1. */
export function levelSpec(difficulty: Difficulty, level: number): number {
  return Math.min(STAGES.length - 1, START_STAGE[difficulty] + Math.floor((level - 1) / LEVELS_PER_STAGE))
}

function neighbours(n: number, cell: number): number[] {
  const row = Math.floor(cell / n), col = cell % n
  const out: number[] = []
  if (row > 0) out.push(cell - n)
  if (row < n - 1) out.push(cell + n)
  if (col > 0) out.push(cell - 1)
  if (col < n - 1) out.push(cell + 1)
  return out
}

function owners(n: number, lines: Line[]): number[] {
  const owner = new Array<number>(n * n).fill(-1)
  lines.forEach((l, k) => l.forEach((c) => { owner[c] = k }))
  return owner
}

/** Squares where line k can grow from its end. It never runs beside itself: that would leave a shortcut. */
function growth(n: number, lines: Line[], k: number, owner: number[]): number[] {
  const line = lines[k]
  return neighbours(n, line[line.length - 1]).filter((c) =>
    owner[c] !== k && neighbours(n, c).filter((d) => owner[d] === k).length === 1)
}

/** Grows one line per colour at random until they are stuck. */
function randomLines(n: number, colors: number, rand: () => number): Line[] | null {
  const pick = <T>(list: T[]): T => list[Math.floor(rand() * list.length)]
  const lines: Line[] = []
  while (lines.length < colors) {
    const start = Math.floor(rand() * n * n)
    if (!lines.some(([c]) => c === start)) lines.push([start])
  }
  const owner = owners(n, lines)
  for (let stuck = 0; stuck < 80;) {
    const k = Math.floor(rand() * colors)
    if (rand() < 0.5) lines[k].reverse()
    const free = growth(n, lines, k, owner).filter((c) => owner[c] < 0)
    if (free.length === 0) { stuck++; continue }
    const next = pick(free)
    owner[next] = k
    lines[k].push(next)
    stuck = 0
  }
  const filled = owner.filter((k) => k >= 0).length
  return lines.every((l) => l.length >= 3) && filled >= MIN_FILL * n * n ? lines : null
}

/** A copy of the lines where a few have grown into their neighbours, cutting those short. */
function changeLines(n: number, source: Line[], rand: () => number): Line[] {
  const lines = source.map((l) => [...l])
  for (let i = Math.floor(rand() * 4); i >= 0; i--) {
    const k = Math.floor(rand() * lines.length)
    if (rand() < 0.5) lines[k].reverse()
    const owner = owners(n, lines)
    const options = growth(n, lines, k, owner)
    if (options.length === 0) continue
    const next = options[Math.floor(rand() * options.length)]
    const other = owner[next]
    if (other >= 0) {
      const at = lines[other].indexOf(next)
      const before = lines[other].slice(0, at), after = lines[other].slice(at + 1)
      const rest = before.length > after.length ? before : after
      if (rest.length < 3) continue
      lines[other] = rest
    }
    lines[k].push(next)
  }
  return lines
}

/** The shortest line between two squares that keeps off the blocked ones; null if there is none. */
function shortestLine(n: number, from: number, to: number, blocked: Set<number>): Line | null {
  const cameFrom = new Map<number, number>([[from, from]])
  for (const cell of cameFrom.keys()) {
    if (cell === to) {
      const line = [to]
      while (line[0] !== from) line.unshift(cameFrom.get(line[0])!)
      return line
    }
    for (const next of neighbours(n, cell))
      if (!cameFrom.has(next) && !blocked.has(next)) cameFrom.set(next, cell)
  }
  return null
}

/**
 * How hard the lines are to find: how much longer they are than they look, in squares.
 * First pulls every line tight against the others, so needless wiggles do not count.
 */
export function twist(n: number, lines: Line[]): number {
  const ends = (l: Line) => [l[0], l[l.length - 1]]
  const dots = lines.flatMap(ends)
  const tight = [...lines]
  for (let pulled = true; pulled;) {
    pulled = false
    tight.forEach((line, k) => {
      const [from, to] = ends(line)
      const blocked = new Set([...dots, ...tight.flatMap((l, j) => (j === k ? [] : l))])
      blocked.delete(to)
      const shorter = shortestLine(n, from, to, blocked)!
      if (shorter.length < line.length) { tight[k] = shorter; pulled = true }
    })
  }
  return tight.reduce((sum, line) => {
    const [from, to] = ends(line)
    const blocked = new Set(dots)
    blocked.delete(to)
    return sum + line.length - shortestLine(n, from, to, blocked)!.length
  }, 0)
}

function toPuzzle(n: number, lines: Line[]): Puzzle {
  const solution = lines.map((l) => l.map((c): [number, number] => [(c % n) + 0.5, Math.floor(c / n) + 0.5]))
  const dots = solution.flatMap((l, color) => [l[0], l[l.length - 1]].map(([x, y]): Dot => ({ x, y, color })))
  return { n, dots, solution }
}

/**
 * A random puzzle with exactly one solution. Starts from a random one and keeps changes that
 * wind the lines more, until they wind enough for the stage.
 */
export function generate({ n, colors, twist: wanted }: StageSpec, rand: () => number = Math.random): Puzzle {
  const isUnique = (lines: Line[]) => countSolutions(toPuzzle(n, lines), 2, 5000) === 1
  for (;;) {
    let lines = randomLines(n, colors, rand)
    if (!lines || !isUnique(lines)) continue
    let score = twist(n, lines)
    for (let i = 0; i < MAX_CHANGES && score < wanted; i++) {
      const changed = changeLines(n, lines, rand)
      const next = twist(n, changed)
      if (next >= score && isUnique(changed)) { lines = changed; score = next }
    }
    if (score >= wanted) return toPuzzle(n, lines)
  }
}
