import { useRef, useState, type FormEvent } from 'react'
import { rememberFiles } from '../../../api/attachments'
import { isDone, itemKind, MAX_FILE_MB, MAX_FILES, NOTE_MIN_CHARS } from '../../../domain/track'
import type { AttachedFile, Project } from '../../../domain/types'
import { useI18n } from '../../../i18n'
import { Badge, Button, Checkbox, TextInput } from '../../../ui'
import { cx } from '../../../ui/cx'
import { FileChips } from './Files'
import styles from './project.module.css'
import { fileSize, itemLabel } from './trackText'

interface Props {
  project: Project
  /** Ключ задания `ЭТАП.номер`. */
  k: string
  /** Отметить или снять отметку; true, если сохранилось. */
  onMark: (key: string, done: boolean, proof?: string, files?: AttachedFile[]) => Promise<boolean>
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
  const files = project.trackFiles?.[k] ?? []
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(proof ?? '')
  // Уже сохранённые файлы (можно убрать) и только что выбранные
  const [kept, setKept] = useState<AttachedFile[]>(files)
  const [picked, setPicked] = useState<File[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const ok = text.trim().length >= NOTE_MIN_CHARS

  const total = kept.length + picked.length

  function pick(list: FileList | null) {
    if (!list) return
    setFileError(null)
    const next = [...picked]
    for (const f of Array.from(list)) {
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        setFileError(t('track.files.tooBig', { name: f.name, n: MAX_FILE_MB }))
        continue
      }
      if (kept.length + next.length >= MAX_FILES) {
        setFileError(t('track.files.tooMany', { n: MAX_FILES }))
        break
      }
      if (!next.some((x) => x.name === f.name) && !kept.some((x) => x.name === f.name)) next.push(f)
    }
    setPicked(next)
    if (input.current) input.current.value = ''
  }

  function openForm() {
    setText(proof ?? '')
    setKept(files)
    setPicked([])
    setFileError(null)
    setEditing(true)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    setBusy(true)
    const saved = await onMark(k, true, text.trim(), [...kept, ...picked.map((f) => ({ name: f.name, size: f.size }))])
    setBusy(false)
    if (saved) {
      rememberFiles(project.id, k, picked)
      setEditing(false)
      setTried(false)
    }
  }

  async function toggle() {
    if (done) {
      if (await onMark(k, false)) setEditing(false)
    } else {
      if (editing) setEditing(false)
      else openForm()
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
          <button type="button" className={styles.itemLink} onClick={openForm}>
            {t('track.proof.edit')}
          </button>
        </div>
      )}
      {done && !editing && <div className={styles.itemFiles}><FileChips projectId={project.id} itemKey={k} files={files} /></div>}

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
          <div className={styles.attach}>
            <p className={styles.attachTitle}>{t('track.files.label')}</p>
            <p className={styles.attachHint}>{t('track.files.hint', { max: MAX_FILES, mb: MAX_FILE_MB })}</p>
            {total > 0 && (
              <ul className={styles.fileList}>
                {kept.map((f) => (
                  <li key={f.name} className={styles.fileChip}>
                    <span>{f.name} ({fileSize(f.size)})</span>
                    <button type="button" aria-label={t('track.files.remove', { name: f.name })} onClick={() => setKept(kept.filter((x) => x !== f))}>×</button>
                  </li>
                ))}
                {picked.map((f) => (
                  <li key={f.name} className={styles.fileChip}>
                    <span>{f.name} ({fileSize(f.size)})</span>
                    <button type="button" aria-label={t('track.files.remove', { name: f.name })} onClick={() => setPicked(picked.filter((x) => x !== f))}>×</button>
                  </li>
                ))}
              </ul>
            )}
            <input ref={input} type="file" multiple hidden onChange={(e) => pick(e.target.files)} />
            {total < MAX_FILES && (
              <button type="button" className={styles.attachBtn} onClick={() => input.current?.click()}>
                {t('track.files.add')}
              </button>
            )}
            {fileError && <p role="alert" className={styles.attachError}>{fileError}</p>}
          </div>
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
