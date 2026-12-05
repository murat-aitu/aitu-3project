import type { ReactNode } from 'react'
import type { Direction } from '../domain/types'
import styles from './DirectionTile.module.css'

const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const ICONS: Record<Direction, ReactNode> = {
  EDUCATION: (
    <>
      <path {...p} d="M3 9l9-5 9 5-9 5-9-5z" />
      <path {...p} d="M7 11.5V16c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-4.5" />
    </>
  ),
  HEALTH: <path {...p} d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
  FINTECH: (
    <>
      <rect {...p} x="3" y="6" width="18" height="13" rx="2.5" />
      <path {...p} d="M3 10h18M7 15h3" />
    </>
  ),
  ECOLOGY: (
    <>
      <path {...p} d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14" />
      <path {...p} d="M5 19c2-4 5-6.5 8-8" />
    </>
  ),
  INDUSTRY: (
    <>
      <circle {...p} cx="12" cy="12" r="3" />
      <path {...p} d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
    </>
  ),
  AI: (
    <>
      <rect {...p} x="6" y="6" width="12" height="12" rx="2.5" />
      <path {...p} d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3" />
    </>
  ),
}

/** Цветная плитка с иконкой направления проекта; свой оттенок на направление. */
export function DirectionTile({ direction, size = 56 }: { direction: Direction; size?: number }) {
  return (
    <span
      className={`${styles.tile} ${styles[direction]}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
        {ICONS[direction]}
      </svg>
    </span>
  )
}
