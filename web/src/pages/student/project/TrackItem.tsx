import { useState, type FormEvent } from 'react'
import { isDone, itemKind, NOTE_MIN_CHARS } from '../../../domain/track'
import type { Project } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import { Badge, Button, Checkbox, TextInput } from '../../../ui'
import { cx } from '../../../ui/cx'
import styles from './project.module.css'
import { itemLabel } from './trackText'

interface Props {
  project: Project
  /** Ключ задания `ЭТАП.номер`. */
  k: string
  /** Отметить или снять отметку; true, если сохранилось. */
  onMark: (key: string, done: boolean, proof?: string) => Promise<boolean>
}

/** Задание чек-листа. Студент отмечает только своё и прикладывает, что сделано; остальные ведут платформа и ментор. */
export function TrackItem({ project, k, onMark }: Props) {
  return itemKind(k) === 'student' ? <StudentItem project={project} k={k} onMark={onMark} /> : <ReadOnlyItem project={project} k={k} />
}

/** Задание, которое студент не отмечает: автоматическое или за ментором. */
function ReadOnlyItem({ project, k }: Pick<Props, 'project' | 'k'>) {
  const { t } = useI18n()
  const done = isDone(project, k)
  const auto = itemKind(k) === 'auto'
  const note = auto
    ? done ? t('track.auto.done') : t('track.auto.wait')
    : done ? t('track.mentor.done') : t('track.mentor.wait')
  return (
    <div className={styles.trackItem}>
      <span className={cx(styles.mark, done && styles.markOn)} aria-hidden="true">{done ? '✓' : '○'}</span>
      <span className={styles.itemBody}>
        <span>{t(itemLabel(k))}</span>
        <span className={styles.itemNote}>{note}</span>
      </span>
    </div>
  )
}

function StudentItem({ project, k, onMark }: Props) {
  const { t } = useI18n()
  const done = isDone(project, k)
  const review = project.trackReview?.[k]
  const proof = project.trackProof?.[k]
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(proof ?? '')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const ok = text.trim().length >= NOTE_MIN_CHARS

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    setBusy(true)
    const saved = await onMark(k, true, text.trim())
    setBusy(false)
    if (saved) {
      setEditing(false)
      setTried(false)
    }
  }

  async function toggle() {
    if (done) {
      if (await onMark(k, false)) setEditing(false)
    } else {
      setEditing((v) => !v)
    }
  }

  return (
    <div className={styles.trackItem}>
      <Checkbox label={t(itemLabel(k))} checked={done || editing} onChange={toggle} />

      {review?.status === 'RETURNED' && !done && (
        <p className={styles.itemReturned} role="status">
          {t('track.review.returned', { comment: review.comment ?? '' })}
        </p>
      )}

      {done && !editing && (
        <div className={styles.itemMeta}>
          <span className={styles.proofText}>{proof ?? t('track.review.noProof')}</span>
          {review?.status === 'ACCEPTED' ? (
            <Badge tone="success">{t('track.review.accepted')}</Badge>
          ) : (
            <Badge tone="neutral">{t('track.review.waiting')}</Badge>
          )}
          <button type="button" className={styles.itemLink} onClick={() => { setText(proof ?? ''); setEditing(true) }}>
            {t('track.proof.edit')}
          </button>
        </div>
      )}

      {editing && (
        <form className={styles.proofForm} onSubmit={submit} noValidate>
          <TextInput
            label={t('track.proof.label')}
            hint={t('track.proof.hint')}
            error={tried && !ok ? t('track.proof.error', { n: NOTE_MIN_CHARS }) : undefined}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            autoFocus
          />
          <div className={styles.proofActions}>
            <Button type="submit" loading={busy}>{t('track.proof.submit')}</Button>
            <Button type="button" variant="secondary" onClick={() => { setEditing(false); setTried(false) }}>
              {t('track.proof.cancel')}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
