import Phaser from 'phaser'
import { COLORS, UNIT_STATS, GameStats } from '../types'
import {
  fireMissile, updateMissiles, updateFrigates,
  updateSpeedboats, updateTankers, updateMines,
  spawnExplosion, drawHealthBar,
} from './UnitManager'
import { WaveSystem } from './WaveSystem'

const GW = 1200
const GH = 700

// Navigable channel in screen pixels (matches real Hormuz geography approximation)
const CH_TOP = 200
const CH_BOT = 520

// CartoDB dark tiles: zoom=9, covering lon 54.7°E–58.5°E, lat 25.8°N–27.1°N
const TILES = {
  z: 9, x0: 334, x1: 338, y0: 216, y1: 218,
  size: 256, dx: 40, dy: 34,   // offsets to center 1280×768 grid in 1200×700 canvas
  url: (z: number, x: number, y: number) =>
    `https://a.basemaps.cartocdn.com/dark_nolabels/${z}/${x}/${y}.png`,
}

export class GameScene extends Phaser.Scene {
  gameWidth     = GW
  gameHeight    = GH
  channelTop    = CH_TOP
  channelBottom = CH_BOT

  missiles!:   Phaser.Physics.Arcade.Group
  speedboats!: Phaser.Physics.Arcade.Group
  mines!:      Phaser.Physics.Arcade.Group
  tankers!:    Phaser.Physics.Arcade.Group
  drones!:     Phaser.Physics.Arcade.Group
  frigates!:   Phaser.Physics.Arcade.Group

  private carrier!:       Phaser.Physics.Arcade.Sprite
  private selectedUnit:   Phaser.Physics.Arcade.Sprite | null = null
  private selectionRing!: Phaser.GameObjects.Graphics
  private healthBars!:    Phaser.GameObjects.Graphics
  private minimap!:       Phaser.GameObjects.Graphics
  private tutorialGroup:  Phaser.GameObjects.GameObject[] = []
  private tutorialVisible = true
  private scanAngle = 0
  private waveSystem!:    WaveSystem
  private stats: GameStats = { score: 0, carrierHealth: 500, tankersLeft: 5, wave: 1, tankersSaved: 0 }
  private onStatsCb?: (s: GameStats) => void
  private gameOver     = false
  private tankerTimer  = 0
  private totalTankers = 0
  private readonly TANKER_INTERVAL = 22000
  private readonly MAX_TANKERS     = 5

  constructor() { super({ key: 'GameScene' }) }

  setStatsCallback(cb: (s: GameStats) => void): void { this.onStatsCb = cb }

  // ─── Preload ─────────────────────────────────────────────────────────────────

  preload(): void {
    // Progress bar
    const prog = this.add.graphics()
    const label = this.add.text(GW / 2, GH / 2 - 24, 'CARGANDO MAPA DEL ESTRECHO DE ORMUZ…', {
      fontSize: '13px', color: '#00ff41', fontFamily: 'Courier New',
    }).setOrigin(0.5)

    this.load.on('progress', (v: number) => {
      prog.clear()
      prog.fillStyle(0x002200, 1); prog.fillRect(GW / 2 - 200, GH / 2, 400, 10)
      prog.fillStyle(0x00ff41, 1); prog.fillRect(GW / 2 - 200, GH / 2, 400 * v, 10)
      prog.lineStyle(1, 0x00ff41, 0.6); prog.strokeRect(GW / 2 - 200, GH / 2, 400, 10)
    })
    this.load.on('complete', () => { prog.destroy(); label.destroy() })

    // Ship SVGs from /public/ships/  (served by Vite with no CORS issues)
    this.load.svg('img_frigate',   '/ships/frigate.svg',   { width: 96,  height: 30 })
    this.load.svg('img_carrier',   '/ships/carrier.svg',   { width: 140, height: 50 })
    this.load.svg('img_tanker',    '/ships/tanker.svg',    { width: 120, height: 32 })
    this.load.svg('img_speedboat', '/ships/speedboat.svg', { width: 44,  height: 16 })
    this.load.svg('img_mine',      '/ships/mine.svg',      { width: 28,  height: 28 })
    this.load.svg('img_missile',   '/ships/missile.svg',   { width: 20,  height: 8  })

    // Map tiles — optional, loaded with anonymous CORS
    this.load.setCORS('anonymous')
    for (let x = TILES.x0; x <= TILES.x1; x++) {
      for (let y = TILES.y0; y <= TILES.y1; y++) {
        this.load.image(`tile_${x}_${y}`, TILES.url(TILES.z, x, y))
      }
    }
    // Silence tile load errors (tiles are optional)
    this.load.on('loaderror', () => { /* tiles may fail — fallback background handles it */ })
  }

