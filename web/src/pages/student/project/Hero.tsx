import { useEffect, useState } from 'react'
import { useMedia } from '../../../hooks/useMedia'
import { stageKey, STAGES } from '../../../domain/labels'
import { IDEA_MIN_SCORE } from '../../../domain/thresholds'
import { READINESS_TOTAL, readinessOf } from '../../../domain/track'
import type { Evaluation, Project } from '../../../domain/types'
import type { Evaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { Badge, Button, Card, ScoreRing, SegmentRing, Skeleton } from '../../../ui'
import { badgeToneFor, scoreTone } from '../../../ui/scoreTone'
import styles from './project.module.css'

/** Рекомендации ИИ по важности, у каждой ожидаемый прирост балла. */
export function RecList({ evaluation }: { evaluation: Evaluation }) {
  const { t } = useI18n()
  const recs = evaluation.recommendations ?? []
  if (recs.length === 0) return <p className={styles.muted}>{t('ai.recsEmpty')}</p>
  return (
    <ol className={styles.recList}>
      {recs.slice(0, 3).map((r, i) => {
        const gain = evaluation.recommendationGains?.[i]
        return (
          <li key={r} className={styles.rec}>
            <span className={styles.recNum} aria-hidden="true">{i + 1}</span>
            <span className={styles.recText}>{r}</span>
            {gain !== undefined && (
              <Badge tone="success" className="tabular" title={t('ai.gainHint')}>+{gain}</Badge>
            )}
          </li>
        )
      })}
    </ol>
  )
}

const PHASES: TranslationKey[] = ['ai.phase1', 'ai.phase2', 'ai.phase3', 'ai.phase4']

/** Ход экспертизы: полоса и фразы о том, что сейчас делает ИИ. */
function Progress({ startedAt }: { startedAt: string }) {
  const { t } = useI18n()
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const tick = () => setElapsed(Math.max(0, (Date.now() - Date.parse(startedAt)) / 1000))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startedAt])
  const phase = Math.min(PHASES.length - 1, Math.floor(elapsed / 4))
  return (
    <div className={styles.progress} aria-busy="true">
      <div className={styles.progressTop}>
        <strong>{t('ai.pendingTitle')}</strong>
        <span className={styles.caption}>{t(PHASES[phase])}…</span>
      </div>
      <div className={styles.progressTrack} role="progressbar" aria-label={t('ai.progressLabel')}>
        <span className={styles.progressFill} />
      </div>
    </div>
  )
}

/** Верх экспертизы: кольцо балла, порог этапа, «Что доработать», как считается балл. */
export function Hero({ project, ev }: { project: Project; ev: Evaluations }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const { latestDone, current } = ev
  // Кольцо и общий элемент перехода только на широком экране; на телефоне балл показывает ScoreSummary под названием
  const wide = useMedia('(min-width: 1000px)')
  const pending = current?.status === 'PENDING'
  const failed = current?.status === 'FAILED'

  const done = ev.items.filter((e) => e.status === 'DONE')
  const prev = done.length >= 2 ? done[done.length - 2] : null
  const score = latestDone?.totalScore ?? 0
  const delta = latestDone && prev ? score - (prev.totalScore ?? 0) : null
  const stale = latestDone !== null && latestDone.projectVersion !== project.version
  const tone = scoreTone(score)

  const ready = readinessOf(project)
  const nextStage = STAGES[STAGES.indexOf(project.stage) + 1]
  // Балл идеи нужен только чтобы уйти с «Идеи»; дальше трек ведёт готовность
  const threshold = project.stage === 'IDEA' ? IDEA_MIN_SCORE : undefined

  if (ev.loading) {
    return (
      <Card padding="lg" className={styles.hero} aria-busy="true">
        <Skeleton width={140} height={20} />
        <Skeleton height={168} radius={16} />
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

      {pending && current && <Progress startedAt={current.createdAt} />}

      {latestDone ? (
        <div className={styles.heroBody}>
          <div className={wide ? styles.ringCol : `${styles.ringCol} ${styles.ringColNarrow}`}>
            <div className={wide ? styles.rings : undefined}>
              <div className={styles.ringItem}>
                {wide && (
                  /* общий элемент с баллом строки «Мои проекты»: перетекает при переходе */
                  <div style={{ viewTransitionName: `score-${project.id}` }}>
                    <ScoreRing score={score} size={wide ? 144 : undefined} label={t('stat.aiScore')} />
                  </div>
                )}
                {wide && <p className={styles.ringLabel}>{t('ai.ringLabel')}</p>}
            <div className={styles.ringMeta}>
              {!wide ? null : delta === null ? (
                <Badge tone="info">{t('ai.first')}</Badge>
              ) : delta === 0 ? (
                <Badge tone="neutral">{t('ai.deltaSame')}</Badge>
              ) : (
                <Badge tone={delta > 0 ? badgeToneFor(tone) : 'danger'} className="tabular">
                  {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
                </Badge>
              )}
              <p className={styles.caption}>{date(latestDone.createdAt)}</p>
            </div>
              </div>
              {wide && (
                <div className={styles.ringItem}>
                  <SegmentRing
                    value={ready}
                    total={READINESS_TOTAL}
                    size={144}
                    label={t('ready.aria', { n: ready, total: READINESS_TOTAL })}
                  />
                  <p className={styles.ringLabel}>{t('ready.title')}</p>
                  <p className={styles.caption}>{t(stageKey(project.stage))}</p>
                </div>
              )}
            </div>

            {threshold !== undefined && nextStage ? (
              <div className={styles.threshold}>
                <p className={score >= threshold ? styles.thresholdDone : undefined}>
                  {score >= threshold
                    ? t('ai.thresholdDone', { stage: t(stageKey(nextStage)), n: threshold })
                    : t('ai.threshold', { stage: t(stageKey(nextStage)), n: threshold, left: threshold - score })}
                </p>
                <div className={styles.thresholdTrack} aria-hidden="true">
                  <span
                    className={`${styles.thresholdFill} ${styles[tone]}`}
                    style={{ width: `${Math.min(100, (score / threshold) * 100)}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div className={styles.recsCol}>
            <h3 className={styles.h3}>{t('ai.recommendations')}</h3>
            <RecList evaluation={latestDone} />
          </div>
        </div>
      ) : pending ? null : (
        <div>
          <h3 className={styles.h3}>{failed ? t('ai.failedTitle') : t('ai.emptyTitle')}</h3>
          <p className={styles.muted}>{failed ? t('ai.failedText') : t('ai.emptyText')}</p>
        </div>
      )}

      {failed && (
        <div className={styles.noticeError} role="alert">
          <strong>{t('ai.failedTitle')}</strong>
          <p>{current?.errorMessage ?? t('ai.failedText')}</p>
          <Button variant="secondary" size="md" loading={ev.starting} onClick={ev.start}>{t('projects.retry')}</Button>
        </div>
      )}
      {stale && !pending && <p className={styles.noticeWarn}>{t('ai.stale', { n: project.version })}</p>}
      {ev.startError && <p role="alert" className={styles.noticeError}>{t('ai.startError')}</p>}

      {latestDone && (
        <details className={styles.how}>
          <summary>{t('ai.howTitle')}</summary>
          {/* Модель и версия промпта нужны для аудита: их видит ментор, студенту хватает объяснения */}
          <p>{t('ai.howText')}</p>
        </details>
      )}

      <span className={styles.srOnly} role="status" aria-live="polite">{liveText}</span>
    </Card>
  )
}
