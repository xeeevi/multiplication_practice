// Counts the different ways to solve a puzzle. Two solutions are the same if the lines can be
// wiggled from one into the other without crossing a dot or another line.
//
// The board is cut into triangles whose corners are the dots and points along the walls. What
// matters about a line is which triangle sides it crosses, and where among the lines already
// there. Each side only has room for so many lines. That ignores some tight spots, so the count
// can be too high but never too low: a count of 1 really means one solution.
import type { Puzzle } from './types'
import { DOT_GAP, LINE_GAP, WALL_GAP } from './geometry'

interface Point { x: number; y: number; gap: number }
/** A place where a line crosses a side. `next` is where the line goes inside each triangle. */
interface Crossing { next: Map<Triangle, Crossing | number> }
interface Side { i: number; j: number; room: number; triangles: Triangle[]; crossings: Crossing[] }
/** corners[k] to corners[k + 1] is sides[k]. lineFrom[k] is the line that ends at corner k. */
interface Triangle { corners: number[]; sides: Side[]; lineFrom: (Crossing | null)[] }
/** A free spot on a side, where a line could cross. */
interface Spot { side: number; at: number }
type RingItem = { corner: number } | { crossing: Crossing } | { spot: Spot }

function turn(a: Point, b: Point, c: Point): number {
  const v = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  return Math.abs(v) < 1e-9 ? 0 : Math.sign(v)
}

function triangulate({ n, dots }: Puzzle): { sides: Side[]; triangles: Triangle[] } {
  const points: Point[] = dots.map(({ x, y }) => ({ x, y, gap: DOT_GAP }))
  const wall = (x: number, y: number) => points.push({ x, y, gap: WALL_GAP })
  for (const x of [0, n]) for (const y of [0, n]) wall(x, y)
  for (let c = 0.5; c < n; c++) { wall(c, 0); wall(c, n); wall(0, c); wall(n, c) }

  const candidates: { i: number; j: number; length: number }[] = []
  points.forEach((a, i) => points.forEach((b, j) => {
    if (i < j) candidates.push({ i, j, length: Math.hypot(a.x - b.x, a.y - b.y) })
  }))
  candidates.sort((a, b) => a.length - b.length)

  // Shortest sides first, because the narrowest gaps limit the lines most.
  const sides: Side[] = []
  const sideOf = new Map<number, Side>()
  const key = (i: number, j: number) => Math.min(i, j) * points.length + Math.max(i, j)
  const neighbours = points.map(() => new Set<number>())
  for (const { i, j, length } of candidates) {
    const a = points[i], b = points[j]
    const passesPoint = points.some((p, k) => k !== i && k !== j && turn(a, b, p) === 0 &&
      (p.x - a.x) * (p.x - b.x) + (p.y - a.y) * (p.y - b.y) < 0)
    if (passesPoint) continue
    const crossesSide = sides.some((s) => {
      const c = points[s.i], d = points[s.j]
      return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0
    })
    if (crossesSide) continue
    const space = length - a.gap - b.gap
    const room = space < -1e-9 ? 0 : Math.floor(space / LINE_GAP + 1e-9) + 1
    const side: Side = { i, j, room, triangles: [], crossings: [] }
    sides.push(side)
    sideOf.set(key(i, j), side)
    neighbours[i].add(j)
    neighbours[j].add(i)
  }

  const triangles: Triangle[] = []
  for (const { i, j } of sides) {
    for (const k of neighbours[i]) {
      if (k <= j || !neighbours[j].has(k)) continue
      const way = turn(points[i], points[j], points[k])
      if (way === 0) continue
      const corners = way > 0 ? [i, j, k] : [i, k, j]
      const [a, b, c] = corners.map((q) => points[q])
      const holdsPoint = points.some((p, q) => !corners.includes(q) &&
        turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0)
      if (holdsPoint) continue
      const own = corners.map((q, s) => sideOf.get(key(q, corners[(s + 1) % 3]))!)
      const triangle: Triangle = { corners, sides: own, lineFrom: [null, null, null] }
      own.forEach((s) => s.triangles.push(triangle))
      triangles.push(triangle)
    }
  }
  return { sides, triangles }
}