  // ─── Create ──────────────────────────────────────────────────────────────────

  create(): void {
    this.drawHormuzBackground()   // always drawn — vector art of the real strait
    this.tryRenderTiles()         // draw satellite tiles on top if they loaded
    this.drawTacticalOverlay()    // grid, channel borders, extraction zone

    this.initGroups()
    this.createCarrier()
    this.spawnFrigate(260, CH_TOP + 90)
    this.spawnFrigate(260, CH_BOT - 90)
    this.spawnTanker()
    this.setupInput()
    this.setupCollisions()
    this.waveSystem    = new WaveSystem()
    this.selectionRing = this.add.graphics()
    this.healthBars    = this.add.graphics()
    this.createMinimap()
    this.showTutorial()
    this.emitStats()
  }

  // ─── Update ──────────────────────────────────────────────────────────────────

  update(time: number, delta: number): void {
    if (this.gameOver) return

    this.waveSystem.update(delta, this)
    updateFrigates(this.frigates, this.speedboats, this, time)
    updateSpeedboats(this.speedboats, this.tankers, this)
    updateTankers(this.tankers, this)
    updateMines(this.mines, this.drones, this)
    updateMissiles(this.missiles)

    this.tankerTimer += delta
    if (this.tankerTimer >= this.TANKER_INTERVAL && this.totalTankers < this.MAX_TANKERS) {
      this.tankerTimer = 0
      this.spawnTanker()
    }

    this.stats.wave          = this.waveSystem.getWave()
    this.stats.carrierHealth = this.carrier.getData('health') as number
    if (this.stats.carrierHealth <= 0) this.triggerGameOver()

    this.drawSelectionRing()
    this.drawHealthBars()
    this.refreshMinimap()
    this.scanAngle += 0.02
    this.emitStats()
  }

  // ─── Public hooks (called by WaveSystem / UnitManager) ───────────────────────

  addScore(n: number): void {
    this.stats.score = Math.max(0, this.stats.score + n)
    if (n >= 5000) this.stats.tankersSaved++
    if (n  < 0)    this.stats.tankersLeft = Math.max(0, this.stats.tankersLeft - 1)
    this.emitStats()
  }

  onUnitKilled(_u: Phaser.Physics.Arcade.Sprite): void { /* hook */ }

  spawnSpeedboatAt(x: number, y: number, waveNum: number): void {
    const b = this.speedboats.create(x, y, 'img_speedboat') as Phaser.Physics.Arcade.Sprite
    b.setData('health',    UNIT_STATS.speedboat.health + (waveNum - 1) * 8)
    b.setData('maxHealth', UNIT_STATS.speedboat.health + (waveNum - 1) * 8)
    b.setData('speed',     UNIT_STATS.speedboat.speed  + (waveNum - 1) * 5)
    b.setData('type', 'speedboat')
    ;(b.body as Phaser.Physics.Arcade.Body).setSize(28, 12)
  }

  spawnMineAt(x: number, y: number): void {
    const m = this.mines.create(x, y, 'img_mine') as Phaser.Physics.Arcade.Sprite
    m.setData('health', 1); m.setData('revealed', false)
    m.setData('damage', UNIT_STATS.mine.attackDamage)
    m.setAlpha(0.12)
    ;(m.body as Phaser.Physics.Arcade.Body).setSize(22, 22)
  }

  // ─── Background — vector map of Strait of Hormuz ─────────────────────────────

