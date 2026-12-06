import { useState } from 'react'
import { stageKey } from '../../../domain/labels'
import { PITCH_MIN_SCORE } from '../../../domain/thresholds'
import type { ExpertReview, Project } from '../../../domain/types'
import type { Evaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { sendToMentor } from '../../../api'
import { Badge, Button, ButtonLink, Card } from '../../../ui'
import { badgeToneFor, scoreTone } from '../../../ui/scoreTone'
import styles from './project.module.css'

/** Действия над проектом: повторить экспертизу, отправить ментору, скачать питч. */
function useActions(project: Project, ev: Evaluations) {
  const { t } = useI18n()
  const date = useFormatDate()
  const [sentAt, setSentAt] = useState(project.sentToMentorAt)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(false)

  const score = ev.latestDone?.totalScore
  const pending = ev.current?.status === 'PENDING'
  const rerun = ev.latestDone !== null || ev.current?.status === 'FAILED'
  const pitchOk = score !== undefined && score >= PITCH_MIN_SCORE
  const pitchHint =
    score === undefined
      ? t('act.pitchNoScore', { n: PITCH_MIN_SCORE })
      : score < PITCH_MIN_SCORE
        ? t('act.pitchLocked', { n: PITCH_MIN_SCORE, s: score })
        : ''

  async function send() {
    setSending(true)
    setSendError(false)
    try {
      const p = await sendToMentor(project.id)
      setSentAt(p.sentToMentorAt)
    } catch {
      setSendError(true)
    } finally {
      setSending(false)
    }
  }

  return {
    t,
    score,
    pending,
    rerun,
    pitchOk,
    pitchHint,
    pitchHref: `#/student/projects/${project.id}/pitch`,
    sentAt,
    sentText: sentAt ? t('act.sentOn', { date: date(sentAt) }) : '',
    sending,
    sendError,
    send,
    canSend: score !== undefined,
    run: ev.start,
    running: ev.starting || pending,
  }
}

export function ActionsPanel({
  project,
  ev,
  review,
}: {
  project: Project
  ev: Evaluations
  review: ExpertReview | null
}) {
  const a = useActions(project, ev)
  const { t } = a
  return (
    <Card padding="lg" className={styles.actionsPanel}>
      <h2 className={styles.h2}>{t('act.title')}</h2>
      <dl className={styles.summary}>
        <div><dt>{t('act.sumStage')}</dt><dd>{t(stageKey(project.stage))}</dd></div>
        <div><dt>{t('act.sumVersion')}</dt><dd className="tabular">{project.version}</dd></div>
        <div>
          <dt>{t('act.sumAi')}</dt>
          <dd>
            {a.score !== undefined ? (
              <Badge tone={badgeToneFor(scoreTone(a.score))} className="tabular">{a.score}</Badge>
            ) : '—'}
          </dd>
        </div>
        {review && (
          <div><dt>{t('act.sumMentor')}</dt><dd><Badge tone="success" className="tabular">{review.finalScore}</Badge></dd></div>
        )}
      </dl>

      <div className={styles.actionList}>
        <Button size="lg" loading={a.running} onClick={a.run}>
          {a.pending ? t('btn.aiRunning') : a.rerun ? t('ai.rerun') : t('ai.run')}
        </Button>
        <Button variant="secondary" loading={a.sending} disabled={!a.canSend || !!a.sentAt} onClick={a.send}>
          {t('act.sendMentor')}
        </Button>
        {!a.canSend && <p className={styles.caption}>{t('act.sendNeedsAi')}</p>}
        {a.sentText && <p className={styles.caption} role="status">{a.sentText}</p>}
        {a.sendError && <p role="alert" className={styles.noticeError}>{t('act.sendError')}</p>}
        {a.pitchOk ? (
          <ButtonLink href={a.pitchHref} variant="secondary">{t('act.pitch')}</ButtonLink>
        ) : (
          <>
            <Button variant="secondary" disabled aria-describedby="pitch-hint">{t('act.pitch')}</Button>
            <p id="pitch-hint" className={styles.caption}>{a.pitchHint}</p>
          </>
        )}
      </div>
    </Card>
  )
}

/** Нижняя панель действий для телефона (над навигацией). */
export function ActionsBar({ project, ev }: { project: Project; ev: Evaluations }) {
  const a = useActions(project, ev)
  const { t } = a
  const note = a.pitchOk ? '' : a.pitchHint
  return (
    <div className={styles.actionsBar}>
      {(note || a.sendError) && <p className={styles.caption} role="status">{a.sendError ? t('act.sendError') : note}</p>}
      <div className={styles.actionsRow}>
        <Button loading={a.running} onClick={a.run}>
          {a.pending ? t('btn.aiRunning') : a.rerun ? t('act.short.rerun') : t('act.short.run')}
        </Button>
        <Button variant="secondary" loading={a.sending} disabled={!a.canSend || !!a.sentAt} onClick={a.send}>
          {a.sentAt ? t('act.short.sent') : t('act.short.mentor')}
        </Button>
        {a.pitchOk ? (
          <ButtonLink href={a.pitchHref} variant="secondary" aria-label={t('act.pitch')}>{t('act.short.pitch')}</ButtonLink>
        ) : (
          <Button variant="secondary" disabled aria-label={t('act.pitch')}>{t('act.short.pitch')}</Button>
        )}
      </div>
    </div>
  )
}
