import type { Difficulty } from '../lib/dots/types'
import { useLanguage } from '../hooks/useLanguage'

interface Props {
  onStart: (difficulty: Difficulty) => void
  onBack: () => void
}

export function DotsSetupScreen({ onStart, onBack }: Props) {
  const { tr } = useLanguage()
  const options: { key: Difficulty; icon: string; label: string; hint: string }[] = [
    { key: 'easy',   icon: '🌱', label: tr.dots_easy,   hint: tr.dots_easy_hint },
    { key: 'medium', icon: '🌿', label: tr.dots_medium, hint: tr.dots_medium_hint },
    { key: 'hard',   icon: '🌳', label: tr.dots_hard,   hint: tr.dots_hard_hint },
  ]

  return (
    <div>
      <p className="mb-4 rounded-[20px] bg-school-card px-5 py-4 text-center font-bold text-school-text shadow-[0_4px_0_#e0d5c8]">
        {tr.dots_rules}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {options.map(({ key, icon, label, hint }) => (
          <button
            key={key}
            onClick={() => onStart(key)}
            className="rounded-[18px] border-2 border-b-[5px] border-school-border border-b-[#c8bfb5]
                       bg-school-card px-2 py-5 text-center font-bold text-school-text transition-all
                       touch-manipulation hover:border-school-orange active:translate-y-1 active:border-b"
          >
            <span className="block text-[2em]">{icon}</span>
            <span className="block text-[1.1em] font-black">{label}</span>
            <span className="mt-1 block text-[0.8em] text-school-orange">{hint}</span>
          </button>
        ))}
      </div>
      <button
        onClick={onBack}
        className="mx-auto mt-5 block rounded-[14px] border-2 border-b-[3px] border-school-border
                   border-b-[#c8bfb5] bg-school-card px-7 py-2.5 font-sans text-[0.98em] font-bold
                   text-school-soft transition-all touch-manipulation active:translate-y-0.5"
      >
        {tr.btn_back}
      </button>
    </div>
  )
}
