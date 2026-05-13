import React from 'react'
import { GameStats } from '../types'

interface UIManagerProps {
  stats: GameStats
}

const UIManager: React.FC<UIManagerProps> = ({ stats }) => {
  const healthPct = Math.max(0, (stats.carrierHealth / 500) * 100)
  const healthColor = healthPct > 60 ? '#00ff41' : healthPct > 30 ? '#ffd700' : '#ff3a3a'

  return (
    <div style={styles.overlay}>
      <div style={styles.sidebar}>
        <div style={styles.sidebarTitle}>COMANDO TÁCTICO</div>

        <div style={styles.statBlock}>
          <div style={styles.statLabel}>PUNTUACIÓN</div>
          <div style={{ ...styles.statValue, color: '#00ff41' }}>
            {stats.score.toLocaleString()}
          </div>
        </div>

        <div style={styles.statBlock}>
          <div style={styles.statLabel}>OLEADA</div>
          <div style={{ ...styles.statValue, color: '#00ccff' }}>{stats.wave}</div>
        </div>

        <div style={styles.statBlock}>
          <div style={styles.statLabel}>PORTAAVIONES HP</div>
          <div style={styles.healthBarOuter}>
            <div style={{ ...styles.healthBarInner, width: `${healthPct}%`, background: healthColor }} />
          </div>
          <div style={{ fontSize: '10px', color: healthColor }}>
            {Math.max(0, Math.round(stats.carrierHealth))} / 500
          </div>
        </div>

        <div style={styles.statBlock}>
          <div style={styles.statLabel}>PETROLEROS EN RUTA</div>
          <div style={styles.tankerRow}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{
                ...styles.tankerDot,
                background: i < stats.tankersLeft ? '#ffd700' : '#222',
                boxShadow: i < stats.tankersLeft ? '0 0 6px #ffd700' : 'none',
              }} />
            ))}
          </div>
          <div style={{ fontSize: '10px', color: '#888' }}>
            {stats.tankersSaved} salvados · {stats.tankersLeft} en ruta
          </div>
        </div>

        <div style={styles.divider} />

        <div style={styles.controlsBlock}>
          <div style={styles.statLabel}>CONTROLES</div>
          <div style={styles.controlLine}><span style={styles.key}>LMB</span> Seleccionar</div>
          <div style={styles.controlLine}><span style={styles.key}>RMB</span> Mover / Atacar</div>
        </div>

        <div style={styles.divider} />

        <div style={styles.controlsBlock}>
          <div style={styles.statLabel}>LEYENDA</div>
          <div style={styles.controlLine}>
            <span style={{ color: '#00ff41', fontSize: '14px' }}>▲</span> Unidades aliadas
          </div>
          <div style={styles.controlLine}>
            <span style={{ color: '#ffd700', fontSize: '14px' }}>◆</span> Petrolero
          </div>
          <div style={styles.controlLine}>
            <span style={{ color: '#ff3a3a', fontSize: '14px' }}>▲</span> Lanchas enemigas
          </div>
          <div style={styles.controlLine}>
            <span style={{ color: '#ff6600', fontSize: '14px' }}>●</span> Minas
          </div>
        </div>

        <div style={styles.divider} />

        <div style={styles.controlsBlock}>
          <div style={styles.statLabel}>PUNTOS</div>
          <div style={{ ...styles.controlLine, color: '#00ff41' }}>+5000 petrolero salvado</div>
          <div style={{ ...styles.controlLine, color: '#00aa33' }}>+100 lancha destruida</div>
          <div style={{ ...styles.controlLine, color: '#ff3a3a' }}>-1000 petrolero perdido</div>
        </div>
      </div>

      <div style={styles.bottomBar}>
        <span style={styles.statusText}>
          {'>> ESTRECHO DE ORMUZ — OPERACIÓN ACTIVA — OLEADA ' + stats.wave + ' <<'}
        </span>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    fontFamily: "'Courier New', monospace",
  },
  sidebar: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: '200px',
    height: '700px',
    background: 'rgba(0,0,0,0.85)',
    borderLeft: '1px solid #00ff41',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    pointerEvents: 'auto',
    overflowY: 'auto',
  },
  sidebarTitle: {
    color: '#00ff41',
    fontSize: '11px',
    fontWeight: 'bold',
    letterSpacing: '2px',
    borderBottom: '1px solid #00ff4155',
    paddingBottom: '6px',
  },
  statBlock: { display: 'flex', flexDirection: 'column', gap: '3px' },
  statLabel: { color: '#00aa33', fontSize: '9px', letterSpacing: '1.5px' },
  statValue: { fontSize: '22px', fontWeight: 'bold', lineHeight: 1 },
  healthBarOuter: {
    width: '100%', height: '8px', background: '#1a1a1a',
    border: '1px solid #333', borderRadius: '2px', overflow: 'hidden',
  },
  healthBarInner: { height: '100%', transition: 'width 0.3s ease', borderRadius: '2px' },
  tankerRow: { display: 'flex', gap: '6px', marginTop: '2px' },
  tankerDot: { width: '14px', height: '14px', borderRadius: '2px' },
  divider: { height: '1px', background: '#00ff4133' },
  controlsBlock: { display: 'flex', flexDirection: 'column', gap: '4px' },
  controlLine: { color: '#666', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '6px' },
  key: {
    background: '#00ff4122', border: '1px solid #00ff4166',
    color: '#00ff41', padding: '1px 4px', fontSize: '9px', borderRadius: '2px',
  },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: '200px',
    height: '28px', background: 'rgba(0,0,0,0.7)',
    borderTop: '1px solid #00ff4166', display: 'flex',
    alignItems: 'center', paddingLeft: '12px',
  },
  statusText: { color: '#00ff41', fontSize: '10px', letterSpacing: '1px', opacity: 0.7 },
}

export default UIManager