/** Everything around the edge of a triangle, in order. */
function ring(t: Triangle): RingItem[] {
  const items: RingItem[] = []
  t.corners.forEach((corner, side) => {
    items.push({ corner: side })
    const { i, crossings } = t.sides[side]
    const count = crossings.length
    const forward = i === corner
    for (let k = 0; k <= count; k++) {
      items.push({ spot: { side, at: forward ? k : count - k } })
      if (k < count) items.push({ crossing: crossings[forward ? k : count - 1 - k] })
    }
  })
  return items
}

/** What can be reached inside a triangle from a corner or crossing, without crossing a line. */
function reach(t: Triangle, from: Crossing | number): { spots: Spot[]; corners: number[] } {
  const items = ring(t)
  const indexOf = (target: Crossing | number) => items.findIndex((item) =>
    typeof target === 'number'
      ? 'corner' in item && item.corner === target
      : 'crossing' in item && item.crossing === target)
  const start = indexOf(from)
  const spots: Spot[] = []
  const corners: number[] = []
  // Walk round the edge; on meeting a line, follow it to its other end.
  for (let i = (start + 1) % items.length; i !== start; i = (i + 1) % items.length) {
    const item = items[i]
    if ('spot' in item) { spots.push(item.spot); continue }
    const other = 'corner' in item ? t.lineFrom[item.corner] : item.crossing.next.get(t)
    if (other !== null && other !== undefined) i = indexOf(other)
    else if ('corner' in item) corners.push(item.corner)
    if (i === start) break
  }
  return { spots, corners }
}

/** Counts solutions, stopping at `limit`. Gives `limit` if the puzzle is too big to finish. */
export function countSolutions(puzzle: Puzzle, limit: number, maxSteps = 20_000): number {
  const { sides, triangles } = triangulate(puzzle)
  let found = 0
  let steps = 0

  function joinFrom(a: number): void {
    if (found >= limit) return
    if (a === puzzle.dots.length) { found++; return }
    const b = a + 1

    // Straight along a side they share. Later lines then cannot cross that side.
    const shared = sides.find((s) => s.i === a && s.j === b)
    if (shared && shared.crossings.length === 0) {
      const { room } = shared
      shared.room = 0
      joinFrom(a + 2)
      shared.room = room
    }
    for (const t of triangles) {
      const corner = t.corners.indexOf(a)
      if (corner < 0) continue
      // Leaving by a side that touches the dot would be the same as starting in the next triangle.
      for (const spot of reach(t, corner).spots)
        if (spot.side === (corner + 1) % 3) cross(t, spot, corner, b)
    }
  }

  /** Takes the line out of `t` through `spot`, then on to dot `b` every way it can go. */
  function cross(t: Triangle, spot: Spot, from: Crossing | number, b: number): void {
    if (found >= limit) return
    if (++steps > maxSteps) { found = limit; return }
    const side = t.sides[spot.side]
    if (side.crossings.length >= side.room || side.triangles.length < 2) return

    const here: Crossing = { next: new Map([[t, from]]) }
    side.crossings.splice(spot.at, 0, here)
    if (typeof from === 'number') t.lineFrom[from] = here
    else from.next.set(t, here)

    const u = side.triangles[0] === t ? side.triangles[1] : side.triangles[0]
    const entered = u.sides.indexOf(side)
    const opposite = (entered + 2) % 3
    const { spots, corners } = reach(u, here)
    if (u.corners[opposite] === b && corners.includes(opposite)) {
      here.next.set(u, opposite)
      u.lineFrom[opposite] = here
      joinFrom(b + 1)
      u.lineFrom[opposite] = null
      here.next.delete(u)
    }
    for (const next of spots) if (next.side !== entered) cross(u, next, here, b)

    if (typeof from === 'number') t.lineFrom[from] = null
    else from.next.delete(t)
    side.crossings.splice(side.crossings.indexOf(here), 1)
  }

  joinFrom(0)
  return found
}
