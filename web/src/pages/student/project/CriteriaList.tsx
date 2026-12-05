import { useEffect, useState } from 'react'
import type { Evaluation } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Card } from '../../../ui'
import styles from './project.module.css'

/** Оценки по критериям с короткими обоснованиями, затем рекомендации по доработке. */
export function CriteriaList({ evaluation }: { evaluation: Evaluation }) {
  const { t } = useI18n()
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <>
      <Card padding="lg" className={styles.block}>
        <h2 className={styles.h2}>{t('ai.criteria')}</h2>
        <ul className={styles.criteria}>
          {(evaluation.criteria ?? []).map((c) => (
            <li key={c.key} className={styles.criterion}>
              <div className={styles.criterionHead}>
                <span className={styles.criterionName}>{t(`crit.${c.key}` as TranslationKey)}</span>
                <span className={`${styles.criterionScore} tabular`}>{c.score}</span>
              </div>
              {c.key === 'market' && <p className={styles.hint}>{t('crit.marketHint')}</p>}
              <div className={styles.bar} aria-hidden="true">
                <span className={styles.barFill} style={{ width: shown ? `${c.score}%` : 0 }} />
              </div>
              <p className={styles.muted}>{c.rationale}</p>
            </li>
          ))}
        </ul>
      </Card>

      {(evaluation.recommendations?.length ?? 0) > 0 && (
        <Card padding="lg" className={styles.block}>
          <h2 className={styles.h2}>{t('ai.recommendations')}</h2>
          <ol className={styles.recs}>
            {evaluation.recommendations?.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </Card>
      )}
    </>
  )
}
