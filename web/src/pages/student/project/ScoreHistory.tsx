import type { Evaluation } from '../../../domain/types'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { Card } from '../../../ui'
import styles from './project.module.css'

const W = 320
const H = 150
const PAD = { l: 28, r: 12, t: 12, b: 26 }

/** История оценок: линия «балл по версиям» (SVG без библиотек) и список под ней. */
export function ScoreHistory({ items }: { items: Evaluation[] }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const done = items.filter((e) => e.status === 'DONE')
  if (done.length === 0) return null

  const x = (i: number) =>
    done.length === 1 ? W / 2 : PAD.l + (i * (W - PAD.l - PAD.r)) / (done.length - 1)
  const y = (score: number) => PAD.t + ((100 - score) * (H - PAD.t - PAD.b)) / 100
  const points = done.map((e, i) => ({ e, cx: x(i), cy: y(e.totalScore ?? 0) }))

  return (
    <Card padding="lg" className={styles.block}>
      <h2 className={styles.h2}>{t('ai.history')}</h2>

      {done.length >= 2 && (
        <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="group" aria-label={t('ai.historyChart')}>
          {[0, 50, 100].map((g) => (
            <g key={g}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} className={styles.grid} />
              <text x={PAD.l - 6} y={y(g) + 4} textAnchor="end" className={styles.axis}>{g}</text>
            </g>
          ))}
          <polyline
            className={styles.line}
            fill="none"
            points={points.map((p) => `${p.cx},${p.cy}`).join(' ')}
          />
          {points.map(({ e, cx, cy }) => (
            <g
              key={e.id}
              tabIndex={0}
              role="img"
              aria-label={t('ai.historyPoint', {
                n: e.projectVersion,
                score: e.totalScore ?? 0,
                date: date(e.createdAt),
              })}
            >
              <circle cx={cx} cy={cy} r={6} className={styles.point} />
              <text x={cx} y={H - 8} textAnchor="middle" className={styles.axis}>v{e.projectVersion}</text>
              <title>
                {t('ai.historyPoint', { n: e.projectVersion, score: e.totalScore ?? 0, date: date(e.createdAt) })}
              </title>
            </g>
          ))}
        </svg>
      )}

      <ul className={styles.historyList}>
        {[...done].reverse().map((e) => (
          <li key={e.id}>
            <span>
              {t('projects.version', { n: e.projectVersion })} · {date(e.createdAt)}
            </span>
            <strong className="tabular">{e.totalScore}</strong>
          </li>
        ))}
      </ul>
    </Card>
  )
}
