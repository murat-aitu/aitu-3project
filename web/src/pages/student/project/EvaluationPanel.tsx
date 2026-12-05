import type { Project } from '../../../domain/types'
import type { Evaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { Badge, Button, Card, ScoreRing, Skeleton } from '../../../ui'
import styles from './project.module.css'

/** Карточка ИИ-экспертизы: пусто, идёт, ошибка, готово. Результат всегда помечен как автоматический. */
export function EvaluationPanel({ project, ev }: { project: Project; ev: Evaluations }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const { latestDone, current } = ev
  const pending = current?.status === 'PENDING'
  const failed = current?.status === 'FAILED'

  const done = ev.items.filter((e) => e.status === 'DONE')
  const prev = done.length >= 2 ? done[done.length - 2] : null
  const delta = latestDone && prev ? (latestDone.totalScore ?? 0) - (prev.totalScore ?? 0) : null
  const stale = latestDone !== null && latestDone.projectVersion !== project.version

  if (ev.loading) {
    return (
      <Card padding="lg" className={styles.hero} aria-busy="true">
        <Skeleton width={140} height={20} />
        <Skeleton height={120} radius={16} />
      </Card>
    )
  }
  if (ev.loadError) {
    return (
      <Card padding="lg" className={styles.hero}>
        <p role="alert">{t('ai.loadError')}</p>
        <Button variant="secondary" onClick={ev.reload}>{t('projects.retry')}</Button>
      </Card>
    )
  }

  const liveText = pending ? t('ai.pendingLive') : ev.justFinished?.status === 'DONE' ? t('ai.doneLive') : ''

  return (
    <Card padding="lg" className={styles.hero}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('ai.title')}</h2>
        <Badge tone="neutral">{t('ai.auto')}</Badge>
      </div>

      {latestDone ? (
        <div className={styles.result}>
          <ScoreRing score={latestDone.totalScore ?? 0} label={t('stat.aiScore')} />
          <div className={styles.resultInfo}>
            <p className={styles.resultLabel}>{t('stat.aiScore')}</p>
            {delta === null ? (
              <Badge tone="info">{t('ai.first')}</Badge>
            ) : delta > 0 ? (
              <Badge tone="success">{t('ai.deltaUp', { n: delta })}</Badge>
            ) : delta < 0 ? (
              <Badge tone="danger">{t('ai.deltaDown', { n: Math.abs(delta) })}</Badge>
            ) : (
              <Badge tone="neutral">{t('ai.deltaSame')}</Badge>
            )}
            <p className={styles.caption}>
              {t('ai.forVersion', { n: latestDone.projectVersion, date: date(latestDone.createdAt) })}
            </p>
            {latestDone.modelVersion && (
              <p className={styles.caption}>
                {t('ai.audit', { model: latestDone.modelVersion, prompt: latestDone.promptVersion ?? '-' })}
              </p>
            )}
          </div>
        </div>
      ) : pending ? (
        <div className={styles.pendingBody} aria-busy="true">
          <Skeleton width="60%" height={20} />
          <Skeleton height={14} />
          <Skeleton width="80%" height={14} />
        </div>
      ) : (
        <div>
          <h3 className={styles.h3}>{failed ? t('ai.failedTitle') : t('ai.emptyTitle')}</h3>
          <p className={styles.muted}>{failed ? t('ai.failedText') : t('ai.emptyText')}</p>
        </div>
      )}

      {pending && (
        <div className={styles.notice}>
          <strong>{t('ai.pendingTitle')}</strong>
          <p>{t('ai.pendingText')}</p>
        </div>
      )}
      {failed && (
        <div className={styles.noticeError} role="alert">
          <strong>{t('ai.failedTitle')}</strong>
          <p>{current?.errorMessage ?? t('ai.failedText')}</p>
        </div>
      )}
      {stale && !pending && (
        <p className={styles.noticeWarn}>{t('ai.stale', { n: project.version })}</p>
      )}
      {ev.startError && <p role="alert" className={styles.noticeError}>{t('ai.startError')}</p>}

      <div className={styles.heroActions}>
        <Button size="lg" loading={ev.starting || pending} onClick={ev.start}>
          {pending ? t('btn.aiRunning') : latestDone || failed ? t('ai.rerun') : t('ai.run')}
        </Button>
      </div>

      <span className={styles.srOnly} role="status" aria-live="polite">{liveText}</span>
    </Card>
  )
}
