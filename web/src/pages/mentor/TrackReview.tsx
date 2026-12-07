import { useState, type FormEvent } from 'react'
import { STAGES, stageKey } from '../../domain/labels'
import { NOTE_MIN_CHARS, nextStage, stageIndex } from '../../domain/track'
import type { Project } from '../../domain/types'
import { useFormatMoment } from '../../hooks/useFormatDate'
import { useI18n } from '../../i18n'
import type { TranslationKey } from '../../i18n/ru'
import { decideAdvance } from '../../api'
import { Badge, Button, Card, TextArea } from '../../ui'
import { Direction } from '../student/project/Direction'
import project from '../student/project/project.module.css'
import styles from './Mentor.module.css'

/** Возврат без комментария невозможен: студент должен знать, что доработать. */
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
        <Button type="button" variant="secondary" onClick={onCancel}>{t('track.evidence.cancel')}</Button>
      </div>
    </form>
  )
}

/**
 * Трек проекта глазами ментора. Сверху то, что от него нужно (подтвердить этап или вернуть),
 * ниже доказательства студента по пройденным и текущему этапам. Решение сразу уходит студенту уведомлением.
 */
export function TrackReview({ project: p, onChange }: { project: Project; onChange: (updated: Project) => void }) {
  const { t } = useI18n()
  const moment = useFormatMoment()
  const [busy, setBusy] = useState(false)
  const [returning, setReturning] = useState(false)
  const [failed, setFailed] = useState(false)
  const [notified, setNotified] = useState(false)
  const next = nextStage(p.stage)
  const upTo = p.trackCompletedAt ? STAGES : STAGES.slice(0, stageIndex(p.stage) + 1)

  async function decide(decision: 'ACCEPTED' | 'RETURNED', comment?: string) {
    setBusy(true)
    setFailed(false)
    setNotified(false)
    try {
      onChange(await decideAdvance(p.id, decision, comment))
      setReturning(false)
      setNotified(true)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card padding="lg" className={project.block}>
      <div className={project.heroHead}>
        <h2 className={project.h2}>{t('mentor.track.title')}</h2>
        <Badge tone="neutral">{t('mentor.track.stage', { stage: t(stageKey(p.stage)) })}</Badge>
      </div>

      {p.trackCompletedAt ? (
        <p className={styles.success} role="status">{t('mentor.track.completed')}</p>
      ) : p.advanceRequestedAt ? (
        <div className={styles.needYou}>
          <p className={styles.needTitle}>{t('mentor.track.needYou')}</p>
          <p>{t(`mentor.track.check.${p.stage}` as TranslationKey)}</p>
          <p className={styles.trackNote}>{t('mentor.track.requestedAt', moment(p.advanceRequestedAt))}</p>
          {returning ? (
            <ReturnForm busy={busy} onSend={(text) => decide('RETURNED', text)} onCancel={() => setReturning(false)} />
          ) : (
            <div className={styles.trackActions}>
              <Button loading={busy} onClick={() => decide('ACCEPTED')}>
                {next ? t('mentor.track.approve', { stage: t(stageKey(next)) }) : t('mentor.track.approveFinish')}
              </Button>
              <Button variant="secondary" onClick={() => setReturning(true)}>{t('mentor.track.returnStage')}</Button>
            </div>
          )}
        </div>
      ) : (
        <p className={styles.trackNote}>{t('mentor.track.noRequest')}</p>
      )}

      {failed && <p role="alert" className={project.noticeError}>{t('track.saveError')}</p>}
      {notified && !failed && <p role="status" className={project.notice}>{t('mentor.track.notified')}</p>}

      <h3 className={styles.evidenceTitle}>{t('mentor.track.evidence')}</h3>
      <ul className={styles.evidenceList}>
        {[...upTo].reverse().map((stage) => (
          <li key={stage}>
            <Direction project={p} stage={stage} readOnly />
            {!Object.keys(p.evidence?.[stage] ?? {}).length && <p className={styles.trackNote}>{t('mentor.track.none')}</p>}
          </li>
        ))}
      </ul>
    </Card>
  )
}
