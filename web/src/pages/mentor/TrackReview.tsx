import { useState, type FormEvent } from 'react'
import { STAGES, stageKey } from '../../domain/labels'
import { gateFor, isDone, itemKind, NOTE_MIN_CHARS, stageItems } from '../../domain/track'
import type { Project } from '../../domain/types'
import { useFormatMoment } from '../../hooks/useFormatDate'
import { useI18n } from '../../i18n'
import { decideAdvance, reviewTrackItem } from '../../api'
import { Badge, Button, Card, TextArea } from '../../ui'
import { cx } from '../../ui/cx'
import { FileChips } from '../student/project/Files'
import { itemLabel } from '../student/project/trackText'
import project from '../student/project/project.module.css'
import styles from './Mentor.module.css'

/** Форма возврата: без комментария вернуть нельзя, студент должен знать, что доработать. */
function ReturnForm({ busy, onSend, onCancel }: { busy: boolean; onSend: (text: string) => void; onCancel: () => void }) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  const ok = text.trim().length >= NOTE_MIN_CHARS

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (ok) onSend(text.trim())
  }

  return (
    <form className={styles.trackForm} onSubmit={submit} noValidate>
      <TextArea
        label={t('mentor.track.commentLabel')}
        hint={t('mentor.track.commentHint')}
        error={tried && !ok ? t('mentor.track.commentError', { n: NOTE_MIN_CHARS }) : undefined}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        autoFocus
      />
      <div className={styles.trackActions}>
        <Button type="submit" variant="danger" loading={busy}>{t('mentor.track.sendReturn')}</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>{t('track.proof.cancel')}</Button>
      </div>
    </form>
  )
}

/**
 * Трек проекта глазами ментора: задания текущего этапа с тем, что приложил студент, и заявка на переход.
 * Каждое решение сразу уходит студенту уведомлением.
 */
export function TrackReview({ project: p, onChange }: { project: Project; onChange: (updated: Project) => void }) {
  const { t } = useI18n()
  const moment = useFormatMoment()
  // Что сейчас сохраняется (ключ задания или 'stage') и у чего открыта форма возврата
  const [busy, setBusy] = useState<string | null>(null)
  const [returning, setReturning] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [notified, setNotified] = useState(false)

  const gate = gateFor(p)
  const next = STAGES[STAGES.indexOf(p.stage) + 1]

  async function run(id: string, action: () => Promise<Project>) {
    setBusy(id)
    setFailed(false)
    setNotified(false)
    try {
      const updated = await action()
      setReturning(null)
      setNotified(true)
      onChange(updated)
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  const review = (key: string, decision: 'ACCEPTED' | 'RETURNED', comment?: string) =>
    run(key, () => reviewTrackItem(p.id, key, decision, comment))
  const decide = (decision: 'ACCEPTED' | 'RETURNED', comment?: string) =>
    run('stage', () => decideAdvance(p.id, decision, comment))

  return (
    <Card padding="lg" className={project.block}>
      <div className={project.heroHead}>
        <h2 className={project.h2}>{t('mentor.track.title')}</h2>
        <Badge tone="neutral">{t('mentor.track.stage', { stage: t(stageKey(p.stage)) })}</Badge>
      </div>

      {p.trackCompletedAt ? (
        <p className={styles.success} role="status">{t('mentor.track.completed')}</p>
      ) : (
        <>
          <ul className={styles.trackList}>
            {stageItems(p.stage).map((k) => {
              const kind = itemKind(k)
              const done = isDone(p, k)
              const proof = p.trackProof?.[k]
              const rev = p.trackReview?.[k]
              return (
                <li key={k} className={styles.trackRow}>
                  <span className={cx(project.mark, done && project.markOn)} aria-hidden="true">{done ? '✓' : '○'}</span>
                  <div className={styles.trackBody}>
                    <span>{t(itemLabel(k))}</span>
                    {kind === 'auto' && (
                      <span className={styles.trackNote}>{done ? t('mentor.track.autoDone') : t('mentor.track.autoWait')}</span>
                    )}
                    {kind === 'mentor' && done && <span className={styles.trackNote}>{t('mentor.track.confirmed')}</span>}
                    {kind === 'student' && !done && (
                      <span className={styles.trackNote}>
                        {rev?.status === 'RETURNED'
                          ? t('mentor.track.returned', { comment: rev.comment ?? '' })
                          : t('mentor.track.notMarked')}
                      </span>
                    )}
                    {kind === 'student' && done && (
                      <>
                        <span className={styles.trackNote}>
                          {t('mentor.track.proof')}: {proof ?? t('track.review.noProof')}
                        </span>
                        <FileChips projectId={p.id} itemKey={k} files={p.trackFiles?.[k] ?? []} />
                      </>
                    )}
                  </div>
                  <div className={styles.trackActions}>
                    {kind === 'mentor' && !done && (
                      <Button loading={busy === k} onClick={() => review(k, 'ACCEPTED')}>{t('mentor.track.confirm')}</Button>
                    )}
                    {kind === 'student' && done && rev?.status === 'ACCEPTED' && (
                      <Badge tone="success">{t('mentor.track.accepted')}</Badge>
                    )}
                    {kind === 'student' && done && rev?.status !== 'ACCEPTED' && returning !== k && (
                      <>
                        <Button variant="secondary" onClick={() => setReturning(k)}>{t('mentor.track.return')}</Button>
                        <Button loading={busy === k} onClick={() => review(k, 'ACCEPTED')}>{t('mentor.track.accept')}</Button>
                      </>
                    )}
                  </div>
                  {returning === k && (
                    <ReturnForm busy={busy === k} onSend={(text) => review(k, 'RETURNED', text)} onCancel={() => setReturning(null)} />
                  )}
                </li>
              )
            })}
          </ul>

          <div className={styles.requestBox}>
            {p.advanceRequestedAt ? (
              <>
                <div>
                  <strong>{t('mentor.track.requestTitle')}</strong>
                  <p className={styles.trackNote}>{t('mentor.track.requestedAt', moment(p.advanceRequestedAt))}</p>
                </div>
                {returning === 'stage' ? (
                  <ReturnForm busy={busy === 'stage'} onSend={(text) => decide('RETURNED', text)} onCancel={() => setReturning(null)} />
                ) : (
                  <div className={styles.trackActions}>
                    <Button loading={busy === 'stage'} disabled={!gate.ok} onClick={() => decide('ACCEPTED')}>
                      {next ? t('mentor.track.approve', { stage: t(stageKey(next)) }) : t('mentor.track.approveFinish')}
                    </Button>
                    <Button variant="secondary" onClick={() => setReturning('stage')}>{t('mentor.track.returnStage')}</Button>
                  </div>
                )}
              </>
            ) : (
              <p className={styles.trackNote}>{t('mentor.track.noRequest')}</p>
            )}
          </div>
        </>
      )}

      {failed && <p role="alert" className={project.noticeError}>{t('track.saveError')}</p>}
      {notified && !failed && <p role="status" className={project.notice}>{t('mentor.track.notified')}</p>}
    </Card>
  )
}
