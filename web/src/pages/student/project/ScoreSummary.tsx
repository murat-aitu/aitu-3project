import { useEffect, useState } from 'react'
import { useCountUp } from '../../../hooks/useCountUp'
import type { Evaluations } from '../../../hooks/useEvaluations'
import { useI18n } from '../../../i18n'
import { Badge } from '../../../ui'
import { badgeToneFor, scoreTone } from '../../../ui/scoreTone'
import styles from './project.module.css'

/** Балл под названием проекта на телефоне: кольцо ниже сгиба, а это главное число экрана. */
export function ScoreSummary({ ev }: { ev: Evaluations }) {
  const { t } = useI18n()
  const latest = ev.latestDone
  const score = latest?.totalScore ?? 0
  const shown = useCountUp(score)
  const [filled, setFilled] = useState(false)
  useEffect(() => {
    // Кадр с пустой полосой, затем рост до значения
    const id = requestAnimationFrame(() => setFilled(true))
    return () => cancelAnimationFrame(id)
  }, [])
  if (!latest) return null
  const done = ev.items.filter((e) => e.status === 'DONE')
  const prev = done.length >= 2 ? done[done.length - 2] : null
  const delta = prev ? score - (prev.totalScore ?? 0) : null
  const tone = scoreTone(score)

  return (
    <div className={styles.summaryScore} role="group" aria-label={`${t('stat.aiScore')}: ${score} / 100`}>
      <div className={styles.summaryRow}>
        <span className={`${styles.summaryNum} tabular`}>{shown}</span>
        <span className={styles.summaryOf}>/100</span>
        <div className={styles.summaryMeta}>
          {delta === null ? (
            <Badge tone="info">{t('ai.first')}</Badge>
          ) : delta === 0 ? (
            <Badge tone="neutral">{t('ai.deltaSame')}</Badge>
          ) : (
            <Badge tone={delta > 0 ? badgeToneFor(tone) : 'danger'} className="tabular">
              {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
            </Badge>
          )}
          <span className={styles.caption}>{t('ai.auto')}</span>
        </div>
      </div>
      <div className={styles.summaryTrack} aria-hidden="true">
        <i className={`${styles.summaryFill} ${styles[`summary_${tone}`]}`} style={filled ? { transform: `scaleX(${score / 100})` } : undefined} />
      </div>
    </div>
  )
}
