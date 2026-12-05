import { useState } from 'react'
import type { Evaluation } from '../../../domain/types'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { ArrowRightIcon } from '../../../layout/icons'
import { Badge, Card } from '../../../ui'
import { CompareDialog } from './CompareDialog'
import styles from './project.module.css'

const W = 520
const H = 210
const PAD = { l: 34, r: 20, t: 18, b: 28 }

/** История оценок: график (шкала от 40) и список версий в одном блоке. Строка открывает сравнение. */
export function ScoreHistory({ items }: { items: Evaluation[] }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const [open, setOpen] = useState<string | null>(null)
  const done = items.filter((e) => e.status === 'DONE')
  if (done.length === 0) return null

  const lowest = Math.min(...done.map((e) => e.totalScore ?? 0))
  const min = lowest < 40 ? Math.floor(lowest / 10) * 10 : 40
  const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / Math.max(1, done.length - 1)
  const y = (s: number) => PAD.t + ((100 - s) * (H - PAD.t - PAD.b)) / (100 - min)
  const points = done.map((e, i) => ({ e, cx: x(i), cy: y(e.totalScore ?? 0) }))
  const grid = [min, min + (100 - min) / 3, min + ((100 - min) * 2) / 3, 100].map(Math.round)
  const last = done.length - 1
  const openIndex = done.findIndex((e) => e.id === open)

  return (
    <Card padding="lg" className={styles.block}>
      <h2 className={styles.h2}>{t('ai.history')}</h2>

      {done.length >= 2 ? (
        <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="group" aria-label={t('ai.historyChart')}>
          {grid.map((g) => (
            <g key={g}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} className={styles.grid} />
              <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" className={styles.axis}>{g}</text>
            </g>
          ))}
          <polyline className={styles.line} fill="none" points={points.map((p) => `${p.cx},${p.cy}`).join(' ')} />
          {points.map(({ e, cx, cy }, i) => {
            const label = t('ai.historyPoint', { n: e.projectVersion, score: e.totalScore ?? 0, date: date(e.createdAt) })
            return (
              <g key={e.id} tabIndex={0} role="img" aria-label={label}>
                {i === last && <circle cx={cx} cy={cy} r={11} className={styles.pointHalo} />}
                <circle cx={cx} cy={cy} r={i === last ? 6.5 : 5} className={styles.point} />
                {i === last && (
                  <text x={cx} y={cy - 17} textAnchor="middle" className={styles.pointValue}>{e.totalScore}</text>
                )}
                <text x={cx} y={H - 8} textAnchor="middle" className={i === last ? styles.axisNow : styles.axis}>
                  v{e.projectVersion}
                </text>
                <title>{label}</title>
              </g>
            )
          })}
        </svg>
      ) : (
        <p className={styles.hintBox}>{t('hist.hint')}</p>
      )}

      <ul className={styles.historyList}>
        {[...done].reverse().map((e, ri) => {
          const i = done.length - 1 - ri
          const prev = i > 0 ? done[i - 1] : null
          const diff = prev ? (e.totalScore ?? 0) - (prev.totalScore ?? 0) : null
          return (
            <li key={e.id}>
              <button
                type="button"
                className={`${styles.historyRow} ${i === last ? styles.historyNow : ''}`}
                onClick={() => setOpen(e.id)}
                aria-label={t('hist.open', { n: e.projectVersion })}
              >
                <span className={styles.historyName}>
                  {t('projects.version', { n: e.projectVersion })}
                  <span className={styles.caption}>{date(e.createdAt)}</span>
                </span>
                {diff === null ? (
                  <Badge tone="info">{t('hist.first')}</Badge>
                ) : (
                  <Badge tone={diff >= 0 ? 'success' : 'danger'} className="tabular">
                    {diff > 0 ? `+${diff}` : diff < 0 ? `−${Math.abs(diff)}` : '0'}
                  </Badge>
                )}
                <strong className="tabular">{e.totalScore}</strong>
                <span className={styles.chev}><ArrowRightIcon /></span>
              </button>
            </li>
          )
        })}
      </ul>

      {openIndex >= 0 && (
        <CompareDialog
          current={done[openIndex]}
          previous={openIndex > 0 ? done[openIndex - 1] : null}
          onClose={() => setOpen(null)}
        />
      )}
    </Card>
  )
}