  private drawHormuzBackground(): void {
    const g = this.add.graphics()

    // Deep water background
    g.fillStyle(0x0a1a2e, 1)
    g.fillRect(0, 0, GW, GH)

    // Persian Gulf water (northwest) — lighter blue
    g.fillStyle(0x0d2240, 1)
    g.fillRect(0, 0, GW * 0.4, GH)

    // Arabian Sea / Gulf of Oman (east)
    g.fillStyle(0x081828, 1)
    g.fillRect(GW * 0.55, 0, GW, GH)

    // ── IRAN coastline (north shore) — irregular rocky coast ──
    g.fillStyle(0x2a3d1a, 1)
    // Main Iran landmass
    g.fillRect(0, 0, GW, CH_TOP - 10)
    // Coastal peninsulas and bays (Qeshm island area)
    g.fillTriangle(280, CH_TOP - 10, 320, CH_TOP + 30, 420, CH_TOP - 10)
    g.fillTriangle(550, CH_TOP - 10, 600, CH_TOP + 20, 680, CH_TOP - 10)
    g.fillRect(750, CH_TOP - 20, 120, 50)
    // Hormuz island (small island in the strait)
    g.fillStyle(0x2a3d1a, 1)
    g.fillEllipse(680, CH_TOP + 80, 60, 30)
    // Qeshm island (large island along Iran coast)
    g.fillRect(180, CH_TOP - 5, 220, 55)

    // ── OMAN / UAE coastline (south shore) ──
    g.fillStyle(0x3a2a10, 1)
    // Main Oman landmass
    g.fillRect(0, CH_BOT + 10, GW, GH - CH_BOT)
    // Musandam peninsula (juts north into the strait — key feature)
    g.fillTriangle(820, CH_BOT + 10, 880, CH_BOT - 40, 940, CH_BOT + 10)
    g.fillTriangle(900, CH_BOT + 10, 960, CH_BOT - 20, 1020, CH_BOT + 10)
    // UAE coast (west, flatter)
    g.fillRect(0, CH_BOT - 5, 280, 30)
    g.fillRect(280, CH_BOT + 5, 200, 20)
    // Small rocky outcrops in the channel
    g.fillStyle(0x2a3010, 1)
    g.fillEllipse(420, CH_BOT - 15, 40, 18)
    g.fillEllipse(560, CH_BOT - 20, 25, 12)

    // ── Water color gradient (channel) ──
    g.fillStyle(0x0f2a42, 1)
    g.fillRect(0, CH_TOP - 10, GW, (CH_BOT - CH_TOP) + 20)

    // Depth contours (lighter water = shallower)
    g.lineStyle(1, 0x1a3a5a, 0.6)
    for (let y = CH_TOP + 30; y < CH_BOT - 30; y += 35) {
      g.lineBetween(0, y, GW, y)
    }

    // Shallow water near coasts
    g.fillStyle(0x1a3a50, 0.5)
    g.fillRect(0, CH_TOP - 10, GW, 30)
    g.fillRect(0, CH_BOT - 20, GW, 30)

    // ── Geographic labels ──
    this.add.text(80, 90, 'IRÁN', {
      fontSize: '13px', color: '#4a6a3a', fontFamily: 'Courier New', fontStyle: 'italic',
    }).setAlpha(0.7)
    this.add.text(210, 110, 'Isla de Qeshm', {
      fontSize: '9px', color: '#3a5a2a', fontFamily: 'Courier New',
    }).setAlpha(0.6)
    this.add.text(640, 145, 'Isla de\nHormuz', {
      fontSize: '8px', color: '#3a5a2a', fontFamily: 'Courier New', align: 'center',
    }).setAlpha(0.6)
    this.add.text(100, CH_BOT + 30, 'EMIRATOS ÁRABES UNIDOS', {
      fontSize: '10px', color: '#5a4a2a', fontFamily: 'Courier New', fontStyle: 'italic',
    }).setAlpha(0.6)
    this.add.text(750, CH_BOT + 30, 'OMÁN (Península de Musandam)', {
      fontSize: '10px', color: '#5a4a2a', fontFamily: 'Courier New', fontStyle: 'italic',
    }).setAlpha(0.6)
    this.add.text(350, (CH_TOP + CH_BOT) / 2 - 10, 'GOLFO PÉRSICO', {
      fontSize: '11px', color: '#1a4a6a', fontFamily: 'Courier New',
    }).setAlpha(0.5)
    this.add.text(950, (CH_TOP + CH_BOT) / 2 - 10, 'GOLFO DE OMÁN', {
      fontSize: '11px', color: '#1a3a5a', fontFamily: 'Courier New',
    }).setAlpha(0.5)
  }

