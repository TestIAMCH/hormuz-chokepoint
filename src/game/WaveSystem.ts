import Phaser from 'phaser'

type SpawnScene = Phaser.Scene & {
  gameWidth: number
  channelTop: number
  channelBottom: number
  spawnSpeedboatAt: (x: number, y: number, wave: number) => void
  spawnMineAt: (x: number, y: number) => void
}

export class WaveSystem {
  private wave = 1
  private spawnTimer = 0
  private waveTimer = 0
  private spawnInterval = 5500

  getWave(): number { return this.wave }

  update(delta: number, scene: SpawnScene): void {
    this.spawnTimer += delta
    this.waveTimer += delta

    if (this.waveTimer >= 60000) {
      this.waveTimer = 0
      this.wave++
      this.spawnInterval = Math.max(1400, this.spawnInterval * 0.82)
    }

    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0
      const count = Math.min(1 + Math.floor(this.wave / 2), 5)
      for (let i = 0; i < count; i++) this.spawnBoat(scene)
      if (this.wave >= 3 && Math.random() < 0.28) this.spawnMine(scene)
    }
  }

  private spawnBoat(scene: SpawnScene): void {
    const fromLeft = Math.random() < 0.5
    const x = fromLeft ? -20 : scene.gameWidth + 20
    const y = scene.channelTop + 20 + Math.random() * (scene.channelBottom - scene.channelTop - 40)
    scene.spawnSpeedboatAt(x, y, this.wave)
  }

  private spawnMine(scene: SpawnScene): void {
    const x = 80 + Math.random() * (scene.gameWidth - 200)
    const y = scene.channelTop + 30 + Math.random() * (scene.channelBottom - scene.channelTop - 60)
    scene.spawnMineAt(x, y)
  }
}
