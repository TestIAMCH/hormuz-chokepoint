import Phaser from 'phaser'
import { COLORS, UNIT_STATS } from '../types'

export type GameSceneRef = Phaser.Scene & {
  missiles: Phaser.Physics.Arcade.Group
  speedboats: Phaser.Physics.Arcade.Group
  mines: Phaser.Physics.Arcade.Group
  tankers: Phaser.Physics.Arcade.Group
  drones: Phaser.Physics.Arcade.Group
  frigates: Phaser.Physics.Arcade.Group
  gameWidth: number
  gameHeight: number
  channelTop: number
  channelBottom: number
  addScore: (n: number) => void
  onUnitKilled: (unit: Phaser.Physics.Arcade.Sprite) => void
}

// Ship textures are loaded as SVGs in GameScene.preload() via shipSprites.ts

// ---------- Movement ----------

export function moveSpriteToward(
  sprite: Phaser.Physics.Arcade.Sprite,
  target: { x: number; y: number },
  speed: number
): boolean {
  const dx = target.x - sprite.x
  const dy = target.y - sprite.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  if (dist < 5) {
    sprite.setVelocity(0, 0)
    return true
  }
  sprite.setVelocity((dx / dist) * speed, (dy / dist) * speed)
  sprite.setRotation(Math.atan2(dy, dx))
  return false
}

// ---------- Missiles ----------

export function fireMissile(
  scene: GameSceneRef,
  shooter: Phaser.Physics.Arcade.Sprite,
  target: Phaser.Physics.Arcade.Sprite,
  damage: number
): void {
  if (!target.active) return
  const missile = scene.missiles.create(shooter.x, shooter.y, 'img_missile') as Phaser.Physics.Arcade.Sprite
  missile.setData('damage', damage)
  missile.setData('target', target)
  const angle = Phaser.Math.Angle.Between(shooter.x, shooter.y, target.x, target.y)
  missile.setRotation(angle)
  missile.setVelocity(Math.cos(angle) * 300, Math.sin(angle) * 300)
}

export function updateMissiles(missiles: Phaser.Physics.Arcade.Group): void {
  missiles.getChildren().forEach((obj) => {
    const m = obj as Phaser.Physics.Arcade.Sprite
    const target = m.getData('target') as Phaser.Physics.Arcade.Sprite | null
    if (!target || !target.active) { m.destroy(); return }

    const angle = Phaser.Math.Angle.Between(m.x, m.y, target.x, target.y)
    m.setRotation(angle)
    m.setVelocity(Math.cos(angle) * 300, Math.sin(angle) * 300)

    if (Phaser.Math.Distance.Between(m.x, m.y, target.x, target.y) < 14) {
      const hp = (target.getData('health') as number) - (m.getData('damage') as number)
      target.setData('health', hp)
      spawnExplosion(m.scene, m.x, m.y, COLORS.missile, 10)
      m.destroy()
    }
  })
}

// ---------- Frigates ----------

export function updateFrigates(
  frigates: Phaser.Physics.Arcade.Group,
  enemies: Phaser.Physics.Arcade.Group,
  scene: GameSceneRef,
  time: number
): void {
  frigates.getChildren().forEach((obj) => {
    const frigate = obj as Phaser.Physics.Arcade.Sprite
    const moveTarget = frigate.getData('moveTarget') as { x: number; y: number } | null

    if (moveTarget) {
      const arrived = moveSpriteToward(frigate, moveTarget, UNIT_STATS.frigate.speed)
      if (arrived) frigate.setData('moveTarget', null)
    } else {
      frigate.setVelocity(0, 0)
    }

    const lastFire = (frigate.getData('lastFire') as number) || 0
    if (time - lastFire < UNIT_STATS.frigate.fireRate) return

    let closest: Phaser.Physics.Arcade.Sprite | null = null
    let minDist = UNIT_STATS.frigate.attackRange
    enemies.getChildren().forEach((e) => {
      const enemy = e as Phaser.Physics.Arcade.Sprite
      if (!enemy.active) return
      const d = Phaser.Math.Distance.Between(frigate.x, frigate.y, enemy.x, enemy.y)
      if (d < minDist) { minDist = d; closest = enemy }
    })

    if (closest) {
      fireMissile(scene, frigate, closest, UNIT_STATS.frigate.attackDamage)
      frigate.setData('lastFire', time)
    }
  })
}

// ---------- Speedboats AI ----------

