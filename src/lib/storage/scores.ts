import type { Mode, ScoreEntry } from '../../types'
import { STORAGE_KEYS } from '../game/constants'

const MAX_SCORES = 50

export function getScores<T = ScoreEntry>(storageKey: string = STORAGE_KEYS.scores): T[] {
  try {
    return (JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? []) as T[]
  } catch {
    return []
  }
}

/**
 * Persist a new entry, keeping the best ones in order.
 * @returns true if this is the all-time high score (for any non-zero score).
 */
export function addScore<T extends { score: number }>(entry: T, storageKey: string): boolean {
  const scores = getScores<T>(storageKey)
  const isRecord = entry.score > 0 && scores.every((s) => entry.score > s.score)
  scores.push(entry)
  scores.sort((a, b) => b.score - a.score)
  localStorage.setItem(storageKey, JSON.stringify(scores.slice(0, MAX_SCORES)))
  return isRecord
}

/** Persist a maths score; returns whether it is a record, like addScore. */
export function saveScore(
  name: string,
  score: number,
  correct: number,
  wrong: number,
  bestStreak: number,
  tables: number[],
  mode: Mode,
  storageKey: string = STORAGE_KEYS.scores,
): boolean {
  const entry: ScoreEntry = {
    name,
    score,
    correct,
    wrong,
    bestStreak,
    tables: [...tables].sort((a, b) => a - b),
    mode,
    date: new Date().toISOString(),
  }
  return addScore(entry, storageKey)
}

export function clearScores(storageKey: string = STORAGE_KEYS.scores): void {
  localStorage.removeItem(storageKey)
}

export function filterScores(scores: ScoreEntry[], mode: Mode | 'all'): ScoreEntry[] {
  return mode === 'all' ? scores : scores.filter((s) => s.mode === mode)
}
