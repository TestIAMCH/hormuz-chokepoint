export type UnitType = 'carrier' | 'frigate' | 'submarine' | 'drone' | 'tanker'
export type EnemyType = 'speedboat' | 'mine' | 'coastal_battery'
export type UnitState = 'idle' | 'moving' | 'attacking' | 'dead'

export interface GameStats {
  score: number
  carrierHealth: number
  tankersLeft: number
  wave: number
  tankersSaved: number
}

export interface UnitData {
  id: string
  type: UnitType | EnemyType
  health: number
  maxHealth: number
  speed: number
  attackRange: number
  attackDamage: number
  state: UnitState
}

export const COLORS = {
  background: 0x0a0f0a,
  water: 0x0d1b2a,
  playerUnit: 0x00ff41,
  enemy: 0xff3a3a,
  tanker: 0xffd700,
  missile: 0x00ffff,
  mine: 0xff6600,
  selected: 0xffffff,
  uiBorder: 0x00ff41,
  uiText: 0x00ff41,
  fogOfWar: 0x0a0f0a,
  extractionZone: 0x00ff41,
}

export const UNIT_STATS = {
  carrier: { health: 500, speed: 40, attackRange: 200, attackDamage: 0 },
  frigate: { health: 150, speed: 100, attackRange: 250, attackDamage: 40, fireRate: 1500 },
  submarine: { health: 120, speed: 80, attackRange: 300, attackDamage: 60, fireRate: 3000 },
  drone: { health: 40, speed: 160, attackRange: 80, attackDamage: 20, detectionRadius: 120 },
  tanker: { health: 200, speed: 45, attackRange: 0, attackDamage: 0 },
  speedboat: { health: 50, speed: 130, attackRange: 60, attackDamage: 25 },
  mine: { health: 1, speed: 0, attackRange: 50, attackDamage: 120 },
  coastal_battery: { health: 300, speed: 0, attackRange: 280, attackDamage: 80, fireRate: 2000 },
}
