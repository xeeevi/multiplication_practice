import { useEffect, useState } from 'react'
import { useLanguage } from '../hooks/useLanguage'
import { loadPlayerName, savePlayerName } from '../lib/storage/playerName'

interface Props {
  onMaths: () => void
  onDots: () => void
  onLeaderboard: () => void
}

export function HomeScreen({ onMaths, onDots, onLeaderboard }: Props) {
  const { tr } = useLanguage()
  const [name, setName] = useState(() => loadPlayerName())

  useEffect(() => { savePlayerName(name) }, [name])

  const games = [
    { label: tr.game_maths, hint: tr.game_maths_hint, icon: '🔢', onClick: onMaths },
    { label: tr.game_dots,  hint: tr.game_dots_hint,  icon: '🔴', onClick: onDots },
  ]

  return (
    <div>
      <div className="mb-5 rounded-[20px] bg-school-card px-5 py-4 text-center shadow-[0_4px_0_#e0d5c8]">
        <label htmlFor="player-name" className="mb-2 block text-sm font-bold text-school-soft">
          {tr.name_label}
        </label>
        <input
          id="player-name"
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={tr.name_placeholder}
          maxLength={15}
          className="w-56 rounded-xl border-2 border-b-[3px] border-[#ddd] border-b-[#c8bfb5]
                     bg-school-card2 px-5 py-2.5 text-center font-sans text-[1.2em]
                     font-bold text-school-text outline-none
                     focus:border-school-blue focus:border-b-school-blue-sh"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {games.map(({ label, hint, icon, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            className="rounded-[22px] border-2 border-b-[6px] border-school-border border-b-[#c8bfb5]
                       bg-school-card px-3 py-8 text-center font-bold text-school-text transition-all
                       touch-manipulation hover:border-school-orange active:translate-y-1 active:border-b"
          >
            <span className="block text-[3em] leading-tight">{icon}</span>
            <span className="mt-2 block text-[1.25em] font-black">{label}</span>
            <span className="mt-1 block text-[0.85em] text-school-soft">{hint}</span>
          </button>
        ))}
      </div>

      <button
        onClick={onLeaderboard}
        className="mx-auto mt-5 block rounded-[14px] border-2 border-b-[3px]
                   border-school-orange border-b-school-orange-sh bg-transparent
                   px-7 py-2.5 font-sans text-[0.98em] font-bold text-school-orange
                   transition-all touch-manipulation active:translate-y-0.5
                   hover:bg-school-orange hover:text-white"
      >
        🏆 {tr.leaderboard_nav}
      </button>
    </div>
  )
}