  // ─── Satellite tiles (drawn on top of vector background if loaded) ────────────

  private tryRenderTiles(): void {
    let tilesLoaded = 0
    for (let xi = 0; xi <= TILES.x1 - TILES.x0; xi++) {
      for (let yi = 0; yi <= TILES.y1 - TILES.y0; yi++) {
        const key = `tile_${TILES.x0 + xi}_${TILES.y0 + yi}`
        if (this.textures.exists(key)) {
          const sx = xi * TILES.size - TILES.dx + TILES.size / 2
          const sy = yi * TILES.size - TILES.dy + TILES.size / 2
          this.add.image(sx, sy, key).setAlpha(0.82)
          tilesLoaded++
        }
      }
    }
    if (tilesLoaded > 0) {
      // Dark overlay to keep tactical aesthetic over satellite imagery
      const ov = this.add.graphics()
      ov.fillStyle(0x000000, 0.25)
      ov.fillRect(0, 0, GW, GH)
    }
  }

  // ─── Tactical overlay (always on top) ───────────────────────────────────────

  private drawTacticalOverlay(): void {
    const g = this.add.graphics()

    // Channel highlight
    g.fillStyle(0x004488, 0.07)
    g.fillRect(0, CH_TOP, GW, CH_BOT - CH_TOP)

    // Tactical grid
    g.lineStyle(1, 0x00ff41, 0.05)
    for (let x = 0; x <= GW; x += 60) g.lineBetween(x, CH_TOP, x, CH_BOT)
    for (let y = CH_TOP; y <= CH_BOT; y += 60) g.lineBetween(0, y, GW, y)

    // Channel boundary lines
    g.lineStyle(1, 0x00ff41, 0.3)
    g.lineBetween(0, CH_TOP, GW, CH_TOP)
    g.lineBetween(0, CH_BOT, GW, CH_BOT)

    // Extraction zone
    g.lineStyle(2, 0x00ff41, 0.75)
    g.strokeRect(GW - 90, CH_TOP, 90, CH_BOT - CH_TOP)
    g.fillStyle(0x00ff41, 0.06)
    g.fillRect(GW - 90, CH_TOP, 90, CH_BOT - CH_TOP)

    // HUD labels
    this.add.text(14, 8, 'HORMUZ CHOKEPOINT', {
      fontSize: '18px', color: '#00ff41', fontFamily: 'Courier New', fontStyle: 'bold',
    }).setAlpha(0.95)
    this.add.text(14, 32, 'ESTRECHO DE ORMUZ  26.5°N 56.5°E  — VISTA TÁCTICA', {
      fontSize: '10px', color: '#00aa33', fontFamily: 'Courier New',
    }).setAlpha(0.6)
    this.add.text(GW - 86, (CH_TOP + CH_BOT) / 2 - 14, 'EXTRACT\nZONE', {
      fontSize: '9px', color: '#00ff41', fontFamily: 'Courier New', align: 'center',
    }).setAlpha(0.75)

    // Traffic separation scheme arrows (real navigational feature of Hormuz)
    g.lineStyle(1, 0x2255aa, 0.35)
    for (let x = 100; x < GW - 100; x += 120) {
      g.fillStyle(0x2255aa, 0.3)
      g.fillTriangle(x + 20, CH_TOP + 40, x, CH_TOP + 50, x + 20, CH_TOP + 60)
    }
    g.lineStyle(1, 0xaa2222, 0.3)
    for (let x = 100; x < GW - 100; x += 120) {
      g.fillStyle(0xaa2222, 0.25)
      g.fillTriangle(x, CH_BOT - 40, x + 20, CH_BOT - 50, x, CH_BOT - 60)
    }
  }

  // ─── Physics groups ──────────────────────────────────────────────────────────

