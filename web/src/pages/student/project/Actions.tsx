import { useState, type ReactNode } from 'react'
import { stageKey } from '../../../domain/labels'
import { PITCH_MIN_SCORE } from '../../../domain/thresholds'
import type { ExpertReview, Project } from '../../../domain/types'
import type { Evaluations } from '../../../hooks/useEvaluations'
import { useFormatDate } from '../../../hooks/useFormatDate'
import { useI18n } from '../../../i18n'
import { sendToMentor } from '../../../api'
import { ChevronRightIcon } from '../../../layout/icons'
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

/** Действия на телефоне: одно главное под баллом, остальные в раскрывающемся списке. */
export function ActionsTop({ project, ev }: { project: Project; ev: Evaluations }) {
  const a = useActions(project, ev)
  const { t } = a
  type Id = 'ai' | 'mentor' | 'pitch'
  // Главное действие зависит от того, где проект: нет оценки, оценка ниже порога питча или питч открыт
  const main: Id = a.score === undefined && !a.rerun ? 'ai' : a.pitchOk ? 'pitch' : 'ai'
  const aiLabel = a.pending ? t('btn.aiRunning') : a.rerun ? t('ai.rerun') : t('ai.run')
  const aiHint = a.rerun ? t('act.row.rerunHint') : t('act.row.runHint')

  const rows: Record<Id, ReactNode> = {
    ai: (
      <button type="button" className={styles.nextRow} disabled={a.running} onClick={a.run}>
        <span className={styles.nextText}>
          <strong>{aiLabel}</strong>
          <span>{aiHint}</span>
        </span>
        <ChevronRightIcon />
      </button>
    ),
    mentor: (
      <>
        <button type="button" className={styles.nextRow} disabled={!a.canSend || !!a.sentAt || a.sending} onClick={a.send}>
          <span className={styles.nextText}>
            <strong>{a.sentAt ? t('act.row.mentorSent') : t('act.row.mentor')}</strong>
            <span>{a.sentAt ? a.sentText : a.canSend ? t('act.row.mentorHint') : t('act.sendNeedsAi')}</span>
          </span>
          <ChevronRightIcon />
        </button>
        {a.sendError && <p role="alert" className={styles.noticeError}>{t('act.sendError')}</p>}
      </>
    ),
    pitch: a.pitchOk ? (
      <a className={styles.nextRow} href={a.pitchHref}>
        <span className={styles.nextText}>
          <strong>{t('act.row.pitch')}</strong>
          <span>{t('act.row.pitchHint')}</span>
        </span>
        <ChevronRightIcon />
      </a>
    ) : (
      <button type="button" className={styles.nextRow} disabled>
        <span className={styles.nextText}>
          <strong>{t('act.row.pitch')}</strong>
          <span>{a.pitchHint}</span>
        </span>
        <ChevronRightIcon />
      </button>
    ),
  }
  const others = (['ai', 'mentor', 'pitch'] as Id[]).filter((id) => id !== main)

  return (
    <section className={styles.top} aria-label={t('act.title')}>
      {main === 'ai' ? (
        <Button size="lg" loading={a.running} onClick={a.run}>{aiLabel}</Button>
      ) : (
        <ButtonLink size="lg" href={a.pitchHref}>{t('act.row.pitch')}</ButtonLink>
      )}
      <p className={styles.topHint}>{main === 'ai' ? aiHint : t('act.row.pitchHint')}</p>
      <details className={styles.more}>
        <summary>{t('act.more')}</summary>
        <ul className={styles.nextList}>
          {others.map((id) => (
            <li key={id}>{rows[id]}</li>
          ))}
        </ul>
      </details>
    </section>
  )
}
