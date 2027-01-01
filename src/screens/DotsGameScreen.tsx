import { useState } from 'react'
import type { Difficulty } from '../lib/dots/types'
import type { DotsResult } from '../types'
import { useLanguage } from '../hooks/useLanguage'
import { Confetti } from '../components/Confetti'
import { DotsBoard } from '../components/DotsBoard'
import { generate, levelSpec, STAGES } from '../lib/dots/generator'
import { levelPoints } from '../lib/dots/scoring'
import { clearStrokes, newBoard } from '../lib/dots/strokes'

interface Props {
  difficulty: Difficulty
  onFinish: (result: DotsResult) => void
}

const NEW_GAME: DotsResult = { score: 0, levels: 0, clean: 0 }

export function DotsGameScreen({ difficulty, onFinish }: Props) {
  const { tr } = useLanguage()
  const [level, setLevel] = useState(1)
  const [board, setBoard] = useState(() => boardFor(1))
  const [version, setVersion] = useState(0)
  const [total, setTotal] = useState(NEW_GAME)
  /** Points just won; null while the level is being played. */
  const [won, setWon] = useState<number | null>(null)

  function boardFor(next: number) {
    return newBoard(generate(STAGES[levelSpec(difficulty, next)]))
  }

  function play(next: number) {
    setLevel(next)
    setBoard(boardFor(next))
    setWon(null)
  }

  function handleWin() {
    const points = levelPoints(levelSpec(difficulty, level), board.clean)
    setWon(points)
    setTotal((t) => ({
      score: t.score + points,
      levels: t.levels + 1,
      clean: t.clean + (board.clean ? 1 : 0),
    }))
  }

  function handleClear() {
    clearStrokes(board)
    setVersion((v) => v + 1)
  }

  function handleStartAgain() {
    if (total.levels > 0 && !window.confirm(tr.dots_restart_confirm)) return
    setTotal(NEW_GAME)
    play(1)
  }

  const chip = 'rounded-[13px] bg-school-card px-4 py-2 font-bold text-school-text shadow-[0_3px_0_#e0d5c8]'
  const quiet = [
    'rounded-[14px] border-2 border-b-[4px] border-school-border border-b-[#c8bfb5] bg-school-card',
    'px-4 py-2.5 font-sans text-[0.95em] font-bold text-school-text transition-all touch-manipulation',
    'active:translate-y-[3px] active:border-b disabled:opacity-40',
  ].join(' ')

  return (
    <div>
      <Confetti active={won !== null} />

      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className={chip}>⭐ {tr.dots_level(level)}</div>
        <div className={chip}>{tr.score_label} {total.score}</div>
      </div>

      <div className="relative">
        <DotsBoard board={board} version={version} onWin={handleWin} />
        {won !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <p className="rounded-full bg-school-yellow px-6 py-2 text-[1.4em] font-black text-white shadow-lg">
              +{won}{board.clean && ` · ${tr.dots_clean_bonus}`}
            </p>
            <button
              onClick={() => play(level + 1)}
              className="rounded-[24px] border-b-[6px] border-b-school-green-sh bg-school-green px-9 py-5
                         font-sans text-[1.5em] font-black text-white shadow-lg transition-all
                         touch-manipulation active:translate-y-1 active:border-b"
            >
              {tr.dots_next} ▶
            </button>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <button onClick={handleClear} disabled={won !== null} className={quiet}>↺ {tr.dots_clear}</button>
        <button onClick={handleStartAgain} className={quiet}>⏮ {tr.dots_restart}</button>
        <button
          onClick={() => onFinish(total)}
          className="rounded-[14px] border-b-[4px] border-b-school-blue-sh bg-school-blue px-5 py-2.5
                     font-sans text-[0.95em] font-bold text-white transition-all touch-manipulation
                     active:translate-y-[3px] active:border-b"
        >
          🏁 {tr.dots_finish}
        </button>
      </div>
    </div>
  )
}
