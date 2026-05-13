import { useEffect, useRef, useState, useCallback } from 'react'
import Phaser from 'phaser'
import { GameScene } from './game/GameScene'
import UIManager from './components/UIManager'
import { GameStats } from './types'

const INITIAL_STATS: GameStats = {
  score: 0,
  carrierHealth: 500,
  tankersLeft: 5,
  wave: 1,
  tankersSaved: 0,
}

const GAME_PARENT_ID = 'hormuz-phaser-root'

function App() {
  const gameRef = useRef<Phaser.Game | null>(null)
  const statsSetterRef = useRef<((s: GameStats) => void) | null>(null)
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS)

  const handleStatsRef = useCallback((fn: (s: GameStats) => void) => {
    statsSetterRef.current = fn
  }, [])

  useEffect(() => {
    if (gameRef.current) return

    const scene = new GameScene()
    scene.setStatsCallback((s: GameStats) => {
      setStats({ ...s })
    })

    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      width: 1200,
      height: 700,
      backgroundColor: '#0a0f0a',
      physics: {
        default: 'arcade',
        arcade: { gravity: { x: 0, y: 0 }, debug: false },
      },
      scene: [scene],
      parent: GAME_PARENT_ID,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
      },
    })

    return () => {
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [])

  void handleStatsRef

  return (
    <div style={{ position: 'relative', width: '1200px', height: '700px', margin: '0 auto' }}>
      <div id={GAME_PARENT_ID} style={{ width: '1200px', height: '700px' }} />
      <UIManager stats={stats} />
    </div>
  )
}

export default App
