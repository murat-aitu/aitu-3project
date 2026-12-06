import { useEffect, useState } from 'react'
import { useViewState } from '../../../hooks/useViewState'
import type { Evaluation } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Badge, Card, PillTabs } from '../../../ui'
import { cx } from '../../../ui/cx'
import { scoreTone } from '../../../ui/scoreTone'
import { Radar } from './Radar'
import styles from './project.module.css'

type View = 'bars' | 'radar'

/** Все критерии в одном формате; самый слабый и самый сильный подписаны. Вид: полосы или радар. */
export function CriteriaList({ evaluation, previous }: { evaluation: Evaluation; previous?: Evaluation | null }) {
  const { t } = useI18n()
  const [view, setView] = useViewState<View>(`criteria-view:${evaluation.projectId}`, 'bars')
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const criteria = evaluation.criteria ?? []
  const scores = criteria.map((c) => c.score)
  const distinct = new Set(scores).size > 1
  const weakest = distinct ? criteria[scores.indexOf(Math.min(...scores))]?.key : undefined
  const strongest = distinct ? criteria[scores.indexOf(Math.max(...scores))]?.key : undefined
  const before = (key: string) => previous?.criteria?.find((c) => c.key === key)?.score

  return (
    <Card padding="lg" className={styles.block}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('ai.criteria')}</h2>
        <PillTabs
          quiet
          aria-label={t('crit.view')}
          value={view}
          onChange={setView}
          tabs={[
            { value: 'bars', label: t('crit.viewBars') },
            { value: 'radar', label: t('crit.viewRadar') },
          ]}
        />
      </div>

      {view === 'radar' && <Radar criteria={criteria} previous={previous?.criteria} />}

      <ul className={styles.criteria}>
        {criteria.map((c) => {
          const was = before(c.key)
          const diff = was === undefined ? null : c.score - was
          return (
            <li key={c.key} className={styles.criterion}>
              <div className={styles.criterionHead}>
                <span className={styles.criterionName}>
                  {t(`crit.${c.key}` as TranslationKey)}
                  {c.key === weakest && <Badge tone="info">{t('crit.weak')}</Badge>}
                  {c.key === strongest && <Badge tone="success">{t('crit.strong')}</Badge>}
                </span>
                <span className={styles.criterionNum}>
                  <span className={`${styles.criterionScore} tabular`}>{c.score}</span>
                  {diff !== null && diff !== 0 && (
                    <span
                      className={cx(styles.criterionDiff, diff > 0 ? styles.up : styles.down, 'tabular')}
                      aria-label={t('crit.vsPrev', { n: diff > 0 ? `+${diff}` : `−${Math.abs(diff)}` })}
                    >
                      {diff > 0 ? `+${diff}` : `−${Math.abs(diff)}`}
                    </span>
                  )}
                </span>
              </div>
              {view === 'bars' && (
                <div className={styles.bar} aria-hidden="true">
                  <span
                    className={cx(styles.barFill, styles[scoreTone(c.score)])}
                    style={{ width: shown ? `${c.score}%` : 0 }}
                  />
                </div>
              )}
              <p className={styles.muted}>{c.rationale}</p>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