  private initGroups(): void {
    this.missiles   = this.physics.add.group()
    this.speedboats = this.physics.add.group()
    this.mines      = this.physics.add.group()
    this.tankers    = this.physics.add.group()
    this.drones     = this.physics.add.group()
    this.frigates   = this.physics.add.group()
  }

  // ─── Unit factory ────────────────────────────────────────────────────────────

  private createCarrier(): void {
    const cy = (CH_TOP + CH_BOT) / 2
    this.carrier = this.physics.add.sprite(115, cy, 'img_carrier')
    this.carrier.setData('health',    UNIT_STATS.carrier.health)
    this.carrier.setData('maxHealth', UNIT_STATS.carrier.health)
    this.carrier.setData('type', 'carrier')
    ;(this.carrier.body as Phaser.Physics.Arcade.Body).setSize(120, 42)
    this.carrier.setInteractive(new Phaser.Geom.Rectangle(-60, -21, 120, 42), Phaser.Geom.Rectangle.Contains)
    this.carrier.on('pointerdown', (ptr: Phaser.Input.Pointer) => { if (ptr.leftButtonDown()) this.selectUnit(this.carrier) })
    this.carrier.on('pointerover', () => this.input.setDefaultCursor('pointer'))
    this.carrier.on('pointerout',  () => this.input.setDefaultCursor('default'))
  }

  private spawnFrigate(x: number, y: number): void {
    const f = this.frigates.create(x, y, 'img_frigate') as Phaser.Physics.Arcade.Sprite
    f.setData('health',    UNIT_STATS.frigate.health)
    f.setData('maxHealth', UNIT_STATS.frigate.health)
    f.setData('type', 'frigate')
    f.setData('moveTarget', null)
    f.setData('lastFire', 0)
    ;(f.body as Phaser.Physics.Arcade.Body).setSize(72, 24)
    f.setInteractive(new Phaser.Geom.Circle(0, 0, 32), Phaser.Geom.Circle.Contains)
    f.on('pointerdown', (ptr: Phaser.Input.Pointer) => { if (ptr.leftButtonDown()) this.selectUnit(f) })
    f.on('pointerover', () => { f.setTint(0xffffff); this.input.setDefaultCursor('pointer') })
    f.on('pointerout',  () => { f.clearTint();       this.input.setDefaultCursor('default') })
  }

  private spawnTanker(): void {
    if (this.totalTankers >= this.MAX_TANKERS) return
    this.totalTankers++
    const y = CH_TOP + 50 + Math.random() * (CH_BOT - CH_TOP - 100)
    const t = this.tankers.create(-65, y, 'img_tanker') as Phaser.Physics.Arcade.Sprite
    t.setData('health',    UNIT_STATS.tanker.health)
    t.setData('maxHealth', UNIT_STATS.tanker.health)
    t.setData('type', 'tanker')
    ;(t.body as Phaser.Physics.Arcade.Body).setSize(100, 26)
  }

  // ─── Input ───────────────────────────────────────────────────────────────────

