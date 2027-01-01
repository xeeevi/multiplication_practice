import { useState, useCallback } from 'react'
import type { DotsResult, Screen } from './types'
import type { Difficulty } from './lib/dots/types'

// Read once on load — never changes during a session.
// Teachers share the URL with ?report=on; children use the plain URL.
const reportEnabled = new URLSearchParams(window.location.search).get('report') === 'on'
import { LanguageProvider, useLanguage } from './hooks/useLanguage'
import { BackgroundDeco } from './components/BackgroundDeco'
import { LanguageBar } from './components/LanguageBar'
import { HomeScreen } from './screens/HomeScreen'
import { DotsSetupScreen } from './screens/DotsSetupScreen'
import { DotsGameScreen } from './screens/DotsGameScreen'
import { SetupScreen } from './screens/SetupScreen'
import { GameScreen } from './screens/GameScreen'
import { ResultsScreen } from './screens/ResultsScreen'
import { LeaderboardScreen } from './screens/LeaderboardScreen'
import { useGame } from './hooks/useGame'
import type { StartConfig } from './hooks/useGame'
import { loadPlayerName } from './lib/storage/playerName'
import { addScore } from './lib/storage/scores'
import { STORAGE_KEYS } from './lib/game/constants'

function AppInner() {
  const { tr } = useLanguage()
  const [screen, setScreen] = useState<Screen>('home')
  const [playerName, setPlayerName] = useState(() => loadPlayerName())

  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [dotsResult, setDotsResult] = useState<(DotsResult & { isNewRecord: boolean }) | null>(null)
  const [leaderboardView, setLeaderboardView] = useState<'mult' | 'dots'>('mult')

  const game = useGame(playerName, tr.praise)

  const handleStart = useCallback(
    (config: StartConfig) => {
      const name = loadPlayerName()
      setPlayerName(name)
      game.start(config)
      setScreen('game')
    },
    [game],
  )

  const handleQuit = useCallback(() => {
    game.quit()
    setScreen('setup')
  }, [game])

  function startDots(next: Difficulty) {
    setDifficulty(next)
    setScreen('dots-game')
  }

  function finishDots(result: DotsResult) {
    if (result.levels === 0) { setScreen('dots-setup'); return }
    const isNewRecord = addScore(
      { ...result, name: loadPlayerName() || tr.default_name, difficulty, date: new Date().toISOString() },
      STORAGE_KEYS.dotsScores,
    )
    setDotsResult({ ...result, isNewRecord })
    setScreen('dots-results')
  }

  function showLeaderboard(view: 'mult' | 'dots') {
    setLeaderboardView(view)
    setScreen('leaderboard')
  }

  const isDots = screen.startsWith('dots')
  const isMaths = screen === 'setup' || screen === 'game' || screen === 'results'
  const title = isDots ? tr.game_dots : isMaths ? tr.title : tr.app_title

  // Auto-transition to results when game finishes
  if (game.phase === 'finished' && screen === 'game') {
    setScreen('results')
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-br from-school-bg via-[#e8f5fb] to-[#fdf9e7] bg-fixed font-sans text-school-text">
      <BackgroundDeco />
      <LanguageBar />

      <div className="relative z-10 mx-auto max-w-[680px] px-4 pb-10 pt-2">
        <h1 className="mb-1.5 text-center text-[2.1em] font-black tracking-tight text-school-orange">
          {title}
        </h1>

        {screen === 'home' && (
          <HomeScreen
            onMaths={() => setScreen('setup')}
            onDots={() => setScreen('dots-setup')}
            onLeaderboard={() => showLeaderboard('mult')}
          />
        )}

        {screen === 'dots-setup' && (
          <DotsSetupScreen onStart={startDots} onBack={() => setScreen('home')} />
        )}

        {screen === 'dots-game' && (
          <DotsGameScreen difficulty={difficulty} onFinish={finishDots} />
        )}

        {screen === 'dots-results' && dotsResult && (
          <ResultsScreen
            title={tr.dots_results_title}
            score={dotsResult.score}
            stats={[
              { val: dotsResult.levels, label: tr.dots_stat_levels, color: 'text-school-green' },
              { val: dotsResult.clean,  label: tr.dots_stat_clean,  color: 'text-school-orange' },
            ]}
            isNewRecord={dotsResult.isNewRecord}
            celebrate
            onReplay={() => setScreen('dots-game')}
            onMenu={() => setScreen('home')}
            onLeaderboard={() => showLeaderboard('dots')}
          />
        )}

        {screen === 'setup' && (
          <SetupScreen
            onStart={handleStart}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'game' && (
          <GameScreen game={game} onQuit={handleQuit} />
        )}

        {screen === 'results' && game.result && (
          <ResultsScreen
            title={tr[game.resultsTitleKey as keyof typeof tr] as string}
            score={game.result.score}
            stats={[
              { val: game.result.correct,    label: tr.stat_correct, color: 'text-school-green' },
              { val: game.result.wrong,      label: tr.stat_wrong,   color: 'text-school-coral' },
              { val: game.result.bestStreak, label: tr.stat_streak,  color: 'text-school-orange' },
            ]}
            isNewRecord={game.result.isNewRecord}
            celebrate={game.result.correct >= 0.7 * Math.max(1, game.result.correct + game.result.wrong)}
            onReplay={() => setScreen('setup')}
            onMenu={() => setScreen('home')}
            onLeaderboard={() => showLeaderboard('mult')}
          />
        )}

        {screen === 'leaderboard' && (
          <LeaderboardScreen
            initialView={leaderboardView}
            onBack={() => setScreen('home')}
            reportEnabled={reportEnabled}
          />
        )}
      </div>
    </div>
  )
}

export function App() {
  return (
    <LanguageProvider>
      <AppInner />
    </LanguageProvider>
  )
}