export function updateSpeedboats(
  speedboats: Phaser.Physics.Arcade.Group,
  tankers: Phaser.Physics.Arcade.Group,
  scene: GameSceneRef
): void {
  speedboats.getChildren().forEach((obj) => {
    const boat = obj as Phaser.Physics.Arcade.Sprite
    const speed = (boat.getData('speed') as number) || UNIT_STATS.speedboat.speed

    let closestTanker: Phaser.Physics.Arcade.Sprite | null = null
    let minDist = 99999
    tankers.getChildren().forEach((t) => {
      const tanker = t as Phaser.Physics.Arcade.Sprite
      if (!tanker.active) return
      const d = Phaser.Math.Distance.Between(boat.x, boat.y, tanker.x, tanker.y)
      if (d < minDist) { minDist = d; closestTanker = tanker }
    })

    if (closestTanker !== null && minDist < 380) {
      moveSpriteToward(boat, closestTanker, speed)
    } else {
      let pt = boat.getData('patrolTarget') as { x: number; y: number } | null
      if (!pt || Phaser.Math.Distance.Between(boat.x, boat.y, pt.x, pt.y) < 20) {
        pt = {
          x: 60 + Math.random() * (scene.gameWidth - 120),
          y: scene.channelTop + 20 + Math.random() * (scene.channelBottom - scene.channelTop - 40),
        }
        boat.setData('patrolTarget', pt)
      }
      moveSpriteToward(boat, pt, speed * 0.45)
    }

    const hp = boat.getData('health') as number
    if (hp <= 0) {
      scene.addScore(100)
      spawnExplosion(scene, boat.x, boat.y, COLORS.enemy, 16)
      boat.destroy()
    }
  })
}

// ---------- Tankers ----------

export function updateTankers(
  tankers: Phaser.Physics.Arcade.Group,
  scene: GameSceneRef
): void {
  tankers.getChildren().forEach((obj) => {
    const tanker = obj as Phaser.Physics.Arcade.Sprite
    tanker.setVelocity(UNIT_STATS.tanker.speed, 0)
    tanker.setRotation(0)

    if (tanker.x > scene.gameWidth + 50) {
      scene.addScore(5000)
      spawnExplosion(scene, scene.gameWidth - 40, tanker.y, COLORS.tanker, 20)
      tanker.destroy()
      return
    }

    const hp = tanker.getData('health') as number
    if (hp <= 0) {
      scene.addScore(-1000)
      spawnExplosion(scene, tanker.x, tanker.y, COLORS.tanker, 24)
      tanker.destroy()
    }
  })
}

// ---------- Mines ----------

export function updateMines(
  mines: Phaser.Physics.Arcade.Group,
  drones: Phaser.Physics.Arcade.Group,
  scene: Phaser.Scene
): void {
  mines.getChildren().forEach((obj) => {
    const mine = obj as Phaser.Physics.Arcade.Sprite
    if (mine.getData('revealed')) return
    drones.getChildren().forEach((d) => {
      const drone = d as Phaser.Physics.Arcade.Sprite
      if (Phaser.Math.Distance.Between(mine.x, mine.y, drone.x, drone.y) < UNIT_STATS.drone.detectionRadius) {
        mine.setData('revealed', true)
        mine.setAlpha(1)
      }
    })
    void scene
  })
}

// ---------- Explosion VFX ----------

export function spawnExplosion(
  scene: Phaser.Scene,
  x: number, y: number,
  color: number,
  radius: number
): void {
  const g = scene.add.graphics()
  g.fillStyle(color, 0.9)
  g.fillCircle(0, 0, radius)
  g.lineStyle(2, 0xffffff, 0.6)
  g.strokeCircle(0, 0, radius)
  g.setPosition(x, y)
  scene.tweens.add({
    targets: g, alpha: 0, scaleX: 2.8, scaleY: 2.8, duration: 450,
    onComplete: () => g.destroy(),
  })
}

// ---------- Health bar helper ----------

export function drawHealthBar(
  g: Phaser.GameObjects.Graphics,
  x: number, y: number,
  hp: number, maxHp: number,
  w = 30
): void {
  const pct = Math.max(0, hp / maxHp)
  const barColor = pct > 0.5 ? 0x00ff41 : pct > 0.25 ? 0xffd700 : 0xff3a3a
  g.fillStyle(0x111111, 0.8)
  g.fillRect(x - w / 2, y - 3, w, 4)
  g.fillStyle(barColor, 1)
  g.fillRect(x - w / 2, y - 3, w * pct, 4)
}