  private setupInput(): void {
    this.input.mouse?.disableContextMenu()
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (ptr.rightButtonDown()) this.handleRightClick(ptr.worldX, ptr.worldY)
    })
  }

  private handleRightClick(wx: number, wy: number): void {
    if (!this.selectedUnit) return
    if ((this.selectedUnit.getData('type') as string) !== 'frigate') return

    let targeted: Phaser.Physics.Arcade.Sprite | null = null
    this.speedboats.getChildren().forEach((e) => {
      const enemy = e as Phaser.Physics.Arcade.Sprite
      if (Phaser.Math.Distance.Between(wx, wy, enemy.x, enemy.y) < 30) targeted = enemy
    })

    if (targeted) {
      fireMissile(this, this.selectedUnit, targeted, UNIT_STATS.frigate.attackDamage)
    } else {
      const cy = Phaser.Math.Clamp(wy, CH_TOP + 18, CH_BOT - 18)
      this.selectedUnit.setData('moveTarget', { x: wx, y: cy })
      this.showMoveCursor(wx, cy)
    }
  }

  private selectUnit(unit: Phaser.Physics.Arcade.Sprite): void {
    this.selectedUnit = unit
    this.tweens.add({ targets: unit, alpha: 0.5, duration: 80, yoyo: true, repeat: 1 })
    this.hideTutorial()
  }

  private showMoveCursor(x: number, y: number): void {
    const g = this.add.graphics()
    g.lineStyle(2, COLORS.playerUnit, 0.9)
    g.strokeCircle(x, y, 10)
    g.lineBetween(x - 18, y, x - 8, y); g.lineBetween(x + 8, y, x + 18, y)
    g.lineBetween(x, y - 18, x, y - 8); g.lineBetween(x, y + 8, x, y + 18)
    this.tweens.add({ targets: g, alpha: 0, duration: 700, onComplete: () => g.destroy() })
  }

  // ─── Collisions ──────────────────────────────────────────────────────────────

  private setupCollisions(): void {
    this.physics.add.overlap(this.speedboats, this.tankers, (a, b) => {
      const boat = a as Phaser.Physics.Arcade.Sprite, tanker = b as Phaser.Physics.Arcade.Sprite
      tanker.setData('health', (tanker.getData('health') as number) - UNIT_STATS.speedboat.attackDamage * 0.05)
      boat.setData('health',   (boat.getData('health')   as number) - 5)
    })
    this.physics.add.overlap(this.speedboats, this.carrier, (a) => {
      const boat = a as Phaser.Physics.Arcade.Sprite
      this.carrier.setData('health', (this.carrier.getData('health') as number) - 8)
      boat.setData('health', (boat.getData('health') as number) - 20)
      this.cameras.main.shake(180, 0.006)
    })
    this.physics.add.overlap(this.mines, this.tankers, (a, b) => {
      const mine = a as Phaser.Physics.Arcade.Sprite
      if (!mine.getData('revealed')) return
      const tanker = b as Phaser.Physics.Arcade.Sprite
      tanker.setData('health', (tanker.getData('health') as number) - (mine.getData('damage') as number))
      spawnExplosion(this, mine.x, mine.y, COLORS.mine, 22); mine.destroy()
    })
    this.physics.add.overlap(this.mines, this.frigates, (a, b) => {
      const mine = a as Phaser.Physics.Arcade.Sprite
      if (!mine.getData('revealed')) return
      const f = b as Phaser.Physics.Arcade.Sprite
      f.setData('health', (f.getData('health') as number) - (mine.getData('damage') as number))
      spawnExplosion(this, mine.x, mine.y, COLORS.mine, 18); mine.destroy()
    })
  }

  // ─── HUD drawing ─────────────────────────────────────────────────────────────

  private drawSelectionRing(): void {
    this.selectionRing.clear()
    if (!this.selectedUnit?.active) { this.selectedUnit = null; return }
    const u = this.selectedUnit
    const pulse = 0.6 + 0.4 * Math.sin(this.time.now * 0.005)
    this.selectionRing.lineStyle(2, 0xffffff, pulse)
    this.selectionRing.strokeCircle(u.x, u.y, 36)
    const range = UNIT_STATS.frigate.attackRange
    for (let i = 0; i < 48; i += 2) {
      const a1 = (i / 48) * Math.PI * 2, a2 = ((i + 1) / 48) * Math.PI * 2
      this.selectionRing.lineStyle(1, 0x00ffff, 0.2)
      this.selectionRing.lineBetween(u.x + Math.cos(a1) * range, u.y + Math.sin(a1) * range,
        u.x + Math.cos(a2) * range, u.y + Math.sin(a2) * range)
    }
  }

  private drawHealthBars(): void {
    this.healthBars.clear()
    const bar = (s: Phaser.Physics.Arcade.Sprite, w: number) => {
      if (!s.active) return
      drawHealthBar(this.healthBars, s.x, s.y - s.displayHeight / 2 - 8,
        s.getData('health') as number, s.getData('maxHealth') as number, w)
    }
    bar(this.carrier, 80)
    this.frigates.getChildren().forEach((u)   => bar(u as Phaser.Physics.Arcade.Sprite, 50))
    this.tankers.getChildren().forEach((u)    => bar(u as Phaser.Physics.Arcade.Sprite, 60))
    this.speedboats.getChildren().forEach((u) => bar(u as Phaser.Physics.Arcade.Sprite, 28))
  }

  // ─── Minimap ─────────────────────────────────────────────────────────────────

  private createMinimap(): void {
    const mmX = 20, mmY = GH - 148, mmW = 178, mmH = 118
    const frame = this.add.graphics()
    frame.fillStyle(0x000000, 0.85); frame.fillRect(mmX, mmY, mmW, mmH)
    frame.lineStyle(1.5, COLORS.playerUnit, 0.8); frame.strokeRect(mmX, mmY, mmW, mmH)
    this.add.text(mmX + 5, mmY + 3, 'RADAR', {
      fontSize: '9px', color: '#00ff41', fontFamily: 'Courier New',
    }).setAlpha(0.85)
    this.minimap = this.add.graphics()
  }

  private refreshMinimap(): void {
    const mmX = 20, mmY = GH - 148, mmW = 178, mmH = 118
    const sx = mmW / GW, sy = mmH / GH
    this.minimap.clear()
    this.minimap.fillStyle(COLORS.water, 0.35)
    this.minimap.fillRect(mmX, mmY + CH_TOP * sy, mmW, (CH_BOT - CH_TOP) * sy)
    const cx = mmX + mmW / 2, cy = mmY + mmH / 2, r = Math.min(mmW, mmH) / 2
    this.minimap.lineStyle(1, COLORS.playerUnit, 0.5)
    this.minimap.lineBetween(cx, cy, cx + Math.cos(this.scanAngle) * r, cy + Math.sin(this.scanAngle) * r)
    const dot = (x: number, y: number, c: number, sz: number) => {
      this.minimap.fillStyle(c, 1); this.minimap.fillCircle(mmX + x * sx, mmY + y * sy, sz)
    }
    if (this.carrier.active) dot(this.carrier.x, this.carrier.y, COLORS.playerUnit, 4)
    this.frigates.getChildren().forEach((u)   => { const s = u as Phaser.Physics.Arcade.Sprite; dot(s.x, s.y, COLORS.playerUnit, 2.5) })
    this.tankers.getChildren().forEach((u)    => { const s = u as Phaser.Physics.Arcade.Sprite; dot(s.x, s.y, COLORS.tanker, 3) })
    this.speedboats.getChildren().forEach((u) => { const s = u as Phaser.Physics.Arcade.Sprite; dot(s.x, s.y, COLORS.enemy, 2) })
    this.mines.getChildren().forEach((u) => { const s = u as Phaser.Physics.Arcade.Sprite; if (s.getData('revealed')) dot(s.x, s.y, COLORS.mine, 2) })
  }

  // ─── Tutorial ────────────────────────────────────────────────────────────────

  private showTutorial(): void {
    const bg = this.add.graphics()
    bg.fillStyle(0x000010, 0.9)
    bg.fillRoundedRect(280, GH / 2 - 130, 620, 260, 10)
    bg.lineStyle(1.5, COLORS.playerUnit, 0.8)
    bg.strokeRoundedRect(280, GH / 2 - 130, 620, 260, 10)

    const t = (x: number, y: number, text: string, color = '#00ff41', size = '11px') =>
      this.add.text(x, y, text, { fontSize: size, color, fontFamily: 'Courier New' })

    const title = t(590, GH / 2 - 108, '— CONTROLES TÁCTICOS —', '#00ff41', '14px').setOrigin(0.5).setFontStyle('bold')

    const rows = [
      { label: '①', key: ' CLIC IZQUIERDO', rest: ' sobre FRAGATA → seleccionarla' },
      { label: '②', key: ' CLIC DERECHO',   rest: ' en el canal → mover fragata' },
      { label: '③', key: ' CLIC DERECHO',   rest: ' sobre lancha roja → atacar' },
      { label: '  ', key: '',                rest: ' Fragatas disparan automáticamente en rango' },
      { label: '④', key: ' ESCOLTA',        rest: ' los PETROLEROS hasta EXTRACT (derecha)' },
      { label: '', key: '', rest: '' },
      { label: '  ', key: '',                rest: ' ¡El PORTAAVIONES es tu base! No lo pierdas.', c: '#ffd700' },
    ]

    const items: Phaser.GameObjects.Text[] = [title]
    rows.forEach((r, i) => {
      const y = GH / 2 - 78 + i * 26
      items.push(t(300, y, r.label, '#00ff41'))
      if (r.key) items.push(t(316, y, r.key, '#ffffff').setFontStyle('bold'))
      items.push(t(316 + r.key.length * 7, y, r.rest, (r as {c?: string}).c ?? '#00aa33'))
    })

    const btn = this.add.text(590, GH / 2 + 96, '[ ¡ENTENDIDO — EMPEZAR! ]', {
      fontSize: '13px', color: '#000', fontFamily: 'Courier New', fontStyle: 'bold',
      backgroundColor: '#00ff41', padding: { x: 18, y: 9 },
    }).setOrigin(0.5).setInteractive()
    btn.on('pointerdown', () => this.hideTutorial())
    btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#00cc33' }))
    btn.on('pointerout',  () => btn.setStyle({ backgroundColor: '#00ff41' }))

    const arrows = this.add.graphics()
    const drawArrows = () => {
      if (!this.tutorialVisible) return
      arrows.clear()
      const p = 0.5 + 0.5 * Math.sin(this.time.now * 0.004)
      this.frigates.getChildren().forEach((obj) => {
        const f = obj as Phaser.Physics.Arcade.Sprite
        arrows.fillStyle(COLORS.playerUnit, p)
        arrows.fillTriangle(f.x - 52, f.y, f.x - 38, f.y - 10, f.x - 38, f.y + 10)
        arrows.lineStyle(1.5, COLORS.playerUnit, p * 0.6)
        arrows.strokeCircle(f.x, f.y, 40)
      })
    }
    this.events.on('postupdate', drawArrows)

    this.tutorialGroup = [
      bg, ...items, btn, arrows,
      { destroy: () => this.events.off('postupdate', drawArrows) } as unknown as Phaser.GameObjects.GameObject,
    ]
  }

  private hideTutorial(): void {
    if (!this.tutorialVisible) return
    this.tutorialVisible = false
    this.tutorialGroup.forEach((o) => { if (typeof o.destroy === 'function') o.destroy() })
    this.tutorialGroup = []
  }

  // ─── Game Over ───────────────────────────────────────────────────────────────

  private triggerGameOver(): void {
    if (this.gameOver) return
    this.gameOver = true
    this.physics.pause()
    const ov = this.add.graphics()
    ov.fillStyle(0x000000, 0.78); ov.fillRect(0, 0, GW, GH)
    this.add.text(GW / 2, GH / 2 - 54, 'PORTAAVIONES HUNDIDO', {
      fontSize: '34px', color: '#ff3a3a', fontFamily: 'Courier New', fontStyle: 'bold',
    }).setOrigin(0.5)
    this.add.text(GW / 2, GH / 2 + 4,  'G A M E   O V E R', {
      fontSize: '22px', color: '#ff3a3a', fontFamily: 'Courier New',
    }).setOrigin(0.5)
    this.add.text(GW / 2, GH / 2 + 50, `PUNTUACIÓN: ${this.stats.score.toLocaleString()}`, {
      fontSize: '18px', color: '#00ff41', fontFamily: 'Courier New',
    }).setOrigin(0.5)
    const btn = this.add.text(GW / 2, GH / 2 + 104, '[ REINICIAR ]', {
      fontSize: '16px', color: '#00ff41', fontFamily: 'Courier New',
      backgroundColor: '#001a00', padding: { x: 16, y: 8 },
    }).setOrigin(0.5).setInteractive()
    btn.on('pointerdown', () => {
      this.gameOver = false; this.totalTankers = 0; this.tankerTimer = 0
      this.tutorialVisible = true
      this.stats = { score: 0, carrierHealth: 500, tankersLeft: 5, wave: 1, tankersSaved: 0 }
      this.scene.restart()
    })
  }

  private emitStats(): void { this.onStatsCb?.({ ...this.stats }) }
}
