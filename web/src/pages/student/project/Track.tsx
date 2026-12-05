import { useState } from 'react'
import { STAGES, stageKey } from '../../../domain/labels'
import { daysLeft, doneCount, gateFor, itemKey, stageDeadline, stageItems, TRACK_ITEMS } from '../../../domain/track'
import type { Project, Stage } from '../../../domain/types'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import type { TranslationKey } from '../../../i18n/ru'
import { advanceStage, setChecklistItem } from '../../../mocks/api'
import { Badge, Button, ButtonLink, Card, Checkbox } from '../../../ui'
import styles from './project.module.css'

const itemText = (stage: Stage, key: string) => `track.${stage}.${key.split('.')[1]}` as TranslationKey

function Item({ stage, k }: { stage: Stage; k: string }) {
  const { t } = useI18n()
  return <>{t(itemText(stage, k))}</>
}

/** Трек инкубации: этапы идея → валидация → MVP → питч, чек-листы, сроки, сертификат. */
export function Track({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const { t } = useI18n()
  const date = useFormatDate()
  const [now] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const current = STAGES.indexOf(project.stage)
  const gate = gateFor(project)
  const completed = !!project.trackCompletedAt
  const next = STAGES[current + 1]

  async function toggle(key: string, done: boolean) {
    setFailed(false)
    const before = project
    // Сразу показываем новое состояние, при ошибке возвращаем прежнее
    onChange({ ...project, checklist: { ...project.checklist, [key]: done } })
    try {
      onChange(await setChecklistItem(project.id, key, done))
    } catch {
      onChange(before)
      setFailed(true)
    }
  }

  async function advance() {
    setBusy(true)
    setFailed(false)
    try {
      onChange(await advanceStage(project.id))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card padding="lg" className={styles.block}>
      <div className={styles.heroHead}>
        <h2 className={styles.h2}>{t('track.title')}</h2>
        <Badge tone="info">{t('track.stageOf', { n: current + 1, total: STAGES.length })}</Badge>
      </div>

      {completed && (
        <div className={styles.trackDone} role="status">
          <div>
            <strong>{t('track.completed')}</strong>
            <p>{t('track.completedText')}</p>
          </div>
          <ButtonLink href={`#/student/projects/${project.id}/certificate`}>{t('track.certificate')}</ButtonLink>
        </div>
      )}

      <ol className={styles.stages}>
        {STAGES.map((stage, i) => {
          const state = completed || i < current ? 'done' : i === current ? 'current' : 'future'
          const total = TRACK_ITEMS[stage]
          const done = doneCount(project, stage)
          const deadline = stageDeadline(project, stage)
          const left = daysLeft(deadline, now)

          return (
            <li key={stage} className={`${styles.stageRow} ${styles[`stage_${state}`]}`} aria-current={state === 'current' ? 'step' : undefined}>
              <div className={styles.stageHead}>
                <span className={styles.stageDot} aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
                <h3 className={styles.stageName}>{t(stageKey(stage))}</h3>
                {state === 'done' && <Badge tone="success">{t('track.done')}</Badge>}
                {state === 'future' && (
                  <span className={styles.caption}>
                    {t('track.itemsCount', { n: total })} · {t('track.planned', { date: date(deadline.toISOString()) })}
                  </span>
                )}
                {state === 'current' && (
                  <>
                    <Badge tone="info">{t('track.current')}</Badge>
                    <Badge tone={left < 0 ? 'danger' : left <= 7 ? 'warning' : 'neutral'}>
                      {left < 0 ? t('track.overdue', { n: Math.abs(left) }) : t('track.daysLeft', { n: left })}
                    </Badge>
                  </>
                )}
              </div>

              {state === 'current' && (
                <div className={styles.stageBody}>
                  <p className={styles.caption}>
                    {t('track.deadline', { date: date(deadline.toISOString()) })} · {t('track.checklist')}:{' '}
                    {t('track.progress', { done, total })}
                  </p>
                  <div className={styles.thresholdTrack} aria-hidden="true">
                    <span className={`${styles.thresholdFill} ${styles.high}`} style={{ width: `${(done / total) * 100}%` }} />
                  </div>
                  <ul className={styles.checks}>
                    {stageItems(stage).map((k) => (
                      <li key={k}>
                        <Checkbox
                          label={t(itemText(stage, k))}
                          checked={!!project.checklist?.[k]}
                          onChange={(e) => toggle(k, e.target.checked)}
                        />
                      </li>
                    ))}
                  </ul>

                  <div className={styles.gate}>
                    <p className={styles.gateTitle}>
                      {next ? t('track.gate', { stage: t(stageKey(next)) }) : t('track.gateFinish')}
                    </p>
                    <ul className={styles.gateList}>
                      <li className={gate.checklistOk ? styles.ok : undefined}>
                        <span aria-hidden="true">{gate.checklistOk ? '✓' : '○'}</span>
                        {t('track.gateChecklist', { done, total })}
                      </li>
                      {gate.need !== null && (
                        <li className={gate.scoreOk ? styles.ok : undefined}>
                          <span aria-hidden="true">{gate.scoreOk ? '✓' : '○'}</span>
                          {project.latestScore === undefined
                            ? t('track.gateNoScore', { n: gate.need })
                            : t('track.gateScore', { n: gate.need, s: project.latestScore })}
                        </li>
                      )}
                    </ul>
                    {failed && <p role="alert" className={styles.noticeError}>{t('track.saveError')}</p>}
                    <Button disabled={!gate.ok} loading={busy} onClick={advance}>
                      {next ? t('track.advance', { stage: t(stageKey(next)) }) : t('track.finish')}
                    </Button>
                  </div>
                </div>
              )}

              {state === 'done' && (
                <details className={styles.doneItems}>
                  <summary>{t('track.progress', { done: total, total })}</summary>
                  <ul>
                    {stageItems(stage).map((k) => (
                      <li key={k}>✓ <Item stage={stage} k={itemKey(stage, Number(k.split('.')[1]))} /></li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
